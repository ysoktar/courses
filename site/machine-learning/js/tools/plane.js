// The plane that most tools of this course draw on: examples of two classes, shaded regions, lines.
import { fix, h, t } from "../../../shared/js/ui.js";
import { s } from "../../../shared/js/drawing.js";

/** A number as text with at most d decimals. */
export const num = (x, d = 3) => fix(x, d).replace(/([.,]\d*?)0+$/, "$1").replace(/[.,]$/, "");
/** An editable copy of numbers typed as "1, 2, 3" or "1 2,5 3" (with ; or spaces between them a comma is a decimal mark). */
export const numbers = (text) => { const q = text.trim().replace(/−/g, "-"); if (!q) return []; return (/;|\d\s+-?\d/.test(q) && !/,\s/.test(q) ? q.replace(/,/g, ".").split(/[;\s]+/) : q.split(/[,;\s]+/)).filter(Boolean).map(Number); };
export const COLORS = ["#2f7fc4", "#d2662b", "#3c9a55", "#8a5cc4", "#c09a16", "#c4457c"];

/**
 * @param {object} o
 *   x, y      [from, to]
 *   pts       [{ x, y, plus, r?, name?, faded? }]     ● for plus, ■ for minus
 *   under, over   [(P, Q) => nodes]                   P and Q turn coordinates into places
 *   onPick    (x, y) => …                             a tap on the plane
 */
export function plane({ x = [0, 10], y = [0, 10], w = 340, height = w, pts = [], under = [], over = [], onPick, label = t("Noktalar", "Points"), names = ["x₁", "x₂"] }) {
  const L = 26, B = names[0] ? 34 : 24, T = names[1] ? 22 : 10, R = 10, P = (v) => L + ((v - x[0]) / (x[1] - x[0])) * (w - L - R), Q = (v) => height - B - ((v - y[0]) / (y[1] - y[0])) * (height - T - B), step = (a) => { const d = a[1] - a[0]; return d > 60 ? 20 : d > 30 ? 10 : d > 12 ? 5 : d > 6 ? 2 : d > 2.5 ? 1 : 0.5; }, marks = (a) => { const q = step(a), out = []; for (let v = Math.ceil(a[0] / q) * q; v <= a[1] + 1e-9; v += q) out.push(v); return out; };
  const id = `p${Math.random().toString(36).slice(2, 8)}`, svg = s("svg", { viewBox: `0 0 ${w} ${height}`, class: `pts${onPick ? " pick" : ""}`, role: "img", "aria-label": label },
    s("clipPath", { id }, s("rect", { x: P(x[0]), y: Q(y[1]), width: P(x[1]) - P(x[0]), height: Q(y[0]) - Q(y[1]) })), s("rect", { x: P(x[0]), y: Q(y[1]), width: P(x[1]) - P(x[0]), height: Q(y[0]) - Q(y[1]), class: "bg" }),
    marks(x).map((v) => s("text", { x: P(v), y: height - B + 15, class: "ax", "text-anchor": "middle" }, num(v))), marks(y).map((v) => s("text", { x: L - 5, y: Q(v) + 4, class: "ax", "text-anchor": "end" }, num(v))),
    s("text", { x: w - R, y: height - 3, class: "ax nm", "text-anchor": "end" }, names[0]), s("text", { x: L - 5, y: 11, class: "ax nm" }, names[1]),
    s("g", { "clip-path": `url(#${id})` }, under.map((f) => f(P, Q))),
    pts.map((p) => { const r = p.r ?? 6; return s("g", { class: p.faded ? "faded" : null }, p.plus ? s("circle", { cx: P(p.x), cy: Q(p.y), r, class: "pa" }) : s("rect", { x: P(p.x) - r * 0.92, y: Q(p.y) - r * 0.92, width: r * 1.84, height: r * 1.84, rx: 1.5, class: "pb" }), p.name && s("text", { x: P(p.x) + r + 3, y: Q(p.y) - r, class: "pn" }, p.name)); }),
    s("g", { "clip-path": `url(#${id})` }, over.map((f) => f(P, Q))));
  if (onPick) svg.addEventListener("click", (e) => { const r = svg.getBoundingClientRect(), u = ((e.clientX - r.left) / r.width) * w, v = ((e.clientY - r.top) / r.height) * height, cut = (q, [a, b]) => Math.max(a, Math.min(b, q)); onPick(cut(x[0] + ((u - L) / (w - L - R)) * (x[1] - x[0]), x), cut(y[0] + ((height - B - v) / (height - T - B)) * (y[1] - y[0]), y)); });
  return svg;
}
/** Shade the plane by the sign of f: where it is positive in the colour of ●, elsewhere in that of ■ (with only, not at all). */
export const shade = (f, x, y, n = 36, only = false) => (P, Q) => {
  const a = (x[1] - x[0]) / n, b = (y[1] - y[0]) / n, d = { za: "", zb: "" };
  for (let j = 0; j < n; j++) for (let i = 0, from = 0, at = null; i <= n; i++) { // one box for each run of equal cells
    const now = i < n ? (f(x[0] + (i + 0.5) * a, y[0] + (j + 0.5) * b) > 0 ? "za" : "zb") : null;
    if (now !== at) { if (at) d[at] += `M${P(x[0] + from * a)} ${Q(y[0] + (j + 1) * b)}H${P(x[0] + i * a)}V${Q(y[0] + j * b) + 0.3}H${P(x[0] + from * a)}z`; from = i; at = now; }
  }
  return Object.entries(d).map(([cls, path]) => path && !(only && cls === "zb") && s("path", { d: path, class: cls }));
};
/** The line w₁x + w₂y + b = c, long enough to leave the box. */
export const line = ([w1, w2, b], x, y, cls = "new", c = 0) => (P, Q) => { const n = Math.hypot(w1, w2); if (n < 1e-9) return null; const mx = (x[0] + x[1]) / 2, my = (y[0] + y[1]) / 2, d = (w1 * mx + w2 * my + b - c) / (n * n), px = mx - d * w1, py = my - d * w2, far = 3 * (x[1] - x[0] + y[1] - y[0]); return s("line", { x1: P(px - (w2 / n) * far), y1: Q(py + (w1 / n) * far), x2: P(px + (w2 / n) * far), y2: Q(py - (w1 / n) * far), class: cls }); };
export const key = (...items) => h("ul", { class: "pt-key" }, items.map(([mark, text]) => h("li", {}, h("i", { class: `k-${mark}` }), text)));
export const PLUS = () => ["a", t("artı", "positive")], MINUS = () => ["b", t("eksi", "negative")];
/** A row of bars from 0 to 1 with a name and a number: [[name, share, text, on?]] */
export const shares = (rows) => h("div", { class: "shares" }, rows.map(([name, v, text, on]) => h("div", { class: on ? "on" : null }, h("span", {}, name), h("i", {}, h("b", { style: { width: `${100 * Math.max(0, Math.min(1, v))}%` } })), h("span", { class: "n" }, text))));
export const pct = (x, d = 0) => t(`%${num(x, d)}`, `${num(x, d)}%`);
