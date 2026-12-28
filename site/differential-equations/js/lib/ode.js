// Differential equations by calculation: following a solution curve, roots of characteristic polynomials, general solutions as text.
import { compile, diff, parse } from "../../../shared/js/calc/expr.js";
import { exactly } from "../../../shared/js/calc/study.js";

/** Fourth-order Runge–Kutta for y' = f(t, y) with y a list. Stops where the solution leaves |y| < most. */
export function follow(f, t0, y0, t1, n = 400, most = 1e4) {
  const h = (t1 - t0) / n, out = [[t0, ...y0]], step = (y, k, c) => y.map((v, i) => v + c * k[i]); let t = t0, y = [...y0];
  for (let i = 0; i < n; i++) {
    const a = f(t, y), b = f(t + h / 2, step(y, a, h / 2)), c = f(t + h / 2, step(y, b, h / 2)), d = f(t + h, step(y, c, h));
    y = y.map((v, j) => v + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6); t = t0 + (i + 1) * h;
    if (y.some((v) => !Number.isFinite(v) || Math.abs(v) > most)) break;
    out.push([t, ...y]);
  }
  return out;
}
/** The solution curve of y' = f(x, y) through a point, walked along its arc so that steep pieces stay smooth; it stops where f has no value. */
export function curve(f, [x0, y0], [a, b, c, d]) {
  const tall = d - c, wide = b - a, unit = (x, y) => { const m = f(x, y); if (!Number.isFinite(m)) return null; const q = Math.hypot(1 / wide, m / tall); return [1 / q, m / q]; };
  const walk = (sign) => {
    const out = []; let x = x0, y = y0; const h = sign / 260;
    for (let i = 0; i < 3000; i++) {
      const p = unit(x, y); if (!p) break; const q = unit(x + (h * p[0]) / 2, y + (h * p[1]) / 2); if (!q) break;
      const r = unit(x + (h * q[0]) / 2, y + (h * q[1]) / 2); if (!r) break; const s = unit(x + h * r[0], y + h * r[1]); if (!s) break;
      const dx = (h * (p[0] + 2 * q[0] + 2 * r[0] + s[0])) / 6, dy = (h * (p[1] + 2 * q[1] + 2 * r[1] + s[1])) / 6;
      if (Math.abs(p[1] - s[1]) > tall * 1.2 || Math.abs(dx) < wide * 1e-7) break; // the slope turns over: the solution ends in a vertical tangent
      x += dx; y += dy; out.push([x, y]);
      if (x < a - wide * 0.02 || x > b + wide * 0.02 || y < c - tall * 0.3 || y > d + tall * 0.3) break;
    }
    return out;
  };
  return [...walk(-1).reverse(), [x0, y0], ...walk(1)];
}
/** The trajectory of (x, y)' = g(x, y) through a point, walked in both directions at a steady speed over the window: it passes vertical tangents */
export function trail(g, start, [a, b, c, d]) {
  const wide = b - a, tall = d - c, unit = (_, [x, y]) => { const [p, q] = g(x, y), k = Math.hypot(p / wide, q / tall); return k < 1e-9 ? [NaN, NaN] : [p / k, q / k]; };
  const walk = (s) => { const out = []; for (const [, x, y] of follow((t, z) => unit(t, z).map((v) => s * v), 0, start, 5, 1300, 1e6)) { out.push([x, y]); if (x < a - wide * 0.1 || x > b + wide * 0.1 || y < c - tall * 0.1 || y > d + tall * 0.1) break; } return out; };
  return [...walk(-1).reverse(), ...walk(1).slice(1)];
}
export const euler = (f, x0, y0, h, n) => { const out = [[x0, y0]]; for (let i = 0; i < n; i++) { const [x, y] = out.at(-1), next = y + h * f(x, y); if (!Number.isFinite(next)) break; out.push([x0 + (i + 1) * h, next]); } return out; };

/** The left side minus the right side of an equation written with y', y'', y''' (letters x or t), and what a typed y(x) makes of it. */
export function equation(text, x = "x") {
  const plain = (s) => s.replace(/[′’]/g, "'").replace(/″/g, "''").replace(/‴/g, "'''").replace(/y''''/g, " s ").replace(/y'''/g, " r ").replace(/y''/g, " q ").replace(/y'/g, " p "), [l, r = "0"] = plain(text).split("="), L = compile(parse(l, `${x}ypqrs`), `${x}ypqrs`), R = compile(parse(r, `${x}ypqrs`), `${x}ypqrs`);
  return { order: / s /.test(plain(text)) ? 4 : / r /.test(plain(text)) ? 3 : / q /.test(plain(text)) ? 2 : 1, put(y) {
    const D = [y]; for (let i = 0; i < 4; i++) D.push(diff(D[i], x)); const F = D.map((d) => compile(d, x)), at = (v) => F.map((f) => f(v));
    return { slopes: D, left: (v) => L(v, ...at(v)), right: (v) => R(v, ...at(v)) };
  } };
}
/** Whether the typed function solves the equation: it is tried at many points; "none" when it has no value anywhere */
export function solves(text, y, x = "x") {
  const { left, right } = equation(text, x).put(y); let seen = 0;
  for (const v of [0.17, 0.43, 0.71, 0.93, 1.21, 1.57, 1.94, 2.38, 2.91, -0.23, -0.67, -1.13, -1.79]) { const a = left(v), b = right(v); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; seen++; if (Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))) return false; }
  return seen > 2 ? true : null;
}

/** All roots of c[0]·rⁿ + … + c[n] as [{ re, im, times }], pairs α ± iβ once with im > 0; roots that are fractions come out exactly. */
export function roots(c) {
  while (c.length > 1 && c[0] === 0) c = c.slice(1);
  const n = c.length - 1, a = c.map((v) => v / c[0]); if (n < 1) return [];
  if (n === 2) { const p = -a[1] / 2, D = p * p - a[2]; if (Math.abs(D) < 1e-12) return [{ re: p, im: 0, times: 2 }]; return D > 0 ? [{ re: p - Math.sqrt(D), im: 0, times: 1 }, { re: p + Math.sqrt(D), im: 0, times: 1 }] : [{ re: p, im: Math.sqrt(-D), times: 1 }]; }
  // rational roots first: they are divided out exactly, so that a triple root stays one
  const out = [], put = (re, im) => { const old = out.find((r) => Math.abs(r.re - re) < 1e-5 && Math.abs(r.im - im) < 1e-5); if (old) old.times++; else out.push({ re, im, times: 1 }); };
  let q = [...a];
  const at = (p, x) => p.reduce((s, v) => s * x + v, 0);
  for (let d = 1; d <= 6; d++) for (let k = -20 * d; k <= 20 * d; k++) while (q.length > 1 && Math.abs(at(q, k / d)) < 1e-9 * Math.max(1, Math.abs(k / d) ** (q.length - 1))) { const x = k / d; put(x === 0 ? 0 : x, 0); let s = 0; q = q.slice(0, -1).map((v) => (s = s * x + v)); }
  if (q.length === 3) { for (const r of roots(q)) for (let i = 0; i < r.times; i++) put(r.re, r.im); }
  else if (q.length > 3) {
    const m = q.length - 1; let z = Array.from({ length: m }, (_, i) => { const A = 0.4 + (2 * Math.PI * i) / m, R = 1 + Math.max(...q.slice(1).map((v, j) => Math.abs(v) ** (1 / (j + 1)))) / 2; return [R * Math.cos(A), R * Math.sin(A)]; });
    const mul = ([p, r], [u, w]) => [p * u - r * w, p * w + r * u], div = ([p, r], [u, w]) => { const k = u * u + w * w; return [(p * u + r * w) / k, (r * u - p * w) / k]; };
    for (let k = 0; k < 600; k++) z = z.map((x, i) => { let v = [1, 0]; for (const c1 of q.slice(1)) { v = mul(v, x); v = [v[0] + c1, v[1]]; } const w = z.reduce((s, o, j) => (j === i ? s : mul(s, [x[0] - o[0], x[1] - o[1]])), [1, 0]), [p, r] = div(v, w); return [x[0] - p, x[1] - r]; });
    const tidy = (v) => { for (let d = 1; d <= 6; d++) if (Math.abs(Math.round(v * d) / d - v) < 1e-4) return Math.round(v * d) / d || 0; return v; };
    for (const [re, im] of z) { if (Math.abs(im) < 1e-4) put(tidy(re), 0); else if (im > 0) put(tidy(re), tidy(im)); }
  }
  return out.sort((r, s) => r.im - s.im || r.re - s.re);
}
const coef = (v) => (v === 1 ? "" : v === -1 ? "-" : exactly(v));
/** e^{αx} as TeX; "" for α = 0 */
export const power = (r, x = "x") => (r === 0 ? "" : `e^{${coef(r)}${x}}`);
/** The general solution of the homogeneous equation with these roots, and its parts */
export function general(list, x = "x") {
  let k = 0; const c = () => `c_{${++k}}`, xs = (i) => (i === 0 ? "" : i === 1 ? x : `${x}^{${i}}`), parts = [];
  for (const { re, im, times } of list) for (let i = 0; i < times; i++) {
    if (im === 0) parts.push(`${c()}${xs(i)}${power(re, x)}`);
    else parts.push(`${xs(i)}${power(re, x)}\\left(${c()}\\cos ${coef(im)}${x}+${c()}\\sin ${coef(im)}${x}\\right)`.replace(/^\\left\((.*)\\right\)$/, "$1"));
  }
  return parts.join("+");
}
/** 2y'' − 3y' + y as TeX */
export function lhs(c, y = "y") {
  const n = c.length - 1, d = (i) => (i === 0 ? y : i > 3 ? `${y}^{(${i})}` : `${y}${"'".repeat(i)}`);
  return c.map((v, i) => (v === 0 ? "" : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? "" : exactly(Math.abs(v))}${d(n - i)}`)).join("").replace(/^\+/, "") || "0";
}
export const charPoly = (c) => { const n = c.length - 1; return c.map((v, i) => (v === 0 ? "" : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 && i < n ? "" : exactly(Math.abs(v))}${n - i === 0 ? "" : n - i === 1 ? "r" : `r^{${n - i}}`}`)).join("").replace(/^\+/, ""); };
export const rootText = ({ re, im, times }) => `${im === 0 ? exactly(re) : `${re === 0 ? "" : exactly(re)}\\pm ${coef(im)}i`}${times > 1 ? `\\;(\\times ${times})` : ""}`;
/** The trial form of a particular solution for the right side e^{αx}·(polynomial of degree n)·(cos βx or sin βx); s: how often x is multiplied in */
export function trial(list, { alpha = 0, beta = 0, degree = 0 }, x = "x") {
  const s = list.find((r) => Math.abs(r.re - alpha) < 1e-9 && Math.abs(r.im - Math.abs(beta)) < 1e-9)?.times ?? 0, L = "ABCDEFGHIJ"; let k = 0;
  const poly = () => Array.from({ length: degree + 1 }, (_, i) => { const p = degree - i; return `${L[k++]}${p === 0 ? "" : p === 1 ? x : `${x}^{${p}}`}`; }).join("+"), wrap = (p) => (degree ? `(${p})` : p), xs = s === 0 ? "" : s === 1 ? x : `${x}^{${s}}`;
  const p = poly(), inside = beta === 0 ? null : `${wrap(p)}\\cos ${coef(Math.abs(beta))}${x}+${wrap(poly())}\\sin ${coef(Math.abs(beta))}${x}`, front = `${xs}${power(alpha, x)}`;
  return { s, text: inside === null ? (degree === 0 ? `${p}${front}` : front ? `${xs}${wrap(p)}${power(alpha, x)}` : p) : front ? `${front}\\left(${inside}\\right)` : inside };
}
