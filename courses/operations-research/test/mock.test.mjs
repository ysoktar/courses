import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/operations-research/js/mock-data.js";
import { NAV } from "../../../site/operations-research/js/nav.js";
import { corners } from "../../../site/shared/js/lp/region.js";
import { dual, lines, parse } from "../../../site/shared/js/lp/model.js";
import { sensitivity, solve } from "../../../site/shared/js/lp/simplex.js";
import { F } from "../../../site/shared/js/stats/num.js";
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
test("mock: the models behind the questions give the marked answers", () => {
  const all = Object.values(EXAMS).flatMap((e) => e.questions), pick = (part) => { const q = all.filter((x) => x.q_en.includes(part) || x.why_en.includes(part)); assert.equal(q.length, 1, part); return q[0]; };
  const right = (q) => q.options[q.answer][1], model = (q) => parse(q.code.replace(/ s\.t\./, ""));
  let q = pick("Corners (6; 0) 24"); assert.equal(right(q), String(solve(model(q)).z));
  q = pick("3 times the first"); assert.ok(solve(model(q)).many); assert.equal(String(solve(model(q)).z), "36");
  q = pick("(2; 0) is optimal"); assert.equal(String(solve(model(q)).z), "2");
  q = pick("The largest c₁"); assert.equal(right(q), String(sensitivity(model(q)).cost[0].hi)); assert.equal(solve(model(q)).x.join("; "), "3; 4");
  q = pick("The dual solution?"); assert.equal(right(q), `(${sensitivity(model(q)).y.join("; ")})`); assert.equal(solve(model(q)).x.join("; "), "2; 4");
  q = pick("belonging to x₂"); assert.equal(right(q), lines(dual(model(q))).rows[1]);
  q = pick("The next pivot?"); const m = parse("max 3x1 + 5x2; x1 + 2x2 <= 8; 3x1 + 2x2 <= 12"), s = solve(m).steps; assert.deepEqual([s[0].enter, s[0].leave], [1, 0]); assert.match(right(q), /x₂ enters, s₁/);
  assert.equal(right(pick("The new z?")), String(s[1].T.z0));
  assert.equal(right(pick("the column of s₁ is (2; −1)")), `${F(20).minus(3)} … ${F(20).plus(4)}`);
  assert.equal(corners(model(pick("(2; 0) is optimal"))).length, 1);
});
openTests({ EXAMS, NAV });
