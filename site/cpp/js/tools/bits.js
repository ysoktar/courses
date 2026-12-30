// How a number lies in memory. number: an integer in 8 to 64 bits, signed or not; floating: sign, exponent and fraction of a double or float.
import { h, t, field, select, tool } from "../../../shared/js/ui.js";

const TYPES = { "std::int8_t": [8, true], "std::uint8_t": [8, false], short: [16, true], "unsigned short": [16, false], int: [32, true], unsigned: [32, false], "long long": [64, true], "std::size_t": [64, false] };
/** What a type keeps of a whole number. */
export const wrap = (v, bits, signed) => (signed ? BigInt.asIntN(bits, v) : BigInt.asUintN(bits, v));
const row = (bits, cls = () => "") => h("div", { class: "b-bits" }, bits.match(/.{1,8}/g).map((byte, k) => h("span", { class: "b-byte" }, [...byte].map((b, i) => h("i", { class: `${b === "1" ? "one" : ""} ${cls(k * 8 + i)}` }, b)))));

export function number(host) {
  const num = field({ label: t("Sayı", "Number"), value: host.dataset.value ?? "300", width: 14, onInput: () => draw() }), type = select({ label: t("Tür", "Type"), options: Object.keys(TYPES).map((x) => [x, x]), value: host.dataset.type ?? "std::int8_t", onChange: () => draw() }), out = h("div", { role: "status" });
  const draw = () => {
    let v; try { v = BigInt(num.value.trim().replace(/^\+/, "")); } catch { out.replaceChildren(h("p", { class: "say no" }, t("Bir tam sayı yazın.", "Write a whole number."))); return; }
    const [bits, signed] = TYPES[type.value], kept = wrap(v, bits, signed), lo = signed ? -(1n << BigInt(bits - 1)) : 0n, hi = signed ? (1n << BigInt(bits - 1)) - 1n : (1n << BigInt(bits)) - 1n;
    out.replaceChildren(row(BigInt.asUintN(bits, v).toString(2).padStart(bits, "0"), (i) => (signed && !i ? "sign" : "")), h("p", {}, h("code", {}, type.value), t(` ${bits} bit, ${lo} … ${hi}. `, ` ${bits} bits, ${lo} … ${hi}. `), kept === v ? t("Sayı sığar.", "The number fits.") : h("b", {}, t(`Sığmaz: içinde ${kept} kalır.`, `It does not fit: ${kept} is left.`))));
  };
  tool(host, { title: host.dataset.title ?? t("Bir tam sayının bitleri", "The bits of an integer"), controls: [num.el, type.el], body: [out] }); draw();
}
/** A double as its bits → { bits, sign, exp, frac, exact } */
export function pieces(x, single) {
  const b = new DataView(new ArrayBuffer(8)); if (single) b.setFloat32(0, x); else b.setFloat64(0, x);
  const n = single ? 32 : 64, bits = (single ? BigInt(b.getUint32(0)) : b.getBigUint64(0)).toString(2).padStart(n, "0"), e = single ? 8 : 11, v = single ? Math.fround(x) : x;
  return { bits, sign: bits[0], exp: parseInt(bits.slice(1, 1 + e), 2) - (single ? 127 : 1023), e, value: v, exact: exactly(v) };
}
/** The decimal digits a binary fraction really has. */
export function exactly(x) {
  if (!Number.isFinite(x)) return String(x); let k = 0, y = Math.abs(x); while (y !== Math.floor(y) && k < 1100) { y *= 2; k++; }
  const s = (BigInt(y) * 5n ** BigInt(k)).toString().padStart(k + 1, "0"), a = k ? `${s.slice(0, -k)}.${s.slice(-k)}` : s; return (x < 0 ? "-" : "") + a;
}
export function floating(host) {
  const num = field({ label: t("Sayı", "Number"), value: host.dataset.value ?? "0.1", width: 14, onInput: () => draw() }), type = select({ label: t("Tür", "Type"), options: [["double", "double"], ["float", "float"]], value: "double", onChange: () => draw() }), out = h("div", { role: "status" });
  const draw = () => {
    const x = Number(num.value.replace(",", ".")); if (num.value.trim() === "" || Number.isNaN(x)) { out.replaceChildren(h("p", { class: "say no" }, t("Bir sayı yazın.", "Write a number."))); return; }
    const p = pieces(x, type.value === "float"); out.replaceChildren(row(p.bits, (i) => (!i ? "sign" : i <= p.e ? "exp" : "")), h("p", { class: "small muted" }, t(`işaret · üs (${p.exp}) · kesir`, `sign · exponent (${p.exp}) · fraction`)), h("p", {}, t("Bellekteki sayı tam olarak: ", "The number in memory is exactly: "), h("code", { class: "b-long" }, p.exact)));
  };
  tool(host, { title: host.dataset.title ?? t("Bir ondalıklı sayının bitleri", "The bits of a floating-point number"), controls: [num.el, type.el], body: [out] }); draw();
}
