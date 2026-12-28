// Pieces the tools of the lecture courses are built from: numbers in the reader's notation, controls, stat tiles, and one line chart.
import { h } from "./dom.js";
import { t, EN } from "./i18n.js";
export { h, t, EN };

const SUP = { "-": "⁻", "+": "⁺", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const sup = (s) => [...String(s)].map((c) => SUP[c] ?? c).join("");
/** Text with n^(log_b a), 2^k, log_2 n or f_X written with raised and lowered parts. Nodes pass through. */
export function rich(text) {
  if (typeof text !== "string" || !/[_^]/.test(text)) return text;
  const parts = [];
  let at = 0;
  for (const m of text.matchAll(/\^\(((?:[^()]|\([^()]*\))+)\)|\^(\d+(?:[.,]\d+)?|[a-zε])|log_([a-z\d])|(?<=(?:^|[^\p{L}\d_])\p{L})_(\p{Lu}{1,2})(?![\p{L}\d_])/gu)) {
    parts.push(text.slice(at, m.index), m[3] ? ["log", h("sub", {}, m[3])] : m[4] ? h("sub", {}, m[4]) : h("sup", {}, rich(m[1] ?? m[2])));
    at = m.index + m[0].length;
  }
  return [...parts, text.slice(at)];
}
const point = (s) => (EN ? s : s.replace(".", ",")).replace("-", "−");

/** A number with `sig` significant figures: 0,0821 · 6,02 × 10²³ (a decimal comma on Turkish pages). */
export function fmt(x, sig = 3) {
  if (!Number.isFinite(x)) return x > 0 ? "∞" : x < 0 ? "−∞" : "–";
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(Number(x.toPrecision(sig)))));
  if (e < -3 || e > 5) return `${point((x / 10 ** e).toFixed(Math.max(0, sig - 1)))} × 10${sup(e)}`;
  return point(x.toFixed(Math.max(0, sig - 1 - e)));
}
/** A number with fixed decimals. */
export const fix = (x, d = 2) => point((Math.abs(x) < 0.5 / 10 ** d ? 0 : x).toFixed(d));
/** What a reader typed: 0,082 · 0.082 · 7/16 · 1,8e-5 · 1,8x10^-5. NaN when it is not a number. */
export function parseNum(text) {
  const s = String(text).trim().replace(/−/g, "-").replace(/\s/g, "").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/, (m) => `^${[...m].map((c) => Object.keys(SUP).find((k) => SUP[k] === c)).join("")}`)
    .replace(/^[+-]?\d{1,3}(\.\d{3})+(?=,\d+$)/, (m) => m.replaceAll(".", "")).replace(/^[+-]?\d{1,3}(,\d{3})+(?=\.\d+$)/, (m) => m.replaceAll(",", "")) // 12.345,67 and 12,345.67
    .replace(",", ".").replace(/[x×*·]10\^?/i, "e");
  const [, a, b] = /^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s) ?? [];
  if (Number(b) > 0) return a / b;
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
}
/** The frame of a tool: title, what to do with it, controls, content. */
export function tool(host, { title, sub, controls = [], body = [], note }) {
  delete host.dataset.widget;
  host.classList.add("tool");
  host.append(h("section", { class: "fig", "aria-label": title },
    h("div", { class: "fig-head" }, h("div", {}, h("p", { class: "fig-title" }, title), sub && h("p", { class: "fig-sub" }, sub))),
    controls.length ? h("div", { class: "fig-controls" }, controls) : null, h("div", { class: "tool-body" }, body), note && h("p", { class: "fig-caption" }, note)));
}

export function slider({ label, min, max, step = "any", value, format = (v) => fmt(v), onInput }) {
  const out = h("span", { class: "ctl-value" }), input = h("input", { type: "range", min, max, step, value });
  const paint = () => { const v = Number(input.value); out.textContent = format(v); input.setAttribute("aria-valuetext", format(v)); input.style.setProperty("--fill", `${((v - min) / (max - min)) * 100}%`); };
  input.addEventListener("input", () => { paint(); onInput?.(Number(input.value)); });
  paint();
  return { el: h("label", { class: "ctl wide" }, h("span", { class: "ctl-label" }, h("span", {}, label), out), input), get value() { return Number(input.value); }, set value(v) { input.value = v; paint(); }, set disabled(d) { input.disabled = d; } };
}
export function select({ label, options, value, onChange }) {
  const input = h("select", { onchange: () => onChange?.(input.value) }, options.map(([v, text]) => h("option", { value: v, selected: v === value }, text)));
  return { el: h("label", { class: "ctl" }, h("span", { class: "ctl-label" }, label), input), get value() { return input.value; }, set value(v) { input.value = v; } };
}
/** One choice out of a few, as a row of buttons. */
export function choice({ label, options, value, onChange }) {
  let current = value;
  const buttons = options.map(([v, text]) => h("button", { type: "button", "aria-pressed": String(v === value), onclick: () => { set(v); onChange?.(v); } }, text));
  const set = (v) => { current = v; buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(options[i][0] === v))); };
  return { el: h("div", { class: "ctl ctl-choice", role: "group", "aria-label": label }, h("span", { class: "ctl-label" }, label), h("div", { class: "seg" }, buttons)), get value() { return current; }, set value(v) { set(v); } };
}
/** A text field; onInput gets the text, or with number: true the number (NaN while it is not one). */
export function field({ label, value = "", number = false, width = 9, onInput }) {
  const input = h("input", { type: "text", value: number && typeof value === "number" ? (EN ? String(value) : String(value).replace(".", ",")) : value, inputmode: number ? "text" : null, autocomplete: "off", autocapitalize: "off", spellcheck: "false", style: { width: `${width}em` } });
  const read = () => (number ? parseNum(input.value) : input.value);
  input.addEventListener("input", () => { if (number && Number.isNaN(read())) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); onInput?.(read()); });
  return { el: h("label", { class: "ctl ctl-field" }, h("span", { class: "ctl-label" }, label), input), input, get value() { return read(); }, set value(v) { input.value = v; } };
}
export const button = (text, onClick, cls = "") => h("button", { type: "button", class: `btn ${cls}`.trim(), onclick: onClick }, text);
/** Stat tiles: [[label, value, sub?, highlighted?], …] */
export const stats = (rows) => h("div", { class: "stats" }, rows.filter(Boolean).map(([label, value, sub, hl]) => h("div", { class: `stat${hl ? " hl" : ""}` }, h("div", { class: "stat-label" }, label), h("div", { class: "stat-value" }, value), sub && h("div", { class: "stat-sub" }, sub))));

const niceStep = (span, n) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
const ticksOf = (min, max, n) => { const s = niceStep(max - min, n), out = []; for (let v = Math.ceil(min / s - 1e-9) * s; v <= max + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-9 ? 0 : v); return out; };
const tick = (v, step) => (v !== 0 && (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3) ? fmt(v, 2) : fix(v, Math.max(0, -Math.floor(Math.log10(step) + 1e-9))));

/**
 * A line chart with a crosshair that reads every series.
 * @param {object} o
 *   x, y       { label, min, max, format? }
 *   series     [{ name, color, points: [[x, y], …], dash?, area? }]
 *   marks      [{ x, y, label?, color }]        points worth naming
 *   guides     [{ x?, y?, label }]              dashed lines
 *   regions    [{ x0, x1, label }]              shaded spans of x
 */
export function chart({ x, y, series, marks = [], guides = [], regions = [], height = 300, label = "", narrow = false }) {
  const yt = ticksOf(y.min, y.max, 5), yText = yt.map((v) => (y.format ?? ((q) => tick(q, yt[1] - yt[0] || 1)))(v));
  const W = narrow ? 380 : 640, H = height, L = 62 + 8 * Math.max(0, ...yText.map((q) => String(q).length - 4)), R = 16, T = 14, B = 46, id = `c${Math.random().toString(36).slice(2, 8)}`;
  const X = (v) => L + ((v - x.min) / (x.max - x.min)) * (W - L - R), Y = (v) => H - B - ((v - y.min) / (y.max - y.min)) * (H - T - B);
  const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), xt = ticksOf(x.min, x.max, narrow ? 4 : 6);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": label || `${y.label} – ${x.label}` },
    s("clipPath", { id }, s("rect", { x: L, y: T - 4, width: W - L - R, height: H - T - B + 8 })),
    regions.map((r) => { const a = X(Math.max(r.x0, x.min)), b = X(Math.min(r.x1, x.max)); return b > a && [s("rect", { x: a, y: T, width: b - a, height: H - T - B, class: "ch-region" }), b - a > 60 && s("text", { x: (a + b) / 2, y: T + 14, class: "ch-note", "text-anchor": "middle" }, r.label)]; }),
    yt.map((v, i) => [s("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: L - 8, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, yText[i])]),
    xt.map((v) => s("text", { x: X(v), y: H - B + 18, class: "ch-tick", "text-anchor": "middle" }, (x.format ?? ((q) => tick(q, xt[1] - xt[0] || 1)))(v))),
    s("line", { x1: L, x2: W - R, y1: Y(Math.max(y.min, Math.min(0, y.max))), y2: Y(Math.max(y.min, Math.min(0, y.max))), class: "ch-axis" }),
    s("text", { x: (L + W - R) / 2, y: H - 8, class: "ch-label", "text-anchor": "middle" }, x.label),
    s("text", { x: 14, y: (T + H - B) / 2, class: "ch-label", "text-anchor": "middle", transform: `rotate(-90 14 ${(T + H - B) / 2})` }, y.label),
    s("g", { "clip-path": `url(#${id})` },
      guides.map((g) => (g.x != null ? s("line", { x1: X(g.x), x2: X(g.x), y1: T, y2: H - B, class: "ch-guide" }) : s("line", { x1: L, x2: W - R, y1: Y(g.y), y2: Y(g.y), class: "ch-guide" }))),
      series.map((q) => { const d = `M${q.points.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("L")}`; return [q.area && s("path", { d: `${d}L${X(q.points.at(-1)[0])} ${Y(y.min)}L${X(q.points[0][0])} ${Y(y.min)}Z`, fill: q.color, "fill-opacity": 0.12 }), s("path", { d, fill: "none", stroke: q.color, "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-dasharray": q.dash ? "6 5" : null })]; })),
    guides.map((g) => g.label && (g.x != null ? s("text", { x: X(g.x) + (X(g.x) > W * 0.75 ? -5 : 5), y: T + 12, class: "ch-note", "text-anchor": X(g.x) > W * 0.75 ? "end" : "start" }, g.label) : s("text", { x: W - R - 4, y: Y(g.y) - 5, class: "ch-note", "text-anchor": "end" }, g.label))),
    marks.filter((m) => m.x >= x.min && m.x <= x.max && m.y >= y.min && m.y <= y.max).map((m) => [s("circle", { cx: X(m.x), cy: Y(m.y), r: 5, fill: m.color ?? "var(--accent)", class: "ch-dot" }), m.label && s("text", { x: X(m.x) + (X(m.x) > W * 0.7 ? -9 : 9), y: Y(m.y) - 8, class: "ch-note strong", "text-anchor": X(m.x) > W * 0.7 ? "end" : "start" }, m.label)]));
  const cross = s("line", { y1: T, y2: H - B, class: "ch-cross", visibility: "hidden" }), dots = series.map((q) => s("circle", { r: 4, fill: q.color, class: "ch-dot", visibility: "hidden" })), tip = h("div", { class: "ch-tip", hidden: true });
  svg.append(cross, ...dots);
  const box = h("div", { class: "chart" }, series.length > 1 && h("div", { class: "ch-legend" }, series.map((q) => h("span", {}, h("i", { class: q.dash ? "dash" : null, style: { borderColor: q.color } }), q.name))), h("div", { class: "ch-plot" }, svg, tip));
  const at = (points, v) => { // the curve's height at v
    let lo = 0, hi = points.length - 1;
    if (v < points[0][0] || v > points[hi][0]) return null;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (points[m][0] <= v) lo = m; else hi = m; }
    const [x0, y0] = points[lo], [x1, y1] = points[hi];
    return x1 === x0 ? y0 : y0 + ((v - x0) / (x1 - x0)) * (y1 - y0);
  };
  const leave = () => { tip.hidden = true; for (const e of [cross, ...dots]) e.setAttribute("visibility", "hidden"); };
  svg.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
    if (px < L || px > W - R) { leave(); return; }
    const v = x.min + ((px - L) / (W - L - R)) * (x.max - x.min), values = series.map((q) => at(q.points, v));
    cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible");
    values.forEach((q, i) => { dots[i].setAttribute("visibility", q == null || q > y.max || q < y.min ? "hidden" : "visible"); if (q != null) { dots[i].setAttribute("cx", px); dots[i].setAttribute("cy", Y(q)); } });
    tip.replaceChildren(h("div", { class: "muted" }, `${x.label}: ${(x.format ?? fmt)(v)}`), ...series.map((q, i) => values[i] != null && h("div", {}, h("i", { style: { background: q.color } }), series.length > 1 ? `${q.name}: ` : "", h("b", {}, (y.format ?? fmt)(values[i])))).filter(Boolean));
    tip.hidden = false;
    const left = (px / W) * r.width;
    tip.style.left = left > r.width / 2 ? "" : `${left + 12}px`;
    tip.style.right = left > r.width / 2 ? `${r.width - left + 12}px` : "";
  });
  svg.addEventListener("pointerleave", leave);
  return box;
}
/** Sample a function for a chart. */
export const sample = (f, a, b, n = 160) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });
/** Put new content in place of the old, keeping the box. */
export const show = (box, ...nodes) => { box.replaceChildren(...nodes.flat(Infinity).filter((n) => n != null && n !== false)); };
