// The mathematics under the tools: terms of series, Taylor coefficients, regions in both orders, critical points
import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, diff, parse, value } from "../../../site/shared/js/calc/expr.js";
import { critical, iterated } from "../../../site/calculus-2/js/lib/fields.js";
import { sums, taylor } from "../../../site/calculus-2/js/lib/terms.js";
import { REGIONS } from "../../../site/calculus-2/js/regions.js";

const near = (x, y, tol = 1e-6) => assert.ok(Math.abs(x - y) < tol, `${x}, not ${y}`);
test("partial sums reach the known sums, also when factorials overflow", () => {
  near(sums(parse("1/2^n", "n"), 0, 60).at(-1)[2], 2);
  near(sums(parse("1/n!", "n"), 0, 200).at(-1)[2], Math.E);
  near(sums(parse("(-1)^n/(2n+1)", "n"), 0, 20000).at(-1)[2], Math.PI / 4, 1e-4);
  near(sums(parse("n/3^n", "n"), 1, 80).at(-1)[2], 3 / 4);
});
test("Taylor polynomials come close to the function", () => {
  for (const [f, a, x] of [["e^x", 0, 0.7], ["sin(x)", 0, 1.2], ["ln(1+x)", 0, 0.3], ["sqrt(x)", 4, 4.8]]) {
    const c = taylor(parse(f), a, 10).map(Number), y = c.reduce((s, q, n) => s + q * (x - a) ** n, 0);
    near(y, compile(parse(f))(x), 1e-5);
  }
});
test("every region gives the same integral in both orders", () => {
  const over = (f, pieces, names) => pieces.reduce((s, p) => { const [a, b, c, d] = p.map((q, i) => compile(parse(q, i < 2 ? "" : names[0]), names[0])), F = compile(parse(f, "xy"), "xy"); return s + iterated((u, v) => (names[0] === "x" ? F(u, v) : F(v, u)), [[a, b], [c, d]], 12); }, 0);
  for (const r of Object.values(REGIONS)) near(over(r.f, r.dydx, "xy"), over(r.f, r.dxdy, "yx"), 1e-9);
});
test("critical points are found and sorted", () => {
  const kinds = (s, w) => { const f = parse(s, "xy"), fx = diff(f, "x"), fy = diff(f, "y"), all = { f, fx, fy, fxx: diff(fx, "x"), fyy: diff(fy, "y"), fxy: diff(fx, "y") }; return critical(Object.fromEntries(Object.entries(all).map(([k, a]) => [k, compile(a, "xy")])), [-w, w, -w, w]); };
  assert.equal(kinds("x^3+y^3-3x y", 2.2).length, 2); assert.equal(kinds("x^4+y^4-4x y", 2.2).length, 3); assert.equal(kinds("x^3-3x+y^3-12y", 3.1).length, 4);
  assert.equal(value(parse("7/6", "")), 7 / 6);
});
