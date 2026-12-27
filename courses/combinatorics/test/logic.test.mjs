import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../../../site/combinatorics/js/lib/logic.js";
import { readProof, checkProof, readRule } from "../../../site/combinatorics/js/lib/proof.js";

const round = (s) => L.show(L.parse(s));
test("formulas: priorities, ASCII spellings, brackets only where needed", () => {
  assert.equal(round("p∧q→¬r∨q"), "p ∧ q → ¬r ∨ q");
  assert.equal(round("p -> q -> r"), "p → (q → r)");
  assert.equal(L.show(L.parse("~p & q -> p & (q | ~r)"), true), "(((¬p) ∧ q) → (p ∧ (q ∨ (¬r))))");
  assert.equal(round("(p∧q)∧r"), "(p ∧ q) ∧ r");
  assert.equal(round("p∧(q∧r)"), "p ∧ (q ∧ r)");
  assert.equal(round("Ax(P(x) -> Q(x))"), "∀x(P(x) → Q(x))");
  assert.equal(round("Ex ~P(x)"), "∃x ¬P(x)");
  assert.equal(round("∀x∃y S(x, m(y)) ∧ q"), "∀x∃y S(x, m(y)) ∧ q");
  assert.equal(round("m(m(a)) = m(m(b))"), "m(m(a)) = m(m(b))");
  for (const [s, code] of [["p∧q∨r", "mixed"], ["(p", "close"], ["p∧", "end"], ["p q", "rest"], ["", "empty"], ["p)", "extra"], ["→p", "operand"], ["p + q", "char"]]) assert.throws(() => L.parse(s), (e) => e.code === code, s);
});
test("printing and reading again gives the same formula", () => {
  const ops = ["and", "or", "imp"];
  let s = 7; const pick = (k) => { s = (s * 48271) % 2147483647; return s % k; };
  const make = (d) => { const c = d ? pick(6) : 0; return c < 2 ? { op: "atom", name: "pqr"[pick(3)], args: [] } : c === 2 ? { op: "not", a: make(d - 1) } : c === 3 ? { op: pick(2) ? "all" : "ex", v: "x", a: make(d - 1) } : { op: ops[pick(3)], a: make(d - 1), b: make(d - 1) }; };
  for (let i = 0; i < 400; i++) { const f = make(4); assert.ok(L.same(L.parse(L.show(f)), f), L.show(f)); assert.ok(L.same(L.parse(L.show(f, true)), f)); }
});
test("trees, heights and subformulas of the notes' example", () => {
  const f = L.parse("¬p∧q→p∧(q∨¬r)");
  assert.equal(L.height(f), 5);
  assert.deepEqual(L.subformulas(f).map((g) => L.show(g)), ["p", "q", "r", "¬p", "¬r", "¬p ∧ q", "q ∨ ¬r", "p ∧ (q ∨ ¬r)", "¬p ∧ q → p ∧ (q ∨ ¬r)"]);
});
test("truth tables and entailment", () => {
  const f = L.parse("¬p∧q→p∧(q∨¬r)");
  assert.equal(L.assignments(["p", "q", "r"]).map((v) => (L.evaluate(f, v) ? "T" : "F")).join(""), "TTTTFFTT");
  const e = (s) => { const q = L.parseSequent(s); return L.entails(q.premises, q.goal); };
  assert.ok(e("p∧q ⊢ p").holds);
  assert.deepEqual(e("p∨q ⊢ p").counter, { p: false, q: true });
});
test("free, bound, substitution, capture", () => {
  const f = L.parse("∀x(P(x)∧Q(x)) → ¬P(x)∨Q(y)");
  assert.deepEqual(L.freeVariables(f), ["x", "y"]);
  const t = L.parse("f(x,y)=x").args[0];
  assert.equal(L.show(L.substitute(f, "x", t)), "∀x(P(x) ∧ Q(x)) → ¬P(f(x, y)) ∨ Q(y)");
  assert.ok(!L.isFreeFor(L.parse("S(x)∧∀y(P(x)→Q(y))"), "x", L.parse("f(y,y)=x").args[0]));
  assert.ok(L.isFreeFor(L.parse("S(x)∧∀y(P(x)→Q(y))"), "x", L.parse("f(z,z)=x").args[0]));
});
test("rules as readers type them", () => {
  for (const [s, rule, refs] of [["->i 2-3", "→i", [{ from: 2, to: 3 }]], ["∧e₁ 1", "∧e1", [{ line: 1 }]], ["&e2 4", "∧e2", [{ line: 4 }]], ["∧e 1 4", "∧e1", [{ line: 4 }]], ["∀xe 2", "∀e", [{ line: 2 }]], ["∃x0 e 2, 3-6", "∃e", [{ line: 2 }, { from: 3, to: 6 }]], ["Varsayım", "assumption", []], ["MT 1,2", "MT", [{ line: 1 }, { line: 2 }]], ["\\/e 1,2–3,4–5", "∨e", [{ line: 1 }, { from: 2, to: 3 }, { from: 4, to: 5 }]], ["xyz 1", null, [{ line: 1 }]]]) { const r = readRule(s); assert.equal(r.rule, rule, s); assert.deepEqual(r.refs, refs, s); }
});
const run = (text, opt) => { const p = readProof(text); return checkProof(p.sequent, p.rows, opt); };
const codes = (text, opt) => run(text, opt).lines.map((l) => l.code ?? "ok");
test("wrong proofs are caught where they go wrong", () => {
  // the fresh variable leaves its box (the notes' illegal proof)
  assert.deepEqual(codes(`∀x(P(x)→Q(x)), ∃x P(x) ⊢ ∃x Q(x)
∀x(P(x)→Q(x)) : premise
∃x P(x) : premise
[ x0
P(x0) : assumption
P(x0)→Q(x0) : ∀e 1
Q(x0) : →e 3,4
]
Q(x0) : ∃e 2,3-5
∃x Q(x) : ∃i 6`), ["ok", "ok", "ok", "ok", "ok", "escaped", "ok"]);
  // using a line of a closed box
  assert.deepEqual(codes(`p→q ⊢ q
p→q : premise
[
p : assumption
q : →e 1,2
]
q : copy 3`), ["ok", "ok", "ok", "closed"]);
  assert.deepEqual(codes(`∀x∃y L(x,y) ⊢ ∃y L(y,y)
∀x∃y L(x,y) : premise
∃y L(y,y) : ∀e 1`), ["ok", "capture"]);
  assert.deepEqual(codes(`p ⊢ q
p : premise
[
q : assumption
]
q→q : →i 2-2
q : →e 1,3`).slice(-1), ["mp"]);
  assert.equal(codes(`P(a) ⊢ ∀x P(x)
P(a) : premise
[ a
P(a) : copy 1
]
∀x P(x) : ∀i 2-2`).at(-1), "not-fresh");
  assert.deepEqual(codes("⊢ p∨¬p\np∨¬p : LEM", { ban: ["LEM"] }), ["banned"]);
});
