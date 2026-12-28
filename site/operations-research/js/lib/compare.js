// Is a program somebody typed the same as the one the story asks for? Not letter by letter: two programs agree when they have the
// same objective and allow the same plans. A plan allowed by only one of them is the best explanation of a mistake.
import { Frac } from "../../../shared/js/stats/num.js";
import { cmp, neg } from "../../../shared/js/lp/model.js";
import { solve } from "../../../shared/js/lp/simplex.js";

const ZERO = new Frac(0), key = (s) => s.toLowerCase().replace(/[₀-₉]/g, (d) => "₀₁₂₃₄₅₆₇₈₉".indexOf(d));
/** All conditions of a program as rows a·x ≤ b, each with where it comes from. */
function conditions(m, labels = []) {
  const n = m.c.length, unit = (j, v) => Array.from({ length: n }, (_, k) => (k === j ? v : ZERO)), one = new Frac(1);
  return [...m.rows.flatMap((r, i) => [...(r.op !== ">=" ? [{ a: r.a, b: r.b, row: i, label: labels[i] }] : []), ...(r.op !== "<=" ? [{ a: r.a.map(neg), b: neg(r.b), row: i, label: labels[i] }] : [])]),
    ...m.sign.flatMap((s, j) => (s === "+" ? [{ a: unit(j, neg(one)), b: ZERO, sign: j }] : s === "-" ? [{ a: unit(j, one), b: ZERO, sign: j }] : []))];
}
/** A plan that m allows although it breaks a·x ≤ b, or null. */
export function witness(m, { a, b }) {
  const r = solve({ ...m, sense: "max", c: a, rows: [...m.rows, { a, op: "<=", b: b.plus(1) }] }, { method: "twoPhase" });
  return r.status === "optimal" && cmp(r.z, b) > 0 ? r.x : null;
}
/**
 * want: the program of the story, got: the typed one, labels: what each constraint of `want` stands for.
 * → { ok, kind, … }: kind is "names" (unknown, missing), "sense", "goal" (at: variables), "loose" (plan, label|sign), "tight" (plan, row|sign), "none" (got has no plan) or "same"
 */
export function compare(want, got, labels = []) {
  const at = new Map(got.names.map((n, j) => [key(n), j])), unknown = got.names.filter((n) => !want.names.some((w) => key(w) === key(n))), missing = want.names.filter((n) => !at.has(key(n)));
  if (unknown.length || missing.length) return { ok: false, kind: "names", unknown, missing };
  const p = want.names.map((n) => at.get(key(n))), g = { ...got, c: p.map((j) => got.c[j]), rows: got.rows.map((r) => ({ ...r, a: p.map((j) => r.a[j]) })), sign: p.map((j) => got.sign[j]), names: want.names };
  if (g.sense !== want.sense) return { ok: false, kind: "sense" };
  const off = want.c.flatMap((c, j) => (c.eq(g.c[j]) ? [] : [j]));
  if (off.length) return { ok: false, kind: "goal", at: off };
  if (solve({ ...g, c: g.c.map(() => ZERO) }).status === "infeasible") return { ok: false, kind: "none" };
  for (const c of conditions(want, labels)) { const plan = witness(g, c); if (plan) return { ok: false, kind: "loose", plan, label: c.label, sign: c.sign }; }
  for (const c of conditions(g)) { const plan = witness(want, c); if (plan) return { ok: false, kind: "tight", plan, row: c.row, sign: c.sign }; }
  return { ok: true, kind: "same", got: g };
}
