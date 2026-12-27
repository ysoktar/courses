// The practice generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "stat", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: () => undefined,
  howto: t("Önce kâğıtta çözün, sonra yanıtı yazın ya da seçin.", "Solve on paper first, then type or choose the answer."),
  allowed: t("Formül kâğıdı, tablolar ve hesap makinesi serbest.", "The formula sheet, the tables and a calculator are allowed."),
});
