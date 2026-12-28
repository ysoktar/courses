// What can be read off a function by calculating: its zeros, where it has no value, its signs, its turning points.
import { Frac } from "../stats/num.js";
import { n } from "./math.js";

const golden = (f, a, b) => { for (let i = 0; i < 80; i++) { const c = a + (b - a) * 0.382, d = a + (b - a) * 0.618; if (f(c) < f(d)) b = d; else a = c; } return (a + b) / 2; };
/** The nearest fraction with a small denominator, when the point is that fraction to within rounding */
export function neat(x, most = 12, tol = 1e-7) { for (let d = 1; d <= most; d++) if (Math.abs(Math.round(x * d) / d - x) < tol) return Math.round(x * d) / d; return x; }
/** x as TeX: 3, -\frac{2}{3}, \sqrt{2}, 1.234 */
export function exactly(x, d = 3) {
  const sg = x < 0 ? "-" : "", a = Math.abs(x); if (!Number.isFinite(x)) return x > 0 ? "\\infty" : "-\\infty";
  for (let q = 1; q <= 12; q++) { const p = Math.round(a * q); if (Math.abs(p / q - a) < 1e-9 * Math.max(1, a)) return p === 0 ? "0" : `${sg}${q === 1 ? p : `\\frac{${p}}{${q}}`}`; }
  for (let q = 1; q <= 12; q++) { const p = Math.round((a / Math.PI) * q); if (p && p < 40 && Math.abs((p * Math.PI) / q - a) < 1e-8) return `${sg}${q === 1 ? `${p === 1 ? "" : p}\\pi` : `\\frac{${p === 1 ? "" : p}\\pi}{${q}}`}`; }
  for (let q = 1; q <= 6; q++) { const w = a * a * q * q, p = Math.round(w); if (p && p < 400 && Math.abs(w - p) < 1e-7) { let k = 1, r = p; for (let i = 2; i * i <= r; i++) while (r % (i * i) === 0) { r /= i * i; k *= i; } const u = r === 1 ? `${k}` : `${k === 1 ? "" : k}\\sqrt{${r}}`; return `${sg}${q === 1 ? u : `\\frac{${u}}{${q}}`}`; } }
  return n(x, d);
}
/** Zeros of f in [a, b], double ones too, in order. */
export function zeros(f, a = -12, b = 12, steps = 4801) {
  const out = [], h = (b - a) / steps, put = (x) => { const q = neat(x); x = Math.abs(f(q)) <= Math.abs(f(x)) + 1e-9 ? q : x; if (!out.some((z) => Math.abs(z - x) < h / 3)) out.push(x); };
  let p = a, fp = f(a), back = NaN; if (fp === 0) put(a);
  for (let i = 1; i <= steps; i++) {
    const x = a + i * h, fx = f(x);
    if (fx === 0) put(x);
    else if (fp * fx < 0) { let [u, w] = [p, x]; const s = Math.sign(fp), size = Math.min(Math.abs(fp), Math.abs(fx)); for (let k = 0; k < 70; k++) { const c = (u + w) / 2, v = f(c); if (!Number.isFinite(v)) break; if (Math.sign(v) === s) u = c; else w = c; } const z = (u + w) / 2; if (Math.abs(f(z)) < Math.max(1e-6, size)) put(z); }
    else if (Number.isFinite(back) && Math.abs(fp) < Math.abs(back) && Math.abs(fp) < Math.abs(fx) && fp !== 0) { const z = golden((q) => Math.abs(f(q)), p - h, x); if (Math.abs(f(z)) < 1e-9 || Math.abs(f(neat(z))) < 1e-11) put(z); }
    back = fp; p = x; fp = fx;
  }
  return out.sort((x, y) => x - y);
}
/** Single points where f has no value, or jumps to infinity, inside [a, b] */
export function gaps(f, a = -12, b = 12) {
  const out = [], g = (x) => { const y = 1 / f(x); return Number.isFinite(y) ? y : f(x) === 0 ? 1e12 : NaN; };
  for (const z of zeros(g, a, b)) { const l = f(z - 1e-6), r = f(z + 1e-6), y = f(z); if ((!Number.isFinite(y) || Math.abs(y) > 1e7) && (Number.isFinite(l) || Number.isFinite(r))) out.push(z); }
  const h = 1 / 12; for (let i = Math.ceil(a / h); i * h <= b; i++) { const x = neat(i * h); if (!Number.isFinite(f(x)) && Number.isFinite(f(x - 1e-6)) && Number.isFinite(f(x + 1e-6)) && !out.some((z) => Math.abs(z - x) < 1e-5)) out.push(x); }
  return out.sort((x, y) => x - y);
}
/** The sign of f on each interval between the points: [1, -1, 0 (no value)…]; tested at three places */
export function signs(f, points, a = -12, b = 12) {
  const p = [a, ...points, b]; return p.slice(1).map((q, i) => { const t = [0.31, 0.5, 0.77].map((w) => Math.sign(f(p[i] + w * (q - p[i])))).filter((x) => !Number.isNaN(x) && x); return t.length ? t[0] : 0; });
}
export { Frac };
