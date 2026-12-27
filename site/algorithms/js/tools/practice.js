// The question generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";
import { codeBlock } from "./player.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "al", drills: DRILLS, exams: () => import("../mock-data.js"), code: (src) => codeBlock(src, "numbered"),
  howto: t("Adımları kâğıtta yürütün, sonra seçin ya da yazın.", "Work through the steps on paper, then choose or type."),
});
