// Arithmetic a reader types into the sum and growth tools: n(n+1)/2, k*2^k, n lg n, H(n), n!. Compiled once, called often.
import { harmonic } from "./algos.js";

const FN = { lg: Math.log2, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil, sin: Math.sin, H: (n) => harmonic(Math.round(n)) };
const CONST = { e: Math.E, pi: Math.PI };
export const factorial = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** @returns {(env: Record<string, number>) => number}  throws an Error with the place when the text is not an expression */
export function compile(text, names = ["n", "k"]) {
  const s = text.replace(/[−–]/g, "-").replace(/[·×]/g, "*").replace(/÷/g, "/").replace(/√/g, "sqrt").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => SUP.indexOf(c)).join("")}`).replace(/(\d),(?=\d)/g, "$1.");
  const T = [...s.matchAll(/\s*(\d+\.?\d*|[A-Za-z]+|[-+*/^()!])|\s*(\S)/g)].map((m) => { if (m[2]) throw new Error(m[2]); return m[1]; })
    .flatMap((x) => (/^[A-Za-z]+$/.test(x) && !(x in FN) && !(x in CONST) && !names.includes(x) && [...x].every((c) => names.includes(c)) ? [...x] : [x]));
  let i = 0;
  const need = (v) => { if (T[i++] !== v) throw new Error(v); };
  const sum = () => { let f = prod(); while (T[i] === "+" || T[i] === "-") { const p = T[i++] === "+", g = f, r = prod(); f = p ? (v) => g(v) + r(v) : (v) => g(v) - r(v); } return f; };
  const prod = () => {
    let f = unary();
    for (;;) {
      if (T[i] === "*" || T[i] === "/") { const m = T[i++] === "*", g = f, r = unary(); f = m ? (v) => g(v) * r(v) : (v) => g(v) / r(v); } else if (T[i] !== undefined && /^[A-Za-z\d(]/.test(T[i])) { const g = f, r = power(); f = (v) => g(v) * r(v); } else return f;
    }
  };
  const unary = () => { if (T[i] === "-") { i++; const f = unary(); return (v) => -f(v); } if (T[i] === "+") i++; return power(); };
  const power = () => { let f = atom(); while (T[i] === "!") { i++; const g = f; f = (v) => factorial(g(v)); } if (T[i] === "^") { i++; const g = f, r = unary(); return (v) => g(v) ** r(v); } return f; };
  const atom = () => {
    const x = T[i++];
    if (x === undefined) throw new Error("…");
    if (/^\d/.test(x)) return () => Number(x);
    if (x === "(") { const f = sum(); need(")"); return f; }
    if (x in FN) { // lg n, lg(n), lg^2 n
      let e = null;
      if (T[i] === "^") { i++; e = atom(); }
      const f = T[i] === "(" ? atom() : power();
      return e ? (v) => FN[x](f(v)) ** e(v) : (v) => FN[x](f(v));
    }
    if (names.includes(x)) return (v) => v[x];
    if (x in CONST) return () => CONST[x];
    throw new Error(x);
  };
  const f = sum();
  if (i < T.length) throw new Error(T[i]);
  return f;
}
