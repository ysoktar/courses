import test from "node:test";
import assert from "node:assert/strict";
import * as N from "../../../site/probability/js/lib/num.js";
import * as D from "../../../site/probability/js/lib/dist.js";

const near = (a, b, e = 1e-9, m = "") => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${m} ${a} instead of ${b}`);
test("printed table values", () => {
  for (const [z, p] of [[0, 0.5], [1, 0.8413447460685429], [1.96, 0.9750021048517795], [-2.33, 0.009903075559164254], [3.5, 0.9997673709209645]]) near(N.Phi(z), p, 1e-12);
  near(N.z(0.975), 1.959963984540054);
  near(D.quantile(D.student(14), 0.95), 1.7613101357748562, 1e-8); near(D.quantile(D.student(4), 0.975), 2.7764451051977987, 1e-8);
  near(D.quantile(D.chi2(5), 0.95), 11.070497693516351, 1e-8); near(D.quantile(D.chi2(4), 0.025), 0.4844185570879303, 1e-7);
  near(D.quantile(D.fisher(4, 10), 0.95), 3.47804969, 1e-8); near(D.quantile(D.fisher(7, 3), 0.99), 27.6717, 1e-5);
  near(N.lgamma(0.5), Math.log(Math.sqrt(Math.PI)), 1e-12); near(N.lgamma(101), Math.log(N.factorial(100)), 1e-12);
});
const ALL = { bernoulli: D.bernoulli(0.3), binomial: D.binomial(12, 0.35), many: D.binomial(400, 0.1), geometric: D.geometric(0.4), pascal: D.pascal(3, 0.45), hypergeometric: D.hypergeometric(20, 7, 5), poisson: D.poisson(4.2), die: D.die(1, 6), uniform: D.uniform(-1, 3), exponential: D.exponential(0.7), normal: D.normal(5, 2), gamma: D.gamma(3, 2), chi2: D.chi2(6), student: D.student(7), fisher: D.fisher(6, 12), pieces: D.pieces([[0, 1, () => 1 / 3], [1, 2, () => 2 / 3]]) };
for (const [name, d] of Object.entries(ALL)) test(`${name}: adds up to one, has the mean and variance it claims, and its CDF is its running total`, () => {
  const lo = Number.isFinite(d.lo) ? d.lo : -400, hi = Number.isFinite(d.hi) ? d.hi : 400, E = (g) => { if (!d.discrete) return N.integral((x) => g(x) * d.p(x), lo, hi, 4000); let s = 0; for (let k = lo; k <= hi; k++) s += g(k) * d.p(k); return s; };
  near(E(() => 1), 1, 1e-5); near(E((x) => x), d.mean, 1e-4); if (Number.isFinite(d.var)) near(E((x) => (x - d.mean) ** 2), d.var, 1e-3);
  for (const f of [0.2, 0.5, 0.8]) { const x = d.view[0] + f * (d.view[1] - d.view[0]); let s = 0; if (d.discrete) for (let k = lo; k <= x; k++) s += d.p(k); else s = N.integral(d.p, lo, x, 4000); near(d.cdf(x), s, 1e-6); }
  const r = D.source(5), n = 20000; let s = 0; for (let i = 0; i < n; i++) s += d.draw(r); assert.ok(Math.abs(s / n - d.mean) < 5 * Math.sqrt((Number.isFinite(d.var) ? d.var : 3) / n), `draws: ${s / n} for ${d.mean}`);
});
test("fractions", () => { const f = N.F("0,25").plus("1/3"); assert.equal(String(f), "7/12"); assert.equal(String(f.minus(1)), "−5/12"); assert.ok(N.F(2, 4).eq("1/2")); assert.equal(N.binom(52, 5), 2598960n); });
