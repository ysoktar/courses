import { test } from "node:test";
import assert from "node:assert/strict";
import { cmp, dot, feasible, holds, lines, lp, parse, valueAt } from "../../../site/shared/js/lp/model.js";
import { bestOf, box, branch, ceil, cutting, enumerate, floor, part, points } from "../../../site/shared/js/lp/integer.js";
import { solve } from "../../../site/shared/js/lp/simplex.js";
import { F } from "../../../site/shared/js/stats/num.js";

/** mulberry32 */
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const say = (m) => JSON.stringify(lines(m));

test("floor, ceiling and fractional part of negative numbers", () => {
  assert.deepEqual([F("-7/4"), F("7/4"), F(-2)].map((x) => `${floor(x)} ${ceil(x)} ${part(x)}`), ["−2 −1 1/4", "1 2 3/4", "−2 −2 0"]);
});
test("branch and bound finds the best whole point, whatever the order of the nodes", () => {
  const r = random(3), int = (a, b) => a + Math.floor(r() * (b - a + 1)); let n = 0, none = 0;
  for (let k = 0; k < 120; k++) {
    const m = lp("max", [int(1, 9), int(1, 9)], [[[int(1, 9), int(1, 9)], "<=", int(10, 45)], [[int(1, 9), int(-3, 9)], k % 3 ? "<=" : ">=", int(3, 40)], [[int(0, 3), 1], "<=", int(3, 9)]]), all = points(m, 45), best = bestOf(m, all);
    for (const order of ["depth", "breadth", "best"]) for (const o of [{}, { up: true, rule: "nearest", tighten: true }]) {
      const b = branch(m, { order, ...o }); if (!best) { none++; assert.equal(b.status, "infeasible", say(m)); continue; }
      n++; assert.equal(b.status, "optimal"); assert.ok(feasible(m, b.x)); assert.equal(String(b.z), String(valueAt(m, best)), say(m));
      for (const q of b.nodes) if (q.close === null) assert.equal(q.kids.length, 2); else assert.ok(["infeasible", "bound", "whole"].includes(q.close));
    }
  }
  assert.ok(n > 500, `${n} ${none}`);
});
test("a cut removes the relaxed optimum and no whole point; the cuts lead to the best one", () => {
  const r = random(9), int = (a, b) => a + Math.floor(r() * (b - a + 1)); let done = 0, cuts = 0;
  for (let k = 0; k < 80; k++) {
    const m = lp("max", [int(1, 9), int(1, 9)], [[[int(1, 9), int(1, 9)], "<=", int(10, 45)], [[int(1, 9), int(1, 9)], "<=", int(10, 45)]]), all = points(m, 45), c = cutting(m, { limit: 25 }); let x = c.first.x;
    for (const q of c.rounds) { cuts++; assert.ok(!holds(q.own, x), say(m)); for (const p of all) assert.ok(holds(q.own, p), `${say(m)} ${p}`); if (q.x) x = q.x; }
    if (c.status === "optimal") { done++; assert.equal(String(c.z), String(valueAt(m, bestOf(m, all)))); }
  }
  assert.ok(done > 60 && cuts > 60, `${done} ${cuts}`);
});
test("implicit enumeration agrees with trying every 0-1 plan and with branch and bound", () => {
  const r = random(17), int = (a, b) => a + Math.floor(r() * (b - a + 1)); let n = 0;
  for (let k = 0; k < 120; k++) {
    const m = lp(k % 2 ? "max" : "min", Array.from({ length: 5 }, () => int(-4, 9)), Array.from({ length: 2 }, () => [Array.from({ length: 5 }, () => int(-3, 8)), r() < 0.5 ? "<=" : ">=", int(1, 12)])), best = bestOf(m, points(m, 1)), e = enumerate(m);
    if (!best) { assert.equal(e.status, "infeasible"); continue; } n++;
    assert.equal(String(e.z), String(valueAt(m, best))); assert.equal(String(branch(box(m)).z), String(e.z)); assert.ok(cmp(solve(box(m)).z, e.z) * (m.sense === "max" ? 1 : -1) >= 0); assert.ok(e.nodes.length <= 63);
  }
  assert.ok(n > 60, n); assert.equal(String(dot(parse("max 2x1\nx1<=1").c, [F(3)])), "6");
});
