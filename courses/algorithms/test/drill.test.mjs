import { test } from "node:test";
import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS, LOOPS, loopRates } from "../../../site/algorithms/js/drill-data.js";
import { TOOLS } from "../../../site/algorithms/js/widgets.js";
import { NAV } from "../../../site/algorithms/js/nav.js";

questionTests({ course: "algorithms", DRILLS, TOOLS, NAV, draws: 80 });
test("the rates of the loops agree with counting", () => { for (const l of LOOPS) assert.ok(loopRates(l).includes(l[1].slice(2, -1)), `${l[0]}: ${loopRates(l)}`); });
