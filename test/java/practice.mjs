// The question types of a course with Java, many times each: one right answer, options that differ, a solution that ends in the
// answer; and a sample of the programs is compared with the real Java, where it is installed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, run } from "../../site/shared/java/index.js";
import { questionTests } from "../drills.mjs";
import { HAS_JAVA, heads, JARS, needsJars, real } from "./javac.mjs";

/** chance: question types ("page name") whose output depends on the order of threads or on random numbers */
export function drillTests({ course, DRILLS, TOOLS, NAV, chance }) {
  const sample = [];

  questionTests({ course, DRILLS, TOOLS, NAV, look: (q, name, k) => { if (/public class Main/.test(q.code ?? "") && !q.code.includes("???") && k < 40 && (JARS || !needsJars(q.code))) sample.push([name, q.code]); } });
  test("the programs of the questions behave as in Java", { skip: !HAS_JAVA }, () => {
    const gui = (s) => /^import javax\.swing/m.test(s), all = real(sample, { run: false });
    for (const [name, src] of sample) assert.equal(compile(src).errors.length > 0, all.get(name).errors.length > 0, `${name}\n${src}\n${JSON.stringify([compile(src).errors, all.get(name).errors])}`);
    // running each takes a process of its own: every tenth, and nothing whose output depends on the order of threads
    const some = sample.filter(([n, s], i) => i % 10 === 0 && !gui(s) && !chance?.test(n)), theirs = real(some);
    for (const [name, src] of some) { const { errors, program } = compile(src), j = theirs.get(name); if (errors.length) continue; const m = run(program); assert.equal(m.stdout, j.stdout, `${name}\n${src}\n${j.stderr}`); assert.equal(heads(m.stderr), heads(j.stderr), name); }
  });
}
