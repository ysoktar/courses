// The question generator and the mock exams of this course.
import { h, t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "rh", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: () => undefined,
  code: (c) => h("blockquote", { class: "src" }, typeof c === "string" ? c : t(c.tr, c.en)),
  howto: t("Önce şıklara bakmadan yanıtı söyleyin, sonra seçin.", "Say the answer before looking at the options, then choose."),
  allowed: t("Not ve kaynak kullanılmaz.", "No notes and no books."),
});
