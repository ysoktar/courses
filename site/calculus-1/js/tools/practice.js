// The question generator and the mock exams of this course: derivatives, integrals and exact values are typed as formulas.
import { t } from "../../../shared/js/ui.js";
import { formula } from "../../../shared/js/calc/input.js";
import { m } from "../../../shared/js/calc/math.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "calc1", drills: DRILLS, exams: () => import("../mock-data.js"), text: (s) => m(s),
  entry: ({ label }) => formula({ label, name: "", vars: "xc" }),
  howto: t("Kâğıtta çözün, sonra cevabı formül olarak yazın: 3x^2, sqrt(x), sin(2x), e^(-x), ln|x|, pi/4. Yazımın biçimi önemli değildir.", "Solve on paper, then type the answer as a formula: 3x^2, sqrt(x), sin(2x), e^(-x), ln|x|, pi/4. Any correct form is accepted."),
  allowed: t("Hesap makinesi ve formül kâğıdı yok: sınavdaki gibi.", "No calculator and no formula sheet, as in the exam."),
});
