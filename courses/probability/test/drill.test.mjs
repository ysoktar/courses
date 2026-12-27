import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { accepts } from "../../../site/shared/js/practice.js";
import { DRILLS } from "../../../site/probability/js/drill-data.js";
import { TOOLS } from "../../../site/probability/js/widgets.js";
import { NAV } from "../../../site/probability/js/nav.js";

// Every answer that can be worked out another way (a sum over all cases, an integral, the distribution itself) is.
questionTests({
  course: "probability", DRILLS, TOOLS, NAV, draws: 60,
  look: (q, name) => {
    if (q.check) { const x = q.check(); assert.ok(accepts({ ...q, tol: Math.min(q.tol || 0, 0.004), tolAbs: Math.max(q.tolAbs ?? 0, 1e-9) }, x), `${name}: ${q.q}\n${q.answer}, checked: ${x}`); }
    if (q.near) assert.ok(Math.abs(q.near() - q.answer) < 0.012, `${name}: ${q.q}\n${q.answer}, exact: ${q.near()}`);
  },
});
