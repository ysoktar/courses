// Functions of two variables: level curves, places where the gradient is zero, integrals over a region.
import { integral } from "../../../shared/js/stats/num.js";

/** The level curve f = c in the window, as short straight pieces [[x0, y0, x1, y1], …] */
export function level(f, c, [x0, x1, y0, y1], n = 72) {
  const out = [], dx = (x1 - x0) / n, dy = (y1 - y0) / n, V = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(x0 + i * dx, y0 + j * dy) - c));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = x0 + i * dx, y = y0 + j * dy, q = [[x, y, V[i][j]], [x + dx, y, V[i + 1][j]], [x + dx, y + dy, V[i + 1][j + 1]], [x, y + dy, V[i][j + 1]]]; if (q.some((p) => !Number.isFinite(p[2]))) continue;
    const hit = []; for (let k = 0; k < 4; k++) { const p = q[k], r = q[(k + 1) % 4]; if ((p[2] < 0) !== (r[2] < 0)) { const s = p[2] / (p[2] - r[2]); hit.push([p[0] + s * (r[0] - p[0]), p[1] + s * (r[1] - p[1])]); } }
    // a pole is not a level curve
    if (Math.max(...q.map((p) => Math.abs(p[2]))) > 1e4) continue;
    for (let k = 0; k + 1 < hit.length; k += 2) out.push([...hit[k], ...hit[k + 1]]);
  }
  return out;
}
/** The heights to show over the window; a pole is cut off, a peak is not. */
export function extent(f, [x0, x1, y0, y1], n = 40) {
  const l = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const z = f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n); if (Number.isFinite(z)) l.push(z); }
  if (!l.length) return [0, 1]; l.sort((a, b) => a - b); const at = (q) => l[Math.floor((l.length - 1) * q)], a = at(0.01), b = at(0.985), full = [l[0], l.at(-1)], use = full[1] - full[0] < 12 * (b - a) ? full : [a, b]; return use[1] - use[0] > 1e-6 ? use : [use[0] - 1, use[0] + 1];
}
/** Round heights for about n level curves between lo and hi */
export function heights([lo, hi], n = 9) { const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((q) => q * p).find((q) => q >= raw * 0.999), out = []; for (let k = Math.ceil(lo / step + 1e-6); k * step <= hi; k++) out.push(k * step); return out; }
/** Points in the window where both partial derivatives are zero: { x, y, z, D, fxx, kind } */
export function critical({ f, fx, fy, fxx, fyy, fxy }, [x0, x1, y0, y1], n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    let x = x0 + ((x1 - x0) * i) / n + 1e-4, y = y0 + ((y1 - y0) * j) / n - 1e-4;
    for (let k = 0; k < 60; k++) { const a = fxx(x, y), b = fxy(x, y), d = fyy(x, y), D = a * d - b * b, u = fx(x, y), w = fy(x, y); if (Math.hypot(u, w) < 1e-13 || Math.abs(D) < 1e-14) break; x -= (d * u - b * w) / D; y -= (a * w - b * u) / D; if (!(Math.abs(x) < 1e3 && Math.abs(y) < 1e3)) break; }
    if (!(Math.hypot(fx(x, y), fy(x, y)) < 1e-9) || x < x0 || x > x1 || y < y0 || y > y1 || out.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-3)) continue;
    const near = (v) => (Math.abs(v - Math.round(v * 12) / 12) < 1e-5 ? Math.round(v * 12) / 12 : v), [p, q] = [near(x), near(y)], A = fxx(p, q), D = A * fyy(p, q) - fxy(p, q) ** 2;
    out.push({ x: p + 0, y: q + 0, z: f(p, q), D, fxx: A, kind: Math.abs(D) < 1e-7 ? "none" : D < 0 ? "saddle" : A > 0 ? "min" : "max" });
  }
  return out.sort((p, q) => p.x - q.x || p.y - q.y);
}
/** An iterated integral. limits: [[lo, hi], …] from the outside in; each a function of the variables further out. f gets the values in that order. */
// x = a + (b − a)s²(3 − 2s) is flat at both ends, so a limit like √x or √(4 − x²) costs no accuracy
const between = (f, a, b, n) => integral((s) => f(a + (b - a) * s * s * (3 - 2 * s)) * (b - a) * 6 * s * (1 - s), 0, 1, n);
export function iterated(f, limits, n = 3) { const go = (i, q) => (i === limits.length ? f(...q) : between((x) => go(i + 1, [...q, x]), limits[i][0](...q), limits[i][1](...q), n)); return go(0, []); }
