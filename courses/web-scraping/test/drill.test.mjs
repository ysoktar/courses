// Every question type, many times: see test/java/practice.mjs.
import { DRILLS } from "../../../site/web-scraping/js/drill-data.js";
import { TOOLS } from "../../../site/web-scraping/js/widgets.js";
import { NAV } from "../../../site/web-scraping/js/nav.js";
import { drillTests } from "../../../test/java/practice.mjs";

drillTests({ course: "web-scraping", DRILLS, TOOLS, NAV });
