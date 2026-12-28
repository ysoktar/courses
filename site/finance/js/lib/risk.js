// Risk and return: states of the world, portfolios, the line of the market, and prices that walk at random.

/** states: [{ p, r }] → { mean, sd } */
export function moments(states) { const mean = states.reduce((s, x) => s + x.p * x.r, 0); return { mean, sd: Math.sqrt(states.reduce((s, x) => s + x.p * (x.r - mean) ** 2, 0)) }; }
/** Two assets with weight w on the first. */
export const pair = (w, a, b, rho) => ({ mean: w * a.mean + (1 - w) * b.mean, sd: Math.sqrt(Math.max(0, (w * a.sd) ** 2 + ((1 - w) * b.sd) ** 2 + 2 * w * (1 - w) * rho * a.sd * b.sd)) });
/** The weight of the first asset with the least risk (0…1). */
export const calmest = (a, b, rho) => { const d = a.sd ** 2 + b.sd ** 2 - 2 * rho * a.sd * b.sd; return d < 1e-12 ? 0 : Math.min(1, Math.max(0, (b.sd ** 2 - rho * a.sd * b.sd) / d)); };
/** Risk of n equal shares, each with risk sd and pairwise correlation rho. */
export const crowd = (n, sd, rho) => sd * Math.sqrt(1 / n + (1 - 1 / n) * rho);
export const capm = (rf, premium, beta) => rf + beta * premium;

/** Standard normal numbers from uniform ones. */
export const normal = (u) => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
/** A price path: n days with daily drift and risk, starting at 100. */
export function walk(u, n, drift = 0.0003, sd = 0.018, start = 100) { const out = [start]; for (let i = 1; i < n; i++) out.push(out[i - 1] * Math.exp(drift + sd * normal(u))); return out; }
/** Moving average of the last k values (null before there are k). */
export const average = (x, k) => { let s = 0; return x.map((v, i) => { s += v; if (i >= k) s -= x[i - k]; return i >= k - 1 ? s / k : null; }); };
/** Average ± 2 standard deviations of the last k values. */
export const bands = (x, k = 20, w = 2) => average(x, k).map((m, i) => { if (m == null) return null; const sd = Math.sqrt(x.slice(i - k + 1, i + 1).reduce((s, v) => s + (v - m) ** 2, 0) / k); return [m - w * sd, m, m + w * sd]; });
/** Relative strength index with Wilder's smoothing. */
export function rsi(x, k = 14) {
  let up = 0, down = 0; const out = [null];
  for (let i = 1; i < x.length; i++) { const d = x[i] - x[i - 1], u = Math.max(d, 0), v = Math.max(-d, 0); if (i <= k) { up += u / k; down += v / k; } else { up = (up * (k - 1) + u) / k; down = (down * (k - 1) + v) / k; } out.push(i < k ? null : down === 0 ? 100 : 100 - 100 / (1 + up / down)); }
  return out;
}
/** Days on which the short average crosses the long one: [{ i, up }] */
export function crossings(a, b) { const out = []; for (let i = 1; i < a.length; i++) { if (a[i - 1] == null || b[i - 1] == null) continue; const p = a[i - 1] - b[i - 1], q = a[i] - b[i]; if (p <= 0 && q > 0) out.push({ i, up: true }); if (p >= 0 && q < 0) out.push({ i, up: false }); } return out; }
/** What 1 becomes with the rule "hold only while the short average is above the long one", and with holding all the time. */
export function rule(x, a, b) { let v = 1; const from = b.findIndex((q) => q != null); for (let i = from + 1; i < x.length; i++) if (a[i - 1] > b[i - 1]) v *= x[i] / x[i - 1]; return { rule: v, hold: x.at(-1) / x[from] }; }
