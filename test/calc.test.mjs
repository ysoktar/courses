// The formula engine behind the calculus tools: reading, differentiating, comparing, partial fractions, zeros and signs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, diff, parse, same, tex, value } from "../site/shared/js/calc/expr.js";
import { partial, poly } from "../site/shared/js/calc/pfrac.js";
import { exactly, gaps, signs, zeros } from "../site/shared/js/calc/study.js";

const f = (s) => compile(parse(s)), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test("formulas are read the way people write them", () => {
  for (const [s, x, y] of [["2x^2+3x-5", 2, 9], ["x^2 sin x", 1, Math.sin(1)], ["-x^2", 3, -9], ["2/(3x)", 2, 1 / 3], ["1,5x", 2, 3], ["√(x+1)", 3, 2], ["x²+1", 2, 5], ["sin^2 x", 1, Math.sin(1) ** 2], ["sin^-1 x", 0.5, Math.asin(0.5)], ["ln|x|", -2, Math.log(2)], ["|x|", -3, 3], ["log_2(x)", 8, 3], ["x^(1/3)", -8, -2], ["2 sin x cos x", 1, Math.sin(2)], ["e^(-x^2/2)", 1, Math.exp(-0.5)], ["x e^x", 1, Math.E], ["xsinx+cos2x", 1, Math.sin(1) + Math.cos(2)], ["5pi/6", 0, (5 * Math.PI) / 6]]) near(f(s)(x), y);
  near(value(parse("sqrt(3)/2", "")), Math.sqrt(3) / 2);
});
test("a formula that cannot be read says so", () => {
  for (const s of ["", "2+", "(x", "x)", "sin", "y+1", "1/0", "2 $ x", "|x"]) assert.throws(() => parse(s), (e) => !!e.code, s);
});
test("derivatives agree with the slope of the graph, and are printed without a stray sign or 1", () => {
  const list = ["x^5-3x^2+7", "x^2 sin x", "(x^2+1)/(x-1)", "sqrt(1+x^2)", "e^(-x^2/2)", "ln(1+x^2)", "x^x", "sin^3(2x)", "arctan(2x)", "arcsin(x/3)", "3^x", "log_2(x)", "tan x sec x", "x^(2/3)", "tanh(x^2)", "cosh x sinh x", "(2x+1)^3 (x-1)^4", "x^(sin x)", "cot x + csc x", "ln(ln(x+3))", "e^(sin 2x)", "x ln x - x", "arccos(x/2)", "1/sqrt(x)"];
  for (const s of list) for (const x of [0.31, 0.7, 1.3]) {
    const d = diff(parse(s)), g = f(s), slope = (g(x + 1e-5) - g(x - 1e-5)) / 2e-5; near(compile(d)(x), slope, 1e-4);
    assert.doesNotMatch(tex(d), /[+-] ?[+-]|undefined|NaN/, s);
  }
});
test("two ways of writing the same function are equal, near misses are not", () => {
  for (const [a, b] of [["(x+1)^2", "x^2+2x+1"], ["sin(2x)", "2 sin x cos x"], ["ln(x^3)", "3 ln x"], ["1/(1+x)-1/(2+x)", "1/((1+x)(2+x))"], ["tan^2 x", "sec^2 x-1"], ["e^(2ln x)", "x^2"], ["arcsin(x-5)", "arcsin(x-5)"]]) assert.equal(same(parse(a), parse(b)), true, `${a} = ${b}`);
  for (const [a, b] of [["x^2", "x^2+0.001"], ["sin x", "x"], ["e^(2x)", "2e^x"], ["|x|", "x"], ["cos^2 x", "cos(x^2)"]]) assert.notEqual(same(parse(a), parse(b)), true, `${a} ≠ ${b}`);
});
test("partial fractions add up to the fraction they came from", () => {
  const at = (p, x) => p.reduce((s, c, i) => s + Number(c.n) / Number(c.d) * x ** i, 0);
  for (const [P, factors] of [[poly(1, 3), [{ p: poly(-1, 1), k: 1 }, { p: poly(3, 1), k: 1 }]], [poly(4, 1), [{ p: poly(0, 1), k: 2 }, { p: poly(-1, 1), k: 1 }]], [poly(8, 1, 5), [{ p: poly(0, 1), k: 1 }, { p: poly(4, 0, 1), k: 1 }]], [poly(1, 0, 0, 0, 1), [{ p: poly(1, 1), k: 1 }, { p: poly(1, 0, 1), k: 1 }]]]) {
    const r = partial(P, factors);
    for (const x of [0.37, 2.6, -4.2]) near(at(r.whole, x) + r.terms.reduce((s, q) => s + at(q.num, x) / at(q.p, x) ** q.k, 0), at(P, x) / factors.reduce((s, q) => s * at(q.p, x) ** q.k, 1));
  }
});
test("zeros, gaps and signs", () => {
  const close = (a, b) => { assert.equal(a.length, b.length, `${a} / ${b}`); a.forEach((x, i) => near(x, b[i], 1e-6)); };
  close(zeros(f("x^3-4x")), [-2, 0, 2]); close(zeros(f("(x-1)^2 (x+3)")), [-3, 1]); close(zeros(f("e^x")), []); close(zeros(f("1/x")), []);
  close(gaps(f("1/(x^2-4)")), [-2, 2]); close(gaps(f("(x^2-1)/(x-1)")), [1]);
  assert.deepEqual(signs(f("(x^2-4)/(x+1)"), [-2, -1, 2]), [-1, 1, -1, 1]); assert.deepEqual(signs(f("ln x"), [0, 1]), [0, -1, 1]);
});
test("numbers are written exactly when they have a short form", () => {
  for (const [x, s] of [[4 / 3, "\\frac{4}{3}"], [4 / 3 + 3e-9, "\\frac{4}{3}"], [-Math.SQRT2, "-\\sqrt{2}"], [Math.PI / 3, "\\frac{\\pi}{3}"], [Math.sqrt(21) / 3, "\\frac{\\sqrt{21}}{3}"], [0, "0"], [-Infinity, "-\\infty"]]) assert.equal(exactly(x), s);
});
