// The question generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { codeBlock } from "../../../shared/js/code/editor.js";
import { cpp as highlight } from "../../../shared/js/code/highlight.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "cpp", drills: DRILLS, exams: () => import("../mock-data.js"), code: (src) => codeBlock(src, highlight, "numbered"),
  howto: t("Çıktıyı kâğıda yazın, sonra yanıtlayın.", "Write the output on paper, then answer."),
});
