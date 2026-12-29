import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/machine-learning/js/drill-data.js";
import { TOOLS } from "../../../site/machine-learning/js/widgets.js";
import { NAV } from "../../../site/machine-learning/js/nav.js";

// Every typed answer is worked out a second time, with the methods of js/lib. Topics whose questions are written ones have none here.
const has = new Set(DRILLS.map((d) => d.page));
questionTests({
  course: "machine-learning", DRILLS, TOOLS, NAV: NAV.map((p) => ({ ...p, items: p.items.filter((it) => has.has(it.id)) })), draws: 80,
  look: (q, name) => { if (q.check) assert.ok(Math.abs(q.check() - q.answer) < 1e-5, `${name}: ${q.q}\n${q.answer}, checked: ${q.check()}`); },
});
