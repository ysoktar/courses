// The question types of a course, many times each: one right answer, options that differ, a solution that ends in the answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { accepts, randomFrom } from "../site/shared/js/practice.js";
import { parseNum } from "../site/shared/js/ui.js";

/** The numbers written in a line, 0,25, 12.345,67 and 1,2 × 10⁵ included. */
const numbers = (line) => [...line.replace(/\\\(.*?\\\)/g, (f) => f.replace(/(\d)\.(?=\d)/g, "$1,")).replace(/−%(?=\d)/g, "%−").replace(/(?<=\d)\.(?=\d{3}(?!\d))/g, "").matchAll(/[−-]?\d+(?:,\d+)?(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g)].map(([s]) => parseNum(s));

/** look(question, name, k): called with every question drawn */
export function questionTests({ course, DRILLS, TOOLS, NAV, look, draws = 120 }) {
  const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

  test("practice questions: every topic has some", () => {
    const pages = new Set(DRILLS.map((d) => d.page));
    assert.deepEqual(NAV.flatMap((p) => p.items.filter((it) => it.num && !pages.has(it.id)).map((it) => it.id)), []);
  });
  for (const [i, d] of DRILLS.entries()) test(`practice: ${d.page}, ${d.name}`, () => {
    const r = randomFrom(lcg(1 + i * 97)), seen = new Set(), shown = new Set(), places = new Set();
    for (let k = 0; k < draws; k++) {
      const q = d.make(r), key = q.q + (q.code ?? ""); if (!shown.has(key)) look?.(q, `${d.page} ${d.name} ${k}`, k); shown.add(key); seen.add(key + (q.options ?? ""));
      assert.ok(q.steps.length > 0 && q.steps.every(Boolean));
      assert.doesNotMatch([q.q, ...q.steps, ...(q.options ?? [])].join().replace(/null (\d|false)|[(,] ?null|null dışında|null|new Object|undefined (?:reference|behaviour)/g, ""), /NaN|undefined|Infinity|\[object/, q.q);
      if (q.options) {
        places.add(q.answer);
        assert.ok(q.options[q.answer] && [2, 4].includes(q.options.length), `${q.q}\n${q.code}\n${q.options.join(" | ")}`);
        assert.equal(new Set(q.options).size, q.options.length, q.options.join(" | "));
        if (q.options.length > 2) assert.ok(q.steps.at(-1).includes(q.options[q.answer]));
      } else if (q.judge) {
        assert.equal(q.judge(q.answer).ok, true, q.q); assert.equal(q.judge("98765.4321").ok, false, q.q); assert.equal(q.judge("2*(").ok ?? null, null, q.q);
      } else {
        assert.ok(Number.isFinite(q.answer) && accepts(q, q.answer) && !accepts(q, q.answer + Math.max(1, Math.abs(q.answer) * (q.tol || 0) * 5)), `${q.q}\n${q.code}`);
        assert.ok(q.steps.at(-1).includes(String(q.answer)) || numbers(q.steps.at(-1)).some((x) => accepts(q, x)), `${q.q} → ${q.answer}: ${q.steps.join(" | ")}`);
      }
    }
    assert.ok(seen.size > 5, `${seen.size} different questions`);
    if (places.size) assert.ok(places.size >= 2);
  });
  test("every tool named on a page exists, and every tool is used", () => {
    const dir = new URL(`../site/${course}/`, import.meta.url), used = new Set();
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) for (const [, w] of readFileSync(new URL(f, dir), "utf8").matchAll(/data-widget="([^"]+)"/g)) { assert.ok(TOOLS[w], `${f}: ${w}`); used.add(w); }
    assert.deepEqual(Object.keys(TOOLS).filter((w) => !used.has(w)), []);
    assert.ok(existsSync(new URL("img/apple-touch-icon.png", dir)));
  });
}
