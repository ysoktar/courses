// Every question type, many times: see test/java/practice.mjs.
import { DRILLS } from "../../../site/java/js/drill-data.js";
import { TOOLS } from "../../../site/java/js/widgets.js";
import { NAV } from "../../../site/java/js/nav.js";
import { drillTests } from "../../../test/java/practice.mjs";

drillTests({ course: "java", DRILLS, TOOLS, NAV, chance: /^(threads (Olanaksız|Kaç|Ne)|synchronization)/ });
