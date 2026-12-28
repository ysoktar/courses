// Partial fractions, exactly: P(x) / Q(x) with Q given in factors (x − r)^k and (x² + bx + c)^k
import { Frac } from "../stats/num.js";

const Z = new Frac(0), I = new Frac(1), zero = (a) => a.n === 0n;
const trim = (p) => { const q = [...p]; while (q.length > 1 && zero(q.at(-1))) q.pop(); return q; };
/** Polynomials are lists of coefficients, the constant first */
export const polyMul = (a, b) => { const c = Array(a.length + b.length - 1).fill(Z); a.forEach((x, i) => b.forEach((y, j) => { c[i + j] = c[i + j].plus(x.times(y)); })); return trim(c); };
export const poly = (...c) => trim(c.map((x) => Frac.of(x)));
/** [quotient, remainder] */
export function polyDiv(a, b) { let r = trim(a); const q = Array(Math.max(1, a.length - b.length + 1)).fill(Z); while (r.length >= b.length && !(r.length === 1 && zero(r[0]))) { const k = r.length - b.length, c = r.at(-1).over(b.at(-1)); q[k] = c; r = trim(r.map((x, i) => (i >= k ? x.minus(c.times(b[i - k])) : x))); if (r.length - 1 === k + b.length - 1 && zero(r.at(-1))) r = trim(r); } return [trim(q), r]; }
/** Solve a square system of fractions; null when it has no single solution */
export function gauss(A, b) {
  const M = A.map((r, i) => [...r, b[i]]), n = M.length;
  for (let c = 0; c < n; c++) { const p = M.findIndex((r, i) => i >= c && !zero(r[c])); if (p < 0) return null; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; M[c] = M[c].map((x) => x.over(d)); for (let i = 0; i < n; i++) if (i !== c && !zero(M[i][c])) { const k = M[i][c]; M[i] = M[i].map((x, j) => x.minus(k.times(M[c][j]))); } }
  return M.map((r) => r[n]);
}
/**
 * factors: [{ p: polynomial (degree 1 or 2), k }]
 * → { whole: quotient, terms: [{ p, k, num: polynomial }] }, one term for every power of every factor
 */
export function partial(P, factors) {
  const Q = factors.reduce((q, f) => { for (let i = 0; i < f.k; i++) q = polyMul(q, f.p); return q; }, [I]), [whole, R] = polyDiv(P, Q), size = Q.length - 1, slots = [];
  for (const f of factors) for (let k = 1; k <= f.k; k++) { let rest = [I]; for (const g of factors) for (let i = 0; i < (g === f ? g.k - k : g.k); i++) rest = polyMul(rest, g.p); for (let d = 0; d < f.p.length - 1; d++) slots.push({ f, k, d, col: [...Array(d).fill(Z), ...rest] }); }
  const x = gauss(Array.from({ length: size }, (_, i) => slots.map((s) => s.col[i] ?? Z)), Array.from({ length: size }, (_, i) => R[i] ?? Z)); if (!x) return null;
  const terms = []; slots.forEach((s, i) => { const t = terms.find((q) => q.f === s.f && q.k === s.k) ?? terms[terms.push({ f: s.f, p: s.f.p, k: s.k, num: [] }) - 1]; t.num[s.d] = x[i]; });
  return { whole, Q, terms: terms.map(({ p, k, num }) => ({ p, k, num: trim(num) })) };
}
