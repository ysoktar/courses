import test from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/algorithms/js/mock-data.js";
import { NAV } from "../../../site/algorithms/js/nav.js";
import { ALGORITHMS } from "../../../site/algorithms/js/lib/all.js";
import { GRAPHS, Graph } from "../../../site/algorithms/js/lib/graph.js";
import { play } from "../../../site/algorithms/js/lib/play.js";
import { startValues } from "../../../site/algorithms/js/lib/inputs.js";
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
test("the algorithms of the course find the answers marked as right", () => {
  const all = Object.values(EXAMS).flatMap((e) => e.questions), right = (part) => { const q = all.filter((x) => x.q.includes(part)); assert.equal(q.length, 1, part); return q[0].options[q[0].answer][1]; };
  const run = (name, input) => play(ALGORITHMS[name], { ...startValues(ALGORITHMS[name]), ...input }).result;
  const spans = (s) => s.split(", ").map((x) => x.split("–").map(Number)), at = Object.fromEntries([..."ABCDE"].map((v, i) => [v, [i, 0]])), graph = (edges, more) => new Graph({ at, edges, ...more });
  assert.equal(right("Partition uygulanıyor"), run("partition", { A: [3, 8, 5, 1, 9, 4] })[1].join(" "));
  assert.equal(right("Aralıklar 1–4"), String(run("schedule", { R: spans("1–4, 3–5, 0–6, 5–7, 6–9, 8–10") }).length));
  assert.equal(right("Dersler 0–3"), String(run("rooms", { R: spans("0–3, 1–5, 2–4, 3–6, 4–7, 5–8") })));
  assert.equal(right("İşler (süre:son tarih)"), String(run("lateness", { J: [[4, 5], [2, 3], [3, 10]] })));
  const f = { a: 10, b: 15, c: 5, d: 20 }, codes = run("huffman", { F: Object.entries(f) });
  assert.equal(right("Sıklıkları 10"), String(Object.entries(codes).reduce((s, [k, c]) => s + f[k] * c.length, 0)));
  assert.equal(right("tutar 8"), `${run("coins", { d: [1, 4, 6], n: 8 })} and 3`);
  assert.equal(right("ABCB ile"), String(run("lcs", { X: "ABCB", Y: "BDCB" })));
  assert.equal(right("A: 2×10"), String(run("chain", { p: [2, 10, 5, 20] })));
  assert.equal(right("kapasite 7"), String(run("knapsack", { I: [[1, 1], [3, 4], [4, 5], [5, 7]], W: 7 })));
  assert.equal(right("Kaç güçlü bağlı"), String(run("strong", { G: graph("AB BC CA CD DE ED", { directed: true }) }).length));
  assert.equal(right("Kenarlar AB 1"), String(run("kruskal", { G: graph("AB1 BC4 AC3 CD2 BD5", { weighted: true, at: GRAPHS.small.at }) }).sum));
  assert.equal(right("kesinleştirir"), Object.entries(run("dijkstra", { G: graph("AB5 AC2 CB1 BD2 CD6", { weighted: true, directed: true, at: GRAPHS.small.at }), s: "A" })).sort((x, y) => x[1] - y[1]).map((x) => x[0]).join(", "));
});
openTests({ EXAMS, NAV });
