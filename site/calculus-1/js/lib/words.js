// The names of the rules used in a derivative, and the derivative as a list of steps
import { h, t } from "../../../shared/js/ui.js";
import { tex, isNum } from "../../../shared/js/calc/expr.js";
import { m } from "../../../shared/js/calc/math.js";

const NAMES = { constant: ["sabitin türevi 0", "a constant has derivative 0"], variable: ["x'in türevi 1", "the derivative of x is 1"], power: ["kuvvet kuralı", "power rule"], multiple: ["sabit çarpan dışarı", "constant factor comes out"], sum: ["toplam: terim terim", "sum: term by term"], product: ["çarpım kuralı", "product rule"], quotient: ["bölüm kuralı", "quotient rule"], exp: ["üstel fonksiyon", "exponential function"], function: ["bilinen türev", "known derivative"], general: ["logaritmik türev: tabanda da üste de x var", "logarithmic differentiation: x in base and exponent"] };
export const ruleName = (s) => `${t(...NAMES[s.rule])}${s.chain ? t(" + zincir kuralı", " + chain rule") : ""}`;
const d = (a) => { const s = tex(a); return `\\frac{d}{dx}\\left[${s}\\right]`; };
const by = (a) => (a.k === "+" || (a.k === "*" && isNum(a.a[0]) && a.a[0].v.n < 0n) || (a.k === "n" && a.v.n < 0n) ? `\\left(${tex(a)}\\right)` : tex(a));
/** One line that shows how the rule is used */
function line(s) {
  const D = d(s.of), r = tex(s.is), p = s.parts;
  switch (s.rule) {
    case "multiple": return `${D} = ${by(s.c)} \\cdot ${d(p[0].of)} = ${r}`;
    case "sum": return `${D} = ${r}`;
    case "product": return `${D} = \\underbrace{${tex(p[0].is)}}_{u'} \\cdot \\underbrace{${tex(s.v)}}_{v} + \\underbrace{${tex(s.u)}}_{u} \\cdot \\underbrace{${tex(p[1].is)}}_{v'}`;
    case "quotient": return `${D} = \\frac{\\overbrace{${by(p[0].is)}}^{u'} \\cdot ${by(s.v)} - ${by(s.u)} \\cdot \\overbrace{${by(p[1].is)}}^{v'}}{\\left(${tex(s.v)}\\right)^{2}}`;
    case "general": return `\\ln y = ${tex(s.log)}, \\quad \\frac{y'}{y} = ${tex(p[0].is)}, \\quad y' = ${r}`;
    default: return s.chain ? `${D} = \\underbrace{${tex(s.outer)}}_{${t("\\text{dış}", "\\text{outer}")}} \\cdot \\underbrace{${by(p[0].is)}}_{${t("\\text{iç}", "\\text{inner}")}} = ${r}` : `${D} = ${r}`;
  }
}
const plain = (s) => !s.parts.length || (s.rule === "multiple" && !s.parts[0].parts.length && ["variable", "power"].includes(s.parts[0].rule));
/** The steps one below the other, as text: "rule: \\(…\\)"; the outermost rule first, at most `most` lines */
export const stepLines = (s, most = 5) => { const out = [], go = (q) => { if (out.length < most) out.push(`${ruleName(q)}: \\(${line(q)}\\)`); q.parts.filter((x) => !plain(x)).forEach(go); }; go(s); return out; };
/** The steps as nested lists; the pieces that are clear at a glance are left out below the top. */
export function stepList(s, top = true) {
  const li = h("li", {}, h("span", { class: "dv-rule" }, ruleName(s)), h("div", { class: "dv-line" }, m(`\\(${line(s)}\\)`))), below = s.parts.filter((q) => !plain(q));
  if (below.length) li.append(h("ul", { class: "dv" }, below.map((q) => stepList(q, false))));
  return top ? h("ul", { class: "dv" }, li) : li;
}
