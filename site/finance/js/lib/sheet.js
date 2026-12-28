// A small spreadsheet cell: =PV(0,01;60;-450) in Turkish notation, =PV(0.01,60,-450) in English. Numbers, + − * / ^ %, brackets and the money functions.
import * as T from "./tvm.js";

const spread = (x) => x.flat(Infinity);
const discounted = (r, ...c) => spread(c).reduce((s, v, i) => s + v / (1 + r) ** (i + 1), 0);
/** name → [function, least arguments, most] */
export const FUNCTIONS = {
  FV: [T.fv, 3, 5], PV: [T.pv, 3, 5], PMT: [T.pmt, 3, 5], NPER: [T.nper, 3, 5], RATE: [T.rate, 3, 6], EFFECT: [T.effect, 2, 2], NOMINAL: [T.nominal, 2, 2],
  NPV: [discounted, 2, 60], IRR: [(...c) => T.irrs(spread(c))[0] ?? NaN, 1, 60], SUM: [(...c) => spread(c).reduce((a, b) => a + b, 0), 1, 60],
};
/** The names a Turkish spreadsheet uses */
export const TURKISH = { GD: "FV", BD: "PV", DEVRESEL_ÖDEME: "PMT", TAKSİT_SAYISI: "NPER", FAİZ_ORANI: "RATE", ETKİN: "EFFECT", NOMİNAL: "NOMINAL", NBD: "NPV", İÇ_VERİM_ORANI: "IRR", TOPLA: "SUM" };

export class CellError extends Error { constructor(code, at) { super(code); this.code = code; this.at = at; } }

/** The value of a formula. comma: the decimal mark is a comma and arguments are parted by semicolons. Throws CellError with a code. */
export function evaluate(text, comma = false) {
  let s = text.trim().replace(/^=/, "").replace(/−|–/g, "-").replace(/×/g, "*").replace(/÷/g, "/"), i = 0;
  if (!s) throw new CellError("empty");
  const sep = comma ? ";" : /;/.test(s) ? ";" : ",", mark = comma ? "[.,]" : "\\.", number = new RegExp(`(\\d+(?:${mark}\\d*)?|${mark}\\d+)`, "y"), word = /[\p{L}_][\p{L}\d_.]*/uy;
  const gap = () => { while (/\s/.test(s[i] ?? "")) i++; return s[i]; };
  const take = (re) => { gap(); re.lastIndex = i; const m = re.exec(s); if (m) i = re.lastIndex; return m?.[0]; };
  const eat = (c) => (gap() === c ? (i++, true) : false);
  const sum = () => { let v = term(); for (;;) { if (eat("+")) v += term(); else if (eat("-")) v -= term(); else return v; } };
  const term = () => { let v = signed(); for (;;) { if (eat("*")) v *= signed(); else if (eat("/")) v /= signed(); else return v; } };
  const signed = () => (eat("-") ? -signed() : eat("+") ? signed() : power()); // −2^2 is −4 here; spreadsheets differ, and the pages use brackets
  const power = () => { let v = atom(); while (eat("%")) v /= 100; return eat("^") ? v ** signed() : v; };
  const atom = () => {
    if (eat("(")) { const v = sum(); if (!eat(")")) throw new CellError("bracket", i); return v; }
    if (eat("{")) { const list = [sum()]; while (eat(sep)) list.push(sum()); if (!eat("}")) throw new CellError("bracket", i); return list; }
    const n = take(number); if (n) return Number(n.replace(",", "."));
    const w = take(word); if (!w) throw new CellError(i >= s.length ? "end" : "sign", i);
    const up = w.toLocaleUpperCase(comma ? "tr" : "en"), name = FUNCTIONS[up] ? up : FUNCTIONS[w.toUpperCase()] ? w.toUpperCase() : TURKISH[up], f = FUNCTIONS[name];
    if (!f) throw new CellError("name", w); if (!eat("(")) throw new CellError("bracket", i);
    const args = []; if (!eat(")")) for (;;) { args.push([sep, ")"].includes(gap()) ? 0 : sum()); if (eat(")")) break; if (!eat(sep)) throw new CellError(gap() === undefined ? "bracket" : "separator", i); }
    if (args.length < f[1] || args.length > f[2]) throw new CellError("count", name);
    return f[0](...args);
  };
  const v = sum(); if (gap() !== undefined) throw new CellError("sign", i);
  if (typeof v !== "number" || !Number.isFinite(v)) throw new CellError("value");
  return v;
}
