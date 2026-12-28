// Programs with two variables on the plane: half planes, corners, the drawn polygon. Corners are exact, the drawing uses floats.
import { Frac } from "../stats/num.js";
import { cmp, dot, feasible, isZero, valueAt } from "./model.js";

const ZERO = new Frac(0), ONE = new Frac(1);
/** The constraints with the sign conditions as further half planes. */
export function planes(m) {
  const axis = (j, op) => ({ a: [j === 0 ? ONE : ZERO, j === 1 ? ONE : ZERO], op, b: ZERO, sign: true });
  return [...m.rows, ...m.sign.flatMap((s, j) => (s === "+" ? [axis(j, ">=")] : s === "-" ? [axis(j, "<=")] : []))];
}
/** The point two boundary lines share, or null. */
export function meet(p, q) {
  const d = p.a[0].times(q.a[1]).minus(p.a[1].times(q.a[0]));
  if (isZero(d)) return null;
  return [p.b.times(q.a[1]).minus(p.a[1].times(q.b)).over(d), p.a[0].times(q.b).minus(p.b.times(q.a[0])).over(d)];
}
/** Every meeting point of two boundaries: [{ x, on: [plane numbers], ok, z }], each point once. */
export function meetings(m) {
  const P = planes(m), out = [];
  for (let i = 0; i < P.length; i++) for (let k = i + 1; k < P.length; k++) {
    const x = meet(P[i], P[k]); if (!x) continue;
    if (out.some((o) => o.x[0].eq(x[0]) && o.x[1].eq(x[1]))) continue;
    out.push({ x, on: P.flatMap((p, q) => (cmp(dot(p.a, x), p.b) === 0 ? [q] : [])), ok: feasible(m, x), z: valueAt(m, x) });
  }
  return out;
}
/** The corners of the feasible region in counterclockwise order. */
export function corners(m) {
  const list = meetings(m).filter((o) => o.ok); if (list.length < 3) return list;
  const cx = list.reduce((s, o) => s + o.x[0].value, 0) / list.length, cy = list.reduce((s, o) => s + o.x[1].value, 0) / list.length;
  return list.toSorted((a, b) => Math.atan2(a.x[1].value - cy, a.x[0].value - cx) - Math.atan2(b.x[1].value - cy, b.x[0].value - cx));
}
/** The part of the region inside a window, as a polygon of floats (possibly empty, a point or a segment). view: [x0, x1, y0, y1] */
export function polygon(m, [x0, x1, y0, y1]) {
  let P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const cut = (a, b, c) => { const out = [], f = ([x, y]) => a * x + b * y - c, eps = 1e-9 * (Math.abs(c) + 1); P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = f(p), v = f(q); if (u <= eps) out.push(p); if ((u < -eps && v > eps) || (u > eps && v < -eps)) { const t = u / (u - v); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); P = out; };
  for (const { a, op, b } of planes(m)) { const [u, v] = a.map((x) => x.value), c = b.value; if (op !== ">=") cut(u, v, c); if (op !== "<=") cut(-u, -v, -c); }
  return P;
}
/** Does the region reach arbitrarily far? A direction d ≠ 0 with every condition kept. */
export function recession(m) {
  const P = planes(m), dirs = P.flatMap((p) => [[p.a[1], ZERO.minus(p.a[0])], [ZERO.minus(p.a[1]), p.a[0]]]), good = (d) => P.every((p) => { const s = dot(p.a, d).n; return p.op === "<=" ? s <= 0n : p.op === ">=" ? s >= 0n : s === 0n; });
  return dirs.filter((d) => (!isZero(d[0]) || !isZero(d[1])) && good(d));
}
/** A window that shows every corner and where the lines cross the axes. */
export function window2(m, pad = 0.12) {
  const pts = meetings(m).filter((o) => o.ok || o.on.length).map((o) => o.x.map((x) => x.value)), all = pts.length ? pts : [[0, 0], [10, 10]], span = (k) => { const v = [0, ...all.map((p) => p[k])], lo = Math.min(...v), hi = Math.max(...v), d = (hi - lo || 10) * pad; return [lo < 0 ? lo - d : -d / 2, hi + d]; };
  return [...span(0), ...span(1)];
}
