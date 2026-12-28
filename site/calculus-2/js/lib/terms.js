// The terms of a series, however large or small they get: every value is kept as a sign and a logarithm, so n!/nⁿ works for n = 1000 too.
// And power series of functions: their coefficients at a point, by the rules for adding, multiplying and composing series.
import { compile, fraction } from "../../../shared/js/calc/expr.js";

const facts = [0, 0];
const lnFact = (k) => { for (let i = facts.length; i <= k; i++) facts.push(facts[i - 1] + Math.log(i)); return facts[k]; };
const of = (y) => ({ s: Math.sign(y), l: Math.log(Math.abs(y)) }), NONE = { s: NaN, l: NaN };
export const real = (z) => (z.s === 0 ? 0 : z.s * Math.exp(z.l));
/** term(formula in n)(n) → { s: sign, l: ln|value| } */
export function term(a, x = "n") {
  const go = (a) => {
    switch (a.k) {
      case "n": case "c": { const c = of(compile(a, x)(0)); return () => c; }
      case "v": return (n) => of(n);
      case "+": { const f = a.a.map(go); return (n) => { const z = f.map((g) => g(n)); if (z.some((q) => Number.isNaN(q.s))) return NONE; const top = Math.max(...z.map((q) => (q.s ? q.l : -Infinity))); if (top === -Infinity) return of(0); let s = 0; for (const q of z) if (q.s) s += q.s * Math.exp(q.l - top); if (Math.abs(s) < 1e-15) return of(0); return { s: Math.sign(s), l: top + Math.log(Math.abs(s)) }; }; }
      case "*": { const f = a.a.map(go); return (n) => { let s = 1, l = 0; for (const g of f) { const z = g(n); s *= z.s; l += z.l; } return s === 0 ? of(0) : { s, l }; }; }
      case "^": { const b = go(a.b), e = go(a.e); return (n) => { const p = b(n), q = real(e(n)); if (p.s === 0) return q > 0 ? of(0) : q === 0 ? of(1) : NONE; if (p.s > 0) return { s: 1, l: q * p.l }; const k = Math.round(q); return Math.abs(q - k) < 1e-9 ? { s: k % 2 ? -1 : 1, l: q * p.l } : NONE; }; }
      default: {
        const u = go(a.x);
        if (a.f === "fact") return (n) => { const y = real(u(n)), k = Math.round(y); return k < 0 || Math.abs(y - k) > 1e-9 ? NONE : { s: 1, l: lnFact(k) }; };
        if (a.f === "ln") return (n) => { const z = u(n); return z.s > 0 ? of(z.l) : NONE; };
        if (a.f === "abs") return (n) => { const z = u(n); return { s: Math.abs(z.s), l: z.l }; };
        const f = compile({ ...a, x: { k: "v", name: x } }, x); return (n) => { const y = f(real(u(n))); return Number.isNaN(y) ? NONE : of(y); };
      }
    }
  };
  return go(a);
}
/** Partial sums S(from), S(from + 1), … as a list [[n, aₙ, Sₙ], …] */
export function sums(a, from, count, x = "n") { const f = term(a, x), out = []; let s = 0; for (let n = from; n < from + count; n++) { const y = real(f(n)); s += y; out.push([n, y, s]); } return out; }

/* ---------- power series ---------- */
const zero = (n) => new Array(n).fill(0), times = (p, q) => { const n = p.length, r = zero(n); for (let i = 0; i < n; i++) if (p[i]) for (let j = 0; i + j < n; j++) r[i + j] += p[i] * q[j]; return r; };
const deriv = (p) => p.map((_, i) => (i + 1 < p.length ? (i + 1) * p[i + 1] : 0)), integ = (p, c) => [c, ...p.slice(0, -1).map((y, i) => y / (i + 1))];
const over = (p, q) => { // p/q; common zeros at the start cancel, the last coefficients are then unknown and set to 0
  let k = 0; while (k < q.length && Math.abs(q[k]) < 1e-13) k++;
  if (k === q.length || p.slice(0, k).some((y) => Math.abs(y) > 1e-11)) return zero(p.length).fill(NaN);
  const a = [...p.slice(k), ...zero(k)], b = [...q.slice(k), ...zero(k)], r = zero(p.length);
  for (let i = 0; i < r.length; i++) { let s = a[i]; for (let j = 1; j <= i; j++) s -= b[j] * r[i - j]; r[i] = s / b[0]; }
  return r;
};
const expo = (p) => { const r = zero(p.length); r[0] = Math.exp(p[0]); for (let n = 1; n < r.length; n++) { let s = 0; for (let k = 1; k <= n; k++) s += k * p[k] * r[n - k]; r[n] = s / n; } return r; };
const loga = (p) => integ(over(deriv(p), p), Math.log(p[0]));
const wave = (p) => { const s = zero(p.length), c = zero(p.length); s[0] = Math.sin(p[0]); c[0] = Math.cos(p[0]); for (let n = 1; n < p.length; n++) { let a = 0, b = 0; for (let k = 1; k <= n; k++) { a += k * p[k] * c[n - k]; b -= k * p[k] * s[n - k]; } s[n] = a / n; c[n] = b / n; } return [s, c]; };
const power = (p, r) => {
  if (Number.isInteger(r) && r >= 0) { let q = zero(p.length); q[0] = 1; for (let i = 0; i < r; i++) q = times(q, p); return q; }
  if (Number.isInteger(r)) { const one = zero(p.length); one[0] = 1; return over(one, power(p, -r)); }
  const q = zero(p.length); q[0] = p[0] < 0 && r !== 0.5 ? -((-p[0]) ** r) : p[0] ** r; for (let n = 1; n < q.length; n++) { let s = 0; for (let k = 1; k <= n; k++) s += (r * k - (n - k)) * p[k] * q[n - k]; q[n] = s / (n * p[0]); } return q;
};
/** The coefficients c₀ … cₙ of f(a + h) = Σ cₖ hᵏ; NaN when f has no series there */
export function taylor(ast, a, n, x = "x") {
  const N = n + 9, plus = (p, c) => { const q = [...p]; q[0] += c; return q; }, scale = (p, c) => p.map((y) => y * c);
  const go = (q) => {
    switch (q.k) {
      case "n": case "c": { const r = zero(N); r[0] = compile(q, x)(0); return r; }
      case "v": { const r = zero(N); r[0] = a; r[1] = 1; return r; }
      case "+": return q.a.map(go).reduce((p, r) => p.map((y, i) => y + r[i]));
      case "*": { const [u, w] = fraction(q), side = (s) => (s === q ? null : s.k === "*" ? s.a.map(go).reduce(times) : go(s)); return w.k === "n" ? scale(side(u) ?? q.a.map(go).reduce(times), 1 / compile(w, x)(0)) : over(side(u), side(w)); }
      case "^": { const b = go(q.b); if (q.e.k === "n") return power(b, q.e.v.value); return expo(times(go(q.e), loga(b))); }
      default: {
        const p = go(q.x), sq = times(p, p), f0 = compile({ ...q, x: { k: "v", name: x } }, x)(p[0]), by = (d) => integ(over(deriv(p), d), f0), hyp = () => { const e = expo(p), g = expo(scale(p, -1)); return [e.map((y, i) => (y - g[i]) / 2), e.map((y, i) => (y + g[i]) / 2)]; }, one = zero(N); one[0] = 1;
        switch (q.f) {
          case "ln": return loga(p); case "sin": return wave(p)[0]; case "cos": return wave(p)[1]; case "tan": { const [s, c] = wave(p); return over(s, c); } case "cot": { const [s, c] = wave(p); return over(c, s); } case "sec": return over(one, wave(p)[1]); case "csc": return over(one, wave(p)[0]);
          case "sinh": return hyp()[0]; case "cosh": return hyp()[1]; case "tanh": return over(...hyp());
          case "arctan": return by(plus(sq, 1)); case "arcsin": return by(power(plus(scale(sq, -1), 1), 0.5)); case "arccos": return scale(by(power(plus(scale(sq, -1), 1), 0.5)), -1).map((y, i) => (i ? y : f0)); case "arsinh": return by(power(plus(sq, 1), 0.5)); case "artanh": return by(plus(scale(sq, -1), 1));
          default: return zero(N).fill(NaN);
        }
      }
    }
  };
  return go(ast).slice(0, n + 1).map((y) => (Math.abs(y) < 1e-14 ? 0 : y));
}
