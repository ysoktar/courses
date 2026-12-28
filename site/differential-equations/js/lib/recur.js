// Power series solutions of P(x)y'' + Q(x)y' + R(x)y = 0 with exact fractions, and the kinds of its points.
import { Frac } from "../../../shared/js/stats/num.js";
import { compile, diff, parse } from "../../../shared/js/calc/expr.js";

const F = (v) => Frac.of(v), O = F(0);
/** The coefficients of a typed polynomial around x0, lowest first; null when it is not a polynomial of degree at most 6 with fractions */
export function coefficients(text, x0 = 0) {
  let a = typeof text === "string" ? parse(text, "x") : text; const out = []; let f = 1;
  const value = (v) => { for (let d = 1; d <= 720; d++) if (Math.abs(Math.round(v * d) / d - v) < 1e-10) return new Frac(Math.round(v * d), d); return null; };
  for (let k = 0; k <= 7; k++) { const v = compile(a, "x")(x0) / f; if (!Number.isFinite(v)) return null; const q = value(v); if (!q) return null; out.push(q); a = diff(a, "x"); f *= k + 1; }
  if (out[7].n !== 0n || ![0.37, -1.3].every((v) => Math.abs(compile(a, "x")(v)) < 1e-7)) return null;
  while (out.length > 1 && out.at(-1).n === 0n) out.pop(); return out;
}
/** a_0 … a_N of the solution with these a_0 and a_1; P must not vanish at the centre */
export function series(P, Q, R, a0, a1, N = 10) {
  const a = [F(a0), F(a1)], p = (l, i) => l[i] ?? O;
  for (let n = 0; n + 2 <= N; n++) {
    let s = O;
    for (let k = 0; k <= n; k++) { if (k > 0) s = s.plus(p(P, k).times(new Frac((n - k + 2) * (n - k + 1))).times(a[n - k + 2])); s = s.plus(p(Q, k).times(new Frac(n - k + 1)).times(a[n - k + 1])).plus(p(R, k).times(a[n - k])); }
    a.push(s.times(-1).over(P[0].times(new Frac((n + 2) * (n + 1)))));
  }
  return a;
}
const order = (l) => { const i = l.findIndex((c) => c.n !== 0n); return i < 0 ? Infinity : i; };
/** ordinary, regular or irregular; for a regular singular point p0, q0 and the roots of r(r−1) + p0 r + q0 = 0 */
export function point(P, Q, R, x0 = 0) {
  const c = [P, Q, R].map((s) => coefficients(s, x0)); if (c.some((l) => !l)) return null;
  // factors (x − x0) that all three share do not count
  const [p, q, r] = c, common = Math.min(...c.map(order)), op = order(p) - common, oq = order(q) - common, or = order(r) - common;
  if (op === 0) return { kind: "ordinary" };
  if (op - oq > 1 || op - or > 2) return { kind: "irregular" };
  const lead = p[order(p)], p0 = op - oq === 1 ? q[order(q)].over(lead) : O, q0 = op - or === 2 ? r[order(r)].over(lead) : O;
  return { kind: "regular", p0, q0 };
}
