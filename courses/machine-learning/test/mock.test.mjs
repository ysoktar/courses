import { test } from "node:test";
import assert from "node:assert/strict";
import { mockTests } from "../../../test/mocks.mjs";
import { EXAMS } from "../../../site/machine-learning/js/mock-data.js";
import { NAV } from "../../../site/machine-learning/js/nav.js";
import * as M from "../../../site/machine-learning/js/lib/ml.js";
import * as S from "../../../site/machine-learning/js/lib/steps.js";

mockTests({ EXAMS, NAV, closed: 10, open: 8 });

/** The English solution of the open question on a page must hold these values. */
const says = (page, ...values) => { const all = Object.values(EXAMS).flatMap((e) => e.open).filter((q) => q.page === page), text = all.flatMap((q) => q.steps.map((s) => s[1])).join(" ").replace(/−/g, "-"); assert.ok(all.length, page); for (const v of values) assert.ok(text.includes(String(v)), `${page}: ${v} is not in: ${text}`); };
const r3 = (x) => Math.round(x * 1000) / 1000;
test("open questions: the numbers of the solutions come out again", () => {
  const roc = M.roc([1, 1, 0, 1, 0, 1, 0, 0].map(Boolean)); says("roc", roc.goodPairs, 16);
  const line = M.leastSquares1([1, 2, 3, 4], [3, 4, 8, 9]); says("linear-regression", r3(line.w1), r3(line.w0), r3(line.w0 + 5 * line.w1));
  const h = M.sigmoid(1), o = M.sigmoid(h), dO = (o - 1) * o * (1 - o), dH = dO * h * (1 - h); says("backpropagation", r3(h), r3(o), r3(1 - dO * h), r3(0.5 - 2 * dH));
  const x = [2, 0, 3, 5, 1, 4], f = [-1, 2, -1], run = (s, step) => { const out = []; for (let i = 0; i + 3 <= s.length; i += step) out.push(M.dot(s.slice(i, i + 3), f)); return out.join(", "); }; says("convolution", run(x, 1), run([0, ...x, 0], 2));
  says("q-learning", 0.5 * 4 + 0.5 * (2 + 0.5 * 8));
  const w = [-0.5, 1, 0.5]; for (const [a, y] of [[[1, 2, -1], -1], [[1, -1, 1], 1]]) { const z = M.dot(w, a), out = z > 0 ? 1 : -1; says("perceptron", r3(z)); a.forEach((v, i) => { w[i] += 0.5 * (y - out) * v; }); }
  assert.equal(S.holds(S.readFormula("(x1 | !x2) & !x3 & (x4 | x5)"), [1, 0, 0, 1, 0]), true);
});
