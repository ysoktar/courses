import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/differential-equations/js/mock-data.js";
import { NAV } from "../../../site/differential-equations/js/nav.js";
import { openTests } from "../../../test/mocks.mjs";

const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p]));
for (const [name, exam] of Object.entries(EXAMS)) {
  test(`mock ${name}: every question has one answer, both languages and a topic of that exam`, () => {
    assert.equal(exam.questions.length, 20);
    for (const q of exam.questions) {
      assert.ok(q.q && q.q_en && q.why && q.why_en, q.q);
      const of = PAGES.get(q.page)?.exam; assert.ok(of && (name === "final" || of === name), q.q);
      assert.equal(q.options.length, 4, q.q);
      for (const k of [0, 1]) assert.equal(new Set(q.options.map((o) => o[k])).size, 4, q.q);
      assert.ok(q.options[q.answer], q.q);
    }
  });
  test(`mock ${name}: the right answers are spread over the letters`, () => {
    for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= 3 && c <= 7, `${k}: ${c}`); }
  });
}
test("the final leans on the topics after the midterm", () => {
  assert.ok(EXAMS.final.questions.filter((q) => PAGES.get(q.page).exam === "final").length >= 15);
});
openTests({ EXAMS, NAV });
