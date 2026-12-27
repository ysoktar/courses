// The machine inside the pages against the real thing: golden.json holds what bash and gcc made of the same cases.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path";
import { Terminal, runScript } from "../../../site/systems-programming/js/sys/machine.js"; import { decode } from "../../../site/systems-programming/js/sys/fs.js"; import { runC } from "../../../site/systems-programming/js/c/compile.js";
const here = path.join(import.meta.dirname, "cases"), golden = JSON.parse(fs.readFileSync(path.join(here, "golden.json"), "utf8"));
const norm = (s) => s.replace(/\d+(?= +(Running|Done|Terminated|Killed|Segm|Exit))/g, "PID").replace(/\((\d{3,})\)/g, "(PID)");

test("scripts give what bash gives", () => {
  for (const c of fs.readFileSync(path.join(here, "shell.sh"), "utf8").split(/^#### /m).slice(1)) {
    const nl = c.indexOf("\n"), head = c.slice(0, nl), name = head.split(" ")[0], text = c.slice(nl + 1).replace(/\n$/, ""), args = (/args:(.*)/.exec(head)?.[1] ?? "").split("|").filter(Boolean).map((s) => s.trim());
    const m = runScript(text, { args, input: "one two three\n12\nlast line", files: { "script.sh": text } });
    assert.equal(norm(decode(m.text)), norm(golden.shell[name].out), name); assert.equal(m.code, golden.shell[name].code, name);
  }
});
test("C programs give the messages of gcc and the output of the real program", () => {
  for (const [name, g] of Object.entries(golden.c)) {
    const m = runC(fs.readFileSync(path.join(here, "c", name), "utf8"), { name, wall: name.startsWith("error"), piped: true, input: "hello world\n42\n" });
    assert.deepEqual(m.text.split("\n").filter((l) => /^\S+:\d+:\d+: /.test(l) && !l.includes(" note: ")), g.messages, name);
    if (g.code === undefined) continue;
    assert.equal(decode(m.kernel.stdout), g.out, name); assert.equal(m.code, g.code, name);
  }
});

const notes = (body, head = "") => { const r = runC(`#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n${head}\nint main(void) {\n${body}\nreturn 0;\n}\n`); assert.ok(r.ok, r.text); return r; };
test("mistakes with memory are found", () => {
  for (const [body, kind] of [["int x; printf(\"%d\", x);", "uninit"], ["int *p = malloc(4); free(p); *p = 3;", "writefreed"], ["int *p = malloc(4); *p = 1; free(p); printf(\"%d\", *p);", "readfreed"], ["int *p = malloc(8); p[2] = 1;", "writeoutside"], ["char *p = malloc(3); strcpy(p, \"abc\");", "writeoutside"], ["int *p = malloc(4); free(p); free(p);", "double"], ["int *p = NULL; *p = 1;", "null"], ["int a = 0; printf(\"%d\", 5 / a);", "div0"], ["char *s = \"abc\"; s[0] = 'x';", "readonly"]]) { const r = notes(body); assert.ok(r.notes.some((n) => n.kind === kind), `${body} → ${JSON.stringify(r.notes)}`); }
  assert.equal(notes("int *p = malloc(40); p = NULL;").machine.left.length, 1); assert.equal(notes("int f = 1; return f ? 0 : 1;").notes.length, 0);
  const deep = notes("f(1);", "int f(int n) { return f(n + 1) + 1; }"); assert.equal(deep.code, 139); assert.ok(deep.notes.some((n) => n.kind === "stack"));
});
test("a terminal compiles and runs a program", () => {
  let o = ""; const t = new Terminal({ files: { "a.c": "#include <stdio.h>\nint main() { int x; scanf(\"%d\", &x); printf(\"%d\\n\", x * 2); return 3; }\n" }, onout: (s) => { o += s; } });
  t.run(1000); t.enter("gcc a.c -o a && ./a; echo $?"); t.run(1e5); t.k.type("21\n"); t.run(1e5); assert.equal(decode(o), "42\n3\n"); t.enter("exit"); t.run(1e5); assert.ok(t.over);
});

test("threads: an unprotected counter loses increments, a protected one never does", () => {
  const src = (body) => `#include <stdio.h>\n#include <pthread.h>\nint count = 0;\npthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\nvoid *work(void *arg) {\n  for (int i = 0; i < 100; i++) { ${body} }\n  return NULL;\n}\nint main(void) {\n  pthread_t a, b;\n  pthread_create(&a, NULL, work, NULL); pthread_create(&b, NULL, work, NULL);\n  pthread_join(a, NULL); pthread_join(b, NULL);\n  printf("%d", count);\n  return 0;\n}\n`;
  const all = (body) => Array.from({ length: 12 }, (_, i) => Number(decode(runC(src(body), { seed: (i + 1) * 7919 }).kernel.stdout)));
  for (const body of ["count++;", "count += 1;", "count = count + 1;"]) assert.ok(all(body).some((n) => n < 200), body);
  assert.deepEqual(new Set(all("pthread_mutex_lock(&m); count++; pthread_mutex_unlock(&m);")), new Set([200]));
});
