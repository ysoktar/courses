import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/operations-research-2/js/mock-data.js";
import { NAV } from "../../../site/operations-research-2/js/nav.js";
import { length, nearest, pack, schedule } from "../../../site/operations-research-2/js/lib/heuristics.js";
import { hungarian } from "../../../site/operations-research-2/js/lib/transport.js";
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
    for (const p of NAV.flatMap((x) => x.items).filter((x) => x.exam === name)) assert.ok(exam.questions.some((q) => q.page === p.id), `no question on ${p.id}`);
  });
  test(`mock ${name}: the right answers are spread over the letters`, () => {
    for (let k = 0; k < 4; k++) { const c = exam.questions.filter((q) => q.answer === k).length; assert.ok(c >= 3 && c <= 7, `${k}: ${c}`); }
  });
}
test("mock: the tables behind the questions give the marked answers", () => {
  const all = Object.values(EXAMS).flatMap((e) => e.questions), pick = (part) => { const q = all.filter((x) => x.q_en.includes(part)); assert.equal(q.length, 1, part); return q[0]; };
  const right = (q) => q.options[q.answer][1], table = (q) => (q.code.en ?? q.code).split("\n").slice(1).map((l) => l.trim().split(/\s+/).slice(1).map((x) => (x === "–" ? 0 : +x)));
  let q = pick("Capacity 7"); const [v, w] = (q.code.en.split("\n").slice(1)).map((l) => l.trim().split(/\s+/).slice(1).map(Number));
  assert.equal(right(q), String(pack(v.map((x, i) => ({ v: x, w: w[i] })), 7).value));
  q = pick("nearest neighbour tour"); const D = table(q); assert.equal(right(q), String(length(D, nearest(D, 0).tour)));
  q = pick("The smallest total?"); assert.equal(right(q), String(hungarian(table(q)).value));
  q = pick("in the order 2-1-3"); assert.equal(right(q), String(schedule([{ p: 4, d: 5 }, { p: 3, d: 9 }, { p: 6, d: 10 }], [1, 0, 2]).tardiness));
  q = pick("Vogel"); const c = table(q), gap = (l) => { const s = [...l].sort((a, b) => a - b); return s[1] - s[0]; };
  const names = ["S1", "S2", "D1", "D2", "D3"], g = [...c.map(gap), ...c[0].map((_, j) => gap(c.map((r) => r[j])))]; assert.equal(right(q), names[g.indexOf(Math.max(...g))]);
});
openTests({ EXAMS, NAV });
