// The shared pieces of the tools, and how a chemical formula is written.
import { h } from "../../../shared/js/dom.js";
export * from "../../../shared/js/ui.js";

/** A formula as plain text, for menus and labels: H2SO4 → H₂SO₄, 2H2O → 2H₂O. */
export const plain = (f) => f.replace(/(?<=[A-Za-z)])\d+/g, (n) => [...n].map((d) => "₀₁₂₃₄₅₆₇₈₉"[d]).join(""));
/** A chemical formula as nodes: "SO4^2-" → SO₄²⁻ with real subscripts. A leading number is a coefficient. */
export function chem(text) {
  const out = h("span", { class: "chem" }), [body, charge] = text.split("^");
  let start = true;
  for (const m of body.matchAll(/(\d+)|(\D)/g)) {
    if (m[1] && !start) out.append(h("sub", {}, m[1])); else out.append(m[0]);
    start = m[1] ? false : /[·\s+→(]/.test(m[2]) && m[2] !== "(";
  }
  if (charge) out.append(h("sup", {}, charge.replace("-", "−")));
  return out;
}
