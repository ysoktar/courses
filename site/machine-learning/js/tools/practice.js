// The question generator and the mock exams of this course.
import { h, t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "ml", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: () => undefined,
  code: (c) => h("pre", { class: "model-text" }, typeof c === "string" ? c : t(c.tr, c.en)),
  howto: t("Önce kâğıtta çözün, sonra yanıtı yazın ya da seçin. Üç anlamlı basamak yeter.", "Solve on paper first, then type or choose the answer. Three significant digits are enough."),
  allowed: t("Hesap makinesi serbest; not yok.", "A calculator is allowed, notes are not."),
});
