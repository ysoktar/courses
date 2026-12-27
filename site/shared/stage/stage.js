// Draws the scenes of record.js. A node that keeps its id glides to its new place, and the edges follow it.
import { h } from "../js/ui.js";

const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SIZE = { circle: [34, 34], cell: [46, 38], node: [58, 34], text: [40, 20], nil: [16, 16] };
const sizeOf = (n) => [n.w ?? SIZE[n.shape][0], n.h ?? SIZE[n.shape][1]];
let count = 0;

/** The room a list of scenes needs: [x, y, width, height]. */
export function bounds(scenes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const { nodes, edges = [] } of scenes) {
    const at = new Map(nodes.map((n) => [n.id, n]));
    for (const n of nodes) { const [w, hh] = sizeOf(n), text = n.shape === "text" ? String(n.text).length * 7.4 : 0; x0 = Math.min(x0, n.x - Math.max(w, text) / 2); x1 = Math.max(x1, n.x + Math.max(w, text) / 2); y0 = Math.min(y0, n.y - hh / 2 - (n.top ? 16 : 0)); y1 = Math.max(y1, n.y + hh / 2 + (n.sub ? 17 : 0)); }
    for (const e of edges) if (e.bend && at.has(e.a) && at.has(e.b)) { const y = (at.get(e.a).y + at.get(e.b).y) / 2 - e.bend; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return Number.isFinite(x0) ? [x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20] : [0, 0, 200, 60];
}

/** Where a line towards (x, y) leaves the outline of a node. */
function rim(n, x, y) {
  const [w, hh] = sizeOf(n), dx = x - n.x, dy = y - n.y, len = Math.hypot(dx, dy) || 1;
  if (n.shape === "circle") return [n.x + (dx / len) * (w / 2), n.y + (dy / len) * (w / 2)];
  const k = Math.min(dx ? w / 2 / Math.abs(dx) : Infinity, dy ? hh / 2 / Math.abs(dy) : Infinity, 1);
  return [n.x + dx * k, n.y + dy * k];
}
function path(e, a, b) {
  if (e.back) { // around the outside, from the last node of a ring to the first
    const y = Math.max(a.y, b.y) + 40; return `M${a.x} ${a.y + sizeOf(a)[1] / 2}V${y}H${b.x}V${b.y + sizeOf(b)[1] / 2 + 3}`;
  }
  const from = e.dx != null ? { x: a.x + e.dx, y: a.y + sizeOf(a)[1] / 2 } : a.shape === "node" ? { x: a.x + sizeOf(a)[0] / 2 - 9, y: a.y } : null;
  if (e.bend) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - e.bend * 1.6, [x1, y1] = rim(a, mx, my), [x2, y2] = rim(b, mx, my); return `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`; }
  // two edges between the same nodes keep apart, each a little to its own left
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, k = e.side ? 5.5 : 0, ox = (dy / len) * k, oy = (-dx / len) * k;
  const [x1, y1] = from ? [from.x, from.y] : rim(a, b.x, b.y), start = from ?? a, [x2, y2] = rim(b, start.x, start.y);
  return `M${x1 + ox} ${y1 + oy}L${x2 + ox} ${y2 + oy}`;
}

/** @returns {{ el: HTMLElement, fit(scenes): void, draw(scene, animate?): void, onPick: (id) => void }} */
export function stage(label) {
  const key = `st${++count}`, lines = s("g", {}), marks = s("g", {}), svg = s("svg", { class: "ds-svg", role: "img", "aria-label": label },
    s("defs", {}, ["", "on", "new", "gone", "hit"].map((c) => s("marker", { id: `${key}${c}`, class: `ds-tip ${c}`, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, s("path", { d: "M0 .6L8 4L0 7.4z" })))), lines, marks);
  const el = h("div", { class: "ds-stage" }, svg), nodes = new Map(), edges = new Map(), api = { el, fit, draw, onPick: null };
  let timer = 0;
  function fit(scenes) {
    const b = bounds(scenes);
    svg.setAttribute("viewBox", b.map((v) => v.toFixed(1)).join(" "));
    svg.style.width = `${b[2]}px`; svg.style.minWidth = `${Math.min(b[2], Math.max(260, b[2] * 0.62))}px`;
  }
  const build = (n) => {
    const [w, hh] = sizeOf(n), g = s("g", {}), body = s("g", { class: "ds-body" });
    if (n.shape === "circle") body.append(s("circle", { r: w / 2 }));
    else if (n.shape === "cell") body.append(s("rect", { x: -w / 2, y: -hh / 2, width: w, height: hh }));
    else if (n.shape === "node") body.append(s("rect", { x: -w / 2, y: -hh / 2, width: w, height: hh, rx: 7 }), s("path", { d: `M${w / 2 - 18} ${-hh / 2}v${hh}`, class: "ds-field" }), s("circle", { cx: w / 2 - 9, r: 2.6, class: "ds-dot" }));
    else if (n.shape === "nil") body.append(s("rect", { x: -w / 2, y: -hh / 2, width: w, height: hh, rx: 2 }));
    const text = s("text", { x: n.shape === "node" ? -9 : 0, y: 4.6, "text-anchor": "middle", class: "ds-text" }), sub = s("text", { y: hh / 2 + 13, "text-anchor": "middle", class: "ds-sub" }), top = s("text", { y: -hh / 2 - 5, "text-anchor": "middle", class: "ds-sub" });
    g.append(body, text, sub, top);
    g.addEventListener("click", () => api.onPick?.(n.id));
    marks.append(g);
    return { g, text, sub, top, shape: n.shape, w, x: n.x, y: n.y };
  };
  function draw(scene, animate = true) {
    cancelAnimationFrame(timer);
    const seen = new Set(), from = new Map();
    let made = false;
    for (const n of scene.nodes) {
      seen.add(n.id);
      let v = nodes.get(n.id);
      if (v && (v.shape !== n.shape || v.w !== sizeOf(n)[0])) { v.g.remove(); nodes.delete(n.id); const old = v; v = null; made = true; v = build(n); v.x = old.x; v.y = old.y; nodes.set(n.id, v); }
      if (!v) { v = build(n); nodes.set(n.id, v); v.born = true; made = true; } else v.born = false;
      v.g.setAttribute("class", `ds-n ${n.shape} ${n.tone ?? ""}${v.born && animate && !still() ? " born" : ""}`);
      v.text.textContent = n.text ?? ""; v.sub.textContent = n.sub ?? ""; v.top.textContent = n.top ?? "";
      v.g.classList.toggle("long", String(n.text ?? "").length > (n.shape === "circle" ? 3 : Math.floor(sizeOf(n)[0] / 9)) && n.shape !== "text");
      from.set(n.id, v.born ? [n.x, n.y] : [v.x, v.y]);
    }
    for (const [id, v] of nodes) if (!seen.has(id)) { v.g.remove(); nodes.delete(id); }
    if (made) marks.append(...scene.nodes.map((n) => nodes.get(n.id).g)); // later nodes lie on top
    const at = new Map(scene.nodes.map((n) => [n.id, n])), list = (scene.edges ?? []).filter((e) => at.has(e.a) && at.has(e.b)), used = new Set();
    for (const e of list) {
      const k = e.id ?? `${e.a}>${e.b}`;
      used.add(k);
      let v = edges.get(k);
      if (!v) { v = { p: s("path", {}), l: null }; lines.append(v.p); edges.set(k, v); }
      v.e = e;
      v.p.setAttribute("class", `ds-e ${e.tone ?? ""}`);
      const tip = ["on", "new", "gone", "hit"].includes(e.tone) ? e.tone : "";
      if (e.arrow) v.p.setAttribute("marker-end", `url(#${key}${tip})`); else v.p.removeAttribute("marker-end");
      if (e.label != null) { if (!v.l) { v.l = s("text", { class: "ds-sub", "text-anchor": "middle" }); lines.append(v.l); } if (e.mark) v.l.setAttribute("class", `ds-w ${e.tone ?? ""}`); v.l.textContent = e.label; } else if (v.l) { v.l.remove(); v.l = null; }
    }
    for (const [k, v] of edges) if (!used.has(k)) { v.p.remove(); v.l?.remove(); edges.delete(k); }
    const place = (q) => {
      const now = new Map();
      for (const n of scene.nodes) { const [x, y] = from.get(n.id), v = nodes.get(n.id), p = { ...n, x: x + (n.x - x) * q, y: y + (n.y - y) * q }; v.x = p.x; v.y = p.y; v.g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); now.set(n.id, p); }
      for (const v of edges.values()) { const a = now.get(v.e.a), b = now.get(v.e.b); v.p.setAttribute("d", path(v.e, a, b)); if (v.l && v.e.mark) { const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, q = v.e.side ? 0.36 : 0.5, o = v.e.side ? 9 : 0; v.l.setAttribute("x", a.x + dx * q + (dy / len) * o); v.l.setAttribute("y", a.y + dy * q - (dx / len) * o + 4.5); } else if (v.l) { const side = b.x < a.x ? -1 : 1; v.l.setAttribute("x", (a.x + b.x) / 2 + side * (v.e.away ?? 8)); v.l.setAttribute("y", (a.y + b.y) / 2 + 2 - (v.e.bend ?? 0) * 0.8); } }
    };
    if (!animate || still() || [...from].every(([id, [x, y]]) => at.get(id).x === x && at.get(id).y === y)) { place(1); return; }
    const t0 = performance.now(), run = (now) => { const q = Math.min(1, Math.max(0, now - t0) / 300); place(1 - (1 - q) ** 3); if (q < 1) timer = requestAnimationFrame(run); };
    place(0); timer = requestAnimationFrame(run);
  }
  return api;
}
