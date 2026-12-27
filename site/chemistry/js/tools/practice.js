// The practice generator and the mock exams of this course.
import { t } from "../lib/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

export const { drill, mock } = practice({
  nav: NAV, prefix: "chem", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: (ratio) => ([1000, 0.001].some((k) => Math.abs(ratio / k - 1) < 0.03) ? t("✗ 1000 kat fark var: birimlere bakın (J–kJ, mL–L).", "✗ Off by a factor of 1000: check the units (J–kJ, mL–L).") : undefined),
  howto: t("Sonuç %2 içinde kabul edilir. Kâğıtta çözün, sonra yazın.", "Answers within 2 % are accepted. Solve on paper first."),
  allowed: t("Hesap makinesi ve formül kâğıdı serbest.", "Calculator and formula sheet allowed."),
});
