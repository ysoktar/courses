// Confidence intervals and tests. A procedure turns what was measured into an estimate, its standard error and a reference distribution.
import * as D from "../../../shared/js/stats/dist.js";
const Z = D.normal(0, 1), sq = Math.sqrt;

/** For the mean-like procedures: { est, se, d } for an interval; null0(value) → { se, d } for a test (only proportions differ). */
export const PROCEDURES = {
  meanZ: { inputs: ["xbar", "sigma", "n"], of: (v) => ({ est: v.xbar, se: v.sigma / sq(v.n), d: Z }) },
  meanT: { inputs: ["xbar", "s", "n"], of: (v) => ({ est: v.xbar, se: v.s / sq(v.n), d: D.student(v.n - 1), df: v.n - 1 }) },
  prop: { inputs: ["x", "n"], of: (v) => ({ est: v.x / v.n, se: sq(((v.x / v.n) * (1 - v.x / v.n)) / v.n), d: Z }), under: (v, p0) => ({ se: sq((p0 * (1 - p0)) / v.n) }) },
  propTwo: { inputs: ["x1", "n1", "x2", "n2"], of: (v) => { const a = v.x1 / v.n1, b = v.x2 / v.n2; return { est: a - b, se: sq((a * (1 - a)) / v.n1 + (b * (1 - b)) / v.n2), d: Z }; }, under: (v) => { const p = (v.x1 + v.x2) / (v.n1 + v.n2); return { se: sq(p * (1 - p) * (1 / v.n1 + 1 / v.n2)), p }; } },
  diffZ: { inputs: ["xbar1", "sigma1", "n1", "xbar2", "sigma2", "n2"], of: (v) => ({ est: v.xbar1 - v.xbar2, se: sq(v.sigma1 ** 2 / v.n1 + v.sigma2 ** 2 / v.n2), d: Z }) },
  diffPooled: { inputs: ["xbar1", "s1", "n1", "xbar2", "s2", "n2"], of: (v) => { const df = v.n1 + v.n2 - 2, sp2 = ((v.n1 - 1) * v.s1 ** 2 + (v.n2 - 1) * v.s2 ** 2) / df; return { est: v.xbar1 - v.xbar2, se: sq(sp2 * (1 / v.n1 + 1 / v.n2)), d: D.student(df), df, sp2 }; } },
  diffWelch: { inputs: ["xbar1", "s1", "n1", "xbar2", "s2", "n2"], of: (v) => { const a = v.s1 ** 2 / v.n1, b = v.s2 ** 2 / v.n2, df = (a + b) ** 2 / (a ** 2 / (v.n1 - 1) + b ** 2 / (v.n2 - 1)); return { est: v.xbar1 - v.xbar2, se: sq(a + b), d: D.student(df), df }; } },
  paired: { inputs: ["dbar", "sd", "n"], of: (v) => ({ est: v.dbar, se: v.sd / sq(v.n), d: D.student(v.n - 1), df: v.n - 1 }) },
  variance: { inputs: ["s", "n"], ratio: true, of: (v) => ({ est: v.s ** 2, d: D.chi2(v.n - 1), df: v.n - 1 }), stat: (v, v0) => ((v.n - 1) * v.s ** 2) / v0 },
  varRatio: { inputs: ["s1", "n1", "s2", "n2"], ratio: true, of: (v) => ({ est: v.s1 ** 2 / v.s2 ** 2, d: D.fisher(v.n1 - 1, v.n2 - 1), df: [v.n1 - 1, v.n2 - 1] }), stat: (v, r0) => v.s1 ** 2 / v.s2 ** 2 / r0 },
};
/** The two-sided interval at confidence `level`. For variances: the two table values divide. */
export function interval(kind, v, level = 0.95) {
  const p = PROCEDURES[kind], o = p.of(v), a = 1 - level;
  if (!p.ratio) { const c = D.quantile(o.d, 1 - a / 2), e = c * o.se; return { ...o, crit: c, e, lo: o.est - e, hi: o.est + e }; }
  const big = D.quantile(o.d, 1 - a / 2), small = D.quantile(o.d, a / 2), top = kind === "variance" ? (v.n - 1) * o.est : o.est;
  return { ...o, big, small, lo: top / big, hi: top / small };
}
/** H0: parameter = null0. side: "two", "less" or "more". */
export function test(kind, v, { null0 = 0, side = "two", alpha = 0.05 } = {}) {
  const p = PROCEDURES[kind], o = { ...p.of(v), ...p.under?.(v, null0) }, stat = p.ratio ? p.stat(v, null0) : (o.est - null0) / o.se, low = o.d.cdf(stat), up = 1 - low, q = (x) => D.quantile(o.d, x);
  const P = side === "two" ? Math.min(1, 2 * Math.min(low, up)) : side === "less" ? low : up;
  const crit = side === "two" ? [q(alpha / 2), q(1 - alpha / 2)] : side === "less" ? [q(alpha), Infinity] : [-Infinity, q(1 - alpha)];
  return { ...o, stat, p: P, crit, reject: stat < crit[0] || stat > crit[1] };
}
/** How many to ask: for a mean with known σ, for a proportion (p = 1/2 when nothing is known). */
export const sizeMean = (sigma, e, level = 0.95) => Math.ceil(((D.quantile(Z, 1 - (1 - level) / 2) * sigma) / e) ** 2 - 1e-9);
export const sizeProp = (e, level = 0.95, p = 0.5) => Math.ceil((D.quantile(Z, 1 - (1 - level) / 2) / e) ** 2 * p * (1 - p) - 1e-9);
/** The z test of a mean: the probability to reject when the true mean is mu0 + delta */
export function power({ delta, sigma, n, alpha, side }) { const k = (delta * sq(n)) / sigma, c = D.quantile(Z, 1 - (side === "two" ? alpha / 2 : alpha)); return side === "more" ? 1 - Z.cdf(c - k) : side === "less" ? Z.cdf(-c - k) : 1 - Z.cdf(c - k) + Z.cdf(-c - k); }
