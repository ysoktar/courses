import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../../../site/statistics/js/lib/describe.js";
import * as I from "../../../site/statistics/js/lib/infer.js";
import * as R from "../../../site/statistics/js/lib/regress.js";
import * as E from "../../../site/statistics/js/lib/estimate.js";
import * as F from "../../../site/statistics/js/lib/frame.js";
import { integral } from "../../../site/shared/js/stats/num.js";

const near = (a, b, e = 1e-9, m = "") => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${m} ${a} instead of ${b}`);
test("centre, spread and quartiles of a small set", () => {
  const x = [2, 4, 4, 4, 5, 5, 7, 9]; near(S.mean(x), 5); near(S.popVar(x), 4); near(S.variance(x), 32 / 7); near(S.median(x), 4.5); assert.deepEqual(S.modes(x), [4]); near(S.deviation(x), 1.5); assert.deepEqual(S.modes([1, 2, 3]), []);
  assert.deepEqual(S.quartiles([1, 2, 3, 4, 5, 6, 7]), [2, 4, 6]); assert.deepEqual(S.quartiles([1, 2, 3, 4, 5, 6, 7, 8]), [2.5, 4.5, 6.5]);
  const b = S.box([10, 11, 12, 13, 14, 15, 40]); assert.deepEqual(b.out, [40]); assert.equal(b.to, 15);
});
test("classes: every value falls in exactly one, whatever the number of classes", () => {
  for (const x of [[31, 44, 38, 52, 47, 35, 41, 58, 49, 33], [0.5, 1.25, 3, 2.75, 1.5], [7, 7, 7, 8]]) for (let m = 2; m < 12; m++) { const g = S.classes(x, { m }); assert.equal(S.total(g.rows.map((r) => r.f)), x.length, `${x} in ${m}`); assert.ok(g.c * g.m >= g.R - 1e-9); }
});
test("grouped data: the median splits the area in half, the mean is the mean of the midpoints", () => {
  const rows = [{ a: 20, b: 30, f: 6 }, { a: 30, b: 40, f: 14 }, { a: 40, b: 50, f: 18 }, { a: 50, b: 60, f: 8 }, { a: 60, b: 70, f: 4 }], m = S.grouped.median(rows).value;
  near(S.total(rows.map((r) => (r.f * Math.max(0, Math.min(r.b, m) - r.a)) / (r.b - r.a))), 25); near(S.grouped.mean(rows), S.mean(rows.flatMap((r) => Array(r.f).fill((r.a + r.b) / 2)))); near(S.grouped.mode(rows).value, 40 + (8 / 22) * 10);
  assert.ok(Number.isNaN(S.grouped.mode([{ a: 0, b: 1, f: 5 }, { a: 1, b: 2, f: 3 }]).value));
});
test("typed lists: decimal commas, blanks and semicolons", () => { assert.deepEqual(S.parseList("1,5 2 −3"), [1.5, 2, -3]); assert.deepEqual(S.parseList("1, 2, 3.5"), [1, 2, 3.5]); assert.deepEqual(S.parseList("1;2,5;3"), [1, 2.5, 3]); assert.deepEqual(S.parseList("1,2,3"), [1, 2, 3]); assert.ok(S.parseList("4 x").some(Number.isNaN)); });

const CASES = { meanZ: { xbar: 52, sigma: 6, n: 16 }, meanT: { xbar: 52, s: 6, n: 16 }, prop: { x: 84, n: 150 }, propTwo: { x1: 48, n1: 120, x2: 30, n2: 110 }, diffZ: { xbar1: 24.1, sigma1: 3, n1: 12, xbar2: 21.7, sigma2: 3.4, n2: 15 }, diffPooled: { xbar1: 24.1, s1: 3.2, n1: 12, xbar2: 21.7, s2: 2.8, n2: 15 }, diffWelch: { xbar1: 24.1, s1: 3.2, n1: 12, xbar2: 21.7, s2: 2.8, n2: 15 }, paired: { dbar: 1.8, sd: 2.6, n: 10 }, variance: { s: 6, n: 16 }, varRatio: { s1: 3.2, n1: 12, s2: 2.8, n2: 15 } };
for (const [k, v] of Object.entries(CASES)) test(`${k}: a two-sided test rejects exactly the values outside the interval`, () => {
  const o = I.interval(k, v, 0.95), prop = /^prop/.test(k); assert.ok(o.lo < o.est && o.est < o.hi);
  for (const q of [0.98, 1.02]) for (const end of [o.lo, o.hi]) { const at = I.PROCEDURES[k].ratio ? end * q : end + (q - 1) * (o.hi - o.lo), r = I.test(k, v, { null0: at }); if (!prop) assert.equal(r.reject, at < o.lo || at > o.hi, `${end} ${q}`); assert.equal(r.reject, r.p < 0.05); }
  const two = I.test(k, v, { null0: o.lo }), up = I.test(k, v, { null0: o.lo, side: "more" }), down = I.test(k, v, { null0: o.lo, side: "less" }); near(up.p + down.p, 1); near(two.p, 2 * Math.min(up.p, down.p)); if (!prop) near(two.p, 0.05, 1e-6);
});
test("known results: a pooled and a Welch test, sample sizes, power", () => {
  // two samples worked by hand: x = 1 2 3 4 5, y = 2 4 6 8 10: means 3 and 6, variances 2.5 and 10
  const v = { xbar1: 3, s1: Math.sqrt(2.5), n1: 5, xbar2: 6, s2: Math.sqrt(10), n2: 5 }; near(I.test("diffPooled", v).stat, -3 / Math.sqrt(6.25 * 0.4)); near(I.test("diffWelch", v).df, 2.5 ** 2 / ((0.5 ** 2 + 2 ** 2) / 4)); near(I.test("diffWelch", v).df, 5.88235294117647);
  assert.equal(I.sizeProp(0.03), 1068); assert.equal(I.sizeMean(15, 3), 97); near(I.power({ delta: 0, sigma: 10, n: 9, alpha: 0.05, side: "two" }), 0.05, 1e-9); near(I.power({ delta: 5, sigma: 10, n: 25, alpha: 0.05, side: "more" }), 0.803765, 1e-5);
});
test("least squares: the residuals add up to zero, the sums of squares add up, nothing nearby is better", () => {
  const x = [2, 3, 4, 5, 6, 8, 9, 11], y = [14, 19, 18, 25, 27, 32, 38, 41], f = R.fit(x, y), sse = (a, b) => S.total(y.map((v, i) => (v - a - b * x[i]) ** 2));
  near(S.total(f.res), 0, 1e-9); near(S.total(f.res.map((e, i) => e * x[i])), 0, 1e-9); near(S.total(f.hat.map((h) => (h - f.my) ** 2)), f.ssr); near(f.r2, f.r ** 2); for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.02], [0, -0.02]]) assert.ok(sse(f.b0 + a, f.b1 + b) > f.sse);
  near(R.slopeTest(f).t, (f.r * Math.sqrt(f.n - 2)) / Math.sqrt(1 - f.r2)); assert.ok(f.band(6).one > f.band(6).mean && f.band(11).mean > f.band(6).mean);
  const q = R.CURVES.quadratic.of(x, x.map((v) => 3 - 2 * v + 0.5 * v * v)); near(q.a, 3, 1e-7); near(q.b, -2, 1e-7); near(q.c, 0.5, 1e-7); const e = R.CURVES.exponential.of(x, x.map((v) => 2 * Math.exp(0.3 * v))); near(e.a, 2); near(e.b, 0.3); const p = R.CURVES.power.of(x, x.map((v) => 5 * v ** 1.4)); near(p.a, 5); near(p.b, 1.4); near(R.spearman([1, 2, 3, 4], [1, 4, 9, 100]), 1); assert.deepEqual(R.ranks([5, 3, 5, 1]), [3.5, 2, 3.5, 1]);
});
for (const [k, m] of Object.entries(E.MODELS)) test(`${k}: the formula of the estimate is the peak of the likelihood`, () => {
  const x = m.data, best = m.ml(x), at = m.lnL(x, best); for (const q of [0.97, 1.03]) if (!["bernoulli", "geometric"].includes(k) || best * q < 1) assert.ok(m.lnL(x, best * q) < at, `${k} ${q}`); assert.ok(m.range(x)[0] < best && best < m.range(x)[1]);
});
for (const [k, g] of Object.entries(E.GOALS)) test(`${k}: the simulated bias and variance agree with the theory`, () => {
  const n = 8, all = E.race(k, n, 20000, 9); g.of.forEach(([, , mean, v], i) => { const m = S.mean(all[i]), s = S.popVar(all[i]); if (mean) assert.ok(Math.abs(m - mean(n)) < 5 * Math.sqrt(s / 20000), `${k} ${i}: mean ${m}, theory ${mean(n)}`); if (v) near(s, v(n), 0.06, `${k} ${i} variance`); if (g.floor && mean && Math.abs(mean(n) - g.true) < 1e-9) assert.ok(v(n) >= g.floor(n) - 1e-12); });
});
test("the invented table: what the commands print is what a separate count gives", () => {
  assert.equal(F.ROWS.length, 60); assert.equal(S.total(F.counts("sube").map(([, n]) => n)), 60); near(F.quantile([1, 2, 3, 4], 0.25), 1.75); near(F.quantile([4, 7, 8, 11, 15, 18, 22, 30], 0.75), 19);
  const d = F.describe(F.col("sure")); assert.ok(d.min <= d["25%"] && d["25%"] <= d["50%"] && d["50%"] <= d["75%"] && d["75%"] <= d.max); for (const [k, f] of Object.entries(F.PRINT)) assert.ok(f().split("\n").length > 2, k); assert.match(F.PRINT.describe(), new RegExp(S.mean(F.col("mesafe")).toFixed(6)));
});
test("densities of the estimators add up to one", () => { for (const g of Object.values(E.GOALS)) if (!g.d.discrete) near(integral(g.d.p, Math.max(-50, Number.isFinite(g.d.lo) ? g.d.lo : -50), Number.isFinite(g.d.hi) ? g.d.hi : 150, 400), 1, 1e-6); });
