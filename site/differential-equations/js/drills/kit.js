// Shared by the question files: equations written from their coefficients, and answers that carry their own check.
import { M, form } from "../../../shared/js/calc/ask.js";
import { parse, tex } from "../../../shared/js/calc/expr.js";

/** Σ cᵢ·textᵢ as a typed formula: sum([1,"y''"],[-3,"y'"],[0,"y"]) → y''-3y' */
export const sum = (...parts) => parts.filter(([c]) => c !== 0).map(([c, s], i) => { const a = Math.abs(c); return `${c < 0 ? "-" : i ? "+" : ""}${s === "" ? a : a === 1 ? s : `${a}${/^[\d(]/.test(s) ? "*" : ""}${s}`}`; }).join("") || "0";
const LETTER = { p: "y'", q: "y''", r: "y'''", s: "y^{(4)}" };
/** One side of an equation as TeX: y', y'' … are read as letters and put back */
const side = (s, x) => tex(parse(s.replace(/y''''/g, " s ").replace(/y'''/g, " r ").replace(/y''/g, " q ").replace(/y'/g, " p "), `${x}ypqrs`)).replace(/\\[a-zA-Z]+|[pqrs]/g, (c) => LETTER[c] ?? c).replace(/(y'+|y\^\{\(4\)\}|\by) (x(?:\^\{\d+\})?)(?![a-z^])/g, "$2 $1");
export const eqTex = (eq, x = "x") => eq.split("=").map((s) => side(s, x)).join(" = ");
/** An initial value problem; conds: [["y(0)", 2], …]. The answer is one formula; check lets the tests put it into the equation. */
export function ivp(eq, conds, y, steps, x = "x", ask = "") {
  const q = form(`${ask}${M(`${eqTex(eq, x)}, \\quad ${conds.map(([a, b]) => `${a} = ${typeof b === "number" ? b : tex(parse(b, ""))}`).join(",\\; ")}`)}. ${M(`y(${x})`)}?`, y, steps, "y", x);
  return { ...q, check: { eq, y, x, conds } };
}
/** e^{kx} for a typed formula; "1" for k = 0 */
export const ex = (k, x = "x") => (k === 0 ? "1" : k === 1 ? `e^${x}` : k === -1 ? `e^(-${x})` : `e^(${k}${x})`);
export const k1 = (k) => (k === 1 ? "" : k === -1 ? "-" : String(k));
