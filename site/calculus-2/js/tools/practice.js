// The question generator and the mock exams of this course: exact values and formulas are typed in.
import { t } from "../../../shared/js/ui.js";
import { formula } from "../../../shared/js/calc/input.js";
import { m } from "../../../shared/js/calc/math.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "calc2", drills: DRILLS, exams: () => import("../mock-data.js"), text: (s) => m(s),
  entry: ({ label }) => formula({ label, name: "", vars: "xyztrsnθφρc" }),
  howto: t("Kâğıtta çözün, sonra cevabı formül olarak yazın: 3x^2 y, sqrt(2)/3, 8pi/3, e^(-x), ln 2, r cos(theta). Yazımın biçimi önemli değildir.", "Solve on paper, then type the answer as a formula: 3x^2 y, sqrt(2)/3, 8pi/3, e^(-x), ln 2, r cos(theta). Any correct form is accepted."),
  allowed: t("Hesap makinesi ve formül kâğıdı yok: sınavdaki gibi.", "No calculator and no formula sheet, as in the exam."),
});
