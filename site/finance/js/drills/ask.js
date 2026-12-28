// What the questions of this course are made of: calculations, spreadsheet formulas, facts and statements.
import { EN, t } from "../../../shared/js/ui.js";
import { G } from "../../../shared/js/questions.js";
import { claims, facts } from "../../../shared/js/lp/questions.js";
import { num, pct, typed } from "../lib/text.js";

export const P = (percent, d = 2) => pct(percent / 100, d), money = (r, lo = 2, hi = 40, step = 1000) => r.num(lo, hi, 1) * step, round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
/** A calculation; the last step is work = answer. Money may be off by 0.2 %, a percentage by 0.05 points. */
export const calc = (q, answer, unit, steps, work) => ({ q, answer, unit, tol: 0.002, tolAbs: unit === "%" ? 0.05 : 0.01, steps: [...steps, `${work} = ${unit === "%" ? P(answer) : `${num(answer)} ${unit}`.trim()}`] });
/** A spreadsheet formula in the notation of the page */
export const xl = (name, ...a) => `=${name}(${a.map((x) => typed(round(x, 6))).join(EN ? "," : ";")})`;
export const F = (page, rows) => G(page, "Bilgi ve neden", "Facts and reasons", facts(rows)), C = (page, rows) => G(page, "Doğru mu, yanlış mı?", "True or false?", claims(rows));
export const YEARS = (n) => t(`${n} yıl`, n === 1 ? "one year" : `${n} years`);
/** A factor such as 1,08 or 1,015, without zeros at the end; at least two decimals */
export const by = (x) => num(x, Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? 2 : 3);
/** Negative numbers stand in brackets inside a calculation */
export const br = (x, d = 0) => (x < 0 ? `(${num(x, d)})` : num(x, d));
