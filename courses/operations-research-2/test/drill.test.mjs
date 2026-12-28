import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/operations-research-2/js/drill-data.js";
import { TOOLS } from "../../../site/operations-research-2/js/widgets.js";
import { NAV } from "../../../site/operations-research-2/js/nav.js";

// Every answer that can be worked out another way (by listing every plan, or with the algorithms of the course) is.
questionTests({
  course: "operations-research-2", DRILLS, TOOLS, NAV, draws: 60,
  look: (q, name) => {
    if (!q.check) return;
    const x = q.check();
    if (q.options) assert.equal(x, q.right, `${name}: ${q.q}\n${q.code}`);
    else assert.ok(Math.abs(x - q.answer) < 1e-9, `${name}: ${q.q}\n${q.code}\n${q.answer}, checked: ${x}`);
  },
});
