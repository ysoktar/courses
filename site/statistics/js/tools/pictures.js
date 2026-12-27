// Pictures the tools of this course share: a histogram over classes, dots on a line, box plots on one axis, points with curves.
import { h, t, fix, sample } from "../../../shared/js/ui.js";
import { fmt, s } from "../../../shared/js/stats/plot.js";

/** Round marks for an axis from a to b. */
export function marks(a, b, n = 7) { const raw = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p, w = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p, out = []; for (let v = Math.ceil(a / w - 1e-9) * w; v <= b + w * 1e-6; v += w) out.push(Math.abs(v) < w * 1e-6 ? 0 : Number(v.toPrecision(12))); return out; }
export const say = (v, n = 4) => fmt(v, n);
/** The ends of an axis that shows all values with some room. */
export function room(values, share = 0.06) { const a = Math.min(...values), b = Math.max(...values), w = (b - a || Math.abs(a) || 1) * share; return [a - w, b + w]; }

/** Classes as touching rectangles. rows [{ a, b, f, tone? }]; density: height f/(b − a) so that the area is the frequency; lines [{ x, label, cls }]. */
export function histo(rows, { density = false, x = "x", height = 250, lines = [], narrow = false, onPick } = {}) {
  const W = narrow ? 380 : 640, H = height, L = 50, R = 14, T = 26, B = 44, lo = rows[0].a, hi = rows.at(-1).b, up = (r) => (density ? r.f / (r.b - r.a) : r.f), top = Math.max(...rows.map(up)) * 1.1 || 1, X = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R), Y = (v) => H - B - (v / top) * (H - T - B);
  const ends = rows.length > 15 ? marks(lo, hi, 6) : [...new Set(rows.flatMap((r) => [r.a, r.b]))]; let last = -99; const shown = ends.filter((v) => (X(v) - last > 30 ? ((last = X(v)), true) : false));
  return h("div", { class: "chart" }, s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": t("Histogram", "Histogram") },
    marks(0, top, 4).slice(1).map((v) => [s("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: L - 7, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, say(v, 3))]),
    rows.map((r, i) => s("rect", { x: X(r.a) + 0.75, width: Math.max(0.5, X(r.b) - X(r.a) - 1.5), y: Y(up(r)), height: H - B - Y(up(r)), class: `hb ${r.tone ?? ""}`, style: onPick ? { cursor: "pointer" } : null, onclick: onPick ? () => onPick(i) : null }, s("title", {}, `[${say(r.a)}; ${say(r.b)}): ${say(r.f)}`))),
    s("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, class: "ch-axis" }), shown.map((v) => s("text", { x: X(v), y: H - B + 17, class: "ch-tick", "text-anchor": "middle" }, say(v))),
    s("text", { x: (L + W - R) / 2, y: H - 6, class: "ch-label", "text-anchor": "middle" }, x), s("text", { x: 6, y: 12, class: "ch-label" }, density ? t("frekans / genişlik", "frequency / width") : t("frekans", "frequency")),
    lines.filter((l) => l.x >= lo && l.x <= hi).map((l) => [s("line", { x1: X(l.x), x2: X(l.x), y1: T - 8, y2: H - B, class: `vl ${l.cls}` })])),
  lines.length > 0 && h("div", { class: "ch-legend" }, lines.map((l) => h("span", {}, h("i", { class: l.cls }), `${l.label} = ${say(l.x)}`))));
}
/** Box plots one under another on a common axis. groups [{ name, box, values }] */
export function boxChart(groups, { x = "", unit = "" } = {}) {
  const [lo, hi] = room(groups.flatMap((g) => g.values)), names = groups.length > 1 || groups[0].name, W = 640, L = names ? 104 : 24, R = 20, row = 62, H = 16 + row * groups.length + 44, X = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  return h("div", { class: "chart" }, s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": t("Kutu grafiği", "Box plot") },
    marks(lo, hi).map((v) => [s("line", { x1: X(v), x2: X(v), y1: 10, y2: H - 42, class: "ch-grid" }), s("text", { x: X(v), y: H - 25, class: "ch-tick", "text-anchor": "middle" }, say(v))]), s("line", { x1: L, x2: W - R, y1: H - 42, y2: H - 42, class: "ch-axis" }), x && s("text", { x: (L + W - R) / 2, y: H - 6, class: "ch-label", "text-anchor": "middle" }, unit ? `${x} (${unit})` : x),
    groups.map((g, i) => { const b = g.box, y = 16 + row * i + row / 2 - 4, c = `bx${i % 4}`; return s("g", { class: c }, s("text", { x: L - 10, y: y + 4, class: "ch-tick", "text-anchor": "end" }, g.name ?? ""), s("line", { x1: X(b.from), x2: X(b.q1), y1: y, y2: y }), s("line", { x1: X(b.q3), x2: X(b.to), y1: y, y2: y }), [b.from, b.to].map((v) => s("line", { x1: X(v), x2: X(v), y1: y - 8, y2: y + 8 })), s("rect", { x: X(b.q1), width: Math.max(1, X(b.q3) - X(b.q1)), y: y - 16, height: 32, rx: 2 }), s("line", { x1: X(b.q2), x2: X(b.q2), y1: y - 16, y2: y + 16, class: "med" }), b.out.map((v) => s("circle", { cx: X(v), cy: y, r: 4.5 }, s("title", {}, say(v))))); })));
}
/**
 * Points with lines and curves. points [[x, y]]; curves [{ f, color, name, dash, from, to }]; bands [{ lo(x), hi(x), cls }]; sticks: draw residuals to `sticks(x)`.
 * drag: { move(i, x, y), add(x, y) } makes the points movable (pointer or arrow keys) and a click on the empty plane adds one.
 */
export function scatter({ points, curves = [], bands = [], sticks, squares, x = "x", y = "y", height = 330, view, narrow = false, drag, zero, names }) {
  const W = narrow ? 380 : 640, H = height, L = 52, R = 14, T = 12, B = 44, [x0, x1] = view?.x ?? room(points.map((p) => p[0]), 0.08), [y0, y1] = view?.y ?? room(points.map((p) => p[1]), 0.12), X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B), id = `s${Math.random().toString(36).slice(2, 8)}`;
  const path = (f, a = x0, b = x1) => `M${sample(f, Math.max(a, x0), Math.min(b, x1), 90).filter(([, v]) => Number.isFinite(v)).map(([u, v]) => `${X(u).toFixed(1)} ${Math.max(-2000, Math.min(4000, Y(v))).toFixed(1)}`).join("L")}`;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: `chart-svg${drag ? " dragging" : ""}`, role: "img", "aria-label": t("Saçılım grafiği", "Scatter plot") }, s("clipPath", { id }, s("rect", { x: L, y: T, width: W - L - R, height: H - T - B })),
    marks(y0, y1, 5).map((v) => [s("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: L - 7, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, say(v))]), marks(x0, x1, narrow ? 4 : 7).map((v) => s("text", { x: X(v), y: H - B + 17, class: "ch-tick", "text-anchor": "middle" }, say(v))),
    s("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, class: "ch-axis" }), zero && s("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), class: "ch-guide" }), s("text", { x: (L + W - R) / 2, y: H - 6, class: "ch-label", "text-anchor": "middle" }, x), s("text", { x: 13, y: (T + H - B) / 2, class: "ch-label", "text-anchor": "middle", transform: `rotate(-90 13 ${(T + H - B) / 2})` }, y),
    s("g", { "clip-path": `url(#${id})` },
      bands.map((b) => s("path", { d: `${path(b.hi)}${path((v) => b.lo(x0 + x1 - v)).replace("M", "L").replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, c) => `${(X(x0) + X(x1) - a).toFixed(1)} ${c}`)}Z`, class: b.cls })),
      squares && points.map(([a, b]) => { const w = Math.abs(Y(b) - Y(squares(a))); return s("rect", { x: X(a), y: Math.min(Y(b), Y(squares(a))), width: w, height: w, class: "sq" }); }),
      curves.map((c) => s("path", { d: path(c.f, c.from, c.to), fill: "none", stroke: c.color ?? "var(--s1)", "stroke-width": 2.2, "stroke-dasharray": c.dash ? "6 5" : null })),
      sticks && points.map(([a, b]) => s("line", { x1: X(a), x2: X(a), y1: Y(b), y2: Y(sticks(a)), class: "stick" }))),
    points.map(([a, b], i) => s("circle", { cx: X(a), cy: Y(b), r: drag ? 7 : 4.5, class: "pt", tabindex: drag ? 0 : null, "aria-label": drag ? `(${say(a)}; ${say(b)})` : null, "data-i": i }, s("title", {}, `${names?.[i] ? `${names[i]}: ` : ""}(${say(a)}; ${say(b)})`))));
  if (drag) {
    const at = (e) => { const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H; return [Math.max(x0, Math.min(x1, x0 + ((px - L) / (W - L - R)) * (x1 - x0))), Math.max(y0, Math.min(y1, y0 + ((H - B - py) / (H - T - B)) * (y1 - y0)))]; };
    svg.addEventListener("pointerdown", (e) => {
      const i = e.target.dataset?.i; if (i == null) { if (e.target.closest("svg") === svg) drag.add(...at(e)); return; }
      e.preventDefault(); const go = (q) => drag.move(Number(i), ...at(q)), end = () => { removeEventListener("pointermove", go); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); };
      addEventListener("pointermove", go); addEventListener("pointerup", end); addEventListener("pointercancel", end);
    });
    svg.addEventListener("keydown", (e) => { const i = e.target.dataset?.i, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (i == null || !d) return; e.preventDefault(); const [a, b] = points[i]; drag.move(Number(i), a + (d[0] * (x1 - x0)) / 60, b + (d[1] * (y1 - y0)) / 60, true); });
  }
  const named = curves.filter((c) => c.name);
  return h("div", { class: "chart" }, named.length > 0 && h("div", { class: "ch-legend" }, named.map((c) => h("span", {}, h("i", { class: c.dash ? "dash" : null, style: { borderColor: c.color ?? "var(--s1)" } }), c.name))), svg);
}
/** Values as stacked dots over a number line, with vertical marks. onMove(i, value) makes them movable. */
export function dots(values, { lo, hi, lines = [], spans = [], onMove, height = 170, r = 7.5 } = {}) {
  const W = 640, H = height, L = 18, R = 18, base = H - 40, X = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R), put = [], pile = values.map((v) => { let k = 0; while (put.some(([x, j]) => j === k && Math.abs(x - X(v)) < 2 * r - 1)) k++; put.push([X(v), k]); return k; });
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: `chart-svg${onMove ? " dragging" : ""}`, role: "group", "aria-label": t("Sayı doğrusunda veriler", "The data on a number line") },
    spans.map((q, i) => [s("line", { x1: X(Math.max(lo, q.a)), x2: X(Math.min(hi, q.b)), y1: 14 + i * 16, y2: 14 + i * 16, class: `span ${q.cls}` }), s("text", { x: Math.min(W - 90, X(Math.min(hi, q.b)) + 6), y: 18 + i * 16, class: "ch-tick" }, q.label)]),
    s("line", { x1: L, x2: W - R, y1: base, y2: base, class: "ch-axis" }), marks(lo, hi, 10).map((v) => s("text", { x: X(v), y: H - 10, class: "ch-tick", "text-anchor": "middle" }, say(v))),
    lines.map((l) => (l.wedge ? s("path", { d: `M${X(l.x)} ${base + 2}l-8 13h16z`, class: "pmean" }) : s("line", { x1: X(l.x), x2: X(l.x), y1: 30, y2: base, class: `vl ${l.cls}` }))),
    values.map((v, i) => s("circle", { cx: X(v), cy: base - r - 1 - pile[i] * (2 * r + 1), r, class: "pt", tabindex: onMove ? 0 : null, "data-i": i, role: onMove ? "slider" : null, "aria-valuenow": onMove ? v : null, "aria-valuemin": onMove ? lo : null, "aria-valuemax": onMove ? hi : null, "aria-label": onMove ? t(`${i + 1}. değer`, `value ${i + 1}`) : null }, s("title", {}, say(v)))));
  if (onMove) {
    const at = (e) => { const b = svg.getBoundingClientRect(); return Math.round(Math.max(lo, Math.min(hi, lo + ((((e.clientX - b.left) / b.width) * W - L) / (W - L - R)) * (hi - lo)))); };
    svg.addEventListener("pointerdown", (e) => { const i = e.target.dataset?.i; if (i == null) return; e.preventDefault(); const go = (q) => onMove(Number(i), at(q)), end = () => { removeEventListener("pointermove", go); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); }; addEventListener("pointermove", go); addEventListener("pointerup", end); addEventListener("pointercancel", end); });
    svg.addEventListener("keydown", (e) => { const i = e.target.dataset?.i, d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (i == null || !d) return; e.preventDefault(); onMove(Number(i), Math.max(lo, Math.min(hi, values[i] + d)), true); });
  }
  return svg;
}
export const percent = (p, d = 0) => t(`%${fix(100 * p, d)}`, `${fix(100 * p, d)}%`);
/** A table: head, rows; the first cell of a row is its name. */
export const grid = (head, rows, cls = "") => h("div", { class: "scroll-x" }, h("table", { class: `simple nums ${cls}` }, h("thead", {}, h("tr", {}, head.map((c) => h("th", {}, c)))), h("tbody", {}, rows.map((r) => h("tr", { class: r.cls ?? "" }, [...r].map((c, i) => h(i ? "td" : "th", {}, c)))))));
/** A box to type data in; onInput gets the numbers, or null while something is not a number. */
export const local = (list) => list.map((v) => t(String(v).replace(".", ","), String(v))).join(" ");
