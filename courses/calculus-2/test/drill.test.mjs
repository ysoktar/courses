import { test } from "node:test";
import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/calculus-2/js/drill-data.js";
import { TOOLS } from "../../../site/calculus-2/js/widgets.js";
import { NAV } from "../../../site/calculus-2/js/nav.js";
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
questionTests({ course: "calculus-2", DRILLS, TOOLS, NAV, look });
test("the formulas in the questions were typeset", () => assert.ok(set > 5000, String(set)));
