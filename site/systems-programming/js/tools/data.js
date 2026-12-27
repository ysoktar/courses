// What bytes mean: an integer as bits in every type, and where the members of a structure lie.
import { h, t, button, field, select, show, tool } from "../../../shared/js/ui.js";
import { compile } from "../c/compile.js";
import { charText } from "../c/trace.js";
import { T, fit, show as typeName } from "../c/types.js";
import { messages } from "./c.js";

const TYPES = [["char", "char"], ["uchar", "unsigned char"], ["short", "short"], ["ushort", "unsigned short"], ["int", "int"], ["uint", "unsigned int"], ["long", "long"], ["ulong", "unsigned long"]];
export const range = (ty) => (ty.signed ? [-(2n ** BigInt(ty.size * 8 - 1)), 2n ** BigInt(ty.size * 8 - 1) - 1n] : [0n, 2n ** BigInt(ty.size * 8) - 1n]);
/** "0x41", "'A'", "-3", "1e2" is not one → BigInt or null */
export const readInt = (s) => { const x = s.trim(), c = /^'(\\?.)'$/.exec(x); if (c) return BigInt({ "\\n": 10, "\\t": 9, "\\0": 0 }[c[1]] ?? c[1].at(-1).charCodeAt(0)); const m = /^([-+]?)(0[xX][0-9a-fA-F]+|0[bB][01]+|\d+)$/.exec(x); if (!m) return null; const v = /^0\d/.test(m[2]) ? (/^[0-7]+$/.test(m[2]) ? BigInt(`0o${m[2].slice(1)}`) : null) : BigInt(m[2]); return v === null ? null : m[1] === "-" ? -v : v; };
export function bits(host) {
  const d = host.dataset, out = h("div", { class: "jresult" }), value = field({ label: t("Değer", "Value"), value: d.value ?? "300", width: 12, onInput: () => { v = readInt(value.value); draw(); } }), from = select({ label: t("Türü", "Its type"), options: TYPES, value: d.from ?? "int", onChange: () => draw() }), to = select({ label: t("Dönüştür", "Convert to"), options: TYPES, value: d.to ?? "char", onChange: () => draw() }); let v = readInt(value.value);
  const row = (x, ty, flip) => { const n = ty.size * 8, u = BigInt.asUintN(n, x), s = u.toString(2).padStart(n, "0"); return h("div", { class: "bt-row" }, Array.from({ length: ty.size }, (_, b) => h("span", { class: "bt-byte" }, [...s.slice(b * 8, b * 8 + 8)].map((c, i) => { const k = b * 8 + i; return h("button", { type: "button", class: `${c === "1" ? "one" : ""}${ty.signed && !k ? " sign" : ""}`, title: ty.signed && !k ? t(`işaret biti: −2^${n - 1}`, `sign bit: −2^${n - 1}`) : `2^${n - 1 - k}`, disabled: !flip, onclick: () => flip(BigInt(n - 1 - k)) }, c); })))); };
  const facts = (x, ty) => { const u = BigInt.asUintN(ty.size * 8, x), [lo, hi] = range(ty); return h("p", { class: "small bt-facts" }, h("b", {}, String(x)), h("code", {}, `0x${u.toString(16).toUpperCase()}`), x >= 0n && h("code", {}, `0${u.toString(8)}`), x >= 0n && x < 127n && h("code", {}, `'${charText(Number(x))}'`), h("span", { class: "muted" }, `${ty.size} ${t("bayt", ty.size > 1 ? "bytes" : "byte")}: ${lo} … ${hi}`)); };
  const draw = () => {
    if (v === null) { show(out, h("p", { class: "say no" }, t("Bir tam sayı yazın: 300, -1, 0x7F, 'A'", "Type an integer: 300, -1, 0x7F, 'A'"))); return; }
    const a = T[from.value], b = T[to.value], x = BigInt(fit(v, a)), y = BigInt(fit(x, b)), name = (k) => TYPES.find(([q]) => q === k)[1];
    show(out, x !== v && h("p", { class: "say no" }, t(`${v} bir ${name(from.value)} içine sığmaz; en alttaki ${a.size * 8} bit kalır.`, `${v} does not fit into ${name(from.value)}; the lowest ${a.size * 8} bits stay.`)), h("p", { class: "jhead" }, name(from.value)), row(x, a, (k) => { v = BigInt(fit(BigInt.asUintN(a.size * 8, x) ^ (1n << k), a)); value.value = String(v); draw(); }), facts(x, a),
      h("p", { class: "jhead" }, `(${name(to.value)})`), row(y, b), facts(y, b), h("p", { class: `say ${x === y ? "ok" : "no"}`, role: "status" }, x === y ? t("Değer aynı kaldı.", "The value stayed the same.") : b.size < a.size ? t("Baştaki baytlar atıldı; değer değişti.", "The leading bytes were cut off; the value changed.") : b.size > a.size ? t("İşaret biti kopyalanarak genişledi; işaretsiz okununca değer değişti.", "It was widened with copies of the sign bit; read as unsigned, the value changed.") : t("Bitler aynı, yalnız başka okunuyor.", "The same bits, read in another way.")));
  };
  host.replaceChildren(); tool(host, { title: d.title || t("Bitlerden değere", "From bits to a value"), sub: t("Bitlere basarak değiştirin; sonra başka bir türe dönüştürün.", "Press the bits to flip them; then convert to another type."), controls: [value.el, from.el, to.el], body: [out] }); draw();
}

/** The members of a structure → { size, align, fields: [{ name, type, off, size }] } or { error } */
export function layout(body) {
  const src = `typedef char *String;\nstruct S {\n${body}\n} s;\nint main(void) { return 0; }\n`, c = compile([["main.c", src]], { open: () => null, link: false }); if (!c.ok) return { error: { ...c, text: c.text, list: c.list.map((x) => ({ ...x, line: x.line - 2 })) } };
  const g = c.units[0].globals.find((x) => x.name === "s"), ty = g.ty.self ?? g.ty; return { size: ty.size, align: ty.align, fields: ty.fields.map((f) => ({ name: f.name, type: typeName(f.ty), off: f.off, size: f.ty.size, align: f.ty.align })) };
}
export function struct(host) {
  const d = host.dataset, start = host.querySelector("pre")?.textContent.replace(/\s+$/, "") ?? "char grade;\nint id;\nchar passed;\ndouble average;", out = h("div", { class: "jresult" }), area = h("textarea", { class: "jstdin", rows: Math.max(4, start.split("\n").length + 1), spellcheck: "false", "aria-label": t("Yapının üyeleri", "Members of the structure"), oninput: () => draw() }, start);
  const draw = () => {
    const r = layout(area.value); if (r.error) { show(out, messages(r.error)); return; } const cells = Array(r.size).fill(null); r.fields.forEach((f, i) => cells.fill(i, f.off, f.off + f.size)); const pad = cells.filter((c) => c === null).length, shown = Math.min(r.size, 128);
    show(out, h("div", { class: "st-grid" }, Array.from({ length: Math.ceil(shown / 8) }, (_, l) => [h("small", {}, l * 8), h("div", { class: "st-line" }, Array.from({ length: 8 }, (_, k) => { const i = l * 8 + k, c = cells[i]; return i >= r.size ? h("span", { class: "none" }) : h("span", { class: c === null ? "pad" : `f${c % 6}${cells[i - 1] !== c || !k ? " first" : ""}`, title: c === null ? t("dolgu", "padding") : `${r.fields[c].name}: ${i - r.fields[c].off}` }, c !== null && (r.fields[c].off === i || !k) ? r.fields[c].name : ""); }))])),
      h("table", { class: "simple" }, h("thead", {}, h("tr", {}, [t("Üye", "Member"), t("Tür", "Type"), t("Başlangıç", "Offset"), t("Boyut", "Size"), t("Hizalama", "Alignment")].map((s) => h("th", {}, s)))), h("tbody", {}, r.fields.map((f) => h("tr", {}, h("td", {}, h("code", {}, f.name)), h("td", {}, h("code", {}, f.type)), h("td", {}, f.off), h("td", {}, f.size), h("td", {}, f.align))))),
      h("p", { class: "say", role: "status" }, h("code", {}, "sizeof"), ` = ${r.size} · `, t(`üyelerin toplamı ${r.size - pad}, dolgu ${pad} bayt · hizalama ${r.align}`, `sum of the members ${r.size - pad}, padding ${pad} bytes · alignment ${r.align}`)));
  };
  const sort = button(t("Büyükten küçüğe sırala", "Sort by size"), () => { const r = layout(area.value); if (r.error) return; const l = area.value.split("\n").filter((x) => x.trim()), at = (s) => r.fields.find((f) => new RegExp(`\\b${f.name}\\b`).test(s))?.align ?? 0; area.value = l.map((s, i) => [s, i]).sort((a, b) => at(b[0]) - at(a[0]) || a[1] - b[1]).map(([s]) => s).join("\n"); draw(); }, "small"), reset = button(t("İlk hâli", "Reset"), () => { area.value = start; draw(); }, "small");
  host.replaceChildren(); tool(host, { title: d.title || t("Yapının bellekteki yeri", "A structure in memory"), sub: t("Üyeleri değiştirin ya da yerlerini değiştirin. Taralı baytlar dolgudur.", "Change the members or their order. Hatched bytes are padding."), controls: [sort, reset], body: [h("div", { class: "jpair" }, area, out)] }); draw();
}
