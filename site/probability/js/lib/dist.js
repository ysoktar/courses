// The distributions of the course. Each is { discrete, lo, hi, p, cdf, mean, var, view: [from, to], draw(random) }; p is the PMF or the PDF.
import { betaI, choose, factorial, gammaP, integral, lgamma, Phi, solve } from "./num.js";

const sum = (f, a, b) => { let s = 0; for (let k = a; k <= b; k++) s += f(k); return s; };
/** A discrete distribution on the whole numbers lo … hi (hi may be ∞; then top is where the tail is negligible). */
function whole(lo, hi, p, mean, v, view, draw) {
  const pmf = (k) => (Number.isInteger(k) && k >= lo && k <= hi ? p(k) : 0);
  return { discrete: true, lo, hi, p: pmf, cdf: (x) => (x < lo ? 0 : x >= hi ? 1 : Math.min(1, sum(p, lo, Math.floor(x + 1e-9)))), mean, var: v, view, draw: draw ?? ((r) => { let u = r(), k = lo; while (k < view[1] * 4 + 40 && (u -= p(k)) > 0) k++; return Math.min(k, hi); }) };
}
export const spread = (d) => Math.sqrt(d.var);
const span = (m, v, lo, hi) => [Math.max(lo, Math.floor(m - 4.2 * Math.sqrt(v) - 1)), Math.min(hi, Math.ceil(m + 4.6 * Math.sqrt(v) + 1))];

export const bernoulli = (p) => whole(0, 1, (k) => (k ? p : 1 - p), p, p * (1 - p), [0, 1]);
export const binomial = (n, p) => whole(0, n, (k) => (p === 0 ? +(k === 0) : p === 1 ? +(k === n) : n < 200 ? choose(n, k) * p ** k * (1 - p) ** (n - k) : Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p))), n * p, n * p * (1 - p), n <= 25 ? [0, n] : span(n * p, n * p * (1 - p), 0, n));
/** The number of the trial with the first success: 1, 2, … */
export const geometric = (p) => whole(1, Infinity, (k) => (1 - p) ** (k - 1) * p, 1 / p, (1 - p) / p ** 2, [1, Math.max(6, Math.ceil(1 + 4.5 / p))]);
/** The number of the trial with the r-th success: r, r + 1, … */
export const pascal = (r, p) => whole(r, Infinity, (k) => choose(k - 1, r - 1) * p ** r * (1 - p) ** (k - r), r / p, (r * (1 - p)) / p ** 2, span(r / p, (r * (1 - p)) / p ** 2, r, Infinity));
/** n drawn without putting back from N, K of which count. */
export const hypergeometric = (N, K, n) => whole(Math.max(0, n - N + K), Math.min(n, K), (k) => (choose(K, k) * choose(N - K, n - k)) / choose(N, n), (n * K) / N, N > 1 ? (n * K * (N - K) * (N - n)) / (N * N * (N - 1)) : 0, [0, n]);
export const poisson = (l) => whole(0, Infinity, (k) => (k < 100 ? (Math.exp(-l) * l ** k) / factorial(k) : Math.exp(-l + k * Math.log(l) - lgamma(k + 1))), l, l, span(l, l, 0, Infinity));
export const die = (a, b) => whole(a, b, () => 1 / (b - a + 1), (a + b) / 2, ((b - a + 1) ** 2 - 1) / 12, [a, b]);

const line = (lo, hi, p, cdf, mean, v, view, draw) => ({ discrete: false, lo, hi, p: (x) => (x < lo || x > hi ? 0 : p(x)), cdf: (x) => (x <= lo ? 0 : x >= hi ? 1 : cdf(x)), mean, var: v, view, draw: draw ?? ((r) => solve(cdf, r(), Math.max(lo, view[0] - 20 * (view[1] - view[0])), Math.min(hi, view[1] + 20 * (view[1] - view[0])))) });
export const uniform = (a, b) => line(a, b, () => 1 / (b - a), (x) => (x - a) / (b - a), (a + b) / 2, (b - a) ** 2 / 12, [a - (b - a) / 4, b + (b - a) / 4], (r) => a + (b - a) * r());
export const exponential = (l) => line(0, Infinity, (x) => l * Math.exp(-l * x), (x) => 1 - Math.exp(-l * x), 1 / l, 1 / l ** 2, [0, 5 / l], (r) => -Math.log(1 - r()) / l);
export const normal = (m, s) => line(-Infinity, Infinity, (x) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI)), (x) => Phi((x - m) / s), m, s * s, [m - 4 * s, m + 4 * s], (r) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
export const gamma = (a, l) => line(0, Infinity, (x) => (x === 0 ? (a === 1 ? l : a > 1 ? 0 : Infinity) : Math.exp(a * Math.log(l) + (a - 1) * Math.log(x) - l * x - lgamma(a))), (x) => gammaP(a, l * x), a / l, a / l ** 2, [0, (a + 4.5 * Math.sqrt(a) + 2) / l]);
export const chi2 = (k) => gamma(k / 2, 0.5);
export const student = (k) => { const c = Math.exp(lgamma((k + 1) / 2) - lgamma(k / 2)) / Math.sqrt(k * Math.PI); return line(-Infinity, Infinity, (x) => c * (1 + (x * x) / k) ** (-(k + 1) / 2), (x) => { const q = betaI(k / 2, 0.5, k / (k + x * x)) / 2; return x > 0 ? 1 - q : q; }, k > 1 ? 0 : NaN, k > 2 ? k / (k - 2) : Infinity, [-5, 5]); };
export const fisher = (a, b) => line(0, Infinity, (x) => (x === 0 ? (a === 2 ? 1 : a > 2 ? 0 : Infinity) : Math.exp(lgamma((a + b) / 2) - lgamma(a / 2) - lgamma(b / 2) + (a / 2) * Math.log(a / b) + (a / 2 - 1) * Math.log(x) - ((a + b) / 2) * Math.log(1 + (a * x) / b))), (x) => betaI(a / 2, b / 2, (a * x) / (a * x + b)), b > 2 ? b / (b - 2) : Infinity, NaN, [0, 5]);
/** A density given by pieces [[a, b, f], …]. */
export function pieces(list) {
  const lo = list[0][0], hi = list.at(-1)[1], at = (g) => list.reduce((s, [a, b, f]) => s + integral((x) => g(x) * f(x), a, b), 0), mean = at((x) => x);
  const cdf = (x) => list.reduce((s, [a, b, f]) => s + (x <= a ? 0 : integral(f, a, Math.min(x, b))), 0);
  return { ...line(lo, hi, (x) => { const q = list.find(([a, b]) => x >= a && x <= b); return q ? q[2](x) : 0; }, cdf, mean, at((x) => (x - mean) ** 2), [lo - (hi - lo) / 6, hi + (hi - lo) / 6], (r) => solve(cdf, r(), lo, hi)), total: at(() => 1) };
}
/** x with P(X ≤ x) = q for a continuous distribution. */
export function quantile(d, q) { let a = Number.isFinite(d.lo) ? d.lo : -1, b = Number.isFinite(d.hi) ? d.hi : 1; while (d.cdf(a) > q) a *= 2; while (d.cdf(b) < q) b = b * 2 + 1; return solve(d.cdf, q, a, b); }
/** P(a ≤ X ≤ b) */
export const between = (d, a, b) => (b < a ? 0 : d.discrete ? sum(d.p, Math.max(d.lo, Math.ceil(a)), Math.min(d.hi, Math.floor(b), Number.isFinite(b) ? Infinity : d.view[1] * 3 + 60)) : d.cdf(b) - d.cdf(a));
/** A repeatable source of random numbers. */
export function source(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
