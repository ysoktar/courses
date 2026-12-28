// What the questions of the calculus courses are made of: exact values and formulas that are typed in, choices, facts and statements.
import { t } from "../ui.js";
import { G, choose } from "../questions.js";
import { claims, facts } from "../lp/questions.js";
import { compile, diff, parse, same, steps as derive, tex, value } from "./expr.js";
import { explain } from "./input.js";
import { stepLines } from "./words.js";

export { t, G, choose, parse, diff, tex };
export const M = (s) => `\\(${s}\\)`, T = (s, vars) => tex(typeof s === "string" ? parse(s, vars) : s);
export const F = (page, rows) => G(page, "Bilgi ve neden", "Facts and reasons", facts(rows)), C = (page, rows) => G(page, "Doğru mu, yanlış mı?", "True or false?", claims(rows));
const ast = (a, vars) => (typeof a === "string" ? parse(a, vars) : a);
const reading = (f, vars) => (typed) => { try { return f(ast(typed, vars)); } catch (e) { if (e.code === undefined) throw e; return { ok: null, say: explain(e, vars) }; } };
const near = (x, y, tol) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

/** An exact value: 7/6, sqrt(3)/2, pi/4, ln(3)/2. A decimal that is rounded well is right too. The last step is work = answer; an answer given as a decimal stays one. */
export function val(q, answer, steps, work) {
  const a = ast(String(answer), ""), y = value(a);
  if (!Number.isFinite(y)) throw new Error(`no value: ${answer}`);
  return { q, answer: a, value: y, steps: [...steps, M(`${work ? `${work} = ` : ""}${/^-?\d+\.\d+$/.test(answer) ? answer : tex(a)}`)], judge: (typed) => {
    let b; try { b = ast(typed, ""); } catch (e) { return { ok: null, say: e.code === "letter" ? t("Cevap bir sayı: 7/6, sqrt(3)/2, pi/4 ya da ln 3 gibi yazın.", "The answer is a number: type 7/6, sqrt(3)/2, pi/4 or ln 3.") : explain(e) }; }
    const x = value(b);
    if (near(x, y, 1e-9)) return { ok: true };
    if (/^\s*[-−]?\d+[.,]\d{2,}\s*$/.test(String(typed)) && Math.abs(x - y) <= Math.max(0.006, 0.002 * Math.abs(y))) return { ok: true, say: t(`Tam değeri ${M(tex(a))}.`, `The exact value is ${M(tex(a))}.`) };
    if (y !== 0 && near(x, -y, 1e-9)) return { ok: false, say: t("Büyüklüğü doğru, işareti ters.", "The size is right, the sign is wrong.") };
    if (y !== 0 && near(x, 1 / y, 1e-9)) return { ok: false, say: t("Kesri ters çevirmişsiniz.", "The fraction is upside down.") };
    return { ok: false, say: t("Yeniden deneyin ya da çözümü açın.", "Try again or open the solution.") };
  } };
}
/** A formula in x, or in the letters of vars; any way of writing it is right. */
export function form(q, answer, steps, name = "y'", vars = "x") {
  const a = ast(answer, vars);
  return { q, answer: a, steps: [...steps, M(`${name} = ${tex(a)}`)], judge: reading((b) => {
    if (same(a, b, vars)) return { ok: true };
    const k = ratio(b, a, vars);
    if (k && value(k) === -1) return { ok: false, say: t("İşareti ters.", "The sign is wrong.") };
    if (k) return { ok: false, say: t(`Yalnız bir sabit çarpan yanlış: yazdığınız, doğrusunun ${M(tex(k))} katı.`, `Only a constant factor is wrong: yours is ${M(tex(k))} times the right one.`) };
    return { ok: false, say: t("Yeniden deneyin ya da çözümü açın.", "Try again or open the solution.") };
  }, vars) };
}
/** The number k with a = k·b, as a formula, when it is a small fraction */
function ratio(a, b, vars = "x") {
  const f = compile(a, vars), g = compile(b, vars); let k = null;
  for (const x of [0.419, 0.731, 1.173, 2.237, 3.671, -0.577, -1.367]) { const at = [...vars].map((_, i) => x * (1 + 0.37 * i)), q = f(...at) / g(...at); if (!Number.isFinite(q)) continue; if (k === null) k = q; else if (Math.abs(q - k) > 1e-7 * Math.max(1, Math.abs(k))) return null; }
  if (!k) return null;
  for (let d = 1; d <= 36; d++) if (Math.abs(Math.round(k * d) / d - k) < 1e-7) return parse(`${Math.round(k * d)}/${d}`);
  return null;
}
/** The derivative of f, with the steps the rules take */
export const slope = (f, ask) => { const a = ast(f), s = derive(a); return form(`${ask ?? t("Türevini bulun:", "Find the derivative:")} ${M(`y = ${tex(a)}`)}`, s.is, stepLines(s)); };
/** An antiderivative F of f; +C may be left out or written. */
export function anti(f, F, steps, ask) {
  const a = ast(f), A = ast(F);
  if (!same(diff(A), a)) throw new Error(`${F} is not an integral of ${f}`);
  return { q: `${ask ?? t("İntegrali bulun:", "Find the integral:")} ${M(`\\int ${wrap(a)}\\,dx`)}`, answer: A, steps: [...steps, M(`\\int ${wrap(a)}\\,dx = ${tex(A)} + C`)], judge: (typed) => reading((b) => {
    const d = diff(b);
    if (same(d, a)) return { ok: true, say: /c\s*$/i.test(String(typed)) || typeof typed !== "string" ? undefined : t("Sınavda + C yazmayı unutmayın.", "Do not forget + C in the exam.") };
    const k = ratio(d, a);
    return { ok: false, say: k ? t(`Yazdığınızın türevi, integraldeki fonksiyonun ${M(tex(k))} katı: sabit çarpanı düzeltin.`, `The derivative of yours is ${M(tex(k))} times the function in the integral: correct the constant factor.`) : t(`Yazdığınızın türevini alın: ${M(tex(d))}. İntegraldeki fonksiyon bu değil.`, `Differentiate yours: ${M(tex(d))}. That is not the function in the integral.`) };
  })(typeof typed === "string" ? typed.replace(/\+\s*c\s*$/i, "") : typed) };
}
const wrap = (a) => (a.k === "+" ? `\\left(${tex(a)}\\right)` : tex(a));
/** Texts of numbers inside a typed formula: 3, (-3) */
export const b = (x) => (x < 0 ? `(${x})` : String(x));
export const sg = (r, lo, hi) => { let x = 0; while (!x) x = r.num(lo, hi, 1); return x; };
export const gcd = (a, c) => (c ? gcd(c, a % c) : Math.abs(a));
/** A quotient as text for a formula: 3/2, −4 */
export const fr = (p, q) => { const g = gcd(p, q) * Math.sign(q); return q / g === 1 ? `${p / g}` : `${p / g}/${q / g}`; };
