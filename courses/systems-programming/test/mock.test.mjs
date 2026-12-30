import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/systems-programming/js/mock-data.js";
import { output } from "../../../site/systems-programming/js/drill-data.js";
import { NAV } from "../../../site/systems-programming/js/nav.js";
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
test("programs and scripts of the exams print the answer marked as right", () => {
  for (const q of Object.values(EXAMS).flatMap((e) => e.questions)) if (q.runs) { const x = output(q.code).trim().replace(/\s*\n\s*/g, " / "); assert.ok(q.options[q.answer].includes(x), `${q.code}\n${x} ≠ ${q.options[q.answer]}`); }
});
openTests({ EXAMS, NAV });
