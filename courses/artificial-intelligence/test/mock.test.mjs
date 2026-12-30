import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/artificial-intelligence/js/mock-data.js";
import { NAV } from "../../../site/artificial-intelligence/js/nav.js";
import * as S from "../../../site/artificial-intelligence/js/lib/search.js";
import * as G from "../../../site/artificial-intelligence/js/lib/games.js";
import * as C from "../../../site/artificial-intelligence/js/lib/csp.js";
import * as L from "../../../site/artificial-intelligence/js/lib/logic.js";
import * as M from "../../../site/artificial-intelligence/js/lib/learn.js";
import * as P from "../../../site/artificial-intelligence/js/lib/chance.js";
import { openTests } from "../../../test/mocks.mjs";

const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p]));
for (const [name, exam] of Object.entries(EXAMS)) {
  test(`mock ${name}: every question has one answer, both languages and a page of that exam`, () => {
    assert.equal(exam.questions.length, 20);
    for (const q of exam.questions) {
      assert.ok(q.q && q.q_en && q.why && q.why_en, q.q); assert.equal(PAGES.get(q.page)?.exam, name, q.q); assert.equal(q.options.length, 4, q.q);
      for (const k of [0, 1]) assert.equal(new Set(q.options.map((o) => o[k])).size, 4, q.q);
      assert.ok(q.options[q.answer], q.q);
    }
  });
  test(`mock ${name}: the right answers are spread over the letters`, () => { for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= 3 && c <= 7, `${k}: ${c}`); } });
}
/** The answer of the question whose English text holds the words */
const answer = (words) => { const q = Object.values(EXAMS).flatMap((e) => e.questions).filter((x) => x.q_en.includes(words)); assert.equal(q.length, 1, words); return q[0].options[q[0].answer][1]; };

test("mock exams: the search, game and constraint answers come from the methods", () => {
  const text = EXAMS.midterm.questions.find((q) => q.code?.includes("h:")).code.replace(/→/g, ">").replace(/\s{2,}(?=[A-Z]>)/g, ", ").replace(/  +/g, " ") + "\ngoal: G", g = S.parseGraph(text), run = (k) => S.search(g.problem, k), way = (r) => S.path(r.found).map((n) => n.state).join("–");
  assert.equal(answer("does breadth-first search find"), way(run("breadth")));
  assert.equal(answer("does uniform-cost search find"), `${way(run("uniform"))}, ${run("uniform").found.g}`);
  assert.equal(answer("A* open the states"), run("astar").steps.map((s) => s.node.state).join(" "));
  const t = G.parseTree(EXAMS.midterm.questions.find((q) => q.page === "minimax").code), a = G.alphaBeta(t); assert.equal(answer("MAX at the root. Its value"), String(a.value)); assert.deepEqual([a.looked, a.leaves], [8, 9]);
  assert.equal(answer("How many valid colourings"), String(C.countSolutions(C.colouring([..."ABCD"], ["AB", "BC", "AC", "CD"].map((x) => [...x]), [1, 2, 3]))));
  let made = 0; for (let d = 0; d <= 3; d++) for (let k = 0; k <= d; k++) made += 3 ** k; assert.equal(answer("does iterative deepening make"), String(made));
});
test("mock exams: the answers on logic, probability and learning come from the methods", () => {
  const e = L.parse("(A ∧ B) → C"); assert.equal(answer("(A ∧ B) → C false"), String([...Array(8).keys()].filter((k) => !L.value(e, { A: k & 1, B: k & 2, C: k & 4 })).length));
  const c = L.clauses(L.parse("¬(A ∧ B) → C")).map((x) => L.showClause(x)).join(" ; "); assert.equal(answer("The clauses of ¬(A ∧ B) → C"), c);
  assert.equal(answer("How likely is a person with a positive test ill"), P.bayes(0.1, 0.8, 0.2).post.toFixed(2));
  assert.equal(answer("The share of A in the long run"), P.stationary([[0.8, 0.2], [0.6, 0.4]])[0].toFixed(2));
  const rows = [..."++++−−−−"].map((y, i) => ({ side: i < 5 ? "l" : "r", y })); assert.equal(answer("The information gain?"), M.gain(rows, "side", "y").gain.toFixed(3));
  assert.equal(answer("The new weights"), `(${M.perceptron([[1, 1, 1]], { w: [0, 1, -2] }).steps[0].next.join("; ")})`.replace("-", "−"));
  assert.equal(answer("The centres after one round"), M.kmeans([[2, 0], [3, 0], [9, 0], [10, 0]], [[2, 0], [3, 0]])[1].centres.map(([x]) => String(Math.round(x * 100) / 100)).join(" and "));
});
openTests({ EXAMS, NAV });
