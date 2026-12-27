// The question generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";
import { codeBlock } from "../../../shared/java/tools/java.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "ds", drills: DRILLS, exams: () => import("../mock-data.js"), code: (src) => codeBlock(src, "numbered"),
  howto: t("Yapıyı kâğıda çizin, sonra seçin ya da yazın.", "Draw the structure on paper, then choose or type."),
});
