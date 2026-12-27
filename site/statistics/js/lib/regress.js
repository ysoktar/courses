// Straight lines and curves through points, and how well they fit.
import * as D from "../../../shared/js/stats/dist.js";
import { mean, total } from "./describe.js";

/** The least squares line and everything computed from it. */
export function fit(x, y) {
  const n = x.length, mx = mean(x), my = mean(y), sxx = total(x.map((v) => (v - mx) ** 2)), syy = total(y.map((v) => (v - my) ** 2)), sxy = total(x.map((v, i) => (v - mx) * (y[i] - my)));
  const b1 = sxy / sxx, b0 = my - b1 * mx, hat = x.map((v) => b0 + b1 * v), res = y.map((v, i) => v - hat[i]), sse = total(res.map((e) => e * e)), s2 = sse / (n - 2), d = D.student(Math.max(1, n - 2));
  return { n, mx, my, sxx, syy, sxy, b0, b1, hat, res, sse, sst: syy, ssr: syy - sse, r2: 1 - sse / syy, r: sxy / Math.sqrt(sxx * syy), s2, s: Math.sqrt(s2), se1: Math.sqrt(s2 / sxx), se0: Math.sqrt(s2 * (1 / n + mx ** 2 / sxx)), d, at: (v) => b0 + b1 * v,
    /** half-widths at x = v: of the band for the mean, and for one new observation */
    band: (v, level = 0.95) => { const c = D.quantile(d, 1 - (1 - level) / 2), h = 1 / n + (v - mx) ** 2 / sxx; return { c, mean: c * Math.sqrt(s2 * h), one: c * Math.sqrt(s2 * (1 + h)) }; } };
}
/** H0: the slope (or r) is zero */
export function slopeTest(f, b = 0) { const t = (f.b1 - b) / f.se1; return { t, df: f.n - 2, p: 2 * (1 - f.d.cdf(Math.abs(t))) }; }
export const corr = (x, y) => fit(x, y).r;
/** Ranks 1 … n; equal values share the mean of their ranks. */
export const ranks = (x) => x.map((v) => { const less = x.filter((u) => u < v).length, same = x.filter((u) => u === v).length; return less + (same + 1) / 2; });
export const spearman = (x, y) => corr(ranks(x), ranks(y));
/** Solve a small linear system (Gauss with pivoting). */
export function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) { const p = M.slice(i).reduce((k, r, j) => (Math.abs(r[i]) > Math.abs(M[k][i]) ? i + j : k), i); [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } }
  const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) x[i] = (M[i][n] - total(x.map((v, k) => (k > i ? v * M[i][k] : 0)))) / M[i][i]; return x;
}
const judge = (f, x, y) => { const m = mean(y), sse = total(y.map((v, i) => (v - f(x[i])) ** 2)); return { sse, r2: 1 - sse / total(y.map((v) => (v - m) ** 2)) }; };
const straight = (u, v, back) => (x, y) => { const g = fit(x.map(u), y.map(v)), m = back(g); return { ...m, line: g, ...judge(m.f, x, y) }; };
const id = (v) => v, { log, exp } = Math;
/** Models that become a line after a change of variable (and the quadratic). ok: can this model take the data? r2 is judged on the original scale. */
export const CURVES = {
  linear: { form: "ŷ = a + b·x", ok: () => true, of: straight(id, id, (g) => ({ a: g.b0, b: g.b1, f: (x) => g.b0 + g.b1 * x })) },
  exponential: { form: "ŷ = a·e^(b·x)", axes: ["x", "ln y"], ok: (x, y) => y.every((v) => v > 0), of: straight(id, log, (g) => ({ a: exp(g.b0), b: g.b1, f: (x) => exp(g.b0 + g.b1 * x) })) },
  power: { form: "ŷ = a·x^b", axes: ["ln x", "ln y"], ok: (x, y) => [...x, ...y].every((v) => v > 0), of: straight(log, log, (g) => ({ a: exp(g.b0), b: g.b1, f: (x) => exp(g.b0) * x ** g.b1 })) },
  logarithmic: { form: "ŷ = a + b·ln x", axes: ["ln x", "y"], ok: (x) => x.every((v) => v > 0), of: straight(log, id, (g) => ({ a: g.b0, b: g.b1, f: (x) => g.b0 + g.b1 * log(x) })) },
  quadratic: { form: "ŷ = a + b·x + c·x²", ok: (x) => new Set(x).size > 2, of: (x, y) => { const S = (k) => total(x.map((v) => v ** k)), T = (k) => total(x.map((v, i) => v ** k * y[i])), [a, b, c] = solve([[S(0), S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]], [T(0), T(1), T(2)]), f = (v) => a + b * v + c * v * v; return { a, b, c, f, ...judge(f, x, y) }; } },
};
