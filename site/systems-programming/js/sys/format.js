// Numbers and text in the way of printf, for the shell and for C.
/** @param flags { minus, plus, space, zero, alt } */
export function pad(s, width, flags, sign = "") {
  const body = sign + s;
  if (body.length >= width) return body;
  if (flags.minus) return body.padEnd(width);
  return flags.zero ? sign + s.padStart(width - sign.length, "0") : body.padStart(width);
}
/** C rounds a tie to the even digit, JavaScript upwards. */
const even = (s, long) => { const [a, e] = s.split("e"), m = long.split("e")[0]; if (!/^50*$/.test(m.slice(a.includes(".") ? a.length : a.length + 1))) return s; const cut = m.slice(0, a.length); return Number(cut.at(-1)) % 2 === 0 && cut !== a ? cut + (e ? `e${e}` : "") : s; };
const exact = (v, prec) => { // toFixed is wrong above 1e21 and limited to 100 digits
  if (Math.abs(v) < 1e21 && prec < 40) return even(v.toFixed(prec), v.toFixed(prec + 60));
  if (Math.abs(v) < 1e21) return v.toFixed(Math.min(prec, 100)) + "0".repeat(Math.max(0, prec - 100));
  return BigInt(v).toString() + (prec ? `.${"0".repeat(prec)}` : "");
};
const expo = (v, prec) => (prec < 40 ? even(v.toExponential(prec), v.toExponential(prec + 60)) : v.toExponential(Math.min(prec, 100))).replace(/e([+-])(\d)$/, "e$10$2");
export function double(v, conv, { prec = null, width = 0, flags = {} } = {}) {
  const low = conv.toLowerCase(), neg = v < 0 || Object.is(v, -0), a = Math.abs(v), sign = neg ? "-" : flags.plus ? "+" : flags.space ? " " : "", big = conv !== low;
  let s;
  if (!Number.isFinite(v)) { s = Number.isNaN(v) ? "nan" : "inf"; return pad(big ? s.toUpperCase() : s, width, { ...flags, zero: false }, Number.isNaN(v) ? "" : sign); }
  const p = prec ?? 6;
  if (low === "f") s = exact(a, p);
  else if (low === "e") s = expo(a, p);
  else {
    const P = p || 1, x = a === 0 ? 0 : Number(a.toExponential(P - 1).split("e")[1]);
    s = x < -4 || x >= P ? expo(a, P - 1) : exact(a, P - 1 - x);
    if (!flags.alt && s.includes(".")) s = s.replace(/\.?0+(?=e|$)/, "");
  }
  if (flags.alt && !s.includes(".")) s += ".";
  return pad(big ? s.toUpperCase() : s, width, flags, sign);
}
/** v: BigInt, already in the range of its type. */
export function integer(v, conv, { prec = null, width = 0, flags = {} } = {}) {
  const neg = v < 0n, a = neg ? -v : v;
  let s = conv === "x" ? a.toString(16) : conv === "X" ? a.toString(16).toUpperCase() : conv === "o" ? a.toString(8) : a.toString();
  if (prec === 0 && a === 0n) s = "";
  if (prec != null) s = s.padStart(prec, "0");
  if (flags.alt && conv === "o" && s[0] !== "0") s = `0${s}`;
  const sign = "di".includes(conv) ? (neg ? "-" : flags.plus ? "+" : flags.space ? " " : "") : flags.alt && a !== 0n && conv !== "o" && conv !== "u" ? `0${conv}` : "";
  return pad(s, width, prec != null ? { ...flags, zero: false } : flags, sign);
}
export const SPEC = /%([-+ #0]*)(\*|\d+)?(?:\.(\*|-?\d*))?(hh|h|ll|l|z|j|t|L)?([a-zA-Z%])/y;
export const flagsOf = (s) => ({ minus: s.includes("-"), plus: s.includes("+"), space: s.includes(" "), zero: s.includes("0") && !s.includes("-"), alt: s.includes("#") });
