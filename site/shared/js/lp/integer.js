// Integer programs on top of the simplex method: relaxations, branch and bound, Gomory cuts, implicit enumeration. Exact fractions, every step kept.
// A program is the one of model.js; `whole` lists the positions of the variables that must be integers (default: all).
import { F, Frac } from "../stats/num.js";
import { cmp, dot, feasible, isZero, neg, sub, valueAt } from "./model.js";
import { dualSteps, original, solve, values } from "./simplex.js";

const ZERO = new Frac(0), ONE = new Frac(1);
export const floor = (x) => { const q = x.n / x.d; return new Frac(x.n % x.d !== 0n && x.n < 0n ? q - 1n : q); };
export const ceil = (x) => neg(floor(neg(x)));
export const isWhole = (x) => x.d === 1n;
/** The fractional part, always in [0, 1): of −7/4 it is 1/4. */
export const part = (x) => x.minus(floor(x));
export const every = (m) => m.c.map((_, j) => j);
const better = (m, a, b) => (m.sense === "max" ? cmp(a, b) > 0 : cmp(a, b) < 0);

/** x_j ≤ b or x_j ≥ b as one more row */
export const bound = (m, j, op, b) => ({ ...m, rows: [...m.rows, { a: m.c.map((_, k) => (k === j ? ONE : ZERO)), op, b: F(b) }] });
/** 0 ≤ x ≤ 1 for the listed variables: the relaxation of a 0-1 program */
export const box = (m, list = every(m)) => list.reduce((p, j) => bound(p, j, "<=", 1), m);

/** The bound that can be read off when every plan has a whole objective value: 41 1/4 becomes 41 for a maximum, 42 for a minimum. */
export function rounded(m, z, whole = every(m)) {
  if (!m.c.every((c, j) => isZero(c) || (isWhole(c) && whole.includes(j)))) return z;
  return m.sense === "max" ? floor(z) : ceil(z);
}

/** The variable to branch on. rule: "first" fractional one or the one "nearest" to a half; ties go to the first. */
export function branchOn(x, whole, rule = "first") {
  const open = whole.filter((j) => !isWhole(x[j])); if (!open.length) return -1;
  if (rule === "first") return open[0];
  const off = (j) => { const d = part(x[j]).minus(F(1, 2)); return d.n < 0n ? neg(d) : d; };
  return open.reduce((a, j) => (cmp(off(j), off(a)) < 0 ? j : a));
}

/**
 * Branch and bound. order: "depth" (the newest node first), "breadth" (the oldest first) or "best" (the best bound first).
 * up: visit the ≥ branch before the ≤ branch. start: a plan known beforehand.
 * → { nodes, x, z, status, order: the ids in the order they were solved }
 * node: { id, parent, step: [j, op, b], x, z, status, at: its turn, close: null|"infeasible"|"bound"|"whole", split: j, inc: the incumbent after it, best: the bound after it; cut: the turn that closed it unsolved }
 */
export function branch(m, { whole = every(m), order = "depth", rule = "first", up = false, tighten = false, start, limit = 300 } = {}) {
  const nodes = [], turn = []; let open = [], x = start ?? null, z = start ? valueAt(m, start) : null, status = "optimal";
  const add = (parent, step, model) => { const o = { id: nodes.length, parent: parent?.id ?? null, depth: parent ? parent.depth + 1 : 0, step, model, guess: parent?.bound ?? null, close: undefined }; nodes.push(o); open.push(o); return o; };
  add(null, null, m);
  while (open.length && turn.length < limit) {
    const o = order === "breadth" ? open[0] : order === "depth" ? open.at(-1) : open.reduce((a, b) => (a.guess && b.guess && better(m, b.guess, a.guess) ? b : a));
    open = open.filter((q) => q !== o); o.at = turn.length; turn.push(o.id);
    const r = solve(o.model); o.status = r.status;
    if (r.status === "unbounded") return { nodes, order: turn, status: "unbounded", x: null, z: null };
    if (r.status !== "optimal") o.close = "infeasible";
    else {
      o.x = r.x; o.z = r.z; o.bound = tighten ? rounded(m, r.z, whole) : r.z;
      if (z && !better(m, o.bound, z)) o.close = "bound";
      else {
        const j = branchOn(r.x, whole, rule);
        if (j < 0) {
          o.close = "whole"; x = r.x; z = r.z;
          // the parent's bound settles waiting nodes that can no longer beat the new plan: they are closed unsolved
          for (const q of open) if (q.guess && !better(m, q.guess, z)) { q.close = "bound"; q.cut = o.at; }
          open = open.filter((q) => q.cut === undefined);
        }
        else {
          o.close = null; o.split = j; const lo = floor(r.x[j]), hi = lo.plus(1), A = [[j, "<=", lo], [j, ">=", hi]], kids = up ? A.toReversed() : A;
          // for depth first the child to be visited first must lie on top of the stack
          const made = kids.map((s) => { const k = add(o, s, bound(o.model, ...s)); return k; }); o.kids = made.map((k) => k.id);
          if (order === "depth") { open = open.filter((q) => !made.includes(q)); open.push(...made.toReversed()); }
        }
      }
    }
    o.inc = z; o.best = open.length ? open.map((q) => q.guess).filter(Boolean).reduce((a, b) => (better(m, b, a) ? b : a), z ?? open[0].guess) : z;
  }
  if (open.length) status = "limit"; else if (!x) status = "infeasible";
  return { nodes, order: turn, x, z, status };
}

/**
 * The Gomory cut of a tableau row Σ aⱼxⱼ = b with b fractional: Σ frac(aⱼ)xⱼ ≥ frac(b).
 * It needs every variable of the row to be an integer.
 */
export const gomory = (a, b) => ({ a: a.map(part), b: part(b) });
/** The same cut in the model's own variables: { a, op, b } */
export function own({ std }, cut) {
  let a = Array(std.n).fill(ZERO), b = cut.b;
  cut.a.forEach((f, q) => {
    if (isZero(f)) return; const c = std.cols[q];
    if (c.kind === "x") { a[c.of] = a[c.of].plus(f.times(c.factor)); return; }
    // s = b − a·x, e = a·x − b, on the rows of the standard form
    const row = std.A[c.row], sign = c.kind === "s" ? neg(ONE) : ONE;
    std.cols.forEach((k, w) => { if (k.kind === "x") a[k.of] = a[k.of].plus(f.times(sign).times(row[w]).times(k.factor)); });
    b = b.plus(f.times(sign).times(std.b[c.row]));
  });
  // whole numbers read better: clear the denominators, divide by the common factor
  const all = [...a, b], den = all.reduce((l, x) => (l * x.d) / gcd(l, x.d), 1n), num = all.map((x) => (x.n * den) / x.d), g = num.slice(0, -1).reduce(gcd, 0n) || 1n;
  a = num.slice(0, -1).map((x) => new Frac(x, g)); b = new Frac(num.at(-1), g);
  return a.every((x) => x.n <= 0n) ? { a: a.map(neg), op: "<=", b: neg(b) } : { a, op: ">=", b };
}
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

/** One more row Σ fⱼxⱼ ≥ f₀ under an optimal tableau, as −Σ fⱼxⱼ + s = −f₀; the dual simplex method takes over from there. */
export function withCut(T, cut, name) {
  const wide = (row, last = ZERO) => [...row, last], k = T.z.length;
  return { T: { ...T, z: wide(T.z), M: wide(T.M), A: [...T.A.map((r) => wide(r)), wide(cut.a.map(neg), ONE)], b: [...T.b, neg(cut.b)], basis: [...T.basis, k] }, name };
}
/**
 * The cutting plane method for a pure integer program with whole coefficients.
 * → { rounds: [{ T, row, cut, own, steps, x, z }], x, z, status, cols }
 */
export function cutting(m, { limit = 12, pick = "largest" } = {}) {
  const r = solve(m); if (r.status !== "optimal") return { rounds: [], first: r, status: r.status };
  const std = { ...r.std, cols: [...r.std.cols] }, art = std.cols.map((c) => c.kind === "a"), extra = []; let T = r.T, x = r.x, z = r.z; const rounds = [];
  while (rounds.length < limit) {
    const rows = T.b.map((_, i) => i).filter((i) => !isWhole(T.b[i]));
    if (!rows.length) return { first: r, rounds, x, z, status: "optimal", cols: std.cols };
    const i = pick === "first" ? rows[0] : rows.reduce((a, q) => (cmp(part(T.b[q]), part(T.b[a])) > 0 ? q : a)), cut = gomory(T.A[i], T.b[i]); cut.a = cut.a.map((v, j) => (art[j] ? ZERO : v));
    const name = `g${sub(rounds.length + 1)}`, plain = own({ std }, cut), W = withCut(T, cut, name).T;
    std.cols.push({ name, kind: "s", row: std.A.length }); art.push(false);
    // the slack of a cut in terms of the model: g = −f₀ + Σ f x, kept as one more row of the standard form so that later cuts can be translated
    std.A = [...std.A.map((q) => [...q, ZERO]), [...cut.a.map(neg), ONE]]; std.b = [...std.b, neg(cut.b)]; flatten(std);
    const d = dualSteps(W, { open: (j) => !art[j] });
    rounds.push({ from: T, row: i, cut, own: plain, name, steps: d.steps, T: d.T });
    if (d.status !== "optimal") return { first: r, rounds, status: "infeasible", cols: std.cols };
    T = d.T; const v = values(T, std.cols.length); x = original(std, v); z = valueAt(m, x); Object.assign(rounds.at(-1), { x, z }); extra.push(plain);
  }
  return { first: r, rounds, x, z, status: "limit", cols: std.cols };
}
/** The newest row, written with x columns only (earlier slacks replaced by their own rows). */
function flatten(std) {
  const i = std.A.length - 1; let row = std.A[i], b = std.b[i];
  std.cols.forEach((c, q) => { if (c.kind === "x" || c.row === i || isZero(row[q])) return; const f = row[q], src = std.A[c.row], s = c.kind === "e" ? neg(ONE) : ONE; row = row.map((v, k) => v.minus(f.times(s).times(src[k]))); b = b.minus(f.times(s).times(std.b[c.row])); });
  std.A[i] = row; std.b[i] = b;
}

/**
 * Implicit enumeration of a 0-1 program (Balas). A node fixes some variables; the free ones are set to the value best for the objective.
 * → { nodes: [{ id, parent, step: [j, v], best: the completion, z, close }], x, z }
 * close: "whole" (the completion is feasible), "bound", "infeasible" (some constraint cannot be met any more) or null (branched)
 */
export function enumerate(m, { limit = 400, first = 1 } = {}) {
  const n = m.c.length, max = m.sense === "max", nodes = [], stack = [{ parent: null, step: null, fix: Array(n).fill(null) }]; let x = null, z = null;
  while (stack.length && nodes.length < limit) {
    const o = { id: nodes.length, ...stack.pop() }; nodes.push(o);
    o.best = o.fix.map((v, j) => (v === null ? (((m.c[j].n > 0n) === max && !isZero(m.c[j])) ? 1 : 0) : v)).map((v) => F(v)); o.z = valueAt(m, o.best);
    // the best each constraint can still do on its own
    o.dead = m.rows.findIndex((r) => { const lo = r.a.reduce((s, a, j) => s.plus(o.fix[j] === null ? (a.n < 0n ? a : ZERO) : a.times(o.fix[j])), ZERO), hi = r.a.reduce((s, a, j) => s.plus(o.fix[j] === null ? (a.n > 0n ? a : ZERO) : a.times(o.fix[j])), ZERO); return (r.op !== ">=" && cmp(lo, r.b) > 0) || (r.op !== "<=" && cmp(hi, r.b) < 0); });
    if (z && !better(m, o.z, z)) o.close = "bound";
    else if (feasible(m, o.best)) { o.close = "whole"; x = o.best; z = o.z; }
    else if (o.dead >= 0) o.close = "infeasible";
    else { o.close = null; const j = o.fix.indexOf(null); o.split = j; for (const v of [1 - first, first]) stack.push({ parent: o.id, step: [j, v], fix: o.fix.with(j, v) }); }
    o.inc = z;
  }
  return { nodes, x, z, status: x ? "optimal" : "infeasible" };
}
/** Every whole point of a program with bounded region, up to `limit` points: for drawings and for checking. */
export function points(m, hi) {
  const out = [], n = m.c.length, go = (x) => { if (x.length === n) { if (feasible(m, x)) out.push(x); return; } for (let v = 0; v <= hi; v++) go([...x, F(v)]); };
  go([]); return out;
}
export const bestOf = (m, list) => list.reduce((a, x) => (!a || better(m, valueAt(m, x), valueAt(m, a)) ? x : a), null);
/** (bound − incumbent) as a share of the incumbent, the gap a solver prints */
export const gap = (z, b) => { const d = b.minus(z).value; return z.n === 0n ? Infinity : Math.abs(d / z.value); };
export { dot };
