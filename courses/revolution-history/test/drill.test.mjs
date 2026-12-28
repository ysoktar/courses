import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/revolution-history/js/drill-data.js";
import { TOOLS } from "../../../site/revolution-history/js/widgets.js";
import { NAV } from "../../../site/revolution-history/js/nav.js";

questionTests({ course: "revolution-history", DRILLS, TOOLS, NAV, draws: 80 });
