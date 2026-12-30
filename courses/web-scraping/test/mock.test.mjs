import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/web-scraping/js/mock-data.js";
import { outcome } from "../../../site/shared/java/questions.js";
import { parseHtml, select } from "../../../site/shared/java/html.js";
import { NAV } from "../../../site/web-scraping/js/nav.js";
import "../../../site/web-scraping/js/lib/network.js";
import { openTests } from "../../../test/mocks.mjs";

const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p])), all = Object.values(EXAMS).flatMap((e) => e.questions);
for (const [name, exam] of Object.entries(EXAMS)) {
  test(`mock ${name}: every question has one answer, both languages and a page of that exam`, () => {
    assert.equal(exam.questions.length, 20);
    for (const q of exam.questions) {
      assert.ok(q.q && q.q_en && q.why && q.why_en, q.q);
      assert.equal(PAGES.get(q.page)?.exam, name, q.q);
      assert.equal(q.options.length, 4, q.q);
      for (const k of [0, 1]) assert.equal(new Set(q.options.map((o) => o[k])).size, 4, q.q);
      assert.ok(q.options[q.answer], q.q);
    }
  });
  test(`mock ${name}: the right answers are spread over the letters`, () => {
    for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= 3 && c <= 7, `${k}: ${c}`); }
  });
}
test("programs and selectors of the exams give the answer marked as right", () => {
  assert.ok(all.filter((q) => q.runs).length >= 5);
  for (const q of all) if (q.runs) assert.ok(q.options[q.answer].includes(outcome(q.code)), `${q.code}\n${outcome(q.code)} ≠ ${q.options[q.answer]}`);
  for (const q of all) if (q.selector) assert.equal(q.options[q.answer][0], String(select(parseHtml(q.code), q.selector).length), q.q);
});
openTests({ EXAMS, NAV });
