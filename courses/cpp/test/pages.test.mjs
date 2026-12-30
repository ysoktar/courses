// Every program of the pages again with the g++ of this machine: what a page shows before the reader presses Run has to be true.
// The recorded texts are those of g++ 13; with another version only the outputs and "compiles or not" are compared.
//   PAGE=pointers node --test courses/cpp/test/pages.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { STEPS, each, keyOf, pagesOf, programs, record, stepsOf } from "../scripts/record.mjs";

const version = (cmd) => { try { return Number(/\) (\d+)\./.exec(execFileSync(cmd, ["--version"], { encoding: "utf8" }))?.[1] ?? NaN); } catch { return 0; } };
const gcc = version("g++"), gdb = version("gdb"), same = gcc === 13, un = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const pages = pagesOf().filter((p) => !process.env.PAGE || p.replace(/\.en$/, "") === process.env.PAGE), all = pages.flatMap(programs), skip = gcc < 13 ? "needs g++ 13 or newer" : false;
// The two languages mostly show the same program; it runs once.
const first = new Map(); for (const p of all) { const k = [p.kind, p.attrs.replace(/ data-(title|hint)="[^"]*"/g, ""), ...["src", "start", "tests", "solution"].map((x) => keyOf(p.pre[x] ?? ""))].join(); if (!first.has(k)) first.set(k, p); }
const list = [...first.values()];

test("every program does what its page says", { skip }, async () => {
  const wrong = [];
  await each(list, async (p) => {
    const { wrong: w, add, results, skipped } = await record(p, { trace: false }); wrong.push(...w); if (skipped || "any" in p.d) return;
    if (p.kind === "vary") { const said = JSON.parse(p.body.match(/<script type="application\/json">([\s\S]*?)<\/script>/)[1]); said.forEach((s, i) => { const chance = s.text?.includes("-Wuninitialized"); if (chance ? s.ok !== results[i].ok : same ? JSON.stringify(s) !== JSON.stringify(results[i]) : s.ok !== results[i].ok || s.out !== results[i].out) wrong.push(`${p.page}, choice ${i}: ${JSON.stringify(s)} ≠ ${JSON.stringify(results[i])}`); }); return; }
    const now = Object.fromEntries([...add.matchAll(/<pre class="(\w+)"[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => [m[1], un(m[2])]));
    for (const k of p.kind === "exercise" ? ["expected"] : same ? ["out", "said", "err"] : ["out"]) if ((p.pre[k] ?? "").trim() !== (now[k] ?? "").trim()) wrong.push(`${p.page}, ${p.d.title ?? p.d.name}: ${k}\n${p.pre[k]}\n≠\n${now[k]}`);
  });
  assert.deepEqual(wrong, []);
});
test("the steps in memory are those of the debugger", { skip: skip || (!same || !gdb ? "needs g++ 13 and gdb" : false) }, async () => {
  const wrong = [];
  await each(list.filter((p) => "steps" in p.d), async (p) => { if (JSON.stringify(await stepsOf(p)) !== JSON.stringify(JSON.parse(fs.readFileSync(path.join(STEPS, `${keyOf(p.pre.src)}.json`), "utf8")))) wrong.push(`${p.page}: ${p.d.title}`); });
  assert.deepEqual(wrong, []);
});
test("every recording belongs to a program and every program with steps has one", { skip: process.env.PAGE ? "one page only" : false }, () => {
  const used = new Set(all.filter((p) => "steps" in p.d).map((p) => keyOf(p.pre.src)));
  assert.deepEqual(fs.readdirSync(STEPS).map((f) => f.slice(0, -5)).sort(), [...used].sort());
});
