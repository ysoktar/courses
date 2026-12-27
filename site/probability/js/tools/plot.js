// Pictures several tools share: a PMF as bars, a density with a shaded part, a histogram under a curve.
import { h, t, fmt as sig, fix, chart, sample } from "../../../shared/js/ui.js";

/** A number with at most `n` significant figures: 0,25 and not 0,2500. */
export const fmt = (x, n = 3) => sig(x, n).replace(/([.,]\d*?)0+(?=$| ×)/, "$1").replace(/[.,](?=$| ×)/, "");
export const pr = (x) => (Number.isNaN(x) ? "–" : x > 0 && x < 0.0001 ? fmt(x, 2) : fix(x, 4));
export const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
const step = (span) => { const raw = span / 9, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p); };
/**
 * Bars over whole or listed numbers.
 *   items [{ x, p, on?, tone? }]; curve (x) → height, drawn over the bars; mean: a wedge under the axis; onPick(item)
 */
export function bars({ items, x = "k", y = t("olasılık", "probability"), height = 240, curve, mean, max, label = "", format = String, narrow = false, onPick }) {
  const W = narrow ? 380 : 640, H = height, L = 50, R = 12, T = 14, B = mean == null ? 44 : 54, lo = Math.min(...items.map((i) => i.x)), hi = Math.max(...items.map((i) => i.x)), gap = items.length > 1 ? Math.min(...items.slice(1).map((i, k) => i.x - items[k].x)) : 1;
  const top = max ?? Math.max(...items.map((i) => i.p), ...(curve ? sample(curve, lo, hi, 80).map((q) => q[1]) : []), 1e-9) * 1.12, unit = (W - L - R) / (hi - lo + gap), X = (v) => L + (v - lo + gap / 2) * unit, Y = (v) => H - B - (v / top) * (H - T - B), w = Math.min(64, Math.max(1.5, gap * unit - 2)), every = step((hi - lo) / gap || 1);
  const tip = h("div", { class: "ch-tip", hidden: true });
  const say = (i) => { tip.hidden = !i; if (!i) return; tip.replaceChildren(h("div", { class: "muted" }, `${x} = ${format(i.x)}`), h("div", {}, h("b", {}, pr(i.p)))); const f = X(i.x) / W; tip.style.left = f > 0.6 ? "" : `${f * 100 + 3}%`; tip.style.right = f > 0.6 ? `${103 - f * 100}%` : ""; };
  const p10 = 10 ** Math.floor(Math.log10(top / 4)), f = top / 4 / p10, gapY = (f <= 1.2 ? 1 : f <= 2.4 ? 2 : f <= 6 ? 5 : 10) * p10, ticks = Array.from({ length: Math.floor(top / gapY + 1e-9) + 1 }, (_, i) => i * gapY), svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": label || `${y}, ${x}` },
    ticks.slice(1).map((v) => [s("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: L - 7, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, fmt(v, 2))]),
    items.map((i) => s("rect", { x: X(i.x) - w / 2, width: w, y: Y(i.p), height: Math.max(0, H - B - Y(i.p)), rx: Math.min(3, w / 4), class: `pb ${i.tone ?? (i.on === false ? "off" : "")}` })),
    curve && s("path", { d: `M${sample(curve, lo - gap / 2, hi + gap / 2, 160).map(([a, b]) => `${X(a).toFixed(1)} ${Y(Math.min(b, top)).toFixed(1)}`).join("L")}`, class: "pcurve" }),
    s("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, class: "ch-axis" }),
    items.filter((i, k) => (items.length <= 13 ? true : Math.round((gap === 1 ? i.x : (i.x - lo) / gap)) % every === 0 && k < items.length)).map((i) => s("text", { x: X(i.x), y: H - B + (mean == null ? 17 : 27), class: "ch-tick", "text-anchor": "middle" }, format(i.x))),
    s("text", { x: (L + W - R) / 2, y: H - 6, class: "ch-label", "text-anchor": "middle" }, x),
    mean != null && mean >= lo - gap && mean <= hi + gap && s("path", { d: `M${X(mean)} ${H - B + 1}l-8 13h16z`, class: "pmean" }),
    items.map((i) => s("rect", { x: X(i.x) - (gap * unit) / 2, width: gap * unit, y: T, height: H - T - B, fill: "transparent", style: onPick ? { cursor: "pointer" } : null, onpointerenter: () => say(i), onpointerleave: () => say(null), onclick: onPick ? () => onPick(i) : null })));
  return h("div", { class: "chart" }, h("div", { class: "ch-plot" }, svg, tip));
}
/** A density with the part from a to b shaded. more: other series of the chart. */
export function density(d, { a, b, x = "x", height = 250, view = d.view, more = [], guides = [], label, narrow } = {}) {
  const pts = sample(d.p, ...view, 240), top = Math.min(Math.max(...pts.map((q) => q[1]).filter(Number.isFinite), ...more.flatMap((m) => m.points.map((q) => q[1]))), 6 * (1 / (view[1] - view[0])) * 4) * 1.1;
  const from = Math.max(a ?? view[1], view[0]), to = Math.min(b ?? view[0], view[1]), clean = pts.map(([u, v]) => [u, Math.min(v, top * 2)]);
  return chart({ x: { label: x, min: view[0], max: view[1] }, y: { label: t("yoğunluk", "density"), min: 0, max: top }, height, label, narrow, guides,
    series: [{ name: "f", color: "var(--s1)", points: clean }, ...(to > from ? [{ name: "P", color: "var(--s2)", area: true, points: sample((u) => Math.min(d.p(u), top * 2), from, to, 120) }] : []), ...more] });
}
/** Values → { items for bars with densities as heights, width } */
export function histogram(values, lo, hi, n = 40) { const w = (hi - lo) / n, c = Array(n).fill(0); for (const v of values) { const i = Math.floor((v - lo) / w); if (i >= 0 && i < n) c[i]++; } return c.map((k, i) => ({ x: lo + (i + 0.5) * w, p: k / values.length / w })); }
/** A histogram with the curve it should follow. */
export function shape(values, [lo, hi], curve, { x, n = 40, height = 230, guide, narrow } = {}) {
  const items = histogram(values, lo, hi, n), w = (hi - lo) / n, pts = curve ? sample(curve, lo, hi, 200).map(([a, b]) => [a, Number.isFinite(b) ? b : 0]) : [], tall = Math.max(...items.map((i) => i.p)), peak = Math.max(0, ...pts.map((q) => q[1])), top = Math.max(tall, Math.min(peak, 1.6 * tall)) * 1.1 || 1;
  const outline = items.flatMap((i) => [[i.x - w / 2, i.p], [i.x + w / 2 - 1e-9, i.p]]);
  return chart({ x: { label: x, min: lo, max: hi }, y: { label: t("yoğunluk", "density"), min: 0, max: Math.min(top, curve ? peak * 2.2 : Infinity) }, height, narrow, guides: guide ? [guide] : [], series: [{ name: t("benzetim", "simulation"), color: "var(--s2)", area: true, points: outline }, ...(curve ? [{ name: t("kuram", "theory"), color: "var(--s1)", points: pts.map(([a, b]) => [a, Math.min(b, top)]) }] : [])] });
}
