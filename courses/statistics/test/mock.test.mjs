import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/statistics/js/mock-data.js";
import { NAV } from "../../../site/statistics/js/nav.js";
import * as D from "../../../site/shared/js/stats/dist.js";
import { Phi } from "../../../site/shared/js/stats/num.js";
import * as S from "../../../site/statistics/js/lib/describe.js";
import * as I from "../../../site/statistics/js/lib/infer.js";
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
  const right = (part) => { const q = all.filter((x) => x.q_en.includes(part)); assert.equal(q.length, 1, part); return Number(/-?\d+(\.\d+)?/.exec(q[0].options[q[0].answer][1].replace(/^80 ± |^t = |^χ² = /, "").replaceAll("−", "-"))[0]); };
  const near = (part, x, e = 0.0051) => assert.ok(Math.abs(right(part) - x) <= e, `${part}: ${right(part)}, computed ${x}`);
  const rows = [[0, 10, 4], [10, 20, 10], [20, 30, 6]].map(([a, b, f]) => ({ a, b, f })), z = (a) => D.quantile(D.normal(0, 1), 1 - a);
  near("first bar", 1.8 / 0.9); near("0–10: 4", S.grouped.median(rows).value); near("group of 30", 74); near("Σx = 20", (96 - 80) / 4); near("Fahrenheit", 9);
  near("X ~ N(50", 1 - Phi(2), 6e-4); near("independent and uniform", 1 / 8, 6e-4); near("geometric model", 4 / 12); near("(0; θ) model", 7); near("f(x) = 2x", 9); near("(X₁ + 3X₂)", 10 / 16, 1e-9); near("λ = 4", 0.2);
  near("x̄ = 80", (z(0.025) * 15) / 10); near("Margin at most", I.sizeProp(0.05)); near("n₁ = 5", 8);
  near("n = 10, s² = 5", I.interval("variance", { s: Math.sqrt(5), n: 10 }).lo, 0.06);
  near("μ = 60", I.test("meanT", { xbar: 57, s: 6, n: 16 }, { null0: 60 }).stat); near("220 heads", I.test("prop", { x: 220, n: 400 }, { null0: 0.5 }).stat); near("60/150", 0.36);
  near("9 pairs", I.test("paired", { dbar: 2, sd: 3, n: 9 }).stat); near("n = 21", I.test("variance", { s: Math.sqrt(12), n: 21 }, { null0: 8 }).stat);
  near("x̄ = 4", 31); near("SST = 80", -Math.sqrt(0.75)); near("ln y = 2", Math.exp(2));
});
openTests({ EXAMS, NAV });
