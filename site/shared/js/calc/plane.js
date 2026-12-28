// A coordinate plane whose axes cross at the origin: curves, areas, straight lines, points that can be dragged.
import { h, t } from "../ui.js";
import { nt } from "./math.js";

const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
const nice = (span, n) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
const ticks = (a, b, d) => { const out = []; for (let k = Math.ceil(a / d - 1e-9); k * d <= b + d * 1e-6; k++) out.push(k * d); return out; };
/** k·π/2 as text: π/2, −π, 3π/2 */
export const piText = (v) => { const k = Math.round((v / Math.PI) * 12), g = (a, b) => (b ? g(b, a % b) : a), q = g(Math.abs(k), 12) || 1, a = Math.abs(k) / q, b = 12 / q; return k === 0 ? "0" : `${k < 0 ? "−" : ""}${a === 1 ? "" : a}π${b === 1 ? "" : `/${b}`}`; };

/** The curve y = f(x) as pieces of points inside the window; it is cut at poles, jumps and holes, and carried exactly to the edge of its domain. */
export function trace(f, [x0, x1, y0, y1], from = x0, to = x1, n = 420) {
  const a = Math.max(from, x0), b = Math.min(to, x1), tall = y1 - y0, parts = []; let part = [];
  const cut = () => { if (part.length > 1) parts.push(part); part = []; }, clip = (y) => Math.max(y0 - 3 * tall, Math.min(y1 + 3 * tall, y));
  // the edge between a point with a value and one without
  const edge = (good, bad) => { for (let i = 0; i < 40; i++) { const c = (good + bad) / 2; if (Number.isFinite(f(c))) good = c; else bad = c; } return good; };
  // a pole or a jump lies between p and q if halving the step does not halve the difference
  const broken = (p, q) => { let [u, w] = [p, q], fu = f(u), fw = f(w); const first = Math.abs(fw - fu); if (first < tall / 12) return false; for (let i = 0; i < 24; i++) { const c = (u + w) / 2, fc = f(c); if (!Number.isFinite(fc)) return true; if (Math.abs(fc - fu) > Math.abs(fw - fc)) { w = c; fw = fc; } else { u = c; fu = fc; } } return Math.abs(fw - fu) > first / 50; };
  let px = null, py = NaN;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n, y = f(x);
    if (Number.isFinite(y)) {
      if (px !== null && !Number.isFinite(py)) { const e = edge(x, px); if (e !== x) part.push([e, clip(f(e))]); }
      else if (part.length && broken(px, x)) cut();
      part.push([x, clip(y)]);
    } else if (part.length) { const e = edge(px, x); if (e !== px) part.push([e, clip(f(e))]); cut(); }
    px = x; py = y;
  }
  cut(); return parts;
}

/**
 * The plane. Everything in `items` is drawn in order:
 *   { f, color, dash?, from?, to?, name? }                     a curve y = f(x)
 *   { path: [[x, y], …], color, dash?, close?, name? }          a curve through points
 *   { area: f, g?, from, to, color, sign? }                     between f and g (the x axis if missing); sign: below the axis in another colour
 *   { box: [x0, y0, x1, y1], color, soft? }                     a rectangle
 *   { line: [x, y, slope], color, dash?, name? }                a straight line; slope Infinity: vertical
 *   { seg: [x0, y0, x1, y1], color, dash?, arrow? }
 *   { at: [x, y], color, open?, label?, side?, drag? }          a point; drag(x, y) while it is pulled
 *   { text: "…", x, y, anchor? }
 *   { band: [a, b], of: "x"|"y", color }                        a strip
 *   { nodes: (X, Y, s) => [svg elements] }                      anything else
 * equal: the same unit on both axes; pi: ticks in multiples of π on the x axis; width: leave it out unless the drawing is always narrow; flat: a number line, nothing on the y axis
 */
export function plane({ view, items = [], height: tall = 340, width, xName = "x", yName = "y", pi = false, equal = false, label = "", grid = true, onPick, read = true, legend = true, flat = false }) {
  let [x0, x1, y0, y1] = view;
  // on a phone the drawing gets fewer units, so that its letters stay readable
  const small = !width && globalThis.innerWidth < 600, W = width ?? (small ? 400 : 640), H = small ? Math.round(tall * 0.84) : tall, P = 8;
  if (equal) { const u = Math.max((x1 - x0) / (W - 2 * P), (y1 - y0) / (H - 2 * P)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; [x0, x1, y0, y1] = [cx - (u * (W - 2 * P)) / 2, cx + (u * (W - 2 * P)) / 2, cy - (u * (H - 2 * P)) / 2, cy + (u * (H - 2 * P)) / 2]; }
  const V = [x0, x1, y0, y1], X = (v) => P + ((v - x0) / (x1 - x0)) * (W - 2 * P), Y = (v) => H - P - ((v - y0) / (y1 - y0)) * (H - 2 * P), at = (v) => v.toFixed(1), id = `p${Math.random().toString(36).slice(2, 8)}`;
  const dx = pi ? [Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI].find((d) => (x1 - x0) / d <= 9) ?? 4 * Math.PI : nice(x1 - x0, W < 500 ? 6 : 9), dy = equal && !pi ? dx : nice(y1 - y0, H < 260 ? 4 : 6);
  const ax = Math.max(P + 14, Math.min(W - P - 4, X(0))), ay = Math.max(P + 6, Math.min(H - P - 16, Y(0)));
  const poly = (pts) => `M${pts.map(([a, b]) => `${at(X(a))} ${at(Y(b))}`).join("L")}`;
  const drags = [];
  const draw = (it) => {
    const color = it.color ?? "var(--s1)", line = { stroke: color, "stroke-width": it.thin ? 1.4 : 2.4, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": it.dash ? "6 6" : null };
    if (it.f) return trace(it.f, V, it.from, it.to).map((p) => s("path", { d: poly(p), ...line }));
    if (it.path) return s("path", { d: poly(it.path) + (it.close ? "Z" : ""), ...line, fill: it.fill ?? "none", "fill-opacity": it.fill ? 0.2 : null });
    if (it.area) {
      const g = it.g ?? (() => 0), a = Math.max(it.from, x0), b = Math.min(it.to, x1); if (!(b > a)) return null;
      const n = 240, pts = Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n, c = (y) => Math.max(y0 - 9 * (y1 - y0), Math.min(y1 + 9 * (y1 - y0), Number.isFinite(y) ? y : 0)); return [x, c(it.area(x)), c(g(x))]; });
      const patch = (l, c) => l.length > 1 && s("path", { d: `${poly(l.map((q) => [q[0], q[1]]))}L${l.toReversed().map((q) => `${at(X(q[0]))} ${at(Y(q[2]))}`).join("L")}Z`, fill: c, "fill-opacity": 0.24 });
      return it.sign ? [patch(pts.map(([x, y, z]) => [x, Math.max(y, z), z]), color), patch(pts.map(([x, y, z]) => [x, Math.min(y, z), z]), it.sign)] : patch(pts, color);
    }
    if (it.box) { const [a, b, c, d] = it.box; return s("rect", { x: X(Math.min(a, c)), y: Y(Math.max(b, d)), width: Math.max(0.5, Math.abs(X(c) - X(a))), height: Math.abs(Y(d) - Y(b)), fill: color, "fill-opacity": it.soft ?? 0.25, stroke: color, "stroke-width": 1 }); }
    if (it.line) { const [a, b, k] = it.line; return Number.isFinite(k) ? s("line", { x1: X(x0), y1: Y(b + k * (x0 - a)), x2: X(x1), y2: Y(b + k * (x1 - a)), ...line }) : s("line", { x1: X(a), x2: X(a), y1: Y(y0), y2: Y(y1), ...line }); }
    if (it.seg) { const [a, b, c, d] = it.seg, q = Math.atan2(Y(d) - Y(b), X(c) - X(a)), tip = (r) => `${at(X(c) - 10 * Math.cos(q + r))} ${at(Y(d) - 10 * Math.sin(q + r))}`; return [s("line", { x1: X(a), y1: Y(b), x2: X(c), y2: Y(d), ...line }), it.arrow && s("path", { d: `M${tip(0.42)}L${at(X(c))} ${at(Y(d))}L${tip(-0.42)}`, ...line, "stroke-dasharray": null })]; }
    if (it.band) { const [a, b] = it.band; return it.of === "y" ? s("rect", { x: X(x0), width: X(x1) - X(x0), y: Y(Math.min(b, y1)), height: Math.max(0, Y(Math.max(a, y0)) - Y(Math.min(b, y1))), fill: color, "fill-opacity": 0.14 }) : s("rect", { x: X(Math.max(a, x0)), width: Math.max(0, X(Math.min(b, x1)) - X(Math.max(a, x0))), y: Y(y1), height: Y(y0) - Y(y1), fill: color, "fill-opacity": 0.14 }); }
    return it.nodes ? it.nodes(X, Y, s) : null;
  };
  const point = (it) => {
    if (!it.at && it.text == null) return null;
    if (it.text != null) return s("text", { x: X(it.x), y: Y(it.y), class: "ch-note strong", "text-anchor": it.anchor ?? "middle", dy: it.dy ?? 0 }, it.text);
    const [a, b] = it.at; if (a < x0 - 1e-9 || a > x1 + 1e-9 || b < y0 - 1e-9 || b > y1 + 1e-9) return null;
    const left = it.side ? it.side.includes("w") : X(a) > W * 0.72, low = it.side ? it.side.includes("s") : Y(b) < 26, color = it.color ?? "var(--accent)";
    const g = [it.drag && s("circle", { cx: X(a), cy: Y(b), r: 13, fill: color, "fill-opacity": 0.18 }), s("circle", { cx: X(a), cy: Y(b), r: it.drag ? 7 : 5, class: "ch-dot", ...(it.open ? { style: { fill: "var(--surface)", stroke: color, strokeWidth: 2.4 } } : { fill: color }) }), it.label && s("text", { x: X(a) + (left ? -10 : 10), y: Y(b) + (low ? 19 : -9), class: "ch-note strong", "text-anchor": left ? "end" : "start" }, it.label)];
    if (it.drag) drags.push({ x: X(a), y: Y(b), drag: it.drag });
    return g;
  };
  const xt = ticks(x0, x1, dx).filter((v) => X(v) > P + 10 && X(v) < W - P - 12), yt = (flat ? [] : ticks(y0, y1, dy)).filter((v) => Y(v) > P + 24 && Y(v) < H - P - 8), zero = (v, d) => Math.abs(v) < d / 1e6, places = (d) => Math.max(0, -Math.floor(Math.log10(d) + 1e-9)), num = (v, d) => (Math.abs(v) >= 1e5 ? v.toExponential(0).replace("e+", "e") : nt(v, places(d)));
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg plane-svg", style: width ? { maxWidth: `${width * 1.3}px` } : null, role: "img", "aria-label": label || t("Koordinat düzleminde grafik", "Graph in the coordinate plane") },
    s("clipPath", { id }, s("rect", { x: P, y: P, width: W - 2 * P, height: H - 2 * P })),
    grid && [xt.map((v) => s("line", { x1: X(v), x2: X(v), y1: P, y2: H - P, class: "ch-grid" })), yt.map((v) => s("line", { x1: P, x2: W - P, y1: Y(v), y2: Y(v), class: "ch-grid" }))],
    s("g", { "clip-path": `url(#${id})` }, items.filter((it) => it.band || it.area || it.box).map(draw)),
    !flat && x0 <= 0 && x1 >= 0 && s("line", { x1: X(0), x2: X(0), y1: P, y2: H - P, class: "pl-axis" }), y0 <= 0 && y1 >= 0 && s("line", { x1: P, x2: W - P, y1: Y(0), y2: Y(0), class: "pl-axis" }),
    xt.map((v) => !zero(v, dx) && s("text", { x: X(v), y: ay + 15, class: "ch-tick halo", "text-anchor": "middle" }, pi ? piText(v) : num(v, dx))), yt.map((v) => !zero(v, dy) && s("text", { x: ax - 6, y: Y(v) + 4, class: "ch-tick halo", "text-anchor": ax < 34 ? "start" : "end", dx: ax < 34 ? 10 : 0 }, num(v, dy))),
    s("text", { x: W - P - 3, y: ay - 6, class: "ch-label halo", "text-anchor": "end" }, xName), s("text", { x: ax + 7, y: P + 11, class: "ch-label halo" }, yName),
    s("g", { "clip-path": `url(#${id})` }, items.filter((it) => !(it.band || it.area || it.box)).map(draw)), items.map(point));
  const curves = items.filter((it) => it.f && it.read !== false), tip = h("div", { class: "ch-tip", hidden: true }), named = items.filter((it) => it.name), cross = s("line", { y1: P, y2: H - P, class: "ch-cross", visibility: "hidden" });
  svg.append(cross);
  const where = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, r]; };
  const back = (px, py) => [x0 + ((px - P) / (W - 2 * P)) * (x1 - x0), y0 + ((H - P - py) / (H - 2 * P)) * (y1 - y0)];
  const hide = () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); };
  if (read && curves.length) {
    svg.addEventListener("pointermove", (e) => {
      const [px, , r] = where(e), [v] = back(px, 0); if (v < x0 || v > x1) { hide(); return; }
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible");
      const inside = curves.filter((c) => v >= (c.from ?? -Infinity) && v <= (c.to ?? Infinity));
      tip.replaceChildren(h("div", { class: "muted" }, `${xName} = ${pi ? nt(v, 2) : nt(v, places(dx) + 2)}`), ...inside.map((c) => h("div", {}, h("i", { style: { background: c.color ?? "var(--s1)" } }), c.short ? `${c.short} = ` : "", h("b", {}, nt(c.f(v), places(dy) + 2)))));
      tip.hidden = false; const left = (px / W) * r.width; tip.style.left = left > r.width / 2 ? "" : `${left + 14}px`; tip.style.right = left > r.width / 2 ? `${r.width - left + 14}px` : "";
    });
    svg.addEventListener("pointerleave", hide);
  }
  if (onPick) { svg.style.cursor = "pointer"; svg.addEventListener("click", (e) => { const [px, py] = where(e); onPick(...back(px, py)); }); }
  const box = h("div", { class: "chart" }, legend && named.length > 0 && h("div", { class: "ch-legend" }, named.map((q) => h("span", {}, h("i", { class: q.dash ? "dash" : null, style: { borderColor: q.color ?? "var(--s1)" } }), q.name))), h("div", { class: "ch-plot" }, svg, tip));
  box.drags = drags; box.back = back; box.svg = svg; box.size = [W, H];
  return box;
}
/**
 * A plane that is drawn again and again while one of its points is pulled: make() → the options of plane(). Returns { el, paint }.
 * The pointer is caught by the box around the drawing, so replacing the drawing does not lose it.
 */
export function live(make) {
  const box = h("div", { class: "pl-live" }); let now = null, held = -1;
  const paint = () => { now = plane(make()); box.replaceChildren(now); };
  const to = (e) => { const r = now.svg.getBoundingClientRect(), [W, H] = now.size; return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  box.addEventListener("pointerdown", (e) => { const [x, y] = to(e); let best = 30; held = -1; now.drags.forEach((d, i) => { const q = Math.hypot(d.x - x, d.y - y); if (q < best) { best = q; held = i; } }); if (held >= 0) { box.setPointerCapture(e.pointerId); e.preventDefault(); } });
  box.addEventListener("pointermove", (e) => { if (held < 0) { const [x, y] = to(e); box.style.cursor = now.drags.some((d) => Math.hypot(d.x - x, d.y - y) < 30) ? "grab" : ""; return; } const q = now.drags[held]; if (q) q.drag(...now.back(...to(e))); });
  for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, () => { held = -1; });
  // a finger that starts on a point pulls the point; elsewhere it scrolls the page
  box.addEventListener("touchstart", (e) => { const q = e.touches[0], [x, y] = to(q); if (now.drags.some((d) => Math.hypot(d.x - x, d.y - y) < 30)) e.preventDefault(); }, { passive: false });
  paint();
  return { el: box, paint };
}
