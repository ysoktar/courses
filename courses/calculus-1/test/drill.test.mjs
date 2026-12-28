import { test } from "node:test";
import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/calculus-1/js/drill-data.js";
import { TOOLS } from "../../../site/calculus-1/js/widgets.js";
import { NAV } from "../../../site/calculus-1/js/nav.js";
import katex from "katex";

let set = 0;
/** Every formula of a question can be typeset, and no two signs meet (3 + -2) */
const look = (q, name, k) => {
  if (k > 40) return;
  for (const s of [q.q, ...q.steps, ...(q.options ?? [])]) {
    assert.doesNotMatch(s, /[+-] ?[+-] ?\d|(^|[^\d.c}])1x\b|(^|[^\d.])0x\b/, `${name}: ${s}`);
    for (const [, f] of s.matchAll(/\\\(([\s\S]*?)\\\)/g)) { katex.renderToString(f, { throwOnError: true, strict: "ignore" }); set++; }
  }
};
questionTests({ course: "calculus-1", DRILLS, TOOLS, NAV, look });
test("the formulas in the questions were typeset", () => assert.ok(set > 10000, String(set)));
test("a wrong answer is told apart: sign, constant factor, a decimal", () => {
  const r = (d) => ({ pick: (l) => l[0], num: (a) => a + (d ?? 0) }), kind = (page, k) => DRILLS.filter((d) => d.page === page)[k];
  const q = kind("strategy", 1).make(r()); // ∫ x e^(−2x) dx
  assert.equal(q.judge("-x e^(-2x)/2 - e^(-2x)/4 + C").ok, true); assert.equal(q.judge("-(2x+1)/4 * e^(-2x)").ok, true); assert.equal(q.judge("-(2x+1) e^(-2x)").ok, false); assert.match(q.judge("-(2x+1) e^(-2x)").say, /4/);
  const e = kind("exponentials", 1).make(r()); // 2e^(2x) = 6
  assert.equal(e.judge("ln(3)/2").ok, true); assert.equal(e.judge("ln sqrt(3)").ok, true); assert.equal(e.judge("0,549").ok, true); assert.equal(e.judge("0,55").ok, true); assert.equal(e.judge("0,7").ok, false); assert.equal(e.judge("-ln(3)/2").ok, false); assert.equal(e.judge("ln y").ok, null);
});
