// Coloured code and an editor over it: a transparent text area above the coloured lines.
import { h } from "../ui.js";

export const codeLines = (src, highlight) => highlight(src).map((l) => h("span", { class: "jl" }, l.length ? l.map(([c, s]) => (c ? h("i", { class: `j-${c}` }, s) : s)) : "\u200b"));
export const codeBlock = (src, highlight, cls = "") => h("pre", { class: `jcode ${cls}`.trim(), tabindex: "0" }, h("code", {}, codeLines(src.replace(/\s+$/, ""), highlight)));

/** indent: spaces a new block gets after a line that matches opens (with 4, Backspace takes a whole step back)
 * → { el, value, lang, area, mark(lines), goto(line) } · run: Ctrl-Enter */
export function editor({ value = "", highlight, label, run = null, change = null, indent = 2, opens = /(\{|\b(then|do|else))\s*$/ }) {
  const area = h("textarea", { spellcheck: "false", autocapitalize: "off", autocomplete: "off", wrap: "off", "aria-label": label, rows: 1 }), back = h("code", { "aria-hidden": "true" }), el = h("div", { class: "jedit" }, h("pre", { class: "jcode numbered" }, back), area);
  let colours = highlight;
  const paint = () => { back.replaceChildren(...codeLines(area.value, colours)); area.style.width = "100%"; area.style.width = `${Math.max(area.scrollWidth, el.clientWidth - 2)}px`; };
  const mark = (lines) => { [...back.children].forEach((x, i) => x.classList.toggle("bad", lines.includes(i + 1))); };
  const edited = () => { paint(); change?.(area.value); };
  area.addEventListener("input", edited);
  area.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run?.(); return; }
    const { selectionStart: a, selectionEnd: b } = area;
    if (e.key === "Enter" && !e.shiftKey) { const s = area.value.slice(0, a), ind = /[^\n]*$/.exec(s)[0].match(/^\s*/)[0] + (opens.test(s) ? " ".repeat(indent) : ""); if (ind) { e.preventDefault(); area.setRangeText(`\n${ind}`, a, b, "end"); edited(); } }
    if (e.key === "Backspace" && indent > 2 && a === b && /(^|\n) +$/.test(area.value.slice(0, a))) { const n = (/ +$/.exec(area.value.slice(0, a))[0].length - 1) % indent + 1; if (n > 1) { e.preventDefault(); area.setRangeText("", a - n, b, "end"); edited(); } }
    if (e.key === "}" && a === b && /(^|\n) {2,}$/.test(area.value.slice(0, a))) { e.preventDefault(); area.setRangeText("}", a - 2, b, "end"); edited(); }
  });
  area.value = value; new ResizeObserver(() => { if (el.clientWidth) paint(); }).observe(el); paint();
  return { el, area, mark, get value() { return area.value; }, set value(v) { area.value = v; paint(); }, set highlight(f) { colours = f; paint(); },
    goto(line) { mark([line]); area.focus(); const at = area.value.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0); area.setSelectionRange(at, at); } };
}
