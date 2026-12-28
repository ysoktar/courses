import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/artificial-intelligence/js/drill-data.js";
import { TOOLS } from "../../../site/artificial-intelligence/js/widgets.js";
import { NAV } from "../../../site/artificial-intelligence/js/nav.js";

// Every answer that can be worked out another way (by counting, by a second method or with the algorithms of the course) is.
questionTests({
  course: "artificial-intelligence", DRILLS, TOOLS, NAV, draws: 60,
  look: (q, name) => {
    if (!q.check) return;
    const x = q.check();
    if (q.options) assert.equal(x, q.right, `${name}: ${q.q}\n${q.code}`);
    else assert.ok(Math.abs(x - q.answer) < 1e-9, `${name}: ${q.q}\n${q.code}\n${q.answer}, checked: ${x}`);
  },
});
