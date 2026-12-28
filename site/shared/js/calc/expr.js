// Formulas of one or more variables: read as typed, shown as TeX, worked out, differentiated with every rule named, compared.
// A formula is a tree with exact numbers:
//   { k: "n", v: Frac } · { k: "c", name: "pi"|"e" } · { k: "v", name } · { k: "+", a: […] } · { k: "*", a: […] } · { k: "^", b, e } · { k: "f", f: "sin", x, base? }
import { Frac } from "../stats/num.js";

export class FormulaError extends Error { constructor(code, at) { super(code); this.code = code; this.at = at; } }

/* ---------- building: the constructors tidy up as they go ---------- */
export const num = (n, d = 1) => ({ k: "n", v: n instanceof Frac ? n : new Frac(n, d) });
export const ZERO = num(0), ONE = num(1), MINUS = num(-1), E = { k: "c", name: "e" }, PI = { k: "c", name: "pi" }, HALF = num(1, 2);
export const v = (name) => ({ k: "v", name });
export const isNum = (a, x) => a.k === "n" && (x === undefined || a.v.eq(x));
const whole = (a) => a.k === "n" && a.v.d === 1n;
/** A text that is the same for the same tree; the order of terms and factors does not matter. */
export function key(a) {
  switch (a.k) {
    case "n": return String(a.v);
    case "c": case "v": return a.name;
    case "+": case "*": return `(${a.a.map(key).sort().join(a.k)})`;
    case "^": return `(${key(a.b)}^${key(a.e)})`;
    default: return `${a.f}${a.base ? `_${key(a.base)}` : ""}(${key(a.x)})`;
  }
}
/** A term as [its number, the rest] */
const split = (a) => (a.k === "n" ? [a.v, null] : a.k === "*" && a.a[0].k === "n" ? [a.a[0].v, a.a.length === 2 ? a.a[1] : { k: "*", a: a.a.slice(1) }] : [new Frac(1), a]);
export function add(...list) {
  const flat = list.flatMap((x) => (x.k === "+" ? x.a : [x])), at = new Map(); let n = new Frac(0);
  for (const x of flat) { const [c, rest] = split(x); if (!rest) { n = n.plus(c); continue; } const q = key(rest), old = at.get(q); at.set(q, { c: old ? old.c.plus(c) : c, rest }); }
  const out = [...at.values()].filter((t) => t.c.n !== 0n).map((t) => mul(num(t.c), t.rest));
  if (n.n !== 0n) out.push(num(n));
  return out.length === 0 ? ZERO : out.length === 1 ? out[0] : { k: "+", a: out };
}
export function mul(...list) {
  const flat = list.flatMap((x) => (x.k === "*" ? x.a : [x])), at = new Map(); let n = new Frac(1);
  for (const x of flat) {
    if (x.k === "n") { n = n.times(x.v); continue; }
    const [b, e] = x.k === "^" ? [x.b, x.e] : [x, ONE], q = key(b), old = at.get(q); at.set(q, { b, e: old ? add(old.e, e) : e });
  }
  if (n.n === 0n) return ZERO;
  const out = [], even = ({ b, e }) => b.k === "f" && b.f === "abs" && whole(e) && e.v.n % 2n === 0n;
  if (at.size > 1 && [...at.values()].some(even)) return mul(num(n), ...[...at.values()].map(({ b, e }) => pow(b, e)));
  for (const { b, e } of at.values()) { const p = pow(b, e); for (const x of p.k === "*" ? p.a : [p]) if (x.k === "n") n = n.times(x.v); else out.push(x); }
  if (!out.length) return num(n);
  if (n.eq(1)) return out.length === 1 ? out[0] : { k: "*", a: out };
  return { k: "*", a: [num(n), ...out] };
}
const root = (n, k) => { if (n < 0n) return null; const r = BigInt(Math.round(Number(n) ** (1 / k))); return r ** BigInt(k) === n ? r : null; };
export function pow(b, e) {
  if (isNum(e, 0)) return ONE;
  if (isNum(e, 1) || isNum(b, 1)) return b;
  if (isNum(b, 0) && e.k === "n" && e.v.n > 0n) return ZERO;
  if (b.k === "n" && e.k === "n") {
    if (e.v.d === 1n && e.v.n > -40n && e.v.n < 40n) return e.v.n > 0n ? num(b.v.pow(e.v.n)) : b.v.n === 0n ? { k: "^", b, e } : num(new Frac(1).over(b.v.pow(-e.v.n)));
    const k = Number(e.v.d), neg = b.v.n < 0n && k % 2 === 1, p = root(neg ? -b.v.n : b.v.n, k), q = root(b.v.d, k);
    if (k < 12 && p != null && q != null && b.v.n !== 0n) return pow(num(new Frac(neg ? -p : p, q)), num(e.v.n));
  }
  if (b.k === "f" && b.f === "abs" && whole(e) && e.v.n % 2n === 0n) return pow(b.x, e);
  if (b.k === "^" && whole(e)) return pow(b.b, mul(b.e, e));
  if (b.k === "c" && b.name === "e" && b.k && e.k === "f" && e.f === "ln") return e.x;
  if (b.k === "*" && whole(e)) return mul(...b.a.map((x) => pow(x, e)));
  return { k: "^", b, e };
}
export const neg = (a) => mul(MINUS, a), sub = (a, b) => add(a, neg(b)), div = (a, b) => mul(a, pow(b, MINUS)), sqrt = (a) => pow(a, HALF);
const ODD = new Set(["sin", "tan", "cot", "csc", "arcsin", "arctan", "sinh", "tanh", "coth", "csch", "arsinh", "artanh"]), EVEN = new Set(["cos", "sec", "cosh", "sech", "abs"]);
export function fn(f, x, base) {
  if (f === "sqrt") return sqrt(x);
  if (f === "cbrt") return pow(x, num(1, 3));
  if (f === "exp") return pow(E, x);
  if (f === "log" && !base) base = num(10);
  if (isNum(x, 0) && ODD.has(f) && !["cot", "csc", "coth", "csch"].includes(f)) return ZERO;
  if (isNum(x, 0) && ["cos", "sec", "cosh", "sech"].includes(f)) return ONE;
  if (f === "ln") { if (isNum(x, 1)) return ZERO; if (x === E || (x.k === "c" && x.name === "e")) return ONE; if (x.k === "^" && x.b.k === "c" && x.b.name === "e") return x.e; }
  if (f === "log") { if (isNum(x, 1)) return ZERO; if (key(x) === key(base)) return ONE; }
  if (f === "abs" && x.k === "n") return num(x.v.n < 0n ? new Frac(0).minus(x.v) : x.v);
  if ((ODD.has(f) || EVEN.has(f)) && split(x)[0].n < 0n) return EVEN.has(f) ? { k: "f", f, x: neg(x) } : neg(fn(f, neg(x)));
  return base ? { k: "f", f, x, base } : { k: "f", f, x };
}

/* ---------- reading ---------- */
const NAMES = {
  sin: "sin", cos: "cos", tan: "tan", tg: "tan", cot: "cot", ctg: "cot", cotan: "cot", sec: "sec", csc: "csc", cosec: "csc",
  arcsin: "arcsin", asin: "arcsin", arccos: "arccos", acos: "arccos", arctan: "arctan", arctg: "arctan", atan: "arctan", arccot: "arccot", arcsec: "arcsec", arccsc: "arccsc",
  sinh: "sinh", cosh: "cosh", tanh: "tanh", coth: "coth", sech: "sech", csch: "csch", arsinh: "arsinh", arcsinh: "arsinh", asinh: "arsinh", arcosh: "arcosh", arccosh: "arcosh", acosh: "arcosh", artanh: "artanh", arctanh: "artanh", atanh: "artanh",
  ln: "ln", log: "log", exp: "exp", sqrt: "sqrt", "karekök": "sqrt", cbrt: "cbrt", abs: "abs",
};
const WORDS = [...Object.keys(NAMES), "pi"].sort((a, b) => b.length - a.length), SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const GREEK = { theta: "θ", phi: "φ", rho: "ρ" };
const INVERSE = { sin: "arcsin", cos: "arccos", tan: "arctan", cot: "arccot", sinh: "arsinh", cosh: "arcosh", tanh: "artanh" };
/** Read a formula. Both decimal marks are understood; 2x, xsinx, sin 2x, sin^2 x, |x|, √x, x², n! too. vars: the letters allowed; θ, φ, ρ are typed theta, phi, rho. Throws FormulaError. */
export function parse(text, vars = "x") {
  const s = String(text).replace(/[−–]/g, "-").replace(/[·×]/g, "*").replace(/[÷:]/g, "/").replace(/π/g, " pi ").replace(/\*\*/g, "^").replace(/√/g, " sqrt ").replace(/∛/g, " cbrt ").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => SUPER.indexOf(c)).join("")} `).toLowerCase();
  const T = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const n = /^(\d+(?:[.,]\d+)?|[.,]\d+)/.exec(s.slice(i)); if (n) { T.push({ t: "n", v: Frac.of(n[0].replace(/^[.,]/, "0.")), at: i }); i += n[0].length; continue; }
    if (/\p{L}/u.test(c)) {
      const g = Object.keys(GREEK).find((q) => vars.includes(GREEK[q]) && s.startsWith(q, i)); if (g) { T.push({ t: "a", x: v(GREEK[g]), at: i }); i += g.length; continue; }
      const w = WORDS.find((q) => s.startsWith(q, i));
      if (w) { T.push(w === "pi" ? { t: "a", x: PI, at: i } : { t: "f", f: NAMES[w], at: i }); i += w.length; continue; }
      if (vars.includes(c)) T.push({ t: "a", x: v(c), at: i }); else if (c === "e") T.push({ t: "a", x: E, at: i }); else throw new FormulaError("letter", s.slice(i).match(/^\p{L}+/u)[0]);
      i++; continue;
    }
    if ("+-*/^()|[]_!".includes(c)) { T.push({ t: c === "[" ? "(" : c === "]" ? ")" : c, at: i }); i++; continue; }
    throw new FormulaError("sign", c);
  }
  if (!T.length) throw new FormulaError("empty");
  let p = 0, bars = 0;
  const is = (t) => T[p]?.t === t, eat = (t) => is(t) && ++p, need = (t) => { if (!eat(t)) throw new FormulaError("bracket"); };
  const starts = () => ["n", "a", "f", "("].includes(T[p]?.t) || (is("|") && !bars);
  const sum = () => { let a = eat("-") ? neg(term()) : (eat("+"), term()); for (;;) { if (eat("+")) a = add(a, term()); else if (eat("-")) a = sub(a, term()); else return a; } };
  const term = () => { let a = unary(); for (;;) { if (eat("*")) a = mul(a, unary()); else if (eat("/")) { const d = unary(); if (isNum(d, 0)) throw new FormulaError("zero"); a = div(a, d); } else if (starts()) a = mul(a, power()); else return a; } };
  const unary = () => (eat("-") ? neg(unary()) : eat("+") ? unary() : power());
  const power = () => { let a = atom(); while (eat("!")) a = fn("fact", a); return eat("^") ? pow(a, unary()) : a; };
  // sin 2x: the argument is the numbers, letters and powers that follow, up to the next sign or function
  const argument = () => { if (is("(") || is("|")) return atom(); let a = null; if (is("-")) { p++; return neg(argument()); } while (is("n") || is("a")) a = a ? mul(a, power()) : power(); if (!a) { if (is("f")) return atom(); throw new FormulaError("argument"); } return a; };
  const atom = () => {
    const q = T[p]; if (!q) throw new FormulaError("end");
    if (eat("n")) return num(q.v);
    if (eat("a")) return q.x;
    if (eat("(")) { const old = bars; bars = 0; const a = sum(); bars = old; need(")"); return a; }
    if (is("|") && !bars) { p++; bars++; const a = sum(); bars--; need("|"); return fn("abs", a); }
    if (eat("f")) {
      let base, e; if (q.f === "log" && eat("_")) base = atom();
      if (eat("^")) e = unary();
      if (e && isNum(e, -1) && INVERSE[q.f]) return fn(INVERSE[q.f], argument());
      const a = fn(q.f, argument(), base); return e ? pow(a, e) : a;
    }
    throw new FormulaError(q.t === ")" ? "bracket" : "place", s[q.at]);
  };
  const out = sum(); if (p < T.length) throw new FormulaError(is(")") || is("|") ? "bracket" : "place", s[T[p].at]);
  return out;
}

/* ---------- working out ---------- */
const F1 = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, arccot: (x) => Math.PI / 2 - Math.atan(x), arcsec: (x) => Math.acos(1 / x), arccsc: (x) => Math.asin(1 / x),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, coth: (x) => 1 / Math.tanh(x), sech: (x) => 1 / Math.cosh(x), csch: (x) => 1 / Math.sinh(x), arsinh: Math.asinh, arcosh: Math.acosh, artanh: Math.atanh, ln: (x) => (x > 0 ? Math.log(x) : NaN), abs: Math.abs, fact: (x) => { const k = Math.round(x); if (k < 0 || Math.abs(x - k) > 1e-9) return NaN; let p = 1; for (let i = 2; i <= k; i++) p *= i; return p; },
};
/** The formula as a function of its variables, in the order of `vars`; NaN where it has no real value. Odd roots of negative numbers exist. */
export function compile(a, vars = "x") {
  const go = (a) => {
    switch (a.k) {
      case "n": { const c = a.v.value; return () => c; }
      case "c": { const c = a.name === "e" ? Math.E : Math.PI; return () => c; }
      case "v": { const i = vars.indexOf(a.name); if (i < 0) throw new FormulaError("letter", a.name); return (q) => q[i]; }
      case "+": { const f = a.a.map(go); return (q) => { let s = 0; for (const g of f) s += g(q); return s; }; }
      case "*": { const f = a.a.map(go); return (q) => { let s = 1; for (const g of f) s *= g(q); return s; }; }
      case "^": { const b = go(a.b), e = go(a.e), odd = a.e.k === "n" && a.e.v.d % 2n === 1n && a.e.v.d > 1n, even = odd && a.e.v.n % 2n === 0n; return odd ? (q) => { const x = b(q); return x < 0 ? (even ? 1 : -1) * (-x) ** e(q) : x ** e(q); } : (q) => b(q) ** e(q); }
      default: { const x = go(a.x); if (a.f === "log") { const b = go(a.base); return (q) => F1.ln(x(q)) / Math.log(b(q)); } const f = F1[a.f]; return (q) => f(x(q)); }
    }
  };
  const f = go(a); return (...q) => { const y = f(q); return Number.isFinite(y) ? y : NaN; };
}
/** The value of a formula without variables */
export const value = (a) => compile(a, "")();
export const has = (a, x) => (a.k === "v" ? a.name === x : a.k === "+" || a.k === "*" ? a.a.some((q) => has(q, x)) : a.k === "^" ? has(a.b, x) || has(a.e, x) : a.k === "f" ? has(a.x, x) || (a.base ? has(a.base, x) : false) : false);
export const swap = (a, x, by) => (a.k === "v" ? (a.name === x ? by : a) : a.k === "+" ? add(...a.a.map((q) => swap(q, x, by))) : a.k === "*" ? mul(...a.a.map((q) => swap(q, x, by))) : a.k === "^" ? pow(swap(a.b, x, by), swap(a.e, x, by)) : a.k === "f" ? fn(a.f, swap(a.x, x, by), a.base) : a);
const SPOTS = [0.137, 0.419, 0.731, 0.893, 1.173, 1.619, 2.237, 2.903, 3.671, 5.113, 7.391, -0.211, -0.577, -0.829, -1.367, -1.913, -2.711, -4.219, 0.031, 11.27];
const FINE = Array.from({ length: 641 }, (_, i) => -30.0173 + 0.0937 * i);
/** Do two formulas agree wherever both have a value? null when there is nowhere to compare them. */
export function same(a, b, vars = "x", tol = 1e-7) {
  const f = compile(a, vars), g = compile(b, vars); let seen = 0;
  const differ = (q) => { const x = f(...q), y = g(...q); if (!Number.isFinite(x) || !Number.isFinite(y)) return false; seen++; return Math.abs(x - y) > tol * Math.max(1, Math.abs(x), Math.abs(y)); };
  for (let i = 0; i < SPOTS.length * (vars.length > 1 ? 2 : 1); i++) if (differ([...vars].map((_, j) => SPOTS[(i * (j ? 7 : 1) + j * 5) % SPOTS.length]))) return false;
  if (seen < 3 && vars.length === 1 && FINE.some((x) => differ([x]))) return false; // a domain that lies between the usual places
  return seen >= 3 ? true : null;
}

/* ---------- differentiating ---------- */
const p2 = (a) => pow(a, num(2)), under = (a) => pow(a, MINUS), rootUnder = (a) => pow(a, num(-1, 2));
/** f′ at u of the named functions */
export const TABLE = {
  sin: (u) => fn("cos", u), cos: (u) => neg(fn("sin", u)), tan: (u) => p2(fn("sec", u)), cot: (u) => neg(p2(fn("csc", u))), sec: (u) => mul(fn("sec", u), fn("tan", u)), csc: (u) => neg(mul(fn("csc", u), fn("cot", u))),
  arcsin: (u) => rootUnder(sub(ONE, p2(u))), arccos: (u) => neg(rootUnder(sub(ONE, p2(u)))), arctan: (u) => under(add(ONE, p2(u))), arccot: (u) => neg(under(add(ONE, p2(u)))), arcsec: (u) => mul(under(fn("abs", u)), rootUnder(sub(p2(u), ONE))), arccsc: (u) => neg(mul(under(fn("abs", u)), rootUnder(sub(p2(u), ONE)))),
  sinh: (u) => fn("cosh", u), cosh: (u) => fn("sinh", u), tanh: (u) => p2(fn("sech", u)), coth: (u) => neg(p2(fn("csch", u))), sech: (u) => neg(mul(fn("sech", u), fn("tanh", u))), csch: (u) => neg(mul(fn("csch", u), fn("coth", u))),
  arsinh: (u) => rootUnder(add(p2(u), ONE)), arcosh: (u) => rootUnder(sub(p2(u), ONE)), artanh: (u) => under(sub(ONE, p2(u))), ln: under, abs: (u) => div(u, fn("abs", u)),
};
/** A product as [numerator, denominator]: factors with a negative number as exponent go down, and so does the denominator of its number. */
export function fraction(a) {
  const up = [], down = [];
  for (const x of a.k === "*" ? a.a : [a]) {
    if (x.k === "n") { if (x.v.n !== 1n || x.v.d === 1n) up.push(num(x.v.n)); if (x.v.d !== 1n) down.push(num(x.v.d)); }
    else if (x.k === "^" && x.e.k === "n" && x.e.v.n < 0n) down.push(pow(x.b, num(new Frac(0).minus(x.e.v)))); else up.push(x);
  }
  return [up.length ? mul(...up) : ONE, down.length ? mul(...down) : ONE];
}
/**
 * The derivative with every step: { rule, of, is, parts: [steps of the pieces], u?, v? }
 * rule: "constant" "variable" "power" "multiple" "sum" "product" "quotient" "exp" "function" "log" "general"; chain: true when an inner derivative was multiplied in
 */
export function steps(a, x = "x") {
  const out = (rule, is, parts = [], more = {}) => ({ rule, of: a, is, parts, ...more }), flat = (q) => q.k === "v" && q.name === x;
  if (!has(a, x)) return out("constant", ZERO);
  if (a.k === "v") return out("variable", ONE);
  if (a.k === "+") { const p = a.a.map((q) => steps(q, x)); return out("sum", add(...p.map((q) => q.is)), p.filter((q) => q.rule !== "constant")); }
  if (a.k === "*") {
    const fixed = a.a.filter((q) => !has(q, x)), live = a.a.filter((q) => has(q, x));
    if (fixed.length) { const p = steps(live.length === 1 ? live[0] : { k: "*", a: live }, x), c = mul(...fixed); return out("multiple", mul(c, p.is), [p], { c }); }
    const [u, w] = fraction(a);
    if (has(w, x) && has(u, x)) { const p = steps(u, x), q = steps(w, x); return out("quotient", div(sub(mul(p.is, w), mul(u, q.is)), p2(w)), [p, q], { u, v: w }); }
    const [u1, rest] = [live[0], live.length === 2 ? live[1] : { k: "*", a: live.slice(1) }], p = steps(u1, x), q = steps(rest, x);
    return out("product", add(mul(p.is, rest), mul(u1, q.is)), [p, q], { u: u1, v: rest });
  }
  if (a.k === "^") {
    if (!has(a.e, x)) { const outer = mul(a.e, pow(a.b, sub(a.e, ONE))); if (flat(a.b)) return out("power", outer); const p = steps(a.b, x); return out("power", mul(outer, p.is), [p], { chain: true, u: a.b, outer }); }
    if (!has(a.b, x)) { const outer = mul(a, fn("ln", a.b)); if (flat(a.e)) return out("exp", outer); const p = steps(a.e, x); return out("exp", mul(outer, p.is), [p], { chain: true, u: a.e, outer }); }
    const g = mul(a.e, fn("ln", a.b)), p = steps(g, x); return out("general", mul(a, p.is), [p], { log: g });
  }
  const outer = a.f === "log" ? under(mul(a.x, fn("ln", a.base))) : TABLE[a.f](a.x);
  if (flat(a.x)) return out("function", outer);
  const p = steps(a.x, x); return out("function", mul(outer, p.is), [p], { chain: true, u: a.x, outer });
}
export const diff = (a, x = "x") => steps(a, x).is;

/* ---------- writing ---------- */
const NAME = { arcsin: "\\arcsin", arccos: "\\arccos", arctan: "\\arctan", sin: "\\sin", cos: "\\cos", tan: "\\tan", cot: "\\cot", sec: "\\sec", csc: "\\csc", sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh", coth: "\\coth", ln: "\\ln", log: "\\log" };
const name = (f) => NAME[f] ?? `\\operatorname{${f}}`;
const negative = (a) => split(a)[0].n < 0n;
const letter = (y) => (y.k === "v" ? y.name : y.b?.name) ?? "";
const sinks = (q) => q.k === "^" && q.e.k !== "n" && q.b.k !== "c" && has(q.e, "n") && negative(q.e);
// 1 + 1/n, not 1/n + 1; 1 + cos θ
const lead = (l) => { const c = l.at(-1); return c.k === "n" && c.v.n > 0n && (l.slice(0, -1).every((q) => has(q, "n") && fraction(q)[1].k !== "n") || l.slice(0, -1).every((q) => has(q, "θ") && !negative(q))) ? [c, ...l.slice(0, -1)] : l; };
/** The formula as TeX */
export function tex(a) {
  const par = (s) => `\\left(${s}\\right)`;
  // 1 − x², not −x² + 1
  const order = (l) => { const i = l.findIndex((q) => !negative(q)); return i > 0 ? [l[i], ...l.slice(0, i), ...l.slice(i + 1)] : l; };
  const plain = (q) => q.k === "v" || q.k === "c" || (q.k === "n" && q.v.d === 1n && q.v.n >= 0n);
  const arg = (q) => (plain(q) || (q.k === "*" && q.a.length === 2 && plain(q.a[0]) && plain(q.a[1]) && q.a[0].k !== "v" && q.a[1].k !== "n") ? ` ${tex(q)}` : q.k === "f" && q.f === "abs" ? tex(q) : par(tex(q)));
  const factor = (q) => (q.k === "+" || (q.k === "n" && (q.v.n < 0n || q.v.d !== 1n)) ? par(tex(q)) : tex(q));
  const product = (q) => {
    if (q.k !== "*") return tex(q);
    // numbers first, then letters and powers, then functions and brackets, in the order they came
    const rank = (y) => (y.k === "n" ? 0 : y.k === "c" ? 1 : y.k === "v" || (y.k === "^" && ["v", "c"].includes(y.b.k) && !(y.b.k === "c")) ? 2 : y.k === "^" && y.b.k === "c" ? 3 : 4), l = q.a.map((y, i) => [rank(y), i, y]).sort((x, y) => x[0] - y[0] || (x[0] === 2 && letter(x[2]) !== letter(y[2]) ? (letter(x[2]) < letter(y[2]) ? -1 : 1) : x[1] - y[1])).map((y) => y[2]);
    return l.map((y, i) => { const s = factor(y); if (!i) return isNum(y, -1) ? "-" : s; return isNum(l[i - 1], -1) && i === 1 ? s : /^\d/.test(s) || (l[i - 1].k === "n" && (y.k === "n" || (y.k === "^" && y.b.k === "n"))) ? ` \\cdot ${s}` : ` ${l[i - 1].k === "f" || (l[i - 1].k === "^" && l[i - 1].b.k === "f") ? "\\," : ""}${s}`; }).join("");
  };
  switch (a.k) {
    case "n": return a.v.d === 1n ? String(a.v.n) : `${a.v.n < 0n ? "-" : ""}\\frac{${a.v.n < 0n ? -a.v.n : a.v.n}}{${a.v.d}}`;
    case "c": return a.name === "pi" ? "\\pi" : "e";
    case "v": return { θ: "\\theta", φ: "\\varphi", ρ: "\\rho" }[a.name] ?? a.name;
    case "+": return order(lead(a.a)).map((q, i) => (negative(q) ? `-${i ? " " : ""}${neg(q).k === "+" ? par(tex(neg(q))) : tex(neg(q))}` : `${i ? "+ " : ""}${tex(q)}`)).join(" ");
    case "*": {
      if (negative(a)) { const r = neg(a); return `-${r.k === "+" ? par(tex(r)) : tex(r)}`; }
      // terms of a series: n²/2ⁿ, not n² 2⁻ⁿ
      const [u, w] = fraction({ k: "*", a: a.a.filter((q) => !sinks(q)) }), low = a.a.filter(sinks).map((q) => pow(q.b, neg(q.e)));
      if (low.length) return `\\frac{${product(u)}}{${product(isNum(w, 1) ? (low.length > 1 ? { k: "*", a: low } : low[0]) : { k: "*", a: [...(w.k === "*" ? w.a : [w]), ...low] })}}`;
      if (isNum(w, 1)) return product(a);
      // ½ x is shown as x/2; a long numerator stands beside the number
      return `\\frac{${product(u)}}{${product(w)}}`;
    }
    case "^": {
      if (sinks(a)) return `\\frac{1}{${tex(pow(a.b, neg(a.e)))}}`;
      if (a.e.k === "n") {
        if (a.e.v.n < 0n) return `\\frac{1}{${tex(pow(a.b, num(new Frac(0).minus(a.e.v))))}}`;
        if (a.e.v.n === 1n && a.e.v.d > 1n) return `\\sqrt${a.e.v.d === 2n ? "" : `[${a.e.v.d}]`}{${tex(a.b)}}`;
        if (a.b.k === "f" && a.b.f !== "abs" && a.b.f !== "fact" && a.e.v.d === 1n) return `${name(a.b.f)}${a.b.base ? `_{${tex(a.b.base)}}` : ""}^{${a.e.v.n}}${arg(a.b.x)}`;
      }
      const e = a.e.k === "n" && a.e.v.d !== 1n ? `${a.e.v.n}/${a.e.v.d}` : tex(a.e);
      return `${plain(a.b) || (a.b.k === "f" && a.b.f === "abs") ? tex(a.b) : par(tex(a.b))}^{${e}}`;
    }
    default: if (a.f === "fact") return `${plain(a.x) ? tex(a.x) : par(tex(a.x))}!`; return a.f === "abs" ? `\\left|${tex(a.x)}\\right|` : `${name(a.f)}${a.base ? `_{${tex(a.base)}}` : ""}${arg(a.x)}`;
  }
}
