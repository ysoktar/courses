// The mathematics under the tools, the worked problems and the generated questions: solutions are put into their equations.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, diff, parse, value } from "../../../site/shared/js/calc/expr.js";
import { DRILLS } from "../../../site/differential-equations/js/drill-data.js";
import { euler, follow, roots, solves, trial } from "../../../site/differential-equations/js/lib/ode.js";
import { eigen, expm, kind } from "../../../site/differential-equations/js/lib/planar.js";
import { coefficients, point, series } from "../../../site/differential-equations/js/lib/recur.js";

const num = (f) => Number(f.n) / Number(f.d), near = (x, y, tol = 1e-6, say = "") => assert.ok(Math.abs(x - y) <= tol * Math.max(1, Math.abs(y)), `${say} ${x}, not ${y}`);
const simpson = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
/** Questions with a fixed sequence of random numbers */
const random = (seed) => { let a = seed * 7919 + 13; const u = () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648; for (let i = 0; i < 5; i++) u(); return { num: (lo, hi, st) => lo + st * Math.floor(u() * (Math.floor((hi - lo) / st) + 1)), pick: (l) => l[Math.floor(u() * l.length)] }; };

test("every generated solution satisfies its equation and its initial values", () => {
  const seen = { check: 0, system: 0, pair: 0, folded: 0, wave: 0, taylor: 0, index: 0 };
  for (const g of DRILLS) for (let s = 1; s <= 60; s++) {
    const q = g.make(random(s)), say = `${g.page}: ${q.q}`; for (const k of Object.keys(seen)) if (q[k]) seen[k]++;
    if (q.check) { const { eq, y, x, conds } = q.check, a = parse(y, x); assert.equal(solves(eq, a, x), true, say); for (const [w, v] of conds) { const [, d, at] = w.match(/y('*)\((.*)\)/); let e = a; for (let i = 0; i < d.length; i++) e = diff(e, x); near(compile(e, x)(Number(at)), value(parse(String(v), "")), 1e-9, say); } }
    if (q.system) { const { A, x0, k, y } = q.system, f = compile(parse(y, "t"), "t"); for (const t of [0, 0.31, 0.9]) { const X = expm(A, t); near(f(t), X[k][0] * x0[0] + X[k][1] * x0[1], 1e-7, say); } }
    if (q.pair && s <= 25) { const f = compile(parse(q.pair.f, "t"), "t"), F = compile(parse(q.pair.F, "s"), "s"), a = q.pair.from ?? 0; for (const p of [8, 11.5]) near(simpson((t) => Math.exp(-p * t) * f(t), a, a + 14), F(p), 1e-6, say); }
    if (q.folded && s <= 25) { const [f, h, r] = ["f", "g", "h"].map((k) => compile(parse(q.folded[k], "t"), "t")); for (const t of [0.4, 1.3]) near(simpson((u) => f(u) * h(t - u), 0, t, 400), r(t), 1e-6, say); }
    if (q.wave) { const { kind: k, n, f } = q.wave, m = Number(f.match(/^\d*/)[0] || 1), w = f.includes("abs") ? (x) => m * Math.abs(x) : f.includes("^2") ? (x) => m * x * x : (x) => m * x; near(simpson((x) => w(x) * (k === "a" ? Math.cos(n * x) : Math.sin(n * x)), -Math.PI, Math.PI) / Math.PI, q.value, 1e-5, say); }
    if (q.taylor) { const { P, Q, R, a0, a1, y } = q.taylor, [p, b, c] = [P, Q, R].map((v) => compile(parse(v), "x")), f = compile(parse(y), "x"), end = follow((x, [u, v]) => [v, -(b(x) * v + c(x) * u) / p(x)], 0, [a0, a1], 0.05, 50).at(-1)[1]; near(f(0.05), end, 1e-5, say); }
    if (q.index) { const k = point(q.index.P, q.index.Q, q.index.R), [p, c] = [k.p0, k.q0].map(num), r = value(parse(q.index.r, "")); near(r * (r - 1) + p * r + c, 0, 1e-9, say); assert.ok(r >= (1 - p) / 2 - 1e-9, say); }
  }
  for (const [k, n] of Object.entries(seen)) assert.ok(n > 20, `${k}: ${n}`);
});
test("the solutions of the worked problems", () => {
  for (const [eq, y, x = "x"] of [
    ["(x+1)y'+2y = 6x", "(2x^3+3x^2+3)/(x+1)^2"], ["y'+y/x = x^2 y^2", "2/(3x-x^3)"], ["2x y y' = x^2+3y^2", "x sqrt(5x-1)"], ["y' = (x+y-1)^2", "tan(x+pi/4)-x+1"], ["y' = 2-y/(50+t)", "50+t-2000/(50+t)", "t"],
    ["y''-y'-2y = 6e^(2x)", "(2x-1)e^(2x)+2e^(-x)"], ["y''+4y = 4/cos(2x)^2", "-1+sin(2x)ln(1/cos(2x)+tan(2x))"], ["x^2 y''-x y'+y = 4x", "2x ln(x)^2"], ["x y''-(2x+1)y'+(x+1)y = 0", "x^2 e^x"], ["y''''-4y'''+5y'' = 10", "e^(2x) cos(x)+x^2"],
    ["y''-6y'+9y = 0", "(1-2t)e^(3t)", "t"], ["y''+2y'+5y = 10", "2-e^(-t)(2cos(2t)+sin(2t))", "t"], ["(1+x^2)y''+2x y'-2y = 0", "1+x arctan(x)"], ["y''+4y = 8t", "cos(2t)+sin(2t)+2t", "t"], ["2x y''+(1+x)y'+y = 0", "sqrt(x) e^(-x/2)"],
  ]) assert.equal(solves(eq, parse(y, x), x), true, eq);
  assert.equal(solves("y''+4y = 8t", parse("2t+1", "t"), "t"), false);
});
test("the Frobenius series of the worked problem solve the equation term by term", () => {
  for (const [r, c] of [[1, [1, -1 / 14, 1 / 728]], [2 / 3, [1, -1 / 10, 1 / 440]]]) for (const n of [1, 2]) near(3 * (2 * n + r) * (2 * n + r - 1) * c[n] - 2 * (2 * n + r) * c[n] + 2 * c[n], -c[n - 1], 1e-12);
});
test("following a solution: Runge–Kutta against the formula, Euler from below", () => {
  near(follow((t, [y]) => [-2 * y], 0, [3], 1).at(-1)[1], 3 * Math.exp(-2)); const e = euler((x, y) => y, 0, 1, 0.1, 10).at(-1)[1]; near(e, 1.1 ** 10, 1e-12); assert.ok(e < Math.E);
});
test("characteristic roots with their multiplicity, and trial forms on overlap", () => {
  assert.deepEqual(roots([1, -6, 12, -8]), [{ re: 2, im: 0, times: 3 }]); assert.deepEqual(roots([1, 0, 2, 0, 1]), [{ re: 0, im: 1, times: 2 }]);
  assert.equal(trial(roots([1, -4, 4]), { alpha: 2 }).text, "Ax^{2}e^{2x}"); assert.equal(trial(roots([1, 0, 9]), { beta: 3 }).s, 1); assert.equal(trial(roots([1, 0, 1]), { degree: 1 }).text, "Ax+B");
});
test("equilibria are named after trace and determinant", () => {
  for (const [A, n, s] of [[[[1, 1], [4, 1]], "saddle", "unstable"], [[[0, 1], [-1, 0]], "centre", "stable"], [[[-1, 2], [-2, -1]], "spiral", "attracting"], [[[4, -1], [1, 2]], "improper", "unstable"], [[[2, 0], [0, 2]], "star", "unstable"], [[[1, 2], [2, 4]], "line", null]]) assert.deepEqual(kind(A), { name: n, stable: s });
  assert.deepEqual(eigen([[1, 3], [1, -1]]).vectors, [[1, -1], [3, 1]]);
});
test("recurrences give the coefficients on the pages, and points are sorted", () => {
  const S = (P, Q, R, a, b) => series(...[P, Q, R].map((s) => coefficients(s)), a, b, 7).map(num);
  assert.deepEqual(S("1", "0", "-x", 1, 0).filter(Boolean), [1, 1 / 6, 1 / 180]); assert.deepEqual(S("1-x^2", "-2x", "6", 1, 0).filter(Boolean), [1, -3]);
  assert.equal(point("x^2(x-2)", "3(x-2)", "x", 0).kind, "irregular"); assert.equal(point("x^2(x-2)", "3(x-2)", "x", 2).kind, "regular"); assert.equal(point("x^2(x-2)", "3(x-2)", "x", 1).kind, "ordinary");
});
