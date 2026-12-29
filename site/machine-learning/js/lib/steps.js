// The algorithms the tools walk through step by step. No DOM here: the tests check them against the worked examples of the pages.
import { dot, mean, rng, sigmoid, solve, sum } from "./ml.js";

// ---------- concept learning: conjunctions over a few attributes; "?" accepts every value, null is the hypothesis that accepts nothing ----------
export const covers = (h, x) => h !== null && h.every((v, i) => v === "?" || v === x[i]);
/** Does g accept everything that s accepts? */
export const asGeneral = (g, s) => s === null || (g !== null && g.every((v, i) => v === "?" || v === s[i]));
export const allHypotheses = (values) => [null, ...values.reduce((list, vs) => list.flatMap((h) => ["?", ...vs].map((v) => [...h, v])), [[]])];
/** Every hypothesis that agrees with the examples [{ x, y }], and its two borders. */
export function versionSpace(values, examples) {
  const all = allHypotheses(values).filter((h) => examples.every((e) => covers(h, e.x) === e.y));
  return { all, S: all.filter((h) => all.every((q) => q === h || !asGeneral(h, q))), G: all.filter((h) => all.every((q) => q === h || !asGeneral(q, h))) };
}

// ---------- curves ----------
/** Least-squares polynomial of degree d for points in [−1, 1], in the Chebyshev basis: x ↦ value */
export function polyfit(pts, d) {
  const basis = (x) => { const b = [1, x]; for (let k = 2; k <= d; k++) b.push(2 * x * b[k - 1] - b[k - 2]); return b.slice(0, d + 1); }, B = pts.map(([x]) => basis(x));
  const c = solve(Array.from({ length: d + 1 }, (_, i) => Array.from({ length: d + 1 }, (_q, j) => sum(B.map((b) => b[i] * b[j])) + (i === j ? 1e-9 : 0))), Array.from({ length: d + 1 }, (_, i) => sum(B.map((b, k) => b[i] * pts[k][1]))));
  return (x) => dot(c, basis(x));
}
export const rmse = (f, pts) => Math.sqrt(mean(pts.map(([x, y]) => (f(x) - y) ** 2)));
/** A regression tree on one number: { value } or { at, left, right }. The cut with the smallest sum of squares wins. */
export function regressionTree(pts, depth, minLeaf = 1) {
  const value = mean(pts.map((p) => p[1])), leaf = { value, n: pts.length }, s = [...pts].sort((a, b) => a[0] - b[0]), sq = (q) => { const m = mean(q.map((p) => p[1])); return sum(q.map((p) => (p[1] - m) ** 2)); };
  let best = null;
  if (depth > 0) for (let i = minLeaf; i <= s.length - minLeaf; i++) if (s[i - 1][0] < s[i][0]) { const cost = sq(s.slice(0, i)) + sq(s.slice(i)); if (!best || cost < best.cost - 1e-12) best = { cost, i }; }
  if (!best || best.cost > sq(s) - 1e-12) return leaf;
  return { ...leaf, at: (s[best.i - 1][0] + s[best.i][0]) / 2, left: regressionTree(s.slice(0, best.i), depth - 1, minLeaf), right: regressionTree(s.slice(best.i), depth - 1, minLeaf) };
}
export const treeValue = (tree, x) => (tree.left ? treeValue(x <= tree.at ? tree.left : tree.right, x) : tree.value);
export const leaves = (tree) => (tree.left ? leaves(tree.left) + leaves(tree.right) : 1);
export const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

// ---------- networks ----------
/** One step for a 2–2–1 sigmoid network and the loss ½(o − y)². net: { h: [[w₁, w₂, b], [w₁, w₂, b]], o: [w₁, w₂, b] } */
export function backprop(net, x, y, eta) {
  const h = net.h.map(([a, b, c]) => sigmoid(a * x[0] + b * x[1] + c)), o = sigmoid(net.o[0] * h[0] + net.o[1] * h[1] + net.o[2]);
  const dO = (o - y) * o * (1 - o), dH = h.map((v, i) => v * (1 - v) * net.o[i] * dO), move = (w, d, into) => w.map((v, i) => v - eta * d * [...into, 1][i]);
  return { h, o, loss: (o - y) ** 2 / 2, dO, dH, next: { h: net.h.map((w, i) => move(w, dH[i], x)), o: move(net.o, dO, h) } };
}
/** A 2–H–1 network with tanh units, trained on [[x₁, x₂, 0 or 1]] in mini-batches on the cross-entropy; the losses after every epoch. */
export function trainNet(train, valid, { hidden = 12, epochs = 200, eta = 0.5, seed = 1, batch = train.length, spread = 1 } = {}) {
  const r = rng(seed), W = Array.from({ length: hidden }, () => [gauss(r) * spread, gauss(r) * spread, gauss(r) * spread]), v = Array.from({ length: hidden + 1 }, () => 0.3 * gauss(r));
  const run = ([a, b]) => { const h = W.map((w) => Math.tanh(w[0] * a + w[1] * b + w[2])); return { h, p: sigmoid(sum(h.map((q, i) => q * v[i])) + v[hidden]) }; };
  const loss = (set) => mean(set.map((q) => { const p = Math.min(1 - 1e-9, Math.max(1e-9, run(q).p)); return -(q[2] ? Math.log(p) : Math.log(1 - p)); })), out = [];
  for (let e = 0; e < epochs; e++) {
    const order = batch < train.length ? train.map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) : train;
    for (let at = 0; at < order.length; at += batch) {
    const part = order.slice(at, at + batch), gW = W.map(() => [0, 0, 0]), gv = v.map(() => 0);
    for (const q of part) { const { h, p } = run(q), d = (p - q[2]) / part.length; h.forEach((hi, i) => { const di = d * v[i] * (1 - hi * hi); gv[i] += d * hi; gW[i][0] += di * q[0]; gW[i][1] += di * q[1]; gW[i][2] += di; }); gv[hidden] += d; }
    W.forEach((w, i) => w.forEach((_, k) => { w[k] -= eta * gW[i][k]; })); v.forEach((_, i) => { v[i] -= eta * gv[i]; });
    }
    out.push([loss(train), loss(valid)]);
  }
  return out;
}
/** Early stopping on a list of validation losses: the best epoch so far and the epoch at which patience runs out (0-based). */
export function earlyStop(losses, patience) {
  let best = 0;
  for (let e = 0; e < losses.length; e++) { if (losses[e] < losses[best]) best = e; else if (e - best >= patience) return { best, stop: e }; }
  return { best, stop: losses.length - 1 };
}
export const lstmStep = ({ c, f, i, g, o }) => { const next = f * c + i * g; return { c: next, h: o * Math.tanh(next) }; };

// ---------- logic → neurons (step units: 1 when the sum exceeds T) ----------
/** AND: T = p − ½, OR: T = ½ − q, with p plain and q negated inputs. literals: [{ i, neg }] */
export const gate = (kind, literals) => ({ kind, w: literals.map((l) => ({ i: l.i, w: l.neg ? -1 : 1 })), T: kind === "and" ? literals.filter((l) => !l.neg).length - 0.5 : 0.5 - literals.filter((l) => l.neg).length });
export const fires = (unit, x) => (sum(unit.w.map(({ i, w }) => w * x[i])) > unit.T ? 1 : 0);
/**
 * Two-level formulas over x1 … x6: (x1 & !x2) | x3 or (x1 | x2) & !x3. Returns { inner, outer, terms, n } or { error: "empty" | "sign" | "level" | "mixed" | "twice" }.
 */
export function readFormula(text) {
  const src = text.toLocaleLowerCase("tr").replace(/değil|\bnot\b|[¬!~]/g, " ! ").replace(/\bveya\b|\bor\b|∨|\|+|\+/g, " | ").replace(/\bve\b|\band\b|∧|&+|·|\*/g, " & ").replace(/x\s*[₁-₆]/g, (m) => `x${m.at(-1).charCodeAt(0) - 0x2080}`);
  const tokens = src.match(/x[1-6]|[!&|()]|\S/g) ?? [];
  if (!tokens.length) return { error: "empty" };
  if (tokens.some((k) => !/^(x[1-6]|[!&|()])$/.test(k))) return { error: "sign" };
  let at = 0;
  const list = (deep) => { // items joined by one kind of sign
    const items = [], signs = new Set();
    for (;;) {
      let neg = false; while (tokens[at] === "!") { neg = !neg; at++; }
      const k = tokens[at++];
      if (k === "(") { if (neg || deep) throw new Error("level"); const inner = list(true); if (tokens[at++] !== ")") throw new Error("sign"); items.push(inner.items.length === 1 ? inner.items[0] : inner); } else if (/^x/.test(k ?? "")) items.push({ i: Number(k[1]) - 1, neg }); else throw new Error("sign");
      if (tokens[at] !== "&" && tokens[at] !== "|") break;
      signs.add(tokens[at++]);
    }
    return { items, signs };
  };
  try {
    let top = list(false); if (at !== tokens.length) return { error: "sign" };
    if (top.signs.size > 1) { // without brackets AND binds first
      if (top.items.some((x) => x.items)) return { error: "mixed" };
      const signs = tokens.filter((k) => k === "&" || k === "|"), groups = [[top.items[0]]]; signs.forEach((g, i) => (g === "&" ? groups.at(-1).push(top.items[i + 1]) : groups.push([top.items[i + 1]])));
      top = { signs: new Set("|"), items: groups.map((g) => (g.length === 1 ? g[0] : { items: g, signs: new Set("&") })) };
    }
    if (top.items.length === 1 && top.items[0].items) top = top.items[0];
    if (top.items.some((x) => x.items && x.signs.size > 1)) return { error: "mixed" };
    const kind = (s) => (s.has("|") ? "or" : "and"), outer = kind(top.signs), nested = top.items.some((x) => x.items), inner = nested ? (outer === "or" ? "and" : "or") : outer;
    if (nested && top.items.some((x) => x.items && kind(x.signs) !== inner)) return { error: "level" };
    const terms = nested ? top.items.map((x) => x.items ?? [x]) : [top.items];
    if (terms.some((term) => new Set(term.map((l) => l.i)).size < term.length)) return { error: "twice" };
    return { inner, outer: nested ? outer : null, terms, n: Math.max(...terms.flat().map((l) => l.i)) + 1 };
  } catch (e) { return { error: e.message }; }
}
export const holds = (f, x) => { const lit = (l) => (l.neg ? !x[l.i] : Boolean(x[l.i])), every = (kind, list) => (kind === "and" ? list.every(Boolean) : list.some(Boolean)); const inner = f.terms.map((term) => every(f.inner, term.map(lit))); return f.outer ? every(f.outer, inner) : inner[0]; };

// ---------- words ----------
/** Training examples from a sentence: CBOW takes the neighbours to the word, skip-gram the word to each neighbour. */
export function windows(words, size, mode) {
  return words.flatMap((w, i) => { const near = words.filter((_, j) => j !== i && Math.abs(j - i) <= size); return mode === "cbow" ? (near.length ? [[near, w]] : []) : near.map((n) => [[w], n]); });
}
export function attend(hs, s) {
  const scores = hs.map((v) => dot(v, s)), top = Math.max(...scores), e = scores.map((v) => Math.exp(v - top)), w = e.map((v) => v / sum(e));
  return { scores, weights: w, context: hs[0].map((_, k) => sum(hs.map((v, i) => w[i] * v[k]))) };
}

// ---------- clusters ----------
export const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const nearest = (p, centres) => centres.reduce((best, c, i) => (far(p, c) < far(p, centres[best]) - 1e-12 ? i : best), 0);
/** Steps of K-means: { kind: "start" | "assign" | "move", of, centres, sse } */
export function kmeans(pts, start) {
  let centres = start.map((c) => [...c]), of = null;
  const steps = [{ kind: "start", of: null, centres, sse: NaN }], sse = () => sum(pts.map((p, i) => far(p, centres[of[i]]) ** 2));
  for (let k = 0; k < 100; k++) {
    const next = pts.map((p) => nearest(p, centres)), same = of && next.every((c, i) => c === of[i]);
    of = next; steps.push({ kind: "assign", of, centres, sse: sse(), done: same });
    if (same) break;
    centres = centres.map((c, j) => { const mine = pts.filter((_, i) => of[i] === j); return mine.length ? c.map((_, d) => mean(mine.map((p) => p[d]))) : c; });
    steps.push({ kind: "move", of, centres, sse: sse() });
  }
  return steps;
}
/** The best of many starts. */
export function bestClusters(pts, k, tries = 40) {
  const r = rng(7); let best = null;
  for (let q = 0; q < tries; q++) { const pick = new Set(); while (pick.size < k) pick.add(r.int(0, pts.length - 1)); const end = kmeans(pts, [...pick].map((i) => pts[i])).at(-1); if (!best || end.sse < best.sse - 1e-12) best = end; }
  return best;
}
export function silhouettes(pts, of) {
  const names = [...new Set(of)];
  return pts.map((p, i) => { const to = (c) => { const d = pts.filter((_, j) => j !== i && of[j] === c).map((q) => far(p, q)); return d.length ? mean(d) : NaN; }, a = to(of[i]); if (Number.isNaN(a) || names.length < 2) return 0; const b = Math.min(...names.filter((c) => c !== of[i]).map(to)); return (b - a) / Math.max(a, b); });
}
const LINK = { single: (d) => Math.min(...d), complete: (d) => Math.max(...d), average: (d) => mean(d) };
/** Agglomerative clustering from a distance matrix: the clusters before each merge, their table of distances and the pair that is merged. */
export function agglomerate(D, link) {
  let groups = D.map((_, i) => [i]); const steps = [];
  const between = (a, b) => LINK[link](a.flatMap((i) => b.map((j) => D[i][j])));
  while (groups.length > 1) {
    const table = groups.map((a) => groups.map((b) => (a === b ? 0 : between(a, b)))); let best = null;
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) if (!best || table[i][j] < best.d - 1e-12) best = { i, j, d: table[i][j] };
    steps.push({ groups, table, a: groups[best.i], b: groups[best.j], d: best.d });
    groups = groups.map((g, k) => (k === best.i ? [...g, ...groups[best.j]] : g)).filter((_, k) => k !== best.j);
  }
  return steps;
}

// ---------- learning from rewards ----------
const MOVES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left
/** map: rows of ".", "#" (wall), "S" (start) and letters of `ends` { letter: reward } */
export function world(map, ends, step = -1) {
  const at = (x, y) => map[y]?.[x], cells = map.flatMap((row, y) => [...row].map((c, x) => ({ x, y, c }))).filter((q) => q.c !== "#"), id = (x, y) => y * map[0].length + x;
  return {
    map, ends, cells, id, start: cells.find((q) => q.c === "S"), step,
    go: ({ x, y }, a) => { const [dx, dy] = MOVES[a], u = x + dx, v = y + dy, c = at(u, v), s = c === undefined || c === "#" ? { x, y } : { x: u, y: v }, end = ends[at(s.x, s.y)]; return { ...s, r: end ?? step, over: end !== undefined }; },
  };
}
export const blank = (W) => Object.fromEntries(W.cells.map((q) => [W.id(q.x, q.y), [0, 0, 0, 0]]));
/** One step of Q-learning with ε-greedy play; Q is changed in place. */
export function qStep(W, Q, s, { alpha, gamma, eps, next = Math.random }) {
  const q = Q[W.id(s.x, s.y)], top = Math.max(...q), good = [0, 1, 2, 3].filter((a) => q[a] === top), random = next() < eps, a = random ? Math.floor(next() * 4) : good[Math.floor(next() * good.length)];
  const n = W.go(s, a), future = n.over ? 0 : Math.max(...Q[W.id(n.x, n.y)]), sample = n.r + gamma * future, old = q[a];
  q[a] = old + alpha * (sample - old);
  return { a, random, r: n.r, sample, old, now: q[a], future, to: { x: n.x, y: n.y }, over: n.over };
}
/** The true Q values, by sweeping until nothing moves. */
export function solveWorld(W, gamma) {
  const Q = blank(W);
  for (let k = 0; k < 500; k++) for (const s of W.cells) if (!(s.c in W.ends)) for (const a of [0, 1, 2, 3]) { const n = W.go(s, a); Q[W.id(s.x, s.y)][a] = n.r + (n.over ? 0 : gamma * Math.max(...Q[W.id(n.x, n.y)])); }
  return Q;
}
/** Total regret after each pull of a few arms with chances p. rule: { eps } or { k } (the exploration function u + k/n) */
export function pulls(p, rule, n, seed) {
  const r = rng(seed), N = p.map(() => 0), U = p.map(() => 0), best = Math.max(...p), out = [0];
  for (let i = 0; i < n; i++) {
    const score = p.map((_, a) => (rule.k ? (N[a] ? U[a] + rule.k / N[a] : Infinity) : U[a])), top = Math.max(...score), good = score.map((_, a) => a).filter((a) => score[a] === top);
    const a = rule.eps && r() < rule.eps ? r.int(0, p.length - 1) : r.pick(good); N[a]++; U[a] += ((r() < p[a] ? 1 : 0) - U[a]) / N[a]; out.push(out.at(-1) + best - p[a]);
  }
  return { regret: out, N, U };
}

// ---------- margins ----------
/** The dual of the soft-margin machine, two multipliers at a time (the pair that breaks the conditions most). y in {−1, 1}. */
export function trainSVM(X, y, kernel, C, { rounds = 20000, tol = 1e-5 } = {}) {
  const n = X.length, K = X.map((a) => X.map((b) => kernel(a, b))), a = Array(n).fill(0), g = Array(n).fill(-1);
  let hi = 0, lo = 0;
  for (let k = 0; k < rounds; k++) {
    let i = -1, j = -1; hi = -Infinity; lo = Infinity;
    for (let q = 0; q < n; q++) { const v = -y[q] * g[q]; if ((y[q] > 0 ? a[q] < C - 1e-12 : a[q] > 1e-12) && v > hi) { hi = v; i = q; } if ((y[q] > 0 ? a[q] > 1e-12 : a[q] < C - 1e-12) && v < lo) { lo = v; j = q; } }
    if (i < 0 || j < 0 || hi - lo < tol) break;
    let step = (hi - lo) / Math.max(K[i][i] + K[j][j] - 2 * K[i][j], 1e-12);
    step = Math.min(step, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j]);
    a[i] += y[i] * step; a[j] -= y[j] * step;
    for (let q = 0; q < n; q++) g[q] += y[q] * step * (K[q][i] - K[q][j]);
  }
  const b = (hi + lo) / 2;
  return { alpha: a, b, f: (x) => sum(X.map((s, i) => (a[i] > 1e-9 ? a[i] * y[i] * kernel(s, x) : 0))) + b };
}
/** Weights of an RBF network by least squares: φ₀ = 1, φₖ = exp(−‖x − cₖ‖² / 2σ²); a very small ridge keeps the system solvable. */
export function rbfFit(X, y, centres, sigma) {
  const phi = (x) => [1, ...centres.map((c) => Math.exp(-(far(x, c) ** 2) / (2 * sigma ** 2)))], P = X.map(phi), m = centres.length + 1;
  const w = solve(Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_q, j) => sum(P.map((p) => p[i] * p[j])) + (i === j ? 1e-7 : 0))), Array.from({ length: m }, (_, i) => sum(P.map((p, k) => p[i] * y[k]))));
  return { w, phi, f: (x) => dot(w, phi(x)) };
}
