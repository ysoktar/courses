// The pages: open questions at the end of every topic, both languages alike, and the numbers that the worked examples state.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { NAV } from "../../../site/machine-learning/js/nav.js";
import * as M from "../../../site/machine-learning/js/lib/ml.js";
import * as S from "../../../site/machine-learning/js/lib/steps.js";

const dir = new URL("../../../site/machine-learning/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), count = (s, re) => (s.match(re) ?? []).length;
const topics = NAV.flatMap((p) => p.items).filter((it) => it.num);
test("every topic ends with at least two questions to answer in writing, each with a solution", () => {
  assert.equal(topics.length, 49);
  for (const { id } of topics) for (const f of [`${id}.html`, `${id}.en.html`]) { const html = read(f), asks = html.split('<div class="problem ask">').slice(1); assert.ok(asks.length >= 2, f); for (const a of asks) assert.ok(/<p class="kind">/.test(a) && /<details/.test(a), f); }
});
test("both languages have the same headings, tools, questions and formulas", () => {
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".en.html"))) { const en = read(f), tr = read(f.replace(".en", "")); for (const re of [/<h[23]/g, /data-widget=/g, /class="problem/g, /<details/g, /class="quiz/g, /<svg/g]) assert.equal(count(en, re), count(tr, re), `${f} ${re}`); }
});
test("every Python program has a title and its recorded output, and is the same program in both languages", () => {
  const blocks = (f) => [...read(f).matchAll(/<div data-widget="python"([^>]*)><pre>([\s\S]*?)<\/pre><pre class="out">([\s\S]*?)<\/pre>/g)], bare = (s) => s.replace(/ *#.*/g, "").replace(/\n+/g, "\n").trim();
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".en.html"))) {
    const en = blocks(f), tr = blocks(f.replace(".en", "")); assert.equal(en.length, count(read(f), /data-widget="python"/g), f);
    en.forEach((b, i) => { n++; assert.match(b[1], /data-title="[^"]+"/, f); assert.ok(b[3].trim() && !/Traceback/.test(b[3]), f); assert.equal(bare(b[2]), bare(tr[i][2]), f); assert.equal(b[3], tr[i][3], f); });
  }
  assert.ok(n >= 34, String(n));
});
test("no unprocessed marks are left on a page", () => { for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) assert.doesNotMatch(read(f), /\{\{|\[\[[^\]]*\|/, f); });
/** The values must stand in the text of the page, with the decimal mark of the language. */
const printed = (page, ...values) => { for (const f of [`${page}.html`, `${page}.en.html`]) { const text = read(f).replace(/<[^>]*>/g, " "); for (const v of values) assert.ok(text.includes(String(v)) || text.includes(String(v).replace(".", ",")) || text.includes(String(v).replace(".", "{,}")), `${f}: ${v}`); } };
const at = (x, d = 3) => x.toFixed(d).replace(/0+$/, "").replace(/\.$/, "");
test("the questions at the end of the topics: the numbers come out again", () => {
  printed("confusion-matrix", at(36 / 132), at(72 / 172)); printed("knn", at((200 + 130 + 80) / 1.75, 1));
  printed("entropy", at(1 - (8 / 12) * M.entropy([1, 3])), at(M.entropy([1, 5]), 2)); printed("bagging", at(1 - M.majorityError(5, 0.7))); printed("boosting", at(Math.log(3) / 2)); printed("logistic-regression", at(M.sigmoid(2)));
  printed("mlp", 21 * 32 + 33 * 16 + 17 * 5); printed("video", 82 * 64, 28 * 64); printed("rl-basics", at(Math.cbrt(0.4)));
  printed("k-means", at(S.kmeans([[1], [3], [4], [9], [11], [14]], [[3], [4]]).at(-1).sse, 2)); printed("choosing-k", 0.6, 0.25); printed("rbf", at(4 * Math.exp(-2)));
});
