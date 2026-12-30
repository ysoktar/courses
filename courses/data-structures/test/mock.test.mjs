import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/data-structures/js/mock-data.js";
import { outcome } from "../../../site/shared/java/questions.js";
import { NAV } from "../../../site/data-structures/js/nav.js";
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
test("programs of the exams print the answer marked as right", () => {
  for (const q of Object.values(EXAMS).flatMap((e) => e.questions)) if (q.runs) assert.ok(q.options[q.answer].includes(outcome(q.code)), `${q.code}\n${outcome(q.code)} ≠ ${q.options[q.answer]}`);
});
openTests({ EXAMS, NAV });
