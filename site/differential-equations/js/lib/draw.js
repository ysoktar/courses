// What several tools draw or show in the same way.
import { h, t, button } from "../../../shared/js/ui.js";
import { nt } from "../../../shared/js/calc/math.js";

/** Short strokes with the slope f(x, y); slopes with no value are left out */
export const strokes = (f, [x0, x1, y0, y1], columns = 21) => ({ nodes: (X, Y, s) => {
  const out = [], rows = Math.round((columns * (Y(y0) - Y(y1))) / (X(x1) - X(x0))), len = ((X(x1) - X(x0)) / columns) * 0.36, u = X(1) - X(0), v = Y(0) - Y(1);
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / columns, y = y0 + ((j + 0.5) * (y1 - y0)) / rows, k = f(x, y); if (Number.isNaN(k)) continue; const a = Number.isFinite(k) ? Math.atan2(k * v, u) : Math.PI / 2, c = Math.cos(a) * len, d = Math.sin(a) * len; out.push(s("line", { x1: (X(x) - c).toFixed(1), y1: (Y(y) + d).toFixed(1), x2: (X(x) + c).toFixed(1), y2: (Y(y) - d).toFixed(1), class: "stroke-f" })); }
  return out;
} });
/** Arrows of a planar field, all of the same length */
export const arrows = (f, [x0, x1, y0, y1], columns = 17) => ({ nodes: (X, Y, s) => {
  const out = [], rows = Math.round((columns * (Y(y0) - Y(y1))) / (X(x1) - X(x0))), len = ((X(x1) - X(x0)) / columns) * 0.36, u = X(1) - X(0), v = Y(0) - Y(1);
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / columns, y = y0 + ((j + 0.5) * (y1 - y0)) / rows, [p, q] = f(x, y); if (Math.hypot(p, q) < 1e-9) continue; const a = Math.atan2(-q * v, p * u), c = Math.cos(a), d = Math.sin(a), ex = X(x) + c * len, ey = Y(y) + d * len; out.push(s("path", { d: `M${(X(x) - c * len).toFixed(1)} ${(Y(y) - d * len).toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}M${(ex - 5 * Math.cos(a - 0.5)).toFixed(1)} ${(ey - 5 * Math.sin(a - 0.5)).toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${(ex - 5 * Math.cos(a + 0.5)).toFixed(1)} ${(ey - 5 * Math.sin(a + 0.5)).toFixed(1)}`, class: "stroke-f" })); }
  return out;
} });
export const HUES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s7)", "var(--s5)", "var(--s6)", "var(--s8)"];
export const grid = (head, rows) => h("div", { class: "scroll-x" }, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((r) => h("tr", {}, r.map((x) => h("td", {}, x)))))));
export const big = (y, d = 4) => (!Number.isFinite(y) ? "–" : nt(y, d));
export const chip = (text, go) => h("button", { type: "button", class: "chip-btn", onclick: go }, text);
/** Runs a value from lo to hi in about `sec` seconds; a second press stops it. range() → [lo, hi, now] */
export function runner(set, range, sec = 8) {
  let on = 0; const say = () => { b.textContent = on ? t("❚❚ Durdur", "❚❚ Stop") : t("▶ Oynat", "▶ Play"); }, stop = () => { cancelAnimationFrame(on); on = 0; say(); };
  const b = button(t("▶ Oynat", "▶ Play"), () => { if (on) { stop(); return; } let last = null; const step = (now) => { if (!on || !b.isConnected) return; const [lo, hi, v] = range(), d = last === null ? 0 : (now - last) / 1000; last = now; const w = v >= hi - 1e-9 && d === 0 ? lo : v + ((hi - lo) * d) / sec; set(Math.min(hi, w)); if (w >= hi) stop(); else on = requestAnimationFrame(step); }; on = requestAnimationFrame(step); say(); }, "primary");
  return b;
}
export const numbers = (text) => String(text).split(";").map(Number);
/** The least and greatest value with some air, never thinner than `least` */
export const range = (ys, least = 1) => { const l = ys.filter(Number.isFinite), lo = Math.min(0, ...l), hi = Math.max(0, ...l), p = Math.max(least * 0.1, (hi - lo) * 0.1); return [lo - p, hi + p]; };
