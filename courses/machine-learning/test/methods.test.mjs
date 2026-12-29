// The methods behind the tools, each against a second way of getting the same result.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../../../site/machine-learning/js/lib/ml.js";
import * as S from "../../../site/machine-learning/js/lib/steps.js";

const near = (a, b, eps = 1e-6, what = "") => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} instead of ${b}`);
const { rng } = M, times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test("version space: S and G enclose exactly the hypotheses that agree with the examples", () => {
  const values = [["a", "b", "c"], ["d", "e"], ["f", "g"]], r = rng(3);
  for (let k = 0; k < 30; k++) {
    const rule = values.map((v) => (r() < 0.5 ? "?" : r.pick(v))), ex = times(5, () => { const x = values.map((v) => r.pick(v)); return { x, y: S.covers(rule, x) }; }), V = S.versionSpace(values, ex);
    for (const h of S.allHypotheses(values)) assert.equal(V.all.includes(h) || V.all.some((q) => String(q) === String(h)), V.S.some((s) => S.asGeneral(h, s)) && V.G.some((g) => S.asGeneral(g, h)), String(h));
  }
});
test("impurity and gain: from the definition", () => {
  near(M.entropy([1, 3]), 0.8112781); near(M.gini([5, 2]), 1 - (25 + 4) / 49); assert.equal(M.entropy([6, 0]), 0);
  const rows = [["x", 1], ["x", 1], ["x", 0], ["y", 0], ["y", 0], ["y", 0]].map(([a, y]) => ({ a, y })), q = M.splitStats(rows, "a", "y", [1, 0]); near(q.gain, M.entropy([2, 4]) - M.entropy([2, 1]) / 2);
});
test("AUC: the area under the steps is the share of well-ordered pairs", () => {
  const r = rng(9); for (let k = 0; k < 40; k++) { const y = times(12, () => r() < 0.5); if (new Set(y).size < 2) continue; let good = 0, all = 0; y.forEach((a, i) => y.forEach((b, j) => { if (a && !b) { all++; if (i < j) good++; } })); near(M.roc(y).auc, good / all); }
});
test("measures and scaling", () => {
  const m = M.metrics({ TP: 36, FN: 4, FP: 96, TN: 864 }); near(m.accuracy, 0.9); near(m.precision, 36 / 132); near(m.recall, 0.9); near(m.f1, 72 / 172);
  const z = M.zscore([2, 4, 4, 4, 5, 5, 7, 9]); assert.deepEqual([z.mean, z.sd], [5, 2]); near(M.minmax([7], [2, 12]).values[0], 0.5);
});
test("PCA: no other direction has a larger variance", () => {
  const r = rng(4), pts = times(20, () => { const a = r() * 6; return [a, a / 2 + r()]; }), p = M.pca2(pts), m = [0, 1].map((k) => M.mean(pts.map((q) => q[k]))), along = (d) => { const v = pts.map((q) => (q[0] - m[0]) * d[0] + (q[1] - m[1]) * d[1]); return M.sum(v.map((x) => x * x)) / (pts.length - 1); }, best = along(p.pc1);
  near(best, p.eig[0], 1e-6); for (let a = 0; a < 180; a += 5) assert.ok(along([Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]) <= best + 1e-9);
});
test("least squares and polynomials: nothing nearby fits better", () => {
  const x = [1, 2, 3, 4, 5], y = [52, 58, 61, 70, 74], l = M.leastSquares1(x, y), cost = (a, b) => M.sum(x.map((v, i) => (y[i] - a - b * v) ** 2)); for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.05], [0, -0.05]]) assert.ok(cost(l.w0 + a, l.w1 + b) > cost(l.w0, l.w1));
  const f = S.polyfit([[-1, 1], [-0.5, 0.25], [0, 0], [0.5, 0.25], [1, 1]], 2); near(f(0.3), 0.09, 1e-5);
});
test("regression tree: more depth never raises the training error, the leaves keep their smallest size", () => {
  const r = rng(6), pts = times(40, () => { const v = 2 * r() - 1; return [v, Math.sin(3 * v) + 0.3 * S.gauss(r)]; }); let last = Infinity;
  for (let d = 0; d < 7; d++) { const tree = S.regressionTree(pts, d), e = S.rmse((v) => S.treeValue(tree, v), pts); assert.ok(e <= last + 1e-12); last = e; } const size = (q) => (q.left ? Math.min(size(q.left), size(q.right)) : q.n); assert.ok(size(S.regressionTree(pts, 8, 4)) >= 4);
});
test("AdaBoost: after a round the last stump is worth nothing on the new weights", () => {
  const r = M.adaboostRound(Array(8).fill(1 / 8), Array(8).fill(1), [-1, -1, 1, 1, 1, 1, 1, 1]); near(r.alpha, Math.log(3) / 2); near(r.next[0] + r.next[1], 0.5); near(M.sum(r.next), 1);
});
test("backpropagation agrees with a numerical derivative", () => {
  const net = { h: [[0.4, 0.2, 0.1], [-0.3, 0.5, 0.1]], o: [0.6, -0.2, 0.05] }, x = [1, 0.5], e = 1e-6, step = S.backprop(net, x, 1, 1), loss = (n) => S.backprop(n, x, 1, 0).loss;
  for (const [get, set] of [[(n) => n.o, (n, v) => { n.o = v; }], [(n) => n.h[0], (n, v) => { n.h[0] = v; }], [(n) => n.h[1], (n, v) => { n.h[1] = v; }]]) for (let k = 0; k < 3; k++) { const moved = structuredClone(net), v = [...get(moved)]; v[k] += e; set(moved, v); near(get(net)[k] - get(step.next)[k], (loss(moved) - loss(net)) / e, 1e-5); }
});
test("early stopping: the tool's networks learn first and overfit later", () => {
  assert.deepEqual(S.earlyStop([5, 4, 3, 3.1, 3.2, 2], 2), { best: 2, stop: 4 }); assert.deepEqual(S.earlyStop([5, 4, 3, 3.1, 3.2, 2], 3), { best: 5, stop: 5 });
});
test("a typed formula and the network drawn for it agree on every input", () => {
  for (const text of ["(x1 & !x2) | (!x3 & x4 & x5)", "(x1 | !x2) & (x3 | x4)", "x1 | (x2 & !x3)"]) { const f = S.readFormula(text), hidden = f.terms.map((q) => S.gate(f.inner, q)), out = f.outer && S.gate(f.outer, f.terms.map((_, i) => ({ i }))); for (let m = 0; m < 32; m++) { const x = times(5, (i) => (m >> i) & 1), h = hidden.map((u) => S.fires(u, x)); assert.equal(Boolean(out ? S.fires(out, h) : h[0]), Boolean(S.holds(f, x)), `${text} ${x}`); } }
});
test("convolution: sizes and values", () => {
  assert.equal(M.convOut(32, 5, 2, 1), 32); assert.equal(M.convOut(7, 3, 0, 2), 3); assert.deepEqual(M.conv2d([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 0], [0, 1]]), [[6, 8], [12, 14]]);
  const c = M.convLayer({ inH: 48, inW: 48, inC: 3, filters: 16, kh: 5, kw: 5, pad: [2, 2] }); assert.deepEqual([c.oh, c.ow, c.weights + c.biases], [48, 48, 1216]);
});
test("attention: the weights add up to one and grow with the score", () => { const a = S.attend([[1, 0], [0, 1], [1, 1]], [2, 0.5]); near(M.sum(a.weights), 1); assert.ok(a.weights[2] > a.weights[0] && a.weights[0] > a.weights[1]); });
test("K-means never raises the SSE and ends in a fixed point", () => {
  const r = rng(8), pts = times(24, () => [r() * 10, r() * 10]); for (let k = 0; k < 20; k++) { const steps = S.kmeans(pts, times(3, () => r.pick(pts))).slice(1); steps.forEach((q, i) => { if (i) assert.ok(q.sse <= steps[i - 1].sse + 1e-9); }); assert.ok(steps.at(-1).done); }
});
test("silhouettes of the example of the page", () => { const s = S.silhouettes([[0], [2], [5], [6], [10]], [0, 0, 1, 1, 1]); near(s[1], 0.6); near(s[2], 0.25); });
test("clustering on a line: single linkage merges at the gaps, smallest first", () => { const x = [2, 3, 7, 8, 14], D = x.map((a) => x.map((b) => Math.abs(a - b))); assert.deepEqual(S.agglomerate(D, "single").map((q) => q.d), [1, 1, 4, 6]); assert.deepEqual(S.agglomerate(D, "complete").map((q) => q.d), [1, 1, 6, 12]); });
test("Q-learning finds the values that sweeping finds", () => {
  const W = S.world(["...+", ".#.-", "S..."], { "+": 10, "-": -10 }), best = S.solveWorld(W, 0.9), Q = S.blank(W), r = rng(5); let s = W.start; for (let k = 0; k < 60000; k++) { const q = S.qStep(W, Q, s, { alpha: 0.5, gamma: 0.9, eps: 1, next: r }); s = q.over ? W.start : q.to; }
  for (const c of W.cells) if (!(c.c in W.ends)) Q[W.id(c.x, c.y)].forEach((v, a) => near(v, best[W.id(c.x, c.y)][a], 1e-6, `${c.x},${c.y},${a}`));
});
test("SVM: two solvers find the same street, and every condition holds", () => {
  const pts = [[[3, 3], 1], [[4, 4], 1], [[5, 2], 1], [[0, 2], -1], [[1, 1], -1], [[1, 0], -1]], hard = M.hardMarginSVM(pts.map(([x, y]) => ({ x, y }))), soft = S.trainSVM(pts.map((p) => p[0]), pts.map((p) => p[1]), M.dot, 1e6);
  near(hard.w[0], 0.5, 1e-4); for (const [x, y] of pts) { near(M.dot(hard.w, x) + hard.b, soft.f(x), 1e-3); assert.ok(y * soft.f(x) > 1 - 1e-3); }
});
test("RBF network: with a centre on every point it passes through the points", () => { const X = [[0], [1], [2], [3]], y = [1, 3, 2, 5], f = S.rbfFit(X, y, X, 0.5).f; X.forEach((x, i) => near(f(x), y[i], 1e-3)); });
