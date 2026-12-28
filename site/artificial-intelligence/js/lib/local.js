// Local search on a curve, and genetic algorithms on bit strings and on tours.
import { seeded } from "./chance.js";

/** A landscape on 0 … 100: a few hills. Higher is better. */
export const HILLS = [[14, 7, 34], [38, 9, 62], [68, 8, 100], [90, 5, 48]];
export const height = (x, hills = HILLS) => hills.reduce((m, [c, w, h]) => m + h * Math.exp(-(((x - c) / w) ** 2)), 0) + 8 * Math.sin(x / 2.3) * 0.35;
/** Steepest ascent with steps of 1. */
export function climb(x, f = height) { const out = [x]; for (;;) { const n = [x - 1, x + 1].filter((y) => y >= 0 && y <= 100).reduce((a, b) => (f(b) > f(a) ? b : a)); if (f(n) <= f(x)) return out; x = n; out.push(x); } }
export const accept = (delta, T) => (delta >= 0 ? 1 : T <= 0 ? 0 : Math.exp(delta / T));
/** Simulated annealing: [{ x, y, T, p, moved, best }] */
export function anneal(x, { T0 = 40, cool = 0.95, steps = 120, reach = 6, seed = 1, f = height } = {}) {
  const rnd = seeded(seed), out = [{ x, tried: null, T: T0, p: 1, moved: true, best: x }]; let T = T0, best = x;
  for (let i = 0; i < steps; i++) { const y = Math.max(0, Math.min(100, x + Math.round((rnd() * 2 - 1) * reach))), p = accept(f(y) - f(x), T), moved = rnd() < p; if (moved) x = y; if (f(x) > f(best)) best = x; out.push({ x, tried: y, T, p, moved, best }); T *= cool; }
  return out;
}

// ---------- genetic algorithms ----------
/** Roulette wheel: the index whose share of the sum holds r in [0, 1). */
export function wheel(fit, r) { const s = fit.reduce((a, b) => a + b, 0); let x = r * s; for (let i = 0; i < fit.length; i++) { x -= fit[i]; if (x < 0) return i; } return fit.length - 1; }
export const cross = (a, b, at) => [a.slice(0, at).concat(b.slice(at)), b.slice(0, at).concat(a.slice(at))];
/** Order crossover for tours: the piece [i, j) of a stays, the rest comes in the order of b, starting after the piece. */
export function orderCross(a, b, i, j) { const n = a.length, child = Array(n).fill(null); for (let k = i; k < j; k++) child[k] = a[k]; const rest = Array.from({ length: n }, (_, k) => b[(j + k) % n]).filter((c) => !child.includes(c)); for (let k = 0; k < n; k++) { const at = (j + k) % n; if (child[at] === null) child[at] = rest.shift(); } return child; }
/** One generation of a population of arrays. log: how each pair was made. */
export function generation(pop, fitness, { rnd, pCross = 0.9, pMut = 0.05, gene, elite = 1 }) {
  const fit = pop.map(fitness), n = pop.length, order = [...pop.keys()].sort((a, b) => fit[b] - fit[a]), next = order.slice(0, elite).map((i) => [...pop[i]]), log = next.map((_, k) => ({ kind: "elite", from: [order[k]] }));
  while (next.length < n) {
    const i = wheel(fit, rnd()), j = wheel(fit, rnd()), at = 1 + Math.floor(rnd() * (pop[0].length - 1)), did = rnd() < pCross, kids = did ? cross(pop[i], pop[j], at) : [[...pop[i]], [...pop[j]]];
    for (const k of kids) { if (next.length >= n) break; const flips = []; const child = k.map((g, q) => { if (rnd() < pMut) { flips.push(q); return gene(g, rnd); } return g; }); next.push(child); log.push({ kind: did ? "cross" : "copy", from: [i, j], at, flips }); }
  }
  return { pop: next, log };
}
/** The queens as genes: column → row, fitness = pairs that do not attack each other. */
export function evolveQueens(n = 8, { size = 12, most = 400, pMut = 0.08, pCross = 0.9, seed = 3, attacks }) {
  const rnd = seeded(seed), top = (n * (n - 1)) / 2, fitness = (b) => (top - attacks(b)) ** 2; let pop = Array.from({ length: size }, () => Array.from({ length: n }, () => Math.floor(rnd() * n))); const hist = [];
  for (let g = 0; g <= most; g++) { const good = pop.map((b) => top - attacks(b)); hist.push({ pop, good, best: Math.max(...good), mean: good.reduce((a, b) => a + b, 0) / size }); if (hist.at(-1).best === top) break; pop = generation(pop, fitness, { rnd, pCross, pMut, gene: () => Math.floor(rnd() * n) }).pop; }
  return { hist, top };
}
