// The question types of a course with Java, many times each: one right answer, options that differ, a solution that ends in the
// answer; and a sample of the programs is compared with the real Java, where it is installed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { compile, run } from "../../site/shared/java/index.js";
import { accepts, randomFrom } from "../../site/shared/js/practice.js";
import { HAS_JAVA, heads, real } from "./javac.mjs";

/** chance: question types ("page name") whose output depends on the order of threads or on random numbers */
export function drillTests({ course, DRILLS, TOOLS, NAV, chance }) {
  const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647, sample = [];

  test("practice questions: every topic has some", () => {
    const pages = new Set(DRILLS.map((d) => d.page));
    assert.deepEqual(NAV.flatMap((p) => p.items.filter((it) => it.num && !pages.has(it.id)).map((it) => it.id)), []);
  });
  for (const [i, d] of DRILLS.entries()) test(`practice: ${d.name}`, () => {
    const r = randomFrom(lcg(1 + i * 97)), seen = new Set(), places = new Set();
    for (let k = 0; k < 120; k++) {
      const q = d.make(r);
      if (/public class Main/.test(q.code ?? "") && !q.code.includes("???") && !seen.has(q.q + q.code) && k < 40) sample.push([`${d.page} ${d.name} ${k}`, q.code]);
      seen.add(q.q + (q.code ?? "") + (q.options ?? ""));
      assert.ok(q.steps.length > 0 && q.steps.every(Boolean));
      assert.doesNotMatch([q.q, ...q.steps, ...(q.options ?? [])].join().replace(/null (\d|false)|[(,] ?null|null dışında|null|new Object/g, ""), /NaN|undefined|Infinity|\[object/, q.q);
      if (q.options) {
        places.add(q.answer);
        assert.ok(q.options[q.answer] && [2, 4].includes(q.options.length), `${q.q}\n${q.code}\n${q.options.join(" | ")}`);
        assert.equal(new Set(q.options).size, q.options.length, q.options.join(" | "));
        if (q.options.length > 2) assert.ok(q.steps.at(-1).includes(q.options[q.answer]));
      } else {
        assert.ok(Number.isFinite(q.answer) && accepts(q, q.answer) && !accepts(q, q.answer + 1), `${q.q}\n${q.code}`);
        assert.ok(q.steps.at(-1).includes(String(q.answer)), `${q.q} → ${q.answer}: ${q.steps.join(" | ")}`);
      }
    }
    assert.ok(seen.size > 5, `${seen.size} different questions`);
    if (places.size) assert.ok(places.size >= 2);
  });
  test("the programs of the questions behave as in Java", { skip: !HAS_JAVA }, () => {
    const gui = (s) => /^import javax\.swing/m.test(s), all = real(sample, { run: false });
    for (const [name, src] of sample) assert.equal(compile(src).errors.length > 0, all.get(name).errors.length > 0, `${name}\n${src}\n${JSON.stringify([compile(src).errors, all.get(name).errors])}`);
    // running each takes a process of its own: every tenth, and nothing whose output depends on the order of threads
    const some = sample.filter(([n, s], i) => i % 10 === 0 && !gui(s) && !chance?.test(n)), theirs = real(some);
    for (const [name, src] of some) { const { errors, program } = compile(src), j = theirs.get(name); if (errors.length) continue; const m = run(program); assert.equal(m.stdout, j.stdout, `${name}\n${src}\n${j.stderr}`); assert.equal(heads(m.stderr), heads(j.stderr), name); }
  });
  test("every tool named on a page exists, and every tool is used", () => {
    const dir = new URL(`../../site/${course}/`, import.meta.url), used = new Set();
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) for (const [, w] of readFileSync(new URL(f, dir), "utf8").matchAll(/data-widget="([^"]+)"/g)) { assert.ok(TOOLS[w], `${f}: ${w}`); used.add(w); }
    assert.deepEqual(Object.keys(TOOLS).filter((w) => !used.has(w)), []);
    assert.ok(existsSync(new URL("img/apple-touch-icon.png", dir)));
  });
}
