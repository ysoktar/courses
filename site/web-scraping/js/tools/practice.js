// The question generator and the mock exams of this course.
import { h, t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";
import { codeBlock } from "../../../shared/java/tools/java.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "web", drills: DRILLS, exams: () => import("../mock-data.js"), code: (src) => (/[;{]\s*(\/\/.*)?$/m.test(src) && !/^[<{]/.test(src) ? codeBlock(src) : h("pre", { class: "jcode", tabindex: "0" }, h("code", {}, src))),
  howto: t("Önce kafanızda yanıtlayın, sonra seçin ya da yazın.", "Answer in your head first, then choose or type."),
});
