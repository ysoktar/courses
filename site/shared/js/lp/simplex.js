// The simplex method on a full tableau with exact fractions, every step kept. Row 0 is z − cx = 0, so a maximum is reached when no
// entry of it is negative and a minimum when none is positive. An objective row is a pair: `z` and the multiples of M in `M`.
import { Frac } from "../stats/num.js";
import { cmp, dot, isZero, neg, sub } from "./model.js";

const ZERO = new Frac(0), ONE = new Frac(1);

/**
 * The standard form: every variable nonnegative, every constraint an equation, right sides nonnegative.
 * cols: [{ name, kind: "x"|"s"|"e"|"a", row?, of?, factor? }]; id: the column that starts as unit vector i; flipped rows were multiplied by −1.
 * keep: leave negative right sides alone and turn ≥ into ≤ (for the dual simplex method)
 */
export function standard(m, { keep = false } = {}) {
  const cols = [], back = [];
  m.sign.forEach((s, j) => {
    const at = cols.length, x = m.names[j];
    if (s === "+") cols.push({ name: x, kind: "x", of: j, factor: ONE });
    else if (s === "-") cols.push({ name: `${x}′`, kind: "x", of: j, factor: neg(ONE) });
    else cols.push({ name: `${x}′`, kind: "x", of: j, factor: ONE }, { name: `${x}″`, kind: "x", of: j, factor: neg(ONE) });
    back.push({ at, sign: s });
  });
  const FLIP = { "<=": ">=", ">=": "<=", "=": "=" }, flipped = [];
  const rows = m.rows.map((r, i) => { const f = keep ? r.op === ">=" : r.b.n < 0n; flipped[i] = f; return f ? { a: r.a.map(neg), op: FLIP[r.op], b: neg(r.b) } : r; });
  if (keep && rows.some((r) => r.op === "=")) throw new RangeError("the dual simplex start needs inequalities");
  const id = [], nx = cols.length;
  rows.forEach((r, i) => { if (r.op !== "=") { cols.push({ name: `${r.op === "<=" ? "s" : "e"}${sub(i + 1)}`, kind: r.op === "<=" ? "s" : "e", row: i }); if (r.op === "<=") id[i] = cols.length - 1; } });
  rows.forEach((r, i) => { if (r.op !== "<=") { cols.push({ name: `a${sub(i + 1)}`, kind: "a", row: i }); id[i] = cols.length - 1; } });
  const A = rows.map((r, i) => cols.map((c, j) => (j < nx ? r.a[c.of].times(c.factor) : c.row !== i ? ZERO : c.kind === "e" ? neg(ONE) : ONE)));
  return { sense: m.sense, cols, A, b: rows.map((r) => r.b), c: cols.map((c) => (c.kind === "x" ? m.c[c.of].times(c.factor) : ZERO)), id, flipped, back, ops: rows.map((r) => r.op), n: m.c.length };
}
/** The values of the model's own variables from the values of the columns. */
export const original = (std, v) => std.back.map(({ at, sign }) => (sign === "+" ? v[at] : sign === "-" ? neg(v[at]) : v[at].minus(v[at + 1])));

const copy = (T) => ({ ...T, z: [...T.z], M: [...T.M], A: T.A.map((r) => [...r]), b: [...T.b], basis: [...T.basis] });
/** One pivot: column j comes in, the variable of row i goes out. */
export function pivot(T, i, j) {
  const U = copy(T), p = T.A[i][j];
  U.A[i] = T.A[i].map((x) => x.over(p)); U.b[i] = T.b[i].over(p);
  const sweep = (row, rhs, f) => (isZero(f) ? [row, rhs] : [row.map((x, k) => x.minus(f.times(U.A[i][k]))), rhs.minus(f.times(U.b[i]))]);
  T.A.forEach((r, k) => { if (k !== i) [U.A[k], U.b[k]] = sweep(r, T.b[k], r[j]); });
  [U.z, U.z0] = sweep(T.z, T.z0, T.z[j]); [U.M, U.M0] = sweep(T.M, T.M0, T.M[j]);
  U.basis[i] = j;
  return U;
}
const start = (std, z, M) => ({ z, z0: ZERO, M, M0: ZERO, A: std.A.map((r) => [...r]), b: [...std.b], basis: [...std.id] });
/** Clear row 0 above the basis. */
const price = (T) => { const U = copy(T); U.basis.forEach((j, i) => { for (const [k, k0] of [["z", "z0"], ["M", "M0"]]) { const f = U[k][j]; if (!isZero(f)) { U[k] = U[k].map((x, q) => x.minus(f.times(U.A[i][q]))); U[k0] = U[k0].minus(f.times(U.b[i])); } } }); return U; };
export const values = (T, n = T.z.length) => { const v = Array(n).fill(ZERO); T.basis.forEach((j, i) => { v[j] = T.b[i]; }); return v; };
/** How much an objective entry invites its column in: first by M, then by z; positive means better. */
const gain = (T, j, max) => { const s = (x) => (max ? neg(x) : x); return [s(T.M[j]), s(T.z[j])]; };
const cmpPair = (a, b) => cmp(a[0], b[0]) || cmp(a[1], b[1]), NIL = [ZERO, ZERO];
export function ratios(T, j) { return T.A.map((r, i) => (r[j].n > 0n ? T.b[i].over(r[j]) : null)); }

/** Primal simplex from a tableau with a feasible basis. open(j): may column j come in? rule: "largest", "bland", or "cycle", which keeps to the largest coefficient even when it goes round in circles */
export function primal(T, { max, open = () => true, rule = "largest", limit = 60, steps = [], phase = 0 }) {
  const seen = new Set();
  for (let k = 0; k < limit; k++) {
    const good = T.z.map((_, j) => j).filter((j) => !T.basis.includes(j) && open(j) && cmpPair(gain(T, j, max), NIL) > 0);
    if (!good.length) { steps.push({ T, phase, note: "optimal" }); return { T, status: "optimal", steps }; }
    const key = T.basis.toSorted((a, b) => a - b).join(), use = rule === "bland" || (seen.has(key) && rule !== "cycle") ? "bland" : "largest"; seen.add(key);
    const j = use === "bland" ? good.find((q) => cmp(gain(T, q, max)[0], ZERO) > 0) ?? good[0] : good.reduce((a, b) => (cmpPair(gain(T, b, max), gain(T, a, max)) > 0 ? b : a)), q = ratios(T, j), ok = q.map((x, i) => [x, i]).filter(([x]) => x);
    if (!ok.length) { steps.push({ T, phase, enter: j, ratios: q, note: "unbounded" }); return { T, status: "unbounded", ray: j, steps }; }
    const low = ok.reduce((a, b) => (cmp(b[0], a[0]) < 0 ? b : a))[0], tied = ok.filter(([x]) => x.eq(low)).map(([, i]) => i), i = tied.reduce((a, b) => (T.basis[b] < T.basis[a] ? b : a));
    steps.push({ T, phase, enter: j, leave: i, ratios: q, tie: tied.length > 1, choices: good });
    T = pivot(T, i, j);
  }
  return { T, status: "limit", steps };
}
/** Dual simplex: row 0 is right already, some right sides are negative. */
export function dualSteps(T, { limit = 60, steps = [], open = () => true } = {}) {
  for (let k = 0; k < limit; k++) {
    const i = T.b.reduce((a, x, q) => (x.n < 0n && (a < 0 || cmp(x, T.b[a]) < 0) ? q : a), -1);
    if (i < 0) { steps.push({ T, note: "optimal", dual: true }); return { T, status: "optimal", steps }; }
    const q = T.A[i].map((x, j) => (x.n < 0n && open(j) && !T.basis.includes(j) ? abs(T.z[j].over(x)) : null)), j = q.reduce((a, x, k2) => (x && (a < 0 || cmp(x, q[a]) < 0) ? k2 : a), -1);
    steps.push({ T, leave: i, enter: j < 0 ? undefined : j, across: q, dual: true, note: j < 0 ? "infeasible" : undefined });
    if (j < 0) return { T, status: "infeasible", steps };
    T = pivot(T, i, j);
  }
  return { T, status: "limit", steps };
}
const abs = (x) => (x.n < 0n ? neg(x) : x);

/**
 * Solve a program. method: "bigM", "twoPhase" or "dual" (all the same when every constraint is ≤ with b ≥ 0).
 * → { std, steps, status: "optimal"|"unbounded"|"infeasible", x, z, T, many: other optimal bases exist, degenerate }
 */
export function solve(m, { method = "bigM", rule } = {}) {
  const std = standard(m, { keep: method === "dual" }), max = m.sense === "max", z = std.c.map(neg), art = std.cols.map((c) => c.kind === "a"), zeros = std.cols.map(() => ZERO), any = art.some(Boolean);
  let r;
  if (method === "dual") { const T = start(std, z, zeros), bad = z.some((x) => (max ? x.n < 0n : x.n > 0n)); if (bad) return { std, status: "notDualFeasible", steps: [{ T }] }; r = dualSteps(T); }
  else if (!any) r = primal(start(std, z, zeros), { max, rule });
  else if (method === "twoPhase") {
    // Phase 1: minimise w, the sum of the artificial variables; w lives in the M row while z is carried along.
    const w = { ...start(std, z, art.map((a) => (a ? neg(ONE) : ZERO))) }, steps = [{ T: w, phase: 1, note: "price" }];
    const run = primalPhase1(price(w), steps, rule);
    if (!isZero(run.T.M0)) return { std, steps, status: "infeasible", T: run.T, w: run.T.M0 };
    let T = run.T;
    for (let i = 0; i < T.basis.length; i++) if (art[T.basis[i]]) { const j = T.A[i].findIndex((x, k) => !art[k] && !isZero(x)); if (j >= 0) { steps.push({ T, phase: 1, enter: j, leave: i, note: "drive" }); T = pivot(T, i, j); } }
    T = price({ ...T, M: zeros, M0: ZERO });
    r = primal(T, { max, rule, open: (j) => !art[j], steps, phase: 2 });
  } else {
    const T0 = start(std, z, art.map((a) => (a ? (max ? ONE : neg(ONE)) : ZERO))), steps = [{ T: T0, note: "price" }];
    r = primal(price(T0), { max, rule, steps });
    if (r.status === "optimal" && r.T.basis.some((j, i) => art[j] && r.T.b[i].n > 0n)) return { std, steps, status: "infeasible", T: r.T };
    if (r.status === "unbounded" && r.T.basis.some((j, i) => art[j] && r.T.b[i].n > 0n)) return { std, steps, status: "infeasible", T: r.T };
  }
  const out = { std, steps: r.steps, status: r.status, T: r.T };
  if (r.status !== "optimal") return r.status === "unbounded" ? { ...out, ray: r.ray, x: original(std, values(r.T)) } : out;
  const v = values(r.T, std.cols.length), idle = std.cols.map((_, j) => j).filter((j) => !art[j] && !r.T.basis.includes(j));
  return { ...out, v, x: original(std, v), z: dot(std.c, v), many: idle.some((j) => isZero(r.T.z[j]) && isZero(r.T.M[j]) && !twin(std, r.T, j)), degenerate: r.T.b.some(isZero) };
}
/** The other half x″ of a free variable whose x′ is in the basis always prices out at 0: that is no second solution. */
const twin = (std, T, j) => std.cols[j].kind === "x" && std.cols.some((c, k) => k !== j && c.kind === "x" && c.of === std.cols[j].of && T.basis.includes(k));
function primalPhase1(T, steps, rule) {
  for (let k = 0; k < 60; k++) {
    const good = T.M.map((_, j) => j).filter((j) => !T.basis.includes(j) && T.M[j].n > 0n);
    if (!good.length || isZero(T.M0)) { steps.push({ T, phase: 1, note: "phase1" }); return { T }; }
    const j = rule === "bland" ? good[0] : good.reduce((a, b) => (cmp(T.M[b], T.M[a]) > 0 ? b : a)), q = ratios(T, j), ok = q.map((x, i) => [x, i]).filter(([x]) => x), low = ok.reduce((a, b) => (cmp(b[0], a[0]) < 0 ? b : a))[0], tied = ok.filter(([x]) => x.eq(low)).map(([, i]) => i), i = tied.reduce((a, b) => (T.basis[b] > T.basis[a] ? b : a));
    steps.push({ T, phase: 1, enter: j, leave: i, ratios: q, tie: tied.length > 1 }); T = pivot(T, i, j);
  }
  return { T };
}

/** An artificial variable may stay in the optimal basis at 0; take it out without losing optimality, so that no M is left in row 0. */
function clean({ std, T }, max) {
  const art = std.cols.map((c) => c.kind === "a"), size = (x) => (x.n < 0n ? neg(x) : x);
  for (let i = 0; i < T.basis.length; i++) if (art[T.basis[i]]) {
    const pick = (want) => T.A[i].reduce((best, a, j) => { if (art[j] || isZero(a) || (a.n > 0n) !== want) return best; const q = [T.M[j], T.z[j]].map((x) => (max ? x : neg(x)).over(size(a))); return !best || cmpPair(q, best.q) < 0 ? { j, q } : best; }, null), to = pick(false) ?? pick(true);
    if (to) T = pivot(T, i, to.j);
  }
  return T;
}
/**
 * What the optimal tableau tells about changes. → { y: shadow prices, inverse: B⁻¹, reduced: [by variable], cost: [{ lo, hi }], rhs: [{ lo, hi }] }
 * lo and hi are allowed values of the coefficient (null: no limit). Only for programs whose variables are all nonnegative.
 */
export function sensitivity(m, r = solve(m)) {
  const { std } = r, max = m.sense === "max", T = clean(r, max), inv = T.A.map((row) => std.id.map((j, i) => (std.flipped[i] ? neg(row[j]) : row[j]))), y = std.id.map((j, i) => (std.flipped[i] ? neg(T.z[j]) : T.z[j]));
  const art = std.cols.map((c) => c.kind === "a"), idle = std.cols.map((_, j) => j).filter((j) => !art[j] && !T.basis.includes(j)), better = (list, up) => list.reduce((a, x) => (a === null || cmp(x, a) * up < 0 ? x : a), null);
  const rhs = m.rows.map((row, i) => { const down = [], up = []; inv.forEach((b, k) => { const g = b[i]; if (g.n > 0n) down.push(neg(T.b[k].over(g))); else if (g.n < 0n) up.push(neg(T.b[k].over(g))); }); const lo = better(down, -1), hi = better(up, 1); return { lo: lo && row.b.plus(lo), hi: hi && row.b.plus(hi) }; });
  const cost = m.c.map((c, j) => {
    const at = T.basis.indexOf(j);
    if (at < 0) return max ? { lo: null, hi: c.plus(T.z[j]) } : { lo: c.plus(T.z[j]), hi: null };
    const down = [], up = [];
    for (const k of idle) { const a = T.A[at][k]; if (isZero(a)) continue; const d = neg(T.z[k].over(a)); ((a.n > 0n) === max ? down : up).push(d); }
    const lo = better(down, -1), hi = better(up, 1);
    return { lo: lo && c.plus(lo), hi: hi && c.plus(hi) };
  });
  return { y, inverse: inv, reduced: m.c.map((_, j) => T.z[j]), cost, rhs };
}
/** All basic solutions of the equations of a standard form without artificial variables: [{ basis, v, feasible }]. */
export function basicSolutions(m) {
  const std = standard(m), use = std.cols.map((_, j) => j).filter((j) => std.cols[j].kind !== "a"), k = std.A.length, out = [];
  const go = (from, chosen) => {
    if (chosen.length === k) {
      const w = std.A.map((r, i) => [...chosen.map((j) => r[j]), std.b[i]]);
      for (let c = 0; c < k; c++) { const p = w.findIndex((r, i) => i >= c && !isZero(r[c])); if (p < 0) return void out.push({ basis: chosen, singular: true }); [w[c], w[p]] = [w[p], w[c]]; const f = w[c][c]; w[c] = w[c].map((x) => x.over(f)); for (let i = 0; i < k; i++) if (i !== c && !isZero(w[i][c])) { const g = w[i][c]; w[i] = w[i].map((x, q) => x.minus(g.times(w[c][q]))); } }
      const v = std.cols.map(() => ZERO); chosen.forEach((j, i) => { v[j] = w[i][k]; });
      return void out.push({ basis: chosen, v, x: original(std, v), feasible: v.every((x) => x.n >= 0n) });
    }
    for (let q = from; q < use.length; q++) go(q + 1, [...chosen, use[q]]);
  };
  go(0, []); return { std, list: out };
}
