// A field for a formula: what was typed is read at once and shown back typeset, so a missing bracket is seen before it costs a point.
import { h, t, field, show } from "../ui.js";
import { parse, tex, compile } from "./expr.js";
import { m } from "./math.js";

const SAY = {
  empty: () => t("Bir formül yazın.", "Type a formula."),
  end: () => t("İfade yarım kaldı.", "The formula stops half-way."),
  bracket: () => t("Parantezler eşleşmiyor.", "The brackets do not match."),
  argument: () => t("Fonksiyonun içi boş: sin x ya da sin(2x) gibi yazın.", "The function has no argument: write sin x or sin(2x)."),
  zero: () => t("Sıfıra bölme var.", "There is a division by zero."),
  letter: (x, v = "x") => t(`“${x}” anlaşılmadı. Kullanılabilen harfler: ${v}; bilinen fonksiyonlar: sin, cos, tan, sec, ln, sqrt, arctan…`, `“${x}” was not understood. Letters you can use: ${v}; known functions: sin, cos, tan, sec, ln, sqrt, arctan…`),
  sign: (x) => t(`“${x}” işareti kullanılamaz.`, `The sign “${x}” cannot be used.`),
  place: (x) => t(`“${x}” burada olamaz.`, `“${x}” cannot stand here.`),
};
/** What is wrong with a typed formula, in words */
export const explain = (e, vars) => (SAY[e.code] ? SAY[e.code](e.at, vars && [...vars].join(", ")) : t("Formül okunamadı.", "The formula could not be read."));
/** { ast, f } or { error } */
export function read(text, vars = "x") { try { const ast = parse(text, vars); return { ast, f: compile(ast, vars) }; } catch (e) { return { error: explain(e, vars), empty: e.code === "empty" }; } }
/**
 * A formula field with its preview. onRead({ ast, f }) after every change that can be read.
 *   name: what stands before "=" in the preview; examples: formulas to try, as buttons
 */
export function formula({ label, value = "", vars = "x", name = "f(x)", width = 15, onRead, examples = [] }) {
  const out = h("p", { class: "fm-out", "aria-live": "polite" });
  let now = null;
  const paint = () => {
    const r = read(input.value, vars);
    if (r.error) { now = null; out.className = `fm-out${r.empty ? "" : " bad"}`; show(out, r.error); } else { now = r; out.className = "fm-out"; show(out, m(`\\(${name ? `${name} = ` : ""}${tex(r.ast).replace(/\+ c$/, "+ C")}\\)`)); }
    if (!now && !r.empty) input.input.setAttribute("aria-invalid", "true"); else input.input.removeAttribute("aria-invalid");
    return now;
  };
  const input = field({ label, value, width, onInput: () => { if (paint()) onRead?.(now); } });
  const el = h("div", { class: "fm" }, input.el, examples.length ? h("div", { class: "fm-ex" }, examples.map((x) => h("button", { type: "button", class: "chip-btn", onclick: () => { input.value = x; if (paint()) onRead?.(now); } }, x))) : null, out);
  paint();
  return { el, input: input.input, get text() { return input.value; }, get now() { return now; }, set value(v) { input.value = v; paint(); } };
}
