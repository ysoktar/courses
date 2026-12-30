import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/probability/js/mock-data.js";
import { NAV } from "../../../site/probability/js/nav.js";
import * as D from "../../../site/shared/js/stats/dist.js";
import { choose, integral, Phi } from "../../../site/shared/js/stats/num.js";
import { openTests } from "../../../test/mocks.mjs";

const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p]));
for (const [name, exam] of Object.entries(EXAMS)) {
  test(`mock ${name}: every question has one answer, both languages and a page of that exam`, () => {
    for (const q of exam.questions) {
      assert.ok(q.q && q.q_en && q.why && q.why_en, q.q);
      assert.equal(PAGES.get(q.page)?.exam, name, q.q);
      assert.equal(q.options.length, 4, q.q);
      assert.ok(q.options[q.answer], q.q);
      for (const k of [0, 1]) assert.equal(new Set(q.options.map((o) => o[k])).size, 4, q.q);
    }
  });
  test(`mock ${name}: the right answers are spread over the letters`, () => {
    for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= 3 && c <= 7, `${k}: ${c}`); }
  });
}
test("mock: the answers marked as right agree with a computation", () => {
  const all = Object.values(EXAMS).flatMap((e) => e.questions);
  const right = (part) => { const q = all.filter((x) => x.q_en.includes(part)); assert.equal(q.length, 1, part); const s = q[0].options[q[0].answer][1].replace(/^\D+± /, "").replace("−", "-"), [a, b] = s.split("/"); return b ? a / b : parseFloat(s.replace(/^80 ± /, "")); };
  const near = (part, x, e = 0.0006) => assert.ok(Math.abs(right(part) - x) <= e, `${part}: ${right(part)}, computed ${x}`);
  near("A team of 4", D.hypergeometric(9, 5, 4).p(2)); near("On a jury", 0.64 + 0.32 * 0.5); near("2% of items", 0.018 / (0.018 + 0.049), 0.002);
  near("5 questions with four", 1 - D.binomial(5, 0.25).p(0)); near("larger of two dice", (16 - 9) / 36); near("in series with a part of 0.8", 0.99 * 0.8);
  near("X ~ N(100, 400)", 1 - Phi(1.5)); near("X ~ N(5, 9)", 5); near("The density of X + Y at 1.5", integral(() => 1, 0.5, 1)); near("100 independent parcels", 1 - Phi(1.5));
  near("f(x) = c·x²", 1 / integral((x) => x * x, 0, 2)); near("Var(X) = 4, Var(Y) = 9", 7); near("2, 3 and 7 were", 0.25); near("σ = 12 is known", (1.96 * 12) / 6, 0.005);
  assert.equal(right("In how many ways can 8 people"), choose(8, 3) * choose(5, 3));
});
openTests({ EXAMS, NAV });
