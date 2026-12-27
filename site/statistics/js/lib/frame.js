// An invented table of 60 deliveries and what pandas would print about it. The Python code is shown; the numbers are computed here.
import { source } from "../../../shared/js/stats/dist.js";
import { mean, sd, sorted } from "./describe.js";
import { corr } from "./regress.js";

const r = source(2024), n01 = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const ROWS = Array.from({ length: 60 }, (_, i) => { const sube = ["Kuzey", "Merkez", "Sahil"][[0, 1, 1, 2, 0, 1][i % 6]], hava = r() < 0.3 ? "yagmur" : "acik", mesafe = Math.round(10 * Math.max(1.2, { Kuzey: 9, Merkez: 5, Sahil: 7 }[sube] + 2.4 * n01())) / 10, paket = 1 + Math.floor(r() * r() * 9), sure = Math.round(8 + 2.6 * mesafe + 1.5 * paket + (hava === "yagmur" ? 9 : 0) + 4 * n01()); return { sube, hava, mesafe, paket, sure }; });
export const TEXTS = ["sube", "hava"], NUMBERS = ["mesafe", "paket", "sure"];
export const col = (c, rows = ROWS) => rows.map((q) => q[c]);
/** The quantile pandas uses: straight interpolation between the ordered values. */
export const quantile = (x, q) => { const a = sorted(x), k = q * (a.length - 1), i = Math.floor(k); return a[i] + (k - i) * ((a[i + 1] ?? a[i]) - a[i]); };
const pad = (v, w) => String(v).padStart(w), six = (v) => v.toFixed(6);
export const describe = (x) => ({ count: x.length, mean: mean(x), std: sd(x), min: Math.min(...x), "25%": quantile(x, 0.25), "50%": quantile(x, 0.5), "75%": quantile(x, 0.75), max: Math.max(...x) });
export const counts = (c) => Object.entries(col(c).reduce((o, v) => ({ ...o, [v]: (o[v] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
export const groups = (by, c) => [...new Set(col(by))].sort().map((g) => [g, col(c, ROWS.filter((q) => q[by] === g))]);
const cell = (c, v) => (c === "mesafe" ? v.toFixed(1) : String(v));
/** What each command prints, as text laid out like pandas does. */
export const PRINT = {
  head: () => { const cols = [...TEXTS, ...NUMBERS], rows = ROWS.slice(0, 6), w = cols.map((c) => Math.max(c.length, ...rows.map((q) => cell(c, q[c]).length))); return [`   ${cols.map((c, i) => pad(c, w[i])).join("  ")}`, ...rows.map((q, i) => `${i}  ${cols.map((c, k) => pad(cell(c, q[c]), w[k])).join("  ")}`)].join("\n"); },
  info: () => ["RangeIndex: 60 entries, 0 to 59", " #   Column  Non-Null Count  Dtype", "---  ------  --------------  -----", ...[...TEXTS, ...NUMBERS].map((c, i) => ` ${i}   ${c.padEnd(6)}  60 non-null     ${TEXTS.includes(c) ? "object" : c === "mesafe" ? "float64" : "int64"}`)].join("\n"),
  describe: () => { const d = NUMBERS.map((c) => describe(col(c))); return [`       ${NUMBERS.map((c) => pad(c, 10)).join(" ")}`, ...Object.keys(d[0]).map((k) => `${k.padEnd(6)} ${d.map((q) => pad(six(q[k]), 10)).join(" ")}`)].join("\n"); },
  value_counts: () => ["sube", ...counts("sube").map(([k, v]) => `${k.padEnd(8)}${pad(v, 3)}`), "Name: count, dtype: int64"].join("\n"),
  groupby: () => { const g = groups("hava", "sure").map(([k, x]) => [k, describe(x)]), keys = Object.keys(g[0][1]); return [`        ${keys.map((k) => pad(k, 9)).join(" ")}`, "hava", ...g.map(([k, d]) => `${k.padEnd(7)} ${keys.map((q) => pad(q === "count" ? d[q].toFixed(1) : d[q].toFixed(4), 9)).join(" ")}`)].join("\n"); },
  corr: () => [`        ${NUMBERS.map((c) => pad(c, 9)).join(" ")}`, ...NUMBERS.map((a) => `${a.padEnd(7)} ${NUMBERS.map((b) => pad(a === b ? six(1) : six(corr(col(a), col(b))), 9)).join(" ")}`)].join("\n"),
};
