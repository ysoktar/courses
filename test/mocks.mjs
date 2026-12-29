// The mock exams of a lecture course: multiple-choice questions (exam.questions) and open ones (exam.open) with a solution in steps.
import { test } from "node:test";
import assert from "node:assert/strict";

/** o: { EXAMS, NAV, closed: number of multiple-choice questions, open: smallest number of open ones, pageOf?: (page, exam) => may the exam ask it? } */
export function mockTests({ EXAMS, NAV, closed, open, pageOf }) {
  const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p])), belongs = pageOf ?? ((p, name) => p.exam === name);
  for (const [name, exam] of Object.entries(EXAMS)) {
    test(`mock ${name}: every question has one answer, both languages and a page of that exam`, () => {
      if (closed) assert.equal(exam.questions.length, closed);
      for (const q of exam.questions) {
        assert.ok(q.q && q.q_en && q.why && q.why_en, q.q); assert.ok(belongs(PAGES.get(q.page), name), `${q.page}: ${q.q}`);
        assert.equal(q.options.length, 4, q.q); assert.ok(q.options[q.answer], q.q);
        for (const k of [0, 1]) assert.equal(new Set(q.options.map((o) => o[k])).size, 4, q.q);
      }
    });
    test(`mock ${name}: the right answers are spread over the letters`, () => {
      const n = exam.questions.length; for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= Math.floor(n * 0.15) && c <= Math.ceil(n * 0.35), `${k}: ${c}`); }
    });
  }
  openTests({ EXAMS, NAV, open, pageOf: belongs });
}

/** The open questions alone. By default a final may ask about every topic. */
export function openTests({ EXAMS, NAV, open = 4, pageOf = (p, name) => Boolean(p) && (name === "final" || p.exam === undefined || p.exam === name) }) {
  const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p]));
  for (const [name, exam] of Object.entries(EXAMS)) {
    test(`mock ${name}: the open questions have a solution in steps, in both languages`, () => {
      assert.ok((exam.open ?? []).length >= open, `${exam.open?.length ?? 0} open questions`);
      for (const q of exam.open ?? []) {
        assert.ok(q.q && q.q_en && q.q !== q.q_en, q.q); assert.ok(pageOf(PAGES.get(q.page), name), `${q.page}: ${q.q}`);
        assert.ok(q.steps.length >= 2 && q.steps.every((s) => s.length === 2 && s[0] && s[1]), q.q);
        assert.doesNotMatch(q.q_en + q.steps.map((s) => s[1]).join(), /[ğışĞİŞ]/, q.q_en);
      }
    });
  }
}
