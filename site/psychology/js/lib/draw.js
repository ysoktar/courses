// Small helpers of this course's tools: SVG, a table, and waiting without outliving the page.
import { h } from "../../../shared/js/ui.js";
export { fmt } from "../../../shared/js/stats/plot.js";

export const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
export const svg = (w, hgt, label, ...c) => s("svg", { viewBox: `0 0 ${w} ${hgt}`, class: "tool-svg", role: "img", "aria-label": label }, ...c);
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const table = (head, rows) => h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: "tab" }, h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((r) => h("tr", {}, r.map((x, i) => h(i ? "td" : "th", {}, x)))))));
export const live = () => h("div", { "aria-live": "polite" });
