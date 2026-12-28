// Estimates, intervals and tests, as numbers.
import * as D from "../../../shared/js/stats/dist.js";
export const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
export const variance = (x) => { const m = mean(x); return x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1); };
/** Models with one parameter: ln L, its best value, and the range worth drawing. */
export const MODELS = {
  bernoulli: { name: ["Bern(θ)", "Bern(θ)"], data: [1, 0, 1, 1, 0, 1, 1, 1], ok: (x) => x === 0 || x === 1, need: ["Veriler 0 ya da 1 olmalı.", "The data must be 0 or 1."], range: () => [0.001, 0.999], ln: (x, q) => x.reduce((s, v) => s + Math.log(v ? q : 1 - q), 0), best: mean, form: ["k/n", "k/n"] },
  poisson: { name: ["Poi(θ)", "Poi(θ)"], data: [3, 5, 2, 4, 6], ok: (x) => Number.isInteger(x) && x >= 0, need: ["Veriler 0, 1, 2, … olmalı.", "The data must be 0, 1, 2, …"], range: (x) => [0.05, Math.max(2, mean(x) * 2.5)], ln: (x, q) => x.reduce((s, v) => s + Math.log(D.poisson(q).p(v)), 0), best: mean, form: ["ortalama", "the mean"] },
  exponential: { name: ["Exp(θ)", "Exp(θ)"], data: [0.8, 2.1, 1.4, 0.3, 3.2], ok: (x) => x > 0, need: ["Veriler pozitif olmalı.", "The data must be positive."], range: (x) => [0.02, 3 / mean(x)], ln: (x, q) => x.length * Math.log(q) - q * x.reduce((a, b) => a + b, 0), best: (x) => 1 / mean(x), form: ["1/ortalama", "1/mean"] },
  geometric: { name: ["Geo(θ)", "Geo(θ)"], data: [2, 5, 1, 3], ok: (x) => Number.isInteger(x) && x >= 1, need: ["Veriler 1, 2, 3, … olmalı.", "The data must be 1, 2, 3, …"], range: () => [0.005, 0.995], ln: (x, q) => x.reduce((s, v) => s + (v - 1) * Math.log(1 - q) + Math.log(q), 0), best: (x) => 1 / mean(x), form: ["1/ortalama", "1/mean"] },
  uniform: { name: ["U(0, θ)", "U(0, θ)"], data: [2.4, 0.9, 3.6, 1.7], ok: (x) => x > 0, need: ["Veriler pozitif olmalı.", "The data must be positive."], range: (x) => [0.02, Math.max(...x) * 2.5], ln: (x, q) => (q >= Math.max(...x) ? -x.length * Math.log(q) : -Infinity), best: (x) => Math.max(...x), form: ["en büyük veri", "the largest value"] },
  normal: { name: ["N(θ, 1)", "N(θ, 1)"], data: [4.1, 5.3, 4.7, 6.2], ok: () => true, need: ["", ""], range: (x) => [mean(x) - 3, mean(x) + 3], ln: (x, q) => x.reduce((s, v) => s - (v - q) ** 2 / 2 - 0.9189385332046727, 0), best: mean, form: ["ortalama", "the mean"] },
};
/** A test about a mean. side: "two", "less" or "more"; known: is σ known? */
export function meanTest({ mu0, xbar, s, n, alpha, side, known }) {
  const d = known ? D.normal(0, 1) : D.student(n - 1), stat = (xbar - mu0) / (s / Math.sqrt(n)), up = 1 - d.cdf(stat), low = d.cdf(stat);
  const p = side === "two" ? Math.min(1, 2 * Math.min(up, low)) : side === "less" ? low : up, crit = D.quantile(d, 1 - (side === "two" ? alpha / 2 : alpha));
  return { d, stat, p, crit: side === "less" ? -crit : crit, reject: p < alpha };
}
/** Two simple hypotheses about one observation; H0 is rejected where the likelihood ratio f1/f0 is large. */
export const PAIRS = {
  normal: { name: ["N(0, 1) ya da N(2, 1)", "N(0, 1) or N(2, 1)"], h0: D.normal(0, 1), h1: D.normal(2, 1), view: [-4, 6], high: true, start: 1.2, ratio: ["L(x) = e^(2x − 2): x büyüdükçe büyür", "L(x) = e^(2x − 2): it grows with x"] },
  exponential: { name: ["Exp(1) ya da Exp(1/4)", "Exp(1) or Exp(1/4)"], h0: D.exponential(1), h1: D.exponential(0.25), view: [0, 14], high: true, start: 2.5, ratio: ["L(x) = e^(3x/4)/4: x büyüdükçe büyür", "L(x) = e^(3x/4)/4: it grows with x"] },
  spread: { name: ["N(0, 1) ya da N(0, 9)", "N(0, 1) or N(0, 9)"], h0: D.normal(0, 1), h1: D.normal(0, 3), view: [-9, 9], both: true, start: 1.9, ratio: ["L(x) = e^(4x²/9)/3: |x| büyüdükçe büyür", "L(x) = e^(4x²/9)/3: it grows with |x|"] },
};
export function errors(p, c) { const keep = p.both ? [-c, c] : [-Infinity, c]; return { alpha: 1 - D.between(p.h0, ...keep), beta: D.between(p.h1, ...keep), ratio: p.h1.p(c) / p.h0.p(c), keep }; }
