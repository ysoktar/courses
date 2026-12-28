// Learning methods small enough to follow by hand.
import { seeded, sum } from "./chance.js";
export const lg = (x) => Math.log2(x);
/** Entropy of a list of counts, in bits. */
export const entropy = (counts) => { const n = sum(counts); return n ? -sum(counts.filter(Boolean).map((c) => (c / n) * lg(c / n))) + 0 : 0; };
export const count = (l) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return m; };
export const most = (l) => [...count(l)].reduce((a, b) => (b[1] > a[1] ? b : a))[0];

// ---------- decision trees: rows are objects, `y` is the name of the answer ----------
/** { gain, before, after, parts: [value, rows, entropy][] } */
export function gain(rows, a, y) { const before = entropy([...count(rows.map((r) => r[y])).values()]), parts = [...count(rows.map((r) => r[a])).keys()].map((v) => { const s = rows.filter((r) => r[a] === v); return [v, s, entropy([...count(s.map((r) => r[y])).values()])]; }), after = sum(parts.map(([, s, e]) => (s.length / rows.length) * e)); return { gain: before - after, before, after, parts }; }
/** ID3: { leaf } or { a, kids: Map(value → tree), rows, gains: [name, gain][] } */
export function id3(rows, attrs, y, { depth = Infinity, min = 1, up = null } = {}) {
  if (!rows.length) return { leaf: up, rows }; const kinds = count(rows.map((r) => r[y])), top = most(rows.map((r) => r[y])); if (kinds.size === 1 || !attrs.length || depth === 0 || rows.length < min) return { leaf: top, rows };
  const gains = attrs.map((a) => [a, gain(rows, a, y).gain]), best = gains.reduce((a, b) => (b[1] > a[1] + 1e-12 ? b : a)); if (best[1] < 1e-9 && attrs.length === 1) return { leaf: top, rows };
  return { a: best[0], top, rows, gains, kids: new Map(gain(rows, best[0], y).parts.map(([v, s]) => [v, id3(s, attrs.filter((a) => a !== best[0]), y, { depth: depth - 1, min, up: top })])) };
}
export const classify = (t, row) => (t.a === undefined ? t.leaf : t.kids.has(row[t.a]) ? classify(t.kids.get(row[t.a]), row) : t.top);
/** The best place to cut a number: midpoints between different neighbours. [{ at, gain }] */
export function cuts(pairs) { const s = [...pairs].sort((a, b) => a[0] - b[0]), before = entropy([...count(s.map((p) => p[1])).values()]), out = []; for (let i = 1; i < s.length; i++) if (s[i][0] !== s[i - 1][0]) { const e = (l) => entropy([...count(l.map((p) => p[1])).values()]); out.push({ at: (s[i][0] + s[i - 1][0]) / 2, gain: before - (i * e(s.slice(0, i)) + (s.length - i) * e(s.slice(i))) / s.length }); } return out; }

// ---------- naive Bayes with Laplace's correction ----------
/** For each class: { c, prior, parts: [attr, value, count, n, p][], score } */
export function naive(rows, attrs, y, row, { laplace = 1 } = {}) { return [...count(rows.map((r) => r[y]))].map(([c, n]) => { const mine = rows.filter((r) => r[y] === c), parts = attrs.map((a) => { const k = mine.filter((r) => r[a] === row[a]).length, v = new Set(rows.map((r) => r[a])).size; return [a, row[a], k, n, (k + laplace) / (n + laplace * v)]; }), prior = n / rows.length; return { c, n, prior, parts, score: parts.reduce((p, x) => p * x[4], prior) }; }); }

// ---------- nearest neighbours: points [x, y, class] ----------
export const spread = (pts, k) => { const v = pts.map((p) => p[k]), lo = Math.min(...v), hi = Math.max(...v); return [lo, hi - lo || 1]; };
export function nearest(pts, q, k, { scale = false } = {}) { const s = scale ? [spread(pts, 0), spread(pts, 1)] : [[0, 1], [0, 1]], d = (p) => Math.hypot((p[0] - q[0]) / s[0][1], (p[1] - q[1]) / s[1][1]), near = pts.map((p, i) => [i, d(p)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, k); return { near, vote: most(near.map(([i]) => pts[i][2])) }; }

// ---------- perceptron: x with a leading 1, y = ±1 ----------
/** steps: { i, w (before), out, wrong, next } ; passes over the data until one has no mistake */
export function perceptron(data, { rate = 1, w = [0, 0, 0], passes = 20 } = {}) {
  const steps = []; let clean = false, pass = 0; w = [...w];
  for (; pass < passes && !clean; pass++) { clean = true; data.forEach(([x1, x2, y], i) => { const x = [1, x1, x2], s = sum(x.map((v, k) => v * w[k])), wrong = y * s <= 0, next = wrong ? w.map((v, k) => v + rate * y * x[k]) : w; steps.push({ pass, i, w, sum: s, wrong, next }); if (wrong) clean = false; w = next; }); }
  return { steps, w, clean, passes: pass, mistakes: steps.filter((s) => s.wrong).length };
}
// ---------- a small network: layers of sigmoid units ----------
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));
/** net: layers of units, a unit is [bias, w1, w2, …]. The outputs of all layers, the input first. */
export function forward(net, x) { const out = [x]; for (const layer of net) out.push(layer.map((u) => sigmoid(u[0] + sum(out.at(-1).map((v, i) => v * u[i + 1]))))); return out; }
/** One step of backpropagation for E = ½ Σ (t − o)²: { out, delta, grad, next, error } */
export function backprop(net, x, target, rate = 0.5) {
  const out = forward(net, x), delta = net.map(() => []); for (let l = net.length - 1; l >= 0; l--) delta[l] = net[l].map((_, j) => { const o = out[l + 1][j]; return (l === net.length - 1 ? target[j] - o : sum(net[l + 1].map((u, k) => u[j + 1] * delta[l + 1][k]))) * o * (1 - o); });
  const grad = net.map((layer, l) => layer.map((_, j) => [1, ...out[l]].map((v) => -delta[l][j] * v))); return { out, delta, grad, error: sum(target.map((t, k) => (t - out.at(-1)[k]) ** 2)) / 2, next: net.map((layer, l) => layer.map((u, j) => u.map((w, i) => w - rate * grad[l][j][i]))) };
}
export function randomNet(sizes, seed = 1, size = 1) { const r = seeded(seed); return sizes.slice(1).map((n, l) => Array.from({ length: n }, () => Array.from({ length: sizes[l] + 1 }, () => (r() * 2 - 1) * size))); }
/** Online training: the mean error after every `every` passes. */
export function train(net, data, { rate = 0.5, passes = 2000, every = 50 } = {}) { const hist = [], err = () => sum(data.map(([x, t]) => sum(t.map((v, k) => (v - forward(net, x).at(-1)[k]) ** 2)))) / data.length; hist.push([0, err()]); for (let p = 1; p <= passes; p++) { for (const [x, t] of data) net = backprop(net, x, t, rate).next; if (p % every === 0) hist.push([p, err()]); } return { net, hist }; }

// ---------- k-means ----------
/** steps: { centres, of: number[], cost, kind: "assign" | "move" } */
export function kmeans(pts, centres, most_ = 50) {
  const steps = []; let of = null; const near = (p) => centres.reduce((b, c, i) => (d2(p, c) < d2(p, centres[b]) - 1e-12 ? i : b), 0), cost = () => sum(pts.map((p, i) => d2(p, centres[of[i]])));
  for (let k = 0; k < most_; k++) { const now = pts.map(near), same = of && now.every((x, i) => x === of[i]); of = now; steps.push({ kind: "assign", centres, of, cost: cost(), same: !!same }); if (same) break; centres = centres.map((c, i) => { const mine = pts.filter((_, j) => of[j] === i); return mine.length ? [sum(mine.map((p) => p[0])) / mine.length, sum(mine.map((p) => p[1])) / mine.length] : c; }); steps.push({ kind: "move", centres, of, cost: cost() }); }
  return steps;
}
export const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
// ---------- measures ----------
/** scores: [score, isPositive][]; a case is called positive from the threshold on. */
export function confusion(scores, at) { const m = { tp: 0, fp: 0, fn: 0, tn: 0 }; for (const [s, y] of scores) m[s >= at ? (y ? "tp" : "fp") : y ? "fn" : "tn"]++; return measures(m); }
export const measures = (m) => ({ ...m, accuracy: (m.tp + m.tn) / (m.tp + m.fp + m.fn + m.tn), precision: m.tp / (m.tp + m.fp), recall: m.tp / (m.tp + m.fn), specificity: m.tn / (m.tn + m.fp), f1: (2 * m.tp) / (2 * m.tp + m.fp + m.fn) });
export function roc(scores) { const at = [Infinity, ...[...new Set(scores.map(([s]) => s))].sort((a, b) => b - a)], pts = at.map((t) => { const c = confusion(scores, t); return [1 - c.specificity, c.recall, t]; }); let area = 0; for (let i = 1; i < pts.length; i++) area += ((pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1])) / 2; return { pts, area }; }
/** Least squares with a polynomial of the given degree on x in [−1, 1]: coefficients. */
export function polyfit(pts, degree) { const n = degree + 1, A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => sum(pts.map(([x]) => x ** (i + j))) + (i === j ? 1e-9 : 0)), sum(pts.map(([x, y]) => y * x ** i))]); for (let c = 0; c < n; c++) { let r = c; for (let k = c; k < n; k++) if (Math.abs(A[k][c]) > Math.abs(A[r][c])) r = k; [A[c], A[r]] = [A[r], A[c]]; for (let k = 0; k < n; k++) if (k !== c) { const f = A[k][c] / A[c][c]; for (let j = c; j <= n; j++) A[k][j] -= f * A[c][j]; } } return A.map((row, i) => row[n] / row[i]); }
export const poly = (c, x) => c.reduceRight((s, a) => s * x + a, 0);
export const rms = (c, pts) => Math.sqrt(sum(pts.map(([x, y]) => (poly(c, x) - y) ** 2)) / pts.length);
