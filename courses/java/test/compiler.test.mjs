import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, run } from "../../../site/shared/java/index.js";
import { HAS_JAVA, heads, programs, real } from "../../../test/java/javac.mjs";

const RUN = programs(new URL("programs/run.txt", import.meta.url)), ERRORS = programs(new URL("programs/errors.txt", import.meta.url));

test("programs of every kind print what Java prints", () => {
  const java = HAS_JAVA ? real(RUN) : null;
  for (const [name, src] of RUN) {
    const { errors, program } = compile(src), j = java?.get(name);
    if (j) assert.equal(Boolean(errors.length), Boolean(j.errors.length), `${name}: ${JSON.stringify(errors)}`);
    if (errors.length) continue;
    const m = run(program);
    assert.ok(["done", "exit"].includes(m.status), `${name}: ${m.status}`);
    if (j) { assert.equal(m.stdout, j.stdout, name); assert.equal(heads(m.stderr), heads(j.stderr), name); assert.equal(m.exitCode, j.status, name); }
  }
});

test("wrong programs are refused where javac refuses them", { skip: !HAS_JAVA }, () => {
  const java = real(ERRORS, { run: false });
  for (const [name, src] of ERRORS) {
    const mine = compile(src).errors, j = java.get(name).errors.filter((e) => !/should be declared in a file|already defined in package/.test(e[1]));
    assert.equal(mine.length > 0, j.length > 0, `${name} ${src}: ${JSON.stringify({ mine, j })}`);
  }
});
test("every error has a line, a message and a kind that can be explained", () => {
  for (const [name, src] of ERRORS) for (const e of compile(src).errors) assert.ok(e.line >= 1 && e.message && e.key, name);
});
