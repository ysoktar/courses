// The question generator and the mock exams of this course: exact values and solutions are typed in as formulas.
import { t } from "../../../shared/js/ui.js";
import { formula } from "../../../shared/js/calc/input.js";
import { m } from "../../../shared/js/calc/math.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "ode", drills: DRILLS, exams: () => import("../mock-data.js"), text: (s) => m(s),
  entry: ({ label }) => formula({ label, name: "", vars: "xytsnrabcv" }),
  howto: t("Kâğıtta çözün, sonra cevabı formül olarak yazın: 2e^(3x)-1, x ln x, 5/2, e^(-t) cos(2t), 1/(s^2+4). Yazımın biçimi önemli değildir.", "Solve on paper, then type the answer as a formula: 2e^(3x)-1, x ln x, 5/2, e^(-t) cos(2t), 1/(s^2+4). Any correct form is accepted."),
  allowed: t("Hesap makinesi ve formül kâğıdı yok: sınavdaki gibi.", "No calculator and no formula sheet, as in the exam."),
});
