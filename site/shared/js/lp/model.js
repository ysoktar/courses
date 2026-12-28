// Linear programs: { sense: "max"|"min", c, rows: [{ a, op: "<="|">="|"=", b }], sign: ["+"|"-"|"u"], names }. All numbers are exact fractions.
import { F, Frac } from "../stats/num.js";

const ZERO = new Frac(0), SUB = "₀₁₂₃₄₅₆₇₈₉";
export const sub = (k) => String(k).replace(/\d/g, (d) => SUB[d]);
export const cmp = (a, b) => { const d = a.n * b.d - b.n * a.d; return d < 0n ? -1 : d > 0n ? 1 : 0; };
export const neg = (a) => ZERO.minus(a);
export const dot = (a, b) => a.reduce((s, x, i) => s.plus(x.times(b[i])), ZERO);
export const isZero = (a) => a.n === 0n;

/** A program from plain numbers, "3/8" or fractions. rows: [[a…], "<=", b] */
export function lp(sense, c, rows, sign, names) {
  const n = c.length;
  return { sense, c: c.map((x) => F(x)), rows: rows.map(([a, op, b]) => ({ a: Array.from({ length: n }, (_, j) => F(a[j] ?? 0)), op, b: F(b) })), sign: sign ?? Array(n).fill("+"), names: names ?? Array.from({ length: n }, (_, j) => `x${sub(j + 1)}`) };
}

const plain = (s) => s.replace(/[₀-₉]/g, (d) => SUB.indexOf(d)).replace(/[−–]/g, "-").replace(/≤|=<|<(?!=)/g, "<=").replace(/≥|=>|>(?!=)/g, ">=").replace(/[·*]/g, "").replace(/(\d),(\d)/g, "$1.$2");
/** "3x1 - x2" as a map from names to coefficients; a bare number is kept under "". */
function terms(text, order) {
  const out = new Map(), s = text.replace(/\s+/g, "");
  let at = 0;
  for (const m of s.matchAll(/([+-]?)(\d+(?:\.\d+)?(?:\/\d+)?)?([a-z][a-z0-9_]*)?/gi)) {
    if (!m[0]) continue;
    if (m.index !== at || (!m[2] && !m[3])) throw new SyntaxError(s.slice(at));
    at += m[0].length;
    const v = F(m[2] ?? 1).times(m[1] === "-" ? -1 : 1), k = m[3]?.toLowerCase() ?? "";
    if (k && !order.includes(k)) order.push(k);
    out.set(k, (out.get(k) ?? ZERO).plus(v));
  }
  if (at !== s.length) throw new SyntaxError(s.slice(at));
  return out;
}
/**
 * A program typed as text: "max 3x1 + 2x2", then one constraint a line. "x1 >= 0" is the usual sign and may be left out,
 * "x1 <= 0" means a nonpositive variable and "x1 urs" a free one. Throws a SyntaxError whose message is the text not understood.
 */
export function parse(text) {
  const lines = plain(text).split(/\n|;/).map((l) => l.trim()).filter((l) => l && !/^(s\.?t\.?|subject to|k\.?a\.?)$/i.test(l)), order = [], sign = {}, rows = [];
  const head = /^(max|min)(?:imi[sz]e)?\.?\s*(?:[zw]\s*=)?(.*)$/i.exec(lines[0] ?? "");
  if (!head) throw new SyntaxError(lines[0] ?? "");
  const goal = terms(head[2], order);
  for (const line of lines.slice(1)) {
    const l = line.replace(/^(s\.?t\.?|subject to)\s+/i, "").replace(/^\([^)]*\)\s*|^[\p{L} ]+:\s*/u, ""), free = /^([a-z][a-z0-9_]*(?:\s*,\s*[a-z][a-z0-9_]*)*)\s*:?\s*(?:urs|free|serbest)$/i.exec(l), m = /^(.*?)(<=|>=|=)(.*)$/.exec(l);
    if (free) { for (const k of free[1].toLowerCase().split(/\s*,\s*/)) { if (!order.includes(k)) order.push(k); sign[k] = "u"; } continue; }
    if (!m) throw new SyntaxError(line);
    const many = m[1].trim().toLowerCase().split(/\s*,\s*/);
    if (/^0+$/.test(m[3].trim()) && m[2] !== "=" && many.every((k) => /^[a-z][a-z0-9_]*$/.test(k))) { for (const k of many) { if (!order.includes(k)) order.push(k); sign[k] = m[2] === ">=" ? "+" : "-"; } continue; }
    const L = terms(m[1], order), R = terms(m[3], order);
    for (const [k, v] of R) L.set(k, (L.get(k) ?? ZERO).minus(v));
    const b = neg(L.get("") ?? ZERO); L.delete("");
    if (!L.size) throw new SyntaxError(line);
    rows.push({ L, op: m[2], b });
  }
  if (!order.length || !rows.length) throw new SyntaxError(text.trim());
  if (order.every((k) => /^[a-z]+\d+$/.test(k))) order.sort((a, b) => a.replace(/\d+/, "").localeCompare(b.replace(/\d+/, "")) || a.match(/\d+/)[0] - b.match(/\d+/)[0]);
  const row = (M) => order.map((k) => M.get(k) ?? ZERO);
  return { sense: head[1].toLowerCase(), c: row(goal), rows: rows.map((r) => ({ a: row(r.L), op: r.op, b: r.b })), sign: order.map((k) => sign[k] ?? "+"), names: order.map((k) => k.replace(/\d+$/, sub)) };
}

const SIGN = { "<=": "≤", ">=": "≥", "=": "=" };
export const relation = (op) => SIGN[op];
/** "3x₁ − 2x₂"; comma: a decimal comma (numbers are printed as fractions unless they are short decimals) */
export function linear(a, names, show = String) {
  let s = "";
  a.forEach((v, j) => { if (isZero(v)) return; const minus = v.n < 0n, u = minus ? neg(v) : v, k = show(u); s += `${s ? (minus ? " − " : " + ") : minus ? "−" : ""}${k === "1" ? "" : k.includes("/") ? `(${k})` : k}${names[j]}`; });
  return s || "0";
}
/** The program as lines of text: objective, constraints, signs. */
export function lines(m, show = String, z = "z") {
  const by = (s) => m.names.filter((_, j) => m.sign[j] === s).join(", ");
  return { goal: `${m.sense} ${z} = ${linear(m.c, m.names, show)}`, rows: m.rows.map((r) => `${linear(r.a, m.names, show)} ${SIGN[r.op]} ${show(r.b)}`), signs: [by("+") && `${by("+")} ≥ 0`, by("-") && `${by("-")} ≤ 0`, by("u") && `${by("u")} urs`].filter(Boolean) };
}
export const valueAt = (m, x) => dot(m.c, x);
export const holds = (r, x) => { const k = cmp(dot(r.a, x), r.b); return r.op === "<=" ? k <= 0 : r.op === ">=" ? k >= 0 : k === 0; };
export const feasible = (m, x) => m.rows.every((r) => holds(r, x)) && m.sign.every((s, j) => s === "u" || (s === "+" ? x[j].n >= 0n : x[j].n <= 0n));

/** The dual program. Names y₁, y₂, …; the variable y_i belongs to constraint i. */
export function dual(m, name = m.names[0]?.startsWith("y") ? "x" : "y") {
  const max = m.sense === "max", rowOp = { "+": max ? ">=" : "<=", "-": max ? "<=" : ">=", u: "=" }, sign = { "<=": max ? "+" : "-", ">=": max ? "-" : "+", "=": "u" };
  return { sense: max ? "min" : "max", c: m.rows.map((r) => r.b), rows: m.c.map((c, j) => ({ a: m.rows.map((r) => r.a[j]), op: rowOp[m.sign[j]], b: c })), sign: m.rows.map((r) => sign[r.op]), names: m.rows.map((_, i) => `${name}${sub(i + 1)}`) };
}
