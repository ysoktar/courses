// The practice generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "comb", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: () => undefined,
  howto: t("Önce kâğıtta çözün, sonra yanıtı yazın ya da seçin.", "Solve on paper first, then type or choose the answer."),
  allowed: t("Kural ve formül kâğıdı serbest.", "The rule and formula sheet is allowed."),
});
