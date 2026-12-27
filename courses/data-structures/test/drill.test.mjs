// Every question type, many times: see test/java/practice.mjs.
import { DRILLS } from "../../../site/data-structures/js/drill-data.js";
import { TOOLS } from "../../../site/data-structures/js/widgets.js";
import { NAV } from "../../../site/data-structures/js/nav.js";
import { drillTests } from "../../../test/java/practice.mjs";

drillTests({ course: "data-structures", DRILLS, TOOLS, NAV });
