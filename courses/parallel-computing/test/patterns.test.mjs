// The models behind the figures of the GPU algorithm pages, and the pages' use of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { scanSteps, exclusive, compact, radixPass, sparseFormats, breakEven } from "../../../site/parallel-computing/js/pattern-model.js";
import { NAV } from "../../../site/parallel-computing/js/nav.js";

const site = join(import.meta.dirname, "../../../site/parallel-computing");

test("block scan: the last step is the inclusive prefix sum, in log2 n steps", () => {
  const v = [3, 1, 4, 1, 5, 9, 2, 6], steps = scanSteps(v);
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.at(-1).after, [3, 4, 8, 9, 14, 23, 25, 31]);
  assert.deepEqual(exclusive(steps.at(-1).after), [0, 3, 4, 8, 9, 14, 23, 25]);
});

test("compaction keeps the order and counts the survivors", () => {
  const r = compact([5, -2, 7, 0, 9], (v) => v > 0);
  assert.deepEqual([r.flags, r.pos, r.out, r.count], [[1, 0, 1, 0, 1], [0, 1, 1, 2, 2], [5, 7, 9], 3]);
});

test("radix passes over all bits sort, and every pass is stable", () => {
  let keys = [6, 3, 5, 0, 7, 2, 1, 4];
  assert.deepEqual(radixPass(keys, 0).out, [6, 0, 2, 4, 3, 5, 7, 1]);
  for (let bit = 0; bit < 3; bit++) keys = radixPass(keys, bit).out;
  assert.deepEqual(keys, [0, 1, 2, 3, 4, 5, 6, 7]);
});

test("sparse formats: the matrix of the exercise on the page", () => {
  const f = sparseFormats([[0, 3, 0, 0, 1], [0, 0, 0, 0, 0], [2, 0, 0, 7, 4], [0, 0, 5, 0, 0]]);
  assert.deepEqual(f.rowPtr, [0, 2, 2, 5, 6]);
  assert.deepEqual(f.col, [1, 4, 0, 3, 4, 2]);
  assert.deepEqual(f.ellVal, [3, null, 2, 5, 1, null, 7, null, null, null, 4, null]);
  assert.deepEqual([f.nnz, f.slots, f.use], [6, 12, 0.5]);
});

test("break-even: the example of the page needs more than 64 operations per element", () => {
  const at = (ops) => breakEven({ n: 1e8, ops, link: 25, memory: 1e9, gpu: 1e9, cpu: 200 });
  assert.ok(Math.abs(at(1).copy - 32) < 1e-9);
  assert.ok(at(63).speedup < 1 && at(65).speedup > 1);
});

test("every figure name on a page exists, and both languages use the same ones", () => {
  const known = readFileSync(join(site, "js/pattern-widgets.js"), "utf8").match(/const PATTERNS = \{([^}]*)\}/)[1].split(",").map((s) => s.split(":")[0].trim());
  const used = (dir, f) => [...readFileSync(join(dir, f), "utf8").matchAll(/data-pattern="([^"]*)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const f of readdirSync(site).filter((f) => f.endsWith(".html"))) {
    const tr = used(site, f);
    assert.deepEqual(tr, used(join(site, "en"), f), f);
    for (const name of tr) { assert.ok(known.includes(name), `${f}: ${name}`); seen.add(name); }
  }
  assert.deepEqual([...seen].sort(), [...known].sort());
});

test("every topic page has at least two written questions with a solution, in both languages", () => {
  const topics = NAV.filter((p) => p.lecture).flatMap((p) => p.items).filter((i) => !/-review$/.test(i.id));
  assert.ok(topics.length >= 30);
  for (const { id } of topics) {
    const count = ["", "en"].map((d) => {
      const html = readFileSync(join(site, d, `${id}.html`), "utf8");
      return (html.match(/<div class="hint"/g) ?? []).length; // a question followed by its hidden solution
    });
    assert.equal(count[0], count[1], id);
    assert.ok(count[0] >= 2, `${id}: ${count[0]}`);
  }
});
