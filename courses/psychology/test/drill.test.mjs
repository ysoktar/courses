import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/psychology/js/drill-data.js";
import { TOOLS } from "../../../site/psychology/js/widgets.js";
import { NAV } from "../../../site/psychology/js/nav.js";

questionTests({ course: "psychology", DRILLS, TOOLS, NAV, draws: 80 });
