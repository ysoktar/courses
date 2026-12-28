// Bounds on tails, sums of many draws, and the distributions of what a sample tells.
import * as D from "../../../shared/js/stats/dist.js";
/** The bounds on P(X ≥ a): each null where it says nothing. mgf: ln E[e^(sX)] */
export function bounds(d, a, lnM, sMax = Infinity) {
  const out = { exact: d.discrete ? 1 - d.cdf(Math.ceil(a - 1e-9) - 1) : 1 - d.cdf(a) };
  out.markov = d.lo >= 0 && a > 0 ? Math.min(1, d.mean / a) : null;
  out.chebyshev = a > d.mean ? Math.min(1, d.var / (a - d.mean) ** 2) : null;
  if (lnM && a > d.mean) { let lo = 0, hi = Math.min(sMax * 0.999999, 60); const g = (s) => lnM(s) - s * a; for (let i = 0; i < 200; i++) { const x = lo + (hi - lo) / 3, y = hi - (hi - lo) / 3; if (g(x) < g(y)) hi = y; else lo = x; } out.chernoff = Math.min(1, Math.exp(g((lo + hi) / 2))); } else out.chernoff = null;
  return out;
}
export const BOUNDED = {
  binomial: { name: ["Bin(100, 1/2)", "Bin(100, 1/2)"], d: D.binomial(100, 0.5), lnM: (s) => 100 * Math.log(0.5 + 0.5 * Math.exp(s)), hoeffding: (a) => (a > 50 ? Math.exp((-2 * (a - 50) ** 2) / 100) : null), range: [40, 90, 1, 60] },
  exponential: { name: ["Exp(1)", "Exp(1)"], d: D.exponential(1), lnM: (s) => -Math.log(1 - s), sMax: 1, range: [0.5, 10, 0.1, 4] },
  poisson: { name: ["Poi(5)", "Poi(5)"], d: D.poisson(5), lnM: (s) => 5 * (Math.exp(s) - 1), range: [3, 25, 1, 12] },
  uniform: { name: ["U(0, 4)", "U(0, 4)"], d: D.uniform(0, 4), lnM: (s) => (s < 1e-9 ? 2 * s : 4 * s > 300 ? 4 * s - Math.log(4 * s) : Math.log(Math.expm1(4 * s) / (4 * s))), range: [1, 4, 0.1, 3] },
};
/** The PMF of the sum of n independent draws from a PMF given as an array from 0 on. */
export function sumOf(p, n) { let out = [1], q = p; const mul = (a, b) => { const r = new Float64Array(a.length + b.length - 1); for (let i = 0; i < a.length; i++) if (a[i]) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; return r; }; for (let m = n; m; m >>= 1) { if (m & 1) out = mul(out, q); if (m > 1) q = mul(q, q); } return out; }
export const BASES = {
  die: { name: ["zar", "a die"], p: [0, 1, 1, 1, 1, 1, 1].map((x) => x / 6) }, coin: { name: ["Bern(1/2)", "Bern(1/2)"], p: [0.5, 0.5] }, rare: { name: ["Bern(0,1)", "Bern(0.1)"], p: [0.9, 0.1] },
  skew: { name: ["çarpık", "skewed"], p: [0.5, 0.25, 0.125, 0.0625, 0.03125, 0.03125] }, ends: { name: ["uçlarda", "at the ends"], p: [0.45, 0.05, 0, 0.05, 0.45] },
};
export function momentsOf(p) { const m = p.reduce((s, q, i) => s + i * q, 0); return { mean: m, var: p.reduce((s, q, i) => s + (i - m) ** 2 * q, 0) }; }
