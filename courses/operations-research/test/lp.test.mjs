import { test } from "node:test";
import assert from "node:assert/strict";
import { cmp, dot, dual, feasible, isZero, lines, lp, neg, parse, valueAt } from "../../../site/shared/js/lp/model.js";
import { basicSolutions, sensitivity, solve } from "../../../site/shared/js/lp/simplex.js";
import { corners, meetings, recession } from "../../../site/shared/js/lp/region.js";
import { F } from "../../../site/shared/js/stats/num.js";

/** mulberry32 */
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shown = (x) => x.map(String).join(" ");
const some = (r, n, k, signs = ["+"]) => { const int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = (l) => l[Math.floor(r() * l.length)]; return lp(pick(["max", "min"]), Array.from({ length: n }, () => int(-6, 9)), Array.from({ length: k }, () => [Array.from({ length: n }, () => int(-3, 7)), pick(["<=", "<=", ">=", "="]), int(-6, 20)]), Array.from({ length: n }, () => pick(signs))); };

test("parse: signs, fractions, commas, both sides", () => {
  const m = parse("max z = 3x1 + 2,5x2 - x3\n x1 + 2x2 ≤ 10\n 1/2 x1 >= 3 - x3\n x2 <= 0\n x3 urs");
  assert.equal(m.sense, "max"); assert.equal(shown(m.c), "3 5/2 −1"); assert.equal(shown(m.rows[1].a), "1/2 0 1"); assert.equal(String(m.rows[1].b), "3"); assert.deepEqual(m.sign, ["+", "-", "u"]);
  assert.deepEqual(lines(m).rows[0], "x₁ + 2x₂ ≤ 10");
  for (const bad of ["", "3x1 + 2", "max 3x1", "max 3x1\nx1 + ? <= 2"]) assert.throws(() => parse(bad), SyntaxError);
});
test("a product mix solved by hand", () => {
  const m = parse("max 4x1 + 3x2\n2x1 + x2 <= 10\nx1 + x2 <= 7"), r = solve(m), s = sensitivity(m, r);
  assert.equal(r.status, "optimal"); assert.equal(shown(r.x), "3 4"); assert.equal(String(r.z), "24"); assert.equal(shown(s.y), "1 2");
  assert.equal(`${s.rhs[0].lo} ${s.rhs[0].hi}`, "7 14"); assert.equal(`${s.cost[0].lo} ${s.cost[0].hi}`, "3 6"); assert.equal(`${s.cost[1].lo} ${s.cost[1].hi}`, "2 4");
});
test("three methods agree with each other and with the corners of the region", () => {
  const r = random(5), seen = {};
  for (let k = 0; k < 600; k++) {
    const m = some(r, 2, 3, ["+", "+", "-"]), a = solve(m), b = solve(m, { method: "twoPhase" }), c = solve(m, { rule: "bland" });
    assert.equal(a.status, b.status, JSON.stringify(lines(m))); assert.equal(a.status, c.status); seen[a.status] = (seen[a.status] ?? 0) + 1;
    const P = corners(m);
    if (a.status === "infeasible") { assert.equal(P.length, 0); continue; }
    assert.ok(P.length > 0);
    const improving = recession(m).some((d) => { const s = dot(m.c, d); return m.sense === "max" ? s.n > 0n : s.n < 0n; });
    assert.equal(a.status === "unbounded", improving);
    if (a.status !== "optimal") continue;
    const best = P.map((p) => p.z).reduce((x, y) => ((cmp(x, y) > 0) === (m.sense === "max") ? x : y));
    for (const s of [a, b, c]) { assert.ok(feasible(m, s.x)); assert.equal(String(s.z), String(best)); }
  }
  for (const s of ["optimal", "unbounded", "infeasible"]) assert.ok(seen[s] > 30, JSON.stringify(seen));
});
test("duality: equal values, shadow prices solve the dual, slackness; the dual of the dual is the program", () => {
  const r = random(11); let n = 0;
  for (let k = 0; k < 500; k++) {
    const m = some(r, 3, 3, ["+", "+", "-", "u"]), D = dual(m), a = solve(m), b = solve(D);
    const back = dual(D, "x"); assert.deepEqual(lines(back), lines(m));
    if (a.status === "unbounded") assert.equal(b.status, "infeasible"); if (b.status === "unbounded") assert.equal(a.status, "infeasible");
    if (a.status !== "optimal") continue;
    n++; assert.equal(b.status, "optimal"); assert.equal(String(a.z), String(b.z));
    const { y } = sensitivity(m, a); assert.ok(feasible(D, y), `${JSON.stringify(lines(m))} ${shown(y)}`); assert.equal(String(valueAt(D, y)), String(a.z));
    m.rows.forEach((row, i) => assert.ok(isZero(y[i]) || cmp(dot(row.a, a.x), row.b) === 0));
  }
  assert.ok(n > 60, n);
});
test("sensitivity: the value moves by the shadow price inside the range, the plan stays inside the cost range", () => {
  const r = random(23); let n = 0;
  for (let k = 0; k < 400; k++) {
    const m = some(r, 2, 3), a = solve(m); if (a.status !== "optimal" || a.degenerate || a.many) continue; n++;
    const s = sensitivity(m, a), between = (v, { lo, hi }, q) => (lo === null && hi === null ? v.plus(q) : lo === null ? hi.minus(q) : hi === null ? lo.plus(q) : lo.plus(hi.minus(lo).times(F(q, 8))));
    m.rows.forEach((_, i) => { for (const q of [0, 3, 8]) { const v = between(m.rows[i].b, s.rhs[i], q), t = solve({ ...m, rows: m.rows.map((x, j) => (j === i ? { ...x, b: v } : x)) }); assert.equal(t.status, "optimal"); assert.equal(String(t.z), String(a.z.plus(s.y[i].times(v.minus(m.rows[i].b))))); } });
    m.c.forEach((c, j) => { for (const q of [0, 3, 8]) { const v = between(c, s.cost[j], q), t = solve({ ...m, c: m.c.map((x, i) => (i === j ? v : x)) }); assert.equal(String(t.z), String(a.z.plus(a.x[j].times(v.minus(c))))); } });
  }
  assert.ok(n > 60, n);
});
test("the dual simplex method and all basic solutions", () => {
  const r = random(41), int = (a, b) => a + Math.floor(r() * (b - a + 1)); let n = 0;
  for (let k = 0; k < 200; k++) {
    const m = lp("min", [int(1, 9), int(1, 9), int(1, 9)], Array.from({ length: 2 }, () => [[int(-2, 6), int(-2, 6), int(-2, 6)], ">=", int(1, 20)])), a = solve(m), b = solve(m, { method: "dual" });
    assert.equal(a.status, b.status); if (a.status !== "optimal") continue; n++; assert.equal(String(a.z), String(b.z));
    const best = basicSolutions(m).list.filter((s) => s.feasible).map((s) => valueAt(m, s.x)).reduce((x, y) => (cmp(x, y) < 0 ? x : y)); assert.equal(String(best), String(a.z));
  }
  assert.ok(n > 100, n);
  const m = parse("max 4x1 + 3x2\n2x1 + x2 <= 10\nx1 + x2 <= 7"); assert.equal(basicSolutions(m).list.length, 6); assert.equal(meetings(m).length, 6);
  assert.equal(solve(parse("max x1\nx1 <= 3"), { method: "dual" }).status, "notDualFeasible"); assert.equal(String(neg(F(2))), "−2");
});
test("the largest coefficient may go round in circles; Bland's rule does not", () => {
  const m = parse("max 3/4x1 - 20x2 + 1/2x3 - 6x4\n1/4x1 - 8x2 - x3 + 9x4 <= 0\n1/2x1 - 12x2 - 1/2x3 + 3x4 <= 0\nx3 <= 1"), round = solve(m, { rule: "cycle" }), end = solve(m, { rule: "bland" });
  assert.equal(round.status, "limit"); assert.deepEqual(round.steps[6].T.basis, round.steps[0].T.basis);
  assert.equal(end.status, "optimal"); assert.equal(String(end.z), "5/4"); assert.equal(solve(m).status, "optimal");
});
