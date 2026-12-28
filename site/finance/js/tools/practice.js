// The question generator and the mock exams of this course.
import { t } from "../../../shared/js/ui.js";
import { practice } from "../../../shared/js/practice.js";
import { DRILLS } from "../drill-data.js";
import { NAV } from "../nav.js";

const near = (a, b) => Math.abs(a / b - 1) < 0.02;
export const { drill, mock } = practice({
  nav: NAV, prefix: "fin", drills: DRILLS, exams: () => import("../mock-data.js"),
  hint: (q) => (near(q, 0.01) ? t("✗ Yüzde olarak yazın: 0,12 değil 12.", "✗ Type it in per cent: 12 and not 0.12.") : near(q, 100) ? t("✗ 100 kat büyük: yüzdeyi iki kez mi aldınız?", "✗ 100 times too large: did you take the per cent twice?") : near(q, 0.001) ? t("✗ Binlik ayırmak için nokta kullanmayın: 12500 yazın.", "✗ Do not use a mark for thousands: type 12500.") : near(q, 12) || near(q, 1 / 12) ? t("✗ 12 kat fark var: ay ile yılı karıştırmış olabilirsiniz.", "✗ It is off by a factor of 12: months and years may be mixed up.") : undefined),
  howto: t("Hesap makinesi kullanabilirsiniz. Önce zaman çizelgesini çizin, sonra yazın.", "You may use a calculator. Draw the time line first, then type."),
  allowed: t("Hesap makinesi ve formül kâğıdı serbest.", "A calculator and the formula sheet are allowed."),
});
