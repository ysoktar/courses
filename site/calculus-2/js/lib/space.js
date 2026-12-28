// A small picture of space: surfaces, solids and curves, turned with the pointer or with buttons. Drawn as SVG from back to front.
import { h, t } from "../../../shared/js/ui.js";
import { nt } from "../../../shared/js/calc/math.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (c, k) => (k >= 0 ? `color-mix(in oklab, ${c}, #fff ${Math.round(k * 100)}%)` : `color-mix(in oklab, ${c}, #000 ${Math.round(-k * 100)}%)`);
const nice = (span) => { const raw = span / 3, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };

/**
 * space({ box: [[x0, x1], [y0, y1], [z0, z1]], make: () => items, height, yaw, pitch, equal }) → { el, paint }
 * items:
 *   { face: [[x, y, z], …], color, alpha?, edge? }   a flat piece, shaded by its direction
 *   { path: [[x, y, z], …], color, width?, dash?, over? }   a line; over: drawn on top of everything
 *   { dot: [x, y, z], color, label?, r? }   { text, at: [x, y, z] }   { arrow: [from, to], color }
 * box may be a function; equal: the same unit on all axes; names: what stands at the axes
 */
export function space({ box, make, height = 340, yaw = -0.7, pitch = 0.45, equal = false, names = ["x", "y", "z"], label = "", axes = true, zoom = 1, width: W = 560 }) {
  const holder = h("div", { class: "sp-draw" }); let a = yaw, b = pitch, wait = 0;
  const draw = () => {
    wait = 0;
    const B = typeof box === "function" ? box() : box, mid = B.map(([p, q]) => (p + q) / 2), size = B.map(([p, q]) => q - p), most = Math.max(...size);
    const unit = size.map((s) => (equal ? 1.9 / most : 1.9 / s));
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    // as large as fits, whichever way it is turned
    const real = size.map((s, i) => s * unit[i] * (i === 2 && !equal ? 0.78 : 1)), round = Math.hypot(real[0], real[1]), room = axes ? 34 : 8, k = Math.min((W - 2 * room) / round, (height - 2 * room) / (real[2] * cb + round * Math.abs(sb))) * zoom;
    const put = (p) => { const x = (p[0] - mid[0]) * unit[0], y = (p[1] - mid[1]) * unit[1], z = (p[2] - mid[2]) * unit[2] * (equal ? 1 : 0.78), u = x * ca - y * sa, w = x * sa + y * ca; return [W / 2 + u * k, height / 2 - (z * cb + w * sb) * k, (w * cb - z * sb) * k]; };
    const out = [], P = (q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`, line = (pts, it, z) => out.push([z, `<path d="M${pts.map(P).join("L")}" fill="none" stroke="${it.color ?? "var(--text)"}" stroke-width="${it.width ?? 2}" stroke-linecap="round" stroke-linejoin="round"${it.dash ? ' stroke-dasharray="5 5"' : ""}/>`]);
    if (axes) {
      // the floor and the three axes at the edges that lie behind
      const [X, Y, Z] = B, back = (i, lo, hi) => { const p = [mid[0], mid[1], mid[2]], q = [...p]; p[i] = lo; q[i] = hi; return put(p)[2] > put(q)[2] ? lo : hi; }, xb = back(0, ...X), yb = back(1, ...Y), xf = X[0] + X[1] - xb, yf = Y[0] + Y[1] - yb, z0 = b >= 0 ? Z[0] : Z[1];
      const far = 1e6, faint = { color: "var(--grid)", width: 1 }, axis = { color: "var(--axis)", width: 1.4 };
      const word = (p, s, cls = "ch-tick", off = [0, 0]) => { const q = put(p); out.push([far, `<text x="${(q[0] + off[0]).toFixed(1)}" y="${(q[1] + off[1] + 4).toFixed(1)}" class="${cls}" text-anchor="middle">${esc(s)}</text>`]); };
      const step = B.map(([p, q]) => nice(q - p)), at = (i) => { const l = []; for (let q = Math.ceil(B[i][0] / step[i] - 1e-9); q * step[i] <= B[i][1] + 1e-9; q++) l.push(q * step[i]); return l; }, num = (v, i) => nt(v, Math.max(0, -Math.floor(Math.log10(step[i]) + 1e-9)));
      const away = (p, q) => { const u = put(p), w = put(q), l = Math.hypot(u[0] - w[0], u[1] - w[1]) || 1; return [((u[0] - w[0]) / l), ((u[1] - w[1]) / l)]; }, dx = away([mid[0], yf, z0], [mid[0], yb, z0]), dy = away([xf, mid[1], z0], [xb, mid[1], z0]);
      for (const v of at(0)) { line([put([v, Y[0], z0]), put([v, Y[1], z0])], faint, far); line([put([v, yb, Z[0]]), put([v, yb, Z[1]])], faint, far); word([v, yf, z0], num(v, 0), "ch-tick", [dx[0] * 13, dx[1] * 13]); }
      for (const v of at(1)) { line([put([X[0], v, z0]), put([X[1], v, z0])], faint, far); line([put([xb, v, Z[0]]), put([xb, v, Z[1]])], faint, far); word([xf, v, z0], num(v, 1), "ch-tick", [dy[0] * 13, dy[1] * 13]); }
      const side = put([xf, yb, z0])[0] < put([xb, yf, z0])[0] ? [xf, yb] : [xb, yf];
      for (const v of at(2)) { if (Math.abs(v - Z[0]) < 1e-9 * size[2]) continue; line([put([X[0], yb, v]), put([X[1], yb, v])], faint, far); line([put([xb, Y[0], v]), put([xb, Y[1], v])], faint, far); word([...side, v], num(v, 2), "ch-tick", [-15, 0]); }
      line([put([X[0], yf, z0]), put([X[1], yf, z0])], axis, far); line([put([xf, Y[0], z0]), put([xf, Y[1], z0])], axis, far); line([put([...side, Z[0]]), put([...side, Z[1]])], axis, far);
      word([mid[0] + size[0] * 0.22, yf, z0], names[0], "ch-label", [dx[0] * 30, dx[1] * 30]); word([xf, mid[1] + size[1] * 0.22, z0], names[1], "ch-label", [dy[0] * 30, dy[1] * 30]); word([...side, Z[1]], names[2], "ch-label", [0, -14]);
    }
    for (const it of make()) {
      if (it.face) {
        const q = it.face.map(put); if (q.some((r) => !Number.isFinite(r[0] + r[1]))) continue;
        // the light comes from the upper left, from behind the reader
        const w = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = Math.hypot(...w) || 1, g = w[2] > 0 ? -1 : 1, shade = ((-0.42 * w[0] - 0.62 * w[1] - 0.66 * w[2]) * g) / l * 0.5 - 0.22;
        const c = mix(it.color ?? "var(--s1)", Math.max(-0.42, Math.min(0.3, shade)));
        out.push([q.reduce((s, r) => s + r[2], 0) / q.length + (it.bias ?? 0), `<path d="M${q.map(P).join("L")}Z" style="fill:${c};stroke:${it.edge === false ? c : it.edge ?? mix(it.color ?? "var(--s1)", Math.max(-0.5, shade - 0.22))}" stroke-width="${it.edge === false ? 0.6 : 0.7}" stroke-linejoin="round"${it.alpha ? ` fill-opacity="${it.alpha}" stroke-opacity="${Math.min(1, it.alpha + 0.2)}"` : ""}/>`]);
      } else if (it.path) {
        const q = it.path.map(put); if (it.over || it.under) { line(q, it, it.over ? -1e6 : 9e5); continue; }
        for (let i = 1; i < q.length; i++) line([q[i - 1], q[i]], { ...it, dash: it.dash }, (q[i - 1][2] + q[i][2]) / 2 - 3);
      } else if (it.arrow) {
        const [p, q] = it.arrow.map(put), g = Math.atan2(q[1] - p[1], q[0] - p[0]), tip = (r) => [q[0] - 9 * Math.cos(g + r), q[1] - 9 * Math.sin(g + r)];
        line([p, q], { width: 2.6, ...it }, -2e6); line([tip(0.45), q, tip(-0.45)], { width: 2.6, ...it }, -2e6);
      }
      if (it.dot) { const q = put(it.dot); out.push([-3e6, `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${it.r ?? 5}" fill="${it.color ?? "var(--accent)"}" class="ch-dot"/>`]); }
      if (it.label || it.text) { const q = put(it.dot ?? it.at); out.push([-3e6, `<text x="${(q[0] + (it.dot ? 9 : 0)).toFixed(1)}" y="${(q[1] - (it.dot ? 8 : 0)).toFixed(1)}" class="ch-note strong halo">${esc(it.label ?? it.text)}</text>`]); }
    }
    out.sort((p, q) => q[0] - p[0]);
    holder.innerHTML = `<svg viewBox="0 0 ${W} ${height}" class="chart-svg plane-svg space-svg" style="max-width:${W * 1.3}px" role="img" aria-label="${esc(label || t("Döndürülebilen üç boyutlu çizim", "A drawing in three dimensions that can be turned"))}">${out.map((q) => q[1]).join("")}</svg>`;
  };
  const paint = () => { wait ||= requestAnimationFrame(draw); };
  const turn = (da, db) => { a += da; b = Math.max(-1.45, Math.min(1.5, b + db)); paint(); };
  let from = null;
  holder.addEventListener("pointerdown", (e) => { if (e.button) return; from = [e.clientX, e.clientY]; holder.setPointerCapture(e.pointerId); });
  holder.addEventListener("pointermove", (e) => { if (!from) return; turn((e.clientX - from[0]) * 0.01, e.pointerType === "touch" ? 0 : (e.clientY - from[1]) * 0.01); from = [e.clientX, e.clientY]; });
  for (const k of ["pointerup", "pointercancel"]) holder.addEventListener(k, () => { from = null; });
  const key = (s, name, da, db) => h("button", { type: "button", class: "sp-key", "aria-label": name, title: name, onclick: () => turn(da, db) }, s);
  const el = h("div", { class: "sp" }, holder, h("div", { class: "sp-keys" }, key("⟲", t("Sola döndür", "Turn left"), -0.26, 0), key("⟳", t("Sağa döndür", "Turn right"), 0.26, 0), key("↑", t("Üstten bak", "Look from above"), 0, 0.22), key("↓", t("Yandan bak", "Look from the side"), 0, -0.22)));
  draw();
  return { el, paint, look: (yaw, pitch) => { a = yaw; b = pitch; paint(); } };
}

/** The surface z = f(x, y) as faces; its height decides the colour. clip: [z0, z1] cuts it off. */
export function sheet(f, [x0, x1], [y0, y1], { n = 26, color = "var(--s1)", low, clip, alpha, inside, edge } = {}) {
  const out = [], X = (i) => x0 + ((x1 - x0) * i) / n, Y = (j) => y0 + ((y1 - y0) * j) / n, cut = (z) => (clip && (z < clip[0] || z > clip[1]) ? NaN : z), Z = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (inside && !inside(X(i), Y(j)) ? NaN : cut(f(X(i), Y(j))))));
  const all = Z.flat().filter(Number.isFinite), lo = Math.min(...all), hi = Math.max(...all);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].filter(([a, b]) => Number.isFinite(Z[a][b])).map(([a, b]) => [X(a), Y(b), Z[a][b]]); if (p.length < 3) continue;
    const k = hi > lo ? (p.reduce((s, q) => s + q[2], 0) / p.length - lo) / (hi - lo) : 0.5;
    out.push({ face: p, color: low ? `color-mix(in oklab, ${color} ${Math.round(k * 100)}%, ${low})` : color, alpha, edge });
  }
  return out;
}
/** A closed ring of faces between two circles: centre c on the axis, radii p and q at the places a and b of that axis (0: x, 1: y, 2: z). */
export function ring(axis, centre, a, p, b, q, { n = 30, ...look } = {}) {
  const [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1], at = (u, r, g) => { const v = [0, 0, 0]; v[axis] = u; v[i] = centre[0] + r * Math.cos(g); v[j] = centre[1] + r * Math.sin(g); return v; };
  return Array.from({ length: n }, (_, k) => { const g = (2 * Math.PI * k) / n, w = (2 * Math.PI * (k + 1)) / n; return { face: p < 1e-9 ? [at(a, 0, g), at(b, q, g), at(b, q, w)] : q < 1e-9 ? [at(a, p, g), at(a, p, w), at(b, 0, g)] : [at(a, p, g), at(a, p, w), at(b, q, w), at(b, q, g)], ...look }; });
}
/** The six faces of a brick */
export function brick([x0, x1], [y0, y1], [z0, z1], look = {}) {
  const c = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
  return [[c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0)], [c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)], [c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1)], [c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1)], [c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1)], [c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)]].map((face) => ({ face, ...look }));
}
