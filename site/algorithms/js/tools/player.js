// The player of this course: pseudocode beside the picture, and the names of what the steps count.
import { h, t, fmt } from "../../../shared/js/ui.js";
import { codePanel, player as play, said } from "../../../shared/stage/player.js";
import { highlight } from "../lang/highlight.js";

const COUNTS = { compares: ["karşılaştırma", "comparisons"], moves: ["yazma", "writes"], swaps: ["yer değiştirme", "swaps"], calls: ["çağrı", "calls"], pushes: ["push", "pushes"], pops: ["pop", "pops"], edges: ["bakılan kenar", "edges looked at"], writes: ["iyileşme", "improvements"] };
export const codeLines = (src) => highlight(said(src)).map((l) => h("span", { class: "jl" }, l.length ? l.map(([c, s]) => (c ? h("i", { class: `j-${c}` }, s) : s)) : "\u200b"));
export const codeBlock = (src, cls = "") => h("pre", { class: `jcode ${cls}`.trim(), tabindex: "0" }, h("code", {}, codeLines(src.replace(/\s+$/, ""))));
export const player = (label, options = {}) => play(label, { code: codePanel(codeLines, t("Sözde kod", "Pseudocode")), counts: COUNTS, ...options });
/** A whole number as it is written: 81667, not 81667,0. */
export const whole = (n) => (Number.isInteger(n) || Math.abs(n) >= 1000 ? String(Math.round(n)) : fmt(n, 3));
