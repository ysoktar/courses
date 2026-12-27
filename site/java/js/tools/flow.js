// Data on its way: a stream pipeline step by step, and the bytes of values in a file.
import { h, t, button, choice, field, select, show, tool } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { bytesOf, ENDS, flow, STAGES } from "../lib/pipeline.js";

export function pipeline(host) {
  const SRC = [5, 2, 8, 3, 2, 6, 1];
  let pick = ["filterEven", "square", "limit2"], end = "toList", R;
  const code = h("pre", { class: "jcode" }), rows = h("div", { class: "pipe" }), say = h("p", { class: "say", role: "status" });
  const st = stepper((i) => {
    const names = pick.filter(Boolean), upTo = R.events.slice(0, i), last = upTo.at(-1), cols = names.map(() => []), out = [], src = SRC.map((x) => ({ x, c: "dim" }));
    let k = 0;
    for (const e of upTo) { if (e.what === "in") src[k++].c = "a"; else if (e.what === "out") out.push(e.x); else if (e.what === "release") { const at = cols[e.stage].findIndex((q) => q.c === "b" && q.x === e.x); cols[e.stage][at].c = "ok"; } else cols[e.stage].push({ x: e.x, y: e.y, c: e.what === "drop" ? "dim" : e.what === "hold" ? "b" : "ok" }); }
    const row = (name, cells, on) => h("div", { class: on ? "on" : "" }, h("code", {}, name), h("div", { class: "cells" }, cells.map((q) => h("span", { class: `cell ${q.c}` }, q.y !== undefined ? `${q.x}→${q.y}` : String(q.x)))));
    show(rows, row("stream()", src, last?.what === "in"), names.map((n, j) => row(`.${STAGES[n].code}`, cols[j], last?.stage === j && last.what !== "in")), end !== "none" && row(`.${ENDS[end]}`, out.map((x) => ({ x, c: "ok" })), last?.what === "out"));
    const T = { in: (e) => t(`Kaynaktan ${e.x} çekildi.`, `${e.x} is pulled from the source.`), pass: (e) => (e.y !== undefined ? t(`${e.x}, ${e.y} oldu.`, `${e.x} becomes ${e.y}.`) : t(`${e.x} geçti.`, `${e.x} passes.`)), drop: (e) => t(`${e.x} elendi.`, `${e.x} is dropped.`), hold: (e) => t(`sorted() ${e.x} değerini bekletiyor: en küçüğü bilmek için hepsini görmeli.`, `sorted() holds ${e.x}: it must see them all to know the smallest.`), release: (e) => t(`Sıradaki en küçük: ${e.x}.`, `The next smallest: ${e.x}.`), out: (e) => t(`${e.x} sona ulaştı.`, `${e.x} reaches the end.`) };
    const done = i === R.events.length;
    say.className = `say${done && end !== "none" ? " ok" : ""}`;
    say.textContent = end === "none" ? t("Uç işlem yok: hiçbir öğe çekilmez, hiçbir şey olmaz.", "No terminal operation: no element is pulled, nothing happens.") : done ? t(`Sonuç: ${JSON.stringify(R.result)}. ${SRC.length} öğenin ${R.pulled} tanesi çekildi.`, `Result: ${JSON.stringify(R.result)}. ${R.pulled} of ${SRC.length} elements were pulled.`) : last ? T[last.what](last) : t("Hazır.", "Ready.");
  }, { speed: 650 });
  const load = () => { const names = pick.filter(Boolean); R = flow(SRC, names, end); code.textContent = `  List.of(${SRC.join(", ")}).stream()${names.map((n) => `\n      .${STAGES[n].code}`).join("")}${end === "none" ? "" : `\n      .${ENDS[end]}`}`; st.load(R.events.length + 1); };
  const opts = [["", "–"], ...Object.entries(STAGES).map(([k, s]) => [k, s.code])];
  tool(host, { title: t("Bir akış nasıl akar?", "How a stream flows"), sub: t("Öğeler tek tek akar, aşama aşama değil. limit ve sorted'ın yerini değiştirin.", "Elements flow one by one, not stage by stage. Move limit and sorted around."), controls: [...pick.map((p, i) => select({ label: t(`${i + 1}. aşama`, `Stage ${i + 1}`), options: opts, value: p, onChange: (v) => { pick[i] = v; load(); } }).el), select({ label: t("Uç işlem", "Terminal"), options: Object.entries(ENDS).map(([k, s]) => [k, s || t("(yok)", "(none)")]), value: end, onChange: (v) => { end = v; load(); } }).el], body: [code, st.el, rows, say] });
  load();
}

export function bytes(host) {
  let type = "int", text = "1000";
  const out = h("div", {}), say = h("p", { class: "say", role: "status" }), hex = (b) => b.toString(16).padStart(2, "0");
  const cells = (list, cls) => h("div", { class: "cells" }, list.map((b) => h("span", { class: `cell ${cls}` }, hex(b))));
  const parse = () => (type === "int" ? (/^-?\d{1,10}$/.test(text.trim()) && Math.abs(Number(text)) < 2 ** 31 ? Number(text) : null) : type === "double" ? (Number.isNaN(Number(text.replace(",", "."))) || !text.trim() ? null : Number(text.replace(",", "."))) : type === "boolean" ? text.trim() === "true" : type === "char" ? text[0] ?? null : text);
  const draw = () => {
    const v = parse();
    if (v === null) { show(out); say.className = "say no"; say.textContent = t(`Bu bir ${type} değil.`, `This is not a ${type}.`); return; }
    const a = bytesOf(type, v), b = bytesOf("text", String(v)), name = type === "UTF" ? "writeUTF" : `write${type[0].toUpperCase()}${type.slice(1)}`;
    show(out, h("p", { class: "small" }, h("code", {}, `out.${name}(${type === "UTF" ? `"${v}"` : type === "char" ? `'${v}'` : v})`)), type === "UTF" ? h("div", { class: "cells" }, a.map((x, i) => h("span", { class: `cell ${i < 2 ? "b" : "a"}` }, hex(x)))) : cells(a, "a"), h("p", { class: "small" }, h("code", {}, `writer.print(${type === "UTF" ? `"${v}"` : v})`)), cells(b, "c"));
    say.className = "say"; say.textContent = t(`İkili: ${a.length} bayt. Metin: ${b.length} bayt.`, `Binary: ${a.length} byte${a.length > 1 ? "s" : ""}. Text: ${b.length} byte${b.length > 1 ? "s" : ""}.`) + (type === "UTF" ? t(" İlk iki bayt uzunluktur; Türkçe harfler iki bayt tutar.", " The first two bytes are the length; letters such as ş take two bytes.") : "");
  };
  const val = field({ label: t("Değer", "Value"), value: text, width: 12, onInput: (v) => { text = v; draw(); } });
  const START = { int: "1000", double: "0.1", boolean: "true", char: "A", UTF: "kuş" };
  tool(host, { title: t("Aynı değer, iki dosya", "The same value in two files"), sub: t("İkili dosyada bellekteki baytlar, metin dosyasında karakterler durur.", "A binary file holds the bytes of memory, a text file holds characters."), controls: [choice({ label: t("Tür", "Type"), value: type, options: Object.keys(START).map((k) => [k, k]), onChange: (v) => { type = v; val.value = text = START[v]; draw(); } }).el, val.el, button("1000000000", () => { type = "int"; val.value = text = "1000000000"; draw(); }, "small")], body: [out, say] });
  draw();
}
