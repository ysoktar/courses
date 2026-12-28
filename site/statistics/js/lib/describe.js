// What a set of numbers looks like: centre, spread, quartiles, classes. No drawing here.
export const sorted = (x) => [...x].sort((a, b) => a - b);
export const total = (x) => x.reduce((a, b) => a + b, 0);
export const mean = (x) => total(x) / x.length;
export const median = (x) => { const a = sorted(x), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
/** The values that occur most often; none if every value occurs once. */
export function modes(x) { const c = new Map(); for (const v of x) c.set(v, (c.get(v) ?? 0) + 1); const top = Math.max(...c.values()); return top === 1 ? [] : sorted([...c].filter(([, k]) => k === top).map(([v]) => v)); }
/** Quartiles as medians of the two halves; with an odd number of values the middle one belongs to neither. */
export function quartiles(x) { const a = sorted(x), h = a.length >> 1; return a.length < 2 ? [a[0], a[0], a[0]] : [median(a.slice(0, h)), median(a), median(a.slice(-h))]; }
export const range = (x) => Math.max(...x) - Math.min(...x);
export const deviation = (x) => { const m = mean(x); return mean(x.map((v) => Math.abs(v - m))); };
export const squares = (x) => { const m = mean(x); return total(x.map((v) => (v - m) ** 2)); };
/** σ² with N in the denominator, s² with n − 1 */
export const popVar = (x) => squares(x) / x.length;
export const variance = (x) => squares(x) / (x.length - 1);
export const sd = (x) => Math.sqrt(variance(x));
/** Everything a box plot shows. Whiskers end at the last value inside the fences. */
export function box(x) {
  const a = sorted(x), [q1, q2, q3] = quartiles(a), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, inside = a.filter((v) => v >= lo && v <= hi);
  return { min: a[0], q1, q2, q3, max: a.at(-1), iqr, lo, hi, from: inside[0], to: inside.at(-1), out: a.filter((v) => v < lo || v > hi) };
}
const tidy = (v) => Number(v.toPrecision(12));
/** Classes [a, b) of equal width: { rows: [{ a, b, f }], m, c, R }. m: how many (√n rounded up if not given); c: the width; unit: the precision of the data. */
export function classes(x, { m, c, start } = {}) {
  const places = Math.max(...x.map((v) => (String(v).split(".")[1] ?? "").length)), unit = 10 ** -places, R = tidy(range(x)), k = m ?? Math.ceil(Math.sqrt(x.length) - 1e-9), from = start ?? Math.min(...x);
  let w = c ?? Math.max(unit, tidy(Math.ceil(tidy(R / k / unit)) * unit)); if (c == null && from + k * w <= Math.max(...x)) w = tidy(w + unit);
  const rows = Array.from({ length: Math.max(k, Math.ceil(tidy((Math.max(...x) + unit / 2 - from) / w))) }, (_, i) => { const a = tidy(from + i * w), b = tidy(from + (i + 1) * w); return { a, b, f: x.filter((v) => v >= a && v < b).length }; });
  return { rows, m: rows.length, c: w, R };
}
/** Grouped data: rows [{ a, b, f }]. The median and the mode are placed inside their class. */
export const grouped = {
  n: (rows) => total(rows.map((r) => r.f)),
  mean: (rows) => total(rows.map((r) => ((r.a + r.b) / 2) * r.f)) / grouped.n(rows),
  variance: (rows) => { const m = grouped.mean(rows); return total(rows.map((r) => r.f * ((r.a + r.b) / 2 - m) ** 2)) / grouped.n(rows); },
  /** L + (c/f)(N/2 − d) */
  median: (rows) => { const N = grouped.n(rows); let d = 0; for (const [i, r] of rows.entries()) { if (d + r.f >= N / 2) return { i, L: r.a, c: r.b - r.a, f: r.f, d, N, value: r.a + ((r.b - r.a) / r.f) * (N / 2 - d) }; d += r.f; } return null; },
  /** L + fs/(fs + fö) · c, with the neighbours' frequencies; undefined if the peak is the first or the last class */
  mode: (rows) => { const i = rows.reduce((b, r, k) => (r.f > rows[b].f ? k : b), 0); if (i === 0 || i === rows.length - 1) return { i, value: NaN }; const before = rows[i - 1].f, after = rows[i + 1].f; return { i, L: rows[i].a, c: rows[i].b - rows[i].a, before, after, value: rows[i].a + (after / (after + before)) * (rows[i].b - rows[i].a) }; },
};
/** "right", "left" or "none", from the order of mean and median (and the spread, so that noise does not count) */
export const skew = (x) => { const g = (3 * (mean(x) - median(x))) / (Math.sqrt(popVar(x)) || 1); return g > 0.2 ? "right" : g < -0.2 ? "left" : "none"; };
/** 1, 3.2; 5 → numbers. In a list a comma followed by a digit is a decimal comma unless there is a dot somewhere. */
export function parseList(text) {
  const s = String(text).replace(/−/g, "-").trim(), list = /[;\s]/.test(s) ? s.replace(/,(?=\s|$)/g, " ").split(/[;\s]+/) : s.split(",");
  return list.filter(Boolean).map((v) => Number(v.replace(",", ".")));
}
