// Code with choices in it: ⟪int¦long⟫ becomes a menu; ⟪1⟫ repeats the first choice.
import { h, t } from "./ui.js";

const SLOT = /⟪([^⟫]*)⟫/g;
/** The choices of a program and the program with some of them made. */
export function slots(src) {
  const list = [], parts = [];
  let at = 0;
  for (const m of src.matchAll(SLOT)) { parts.push(src.slice(at, m.index)); at = m.index + m[0].length; if (/^\d$/.test(m[1])) parts.push(Number(m[1]) - 1); else { parts.push(list.length); list.push(m[1].split("¦")); } }
  parts.push(src.slice(at));
  return { list, fill: (pick) => parts.map((p) => (typeof p === "number" ? list[p][pick[p]] : p)).join(""), parts };
}
/** The program as code with a menu at every choice. */
export function choices(src, changed, highlight) {
  const { list, fill, parts } = slots(src), pick = list.map(() => 0), selects = [], seen = new Set();
  const marked = parts.map((p) => (typeof p === "number" ? String.fromCharCode(0xe000 + p) : p)).join("");
  const lines = highlight(marked).map((l) => h("span", { class: "jl" }, l.length ? l.flatMap(([c, s]) => s.split(/([\ue000-\ue0ff])/).filter(Boolean).map((x) => {
    const k = x.charCodeAt(0) - 0xe000;
    if (k < 0 || k > 255 || x.length > 1) return c ? h("i", { class: `j-${c}` }, x) : x;
    if (seen.has(k)) { const echo = h("b", { class: "jecho" }); (selects[k].echo ??= []).push(echo); return echo; }
    seen.add(k);
    const el = h("select", { class: "jslot", "aria-label": t(`Seçim ${k + 1}`, `Choice ${k + 1}`), onchange: () => { pick[k] = el.selectedIndex; changed(); } }, list[k].map((o) => h("option", {}, o || t("(boş)", "(nothing)"))));
    selects[k] = el;
    return el;
  })) : "\u200b"));
  /** Shows the picks and returns the program they make. */
  const source = () => { selects.forEach((s, k) => { s.selectedIndex = pick[k]; for (const e of s.echo ?? []) e.textContent = list[k][pick[k]]; }); return fill(pick); };
  return { list, pick, lines, source, el: h("pre", { class: "jcode numbered" }, h("code", {}, lines)) };
}
