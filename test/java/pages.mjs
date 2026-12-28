// Every program on every page of a course: compiled and run here and, where Java 21 is installed, compared with the real one.
//   data-fails   the program is meant not to compile        data-any   its output depends on time or chance
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { compile, run } from "../../site/shared/java/index.js";
import { trace } from "../../site/shared/java/trace.js";
import { FRAME, results } from "../../site/shared/java/tools/exercise.js";
import { slots } from "../../site/shared/js/choices.js";
import { HAS_JAVA, heads, JARS, needsJars, real } from "./javac.mjs";

const text = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+$/, "");
const gui = (s) => /^import (javax\.swing|java\.awt)/m.test(s);
const optionsOf = (attrs) => ({ stdin: (/data-stdin="([^"]*)"/.exec(attrs)?.[1] ?? "").split("|").join("\n"), files: Object.fromEntries((/data-files="([^"]*)"/.exec(attrs)?.[1] ?? "").split(";;").filter(Boolean).map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1).split("|").join("\n")])) });

/** [[name, source, { any, stdin, files }], …] → the same errors and output as Java. */
function compare(list, world = null) {
  const far = ([, src]) => needsJars(src), same = list.filter((x) => !gui(x[1]) && !far(x)), java = HAS_JAVA ? real(same.map(([n, s, o]) => [n, s, o])) : new Map(), look = HAS_JAVA ? real(list.filter(([, src]) => gui(src)), { run: false }) : new Map();
  if (HAS_JAVA && JARS) for (const [k, v] of real(list.filter(far), { world })) java.set(k, v);
  for (const [name, src, o = {}] of list) {
    const { errors, program } = compile(src), j = java.get(name) ?? look.get(name);
    if (j) { const theirs = j.errors.filter((e) => !/should be declared in a file/.test(e[1])); assert.equal(errors.length > 0, theirs.length > 0, `${name}\n${src}\n${JSON.stringify({ errors, theirs })}`); }
    if (errors.length || gui(src)) continue;
    const m = run(program, o);
    assert.ok(["done", "exit"].includes(m.status), `${name}: ${m.status}`);
    if (j && !o.any) { assert.equal(m.stdout, j.stdout, `${name} ${j.stderr}`); assert.equal(heads(m.stderr), heads(j.stderr), name); }
  }
}
/** The tests of the programs on the pages of a course; PAGE=<id> keeps to one page. */
export function programTests(course, { world = null, webs = null } = {}) {
  const options = (attrs, f) => ({ ...optionsOf(attrs), en: f.includes(".en."), ...(webs ? { web: webs(f.includes(".en.")) } : {}) });
  const dir = new URL(`../../site/${course}/`, import.meta.url);
  const only = process.env.PAGE, files = readdirSync(dir).filter((f) => f.endsWith(".html") && (!only || f.startsWith(`${only}.`)));
  const found = { java: new Map(), vary: new Map(), timeline: new Map() }, exercises = new Map();
  for (const f of files) {
    const html = readFileSync(new URL(f, dir), "utf8");
    for (const [, kind, attrs, src] of html.matchAll(/<div data-widget="(java|vary|timeline)"([^>]*)><pre>([\s\S]*?)<\/pre><\/div>/g)) found[kind].set(text(src), { f, attrs: text(attrs) });
    for (const [, name, a, b, c] of html.matchAll(/<div data-widget="exercise" data-name="([^"]*)"><pre class="start">([\s\S]*?)<\/pre><pre class="tests">([\s\S]*?)<\/pre><pre class="solution">([\s\S]*?)<\/pre>/g)) exercises.set(`${f} ${name}`, { start: text(a), tests: text(b), solution: text(c) });
  }
  test("programs on the pages", () => {
    const list = [...found.java].map(([src, { f, attrs }], i) => [`${f}#${i}`, src, { ...options(attrs, f), any: attrs.includes("data-any") }]);
    for (const [name, src] of list) { const { errors } = compile(src), fails = found.java.get(src).attrs.includes("data-fails"); assert.equal(errors.length > 0, fails, `${name}: ${JSON.stringify(errors)}\n${src}`); }
    compare(list, world);
  });
  test("programs that open with their steps are short enough to follow", () => {
    for (const [src, { f, attrs }] of found.java) if (attrs.includes('data-open="step"')) { const t = trace(compile(src).program, options(attrs, f)); assert.ok(!t.cut && t.steps.length <= 160, `${f}: ${t.steps.length} steps\n${src}`); }
  });
  test("every choice of every program with choices", () => {
    const list = [];
    for (const [src, { f, attrs }] of found.vary) {
      const { list: l, fill } = slots(src), n = l.reduce((a, b) => a * b.length, 1), results = new Set();
      assert.ok(n > 1 && n <= 400, `${f}: ${n} combinations`);
      for (let i = 0; i < n; i++) { let k = i; const pick = l.map((o) => { const c = k % o.length; k = Math.floor(k / o.length); return c; }), code = fill(pick), r = compile(code); list.push([`${f} ${list.length} ${pick}`, code, { any: attrs.includes("data-any"), ...options("", f) }]); results.add(r.errors.length ? r.errors.map((e) => e.message).join() : gui(code) ? code : run(r.program).stdout); }
      assert.ok(results.size > 1, `${f}: the choices change nothing\n${src}`);
    }
    // running each needs a new Java process: compile all, run every fifth
    compare(list.filter((_, i) => i % 5 === 0), world);
    if (HAS_JAVA) { const l = list.filter((x) => JARS || !needsJars(x[1])), j = real(l, { run: false }); for (const [name, src] of l) assert.equal(compile(src).errors.length > 0, j.get(name).errors.length > 0, `${name}\n${src}\n${JSON.stringify([compile(src).errors, j.get(name).errors])}`); }
  });
  test("exercises: the solution passes every test, the starting text does not", () => {
    const list = [];
    for (const [name, e] of exercises) {
      const total = (e.tests.match(/^\s*(check|fails)\(/gm) ?? []).length, opts = options("", name), go = (src) => { const { errors, program } = compile(src + FRAME(e.tests)); if (errors.length) return errors; const m = run(program, opts); return results(m.stdout).list; };
      const good = go(e.solution);
      assert.ok(total >= 3 && good.length >= total && good.every((x) => x.ok), `${name}: ${JSON.stringify(good)}`);
      assert.ok(go(e.start).some((x) => !x.ok), `${name}: the starting text already passes`);
      list.push([name, e.solution + FRAME(e.tests), opts]);
    }
    compare(list, world);
  });
  test("programs with a timeline end", () => {
    const all = [];
    for (const [src, o] of found.timeline) { const { list, fill } = slots(src); for (let i = 0; i < list.reduce((a, b) => a * b.length, 1); i++) { let k = i; all.push([fill(list.map((x) => { const c = k % x.length; k = Math.floor(k / x.length); return c; })), o]); } }
    for (const [src, { f, attrs }] of all) { const r = compile(src); assert.deepEqual(r.errors, [], f); for (let seed = 1; seed < 8; seed++) { const m = run(r.program, { seed }); assert.equal(m.status, attrs.includes("data-stuck") && m.status === "deadlock" ? "deadlock" : "done", `${f} ${seed}`); } }
    if (HAS_JAVA) { const list = all.map(([src], i) => [String(i), src]), j = real(list, { run: false }); for (const [n, src] of list) assert.deepEqual(j.get(n).errors, [], src); }
  });
}
