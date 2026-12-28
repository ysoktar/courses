// Money, percentages and tables in the reader's notation: 12.345,67 and %4,5 on Turkish pages, 12,345.67 and 4.5% on English ones.
import { h, EN } from "../../../shared/js/ui.js";

export const num = (x, d = 2) => (Number.isFinite(x) ? (Math.abs(x) < 0.5 / 10 ** d ? 0 : x).toLocaleString(EN ? "en-US" : "tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−") : x > 0 ? "∞" : "–");
export const tl = (x, d = 2) => `${num(x, d)} TL`;
/** Whole amounts without kuruş, others with */
export const sum = (x) => tl(x, Number.isInteger(x) ? 0 : 2);
/** 0.125 → %12,5 / 12.5%, at most d decimals */
export const pct = (x, d = 2) => { if (!Number.isFinite(x)) return "–"; const s = (Math.abs(x * 100) < 0.5 / 10 ** d ? 0 : x * 100).toLocaleString(EN ? "en-US" : "tr-TR", { maximumFractionDigits: d }).replace("-", "−"); return EN ? `${s}%` : s[0] === "−" ? `−%${s.slice(1)}` : `%${s}`; };
/** A number as it is typed into a cell */
export const typed = (x) => String(x).replace(".", EN ? "." : ",");
export const table = (head, rows, cls = "") => h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: `tab ${cls}`.trim() }, head && h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, rows.filter(Boolean).map((r) => { const [cells, name] = Array.isArray(r) ? [r] : [r.cells, r.cls]; return h("tr", { class: name }, cells.map((x, i) => h(i ? "td" : "th", {}, x))); }))));
