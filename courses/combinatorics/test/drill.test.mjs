// Every question type, many times: one right answer, options that differ, and a solution that ends in the answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { DRILLS } from "../../../site/combinatorics/js/drill-data.js";
import { TOOLS } from "../../../site/combinatorics/js/widgets.js";
import { NAV } from "../../../site/combinatorics/js/nav.js";
import { accepts, randomFrom } from "../../../site/shared/js/practice.js";
import { parseNum } from "../../../site/shared/js/ui.js";

const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

test("practice questions: every topic has some", () => {
  const pages = new Set(DRILLS.map((d) => d.page));
  assert.deepEqual(NAV.flatMap((p) => p.items.filter((it) => it.num && !pages.has(it.id)).map((it) => it.id)), []);
});
for (const [i, d] of DRILLS.entries()) test(`practice: ${d.name}`, () => {
  const r = randomFrom(lcg(1 + i * 97)), seen = new Set(), places = new Set();
  for (let k = 0; k < 300; k++) {
    const q = d.make(r);
    seen.add(q.q + (q.options ?? ""));
    assert.ok(q.steps.length > 0 && q.steps.every(Boolean));
    assert.doesNotMatch([q.q, ...q.steps, ...(q.options ?? [])].join(), /NaN|undefined|null|Infinity|object/, q.q);
    if (q.options) {
      places.add(q.answer);
      assert.ok(!q.options.some((o) => /\(¬\w\)/.test(o)), q.options.join(" | ")); // brackets nobody writes would give a wrong option away
      assert.ok(q.options[q.answer] && q.options.length >= 2, q.q);
      assert.equal(new Set(q.options).size, q.options.length, q.options.join(" | "));
      if (q.options.length > 2) assert.ok(q.options.length === 4 && q.steps.at(-1).includes(q.options[q.answer]), `${q.q}: ${q.options.join(" | ")}`);
    } else {
      assert.ok(Number.isFinite(q.answer) && accepts(q, q.answer) && !accepts(q, q.answer + Math.abs(q.answer) * 0.2 + 0.5), q.q);
      const shown = q.steps.join(" ").match(/[−-]?\d+(?:,\d+)?(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g).map((s) => parseNum(s.replace(/ /g, "")));
      assert.ok(shown.some((x) => accepts(q, x)), `${q.q} → ${q.answer}: ${q.steps.join(" | ")}`);
    }
  }
  assert.ok(seen.size > 5, `${seen.size} different questions`);
  if (places.size) assert.ok(places.size >= 2);
});
test("every tool named on a page exists, and every tool is used", () => {
  const dir = new URL("../../../site/combinatorics/", import.meta.url), used = new Set();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) for (const [, w] of readFileSync(new URL(f, dir), "utf8").matchAll(/data-widget="([^"]+)"/g)) { assert.ok(TOOLS[w], `${f}: ${w}`); used.add(w); }
  assert.deepEqual(Object.keys(TOOLS).filter((w) => !used.has(w)), []);
  assert.ok(existsSync(new URL("img/apple-touch-icon.png", dir)));
});
