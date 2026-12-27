// The question generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";
import { codeBlock } from "./editor.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "sys", drills: DRILLS, exams: () => import("../mock-data.js"), code: (src) => codeBlock(src, /^\s*(#include|int |void |char |struct |typedef |double |unsigned )/m.test(src) && !/^#!|^\$ /.test(src) ? "c" : /^\$ /m.test(src) ? "session" : "sh", "numbered"),
  howto: t("Çıktıyı kâğıda yazın, sonra seçin.", "Write the output on paper, then choose."),
});
