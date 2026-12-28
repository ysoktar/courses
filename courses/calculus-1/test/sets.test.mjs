// The cards of the matching and sorting tools; and the match of functions with their derivatives, worked out again.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BUCKETS, MATCHES } from "../../../site/calculus-1/js/sets.js";
import { diff, parse, same } from "../../../site/shared/js/calc/expr.js";

const both = (x) => typeof x === "string" ? x.length > 0 : Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === "string" && s);
test("matching and sorting sets are complete and unambiguous", () => {
  for (const [k, m] of Object.entries(MATCHES)) {
    assert.ok(both(m.title) && m.pairs.length >= 3, k);
    for (const side of [0, 1]) assert.equal(new Set(m.pairs.map((p) => JSON.stringify(p[side]))).size, m.pairs.length, k);
    for (const p of m.pairs) assert.ok(both(p[0]) && both(p[1]), `${k}: ${p}`);
  }
  for (const [k, b] of Object.entries(BUCKETS)) {
    assert.ok(both(b.title) && both(b.ask) && b.groups.every(both), k);
    for (const [text, g, why] of b.items) assert.ok(both(text) && b.groups[g] && both(why), `${k}: ${text}`);
    assert.equal(new Set(b.items.map((i) => i[1])).size, b.groups.length, `${k}: a group without a card`);
  }
});
test("each function is matched with its own derivative", () => {
  const plain = (s) => parse(s.replace(/\\[()]/g, "").replace(/\\/g, " "));
  for (const [a, b] of MATCHES.trig.pairs) assert.equal(same(diff(plain(a)), plain(b)), true, a);
});
