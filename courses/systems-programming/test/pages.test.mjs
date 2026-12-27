// Every program, script and exercise on the pages: run by the machine of the site and, where gcc and bash are installed, compared with the real ones.
//   data-fails  is meant not to compile     data-any  its output depends on the system, on time or on the order of turns
//   PAGE=<id> keeps to one page, SHOW=1 prints what the programs and the solutions write
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFile, spawnSync } from "node:child_process";
globalThis.document ??= { documentElement: { lang: "en" }, createElement() {} }; globalThis.matchMedia ??= () => ({ matches: false }); globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const js = "../../../site/systems-programming/js/";
const { attempt, broken, cases, differences } = await import(`${js}tools/exercise.js`), { launch, lines, parts, readFiles, script, words } = await import(`${js}tools/run.js`);
const { SETUPS } = await import(`${js}setups.js`), { expand } = await import(`${js}sys/expand.js`), { decode } = await import(`${js}sys/fs.js`), { trace } = await import(`${js}c/trace.js`), { tryPattern } = await import(`${js}tools/patterns.js`), { slots } = await import("../../../site/shared/js/choices.js");
const has = (c) => !spawnSync(c, ["--version"]).error, GCC = process.platform === "linux" && has("gcc"), BASH = process.platform === "linux" && has("bash"), show = (...x) => process.env.SHOW && console.log(...x);

const plain = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#91;/g, "[").replace(/&#93;/g, "]").replace(/&amp;/g, "&"), dir = new URL("../../../site/systems-programming/", import.meta.url);
const found = { c: [], vary: [], exercise: [], terminal: [], expand: [], regex: [] }, seen = new Set();
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".html") && (!process.env.PAGE || n.startsWith(`${process.env.PAGE}.`)))) {
  for (const [whole, kind, attrs, body] of fs.readFileSync(new URL(f, dir), "utf8").matchAll(/<div data-widget="(c|vary|exercise|terminal|expand|regex)"((?:[^>"]|"[^"]*")*)>([\s\S]*?)<\/div>/g)) {
    if (seen.has(whole)) continue; seen.add(whole);
    const d = Object.fromEntries([...attrs.matchAll(/data-([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], plain(m[2] ?? "")])), pre = [...body.matchAll(/<pre(?: class="(\w+)"| data-file="([^"]+)")?>([\s\S]*?)<\/pre>/g)].map((m) => [m[1] ?? m[2] ?? "", plain(m[3]).replace(/\s+$/, "")]);
    found[kind].push({ name: `${f} ${d.name ?? d.title ?? found[kind].length}`, d, pre: Object.fromEntries(pre), src: pre[0]?.[1] });
  }
}
const top = fs.mkdtempSync(path.join(os.tmpdir(), "pages-")); let folders = 0;
const folder = (files = {}) => { const d = path.join(top, String(folders++)); fs.mkdirSync(d); for (const [n, x] of Object.entries(files)) fs.writeFileSync(path.join(d, n), x); return d; };
const go = (cmd, args, { cwd, input = "" }) => new Promise((done) => { const c = execFile(cmd, args, { cwd, encoding: "utf8", timeout: 15000, env: { PATH: "/usr/bin:/bin", HOME: cwd, LANG: "C.UTF-8", LC_ALL: "C.UTF-8", USER: "student" } }, (e, out, err) => done({ code: e ? e.code ?? 1 : 0, out, err })); c.stdin.on("error", () => {}); c.stdin.end(input); });
/** Many jobs, a few at a time. */
const each = async (list, job) => { let i = 0; await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { while (i < list.length) await job(list[i++]); })); };
const real = async (files, { args = [], input = "", data = {}, run = true } = {}) => { const d = folder({ ...data, ...Object.fromEntries(files) }), c = await go("gcc", ["-Wall", "-o", "a.out", ...files.map(([n]) => n).filter((n) => n.endsWith(".c")), "-lm", "-lpthread"], { cwd: d }); return c.code || !run ? { ok: !c.code, err: c.err } : { ok: true, ...await go("./a.out", args, { cwd: d, input }) }; };

test("C programs on the pages", async () => {
  await each(found.c, async ({ name, d, src }) => {
    const files = parts(src), o = { args: words(d.args), input: lines(d.stdin), files: readFiles(d.files), wall: true, piped: true, seed: Number(d.seed) || 1 }, r = await launch(files, o);
    assert.equal(!r.ok, "fails" in d, `${name}: ${r.text}\n${src}`); show(`── ${name}\n${r.ok ? r.out : r.text}${r.notes?.length ? JSON.stringify(r.notes) : ""}`);
    if (r.ok) assert.ok(!r.limit && r.status !== "stuck" || "any" in d, `${name}: ${r.status}`);
    if (d.open === "step") { const t = trace(src, { ...o, max: Number(d.max) || 500 }); assert.ok(t.ok && !t.cut, `${name}: ${t.steps?.length} steps`); }
    if (!GCC) return;
    const g = await real(files, { ...o, data: o.files }); assert.equal(g.ok, r.ok, `${name}: ${g.err}`);
    if (r.ok && !("any" in d)) assert.equal(decode(r.kernel.stdout), g.out, name);
  });
});
test("every choice of the programs with choices", async () => {
  await each(found.vary, async ({ name, d, src }) => {
    const { list, fill } = slots(src), n = list.reduce((a, b) => a * b.length, 1), results = new Set(); assert.ok(n > 1 && n <= 200, `${name}: ${n}`);
    for (let i = 0; i < n; i++) {
      let k = i; const text = fill(list.map((o) => { const c = k % o.length; k = Math.floor(k / o.length); return c; })), o = { input: lines(d.stdin), files: readFiles(d.files), wall: true, piped: true, seed: Number(d.seed) || 0 }, r = await launch(parts(text), o); results.add(r.ok ? r.out + JSON.stringify(r.notes) + r.machine.left?.length : r.text);
      show(`── ${name} ${i}\n${text.split("\n").filter((l, j) => l !== src.split("\n")[j]).join("\n")}\n→ ${r.ok ? r.out + (r.notes.length ? JSON.stringify(r.notes) : "") : r.text}`);
      if (!GCC || (n > 24 && i % 5)) continue;
      const g = await real(parts(text), { ...o, data: o.files, run: r.ok && !r.notes.length }); assert.equal(g.ok, r.ok, `${name} ${i}: ${g.err}${r.text}\n${text}`); if (r.ok && !r.notes.length && !("any" in d)) assert.equal(decode(r.kernel.stdout), g.out, `${name} ${i}`);
    }
    assert.ok(results.size > 1, `${name}: the choices change nothing`);
  });
});
test("exercises: the solution passes, the starting text does not", async () => {
  const names = new Map(); for (const e of found.exercise) { const k = e.name.replace(".en.", "."); names.set(k, e); } assert.ok(process.env.PAGE || names.size > 40);
  await each(found.exercise, async ({ name, d, pre }) => {
    const kind = d.kind ?? "c", list = cases(pre.tests), o = { setup: SETUPS[d.setup] ?? "", loose: "any-order" in d, clean: /\bclean\b/.test(d.limit ?? "") }; let wrong = 0;
    if (d.setup) assert.ok(SETUPS[d.setup], `${name}: ${d.setup}`);
    if (kind === "c") assert.deepEqual(broken(d.limit, pre.solution), [], name);
    for (const k of list) {
      const a = await attempt(kind, pre.solution, k, o), b = await attempt(kind, pre.start, k, o);
      assert.ok(!a.compile, `${name}: ${a.compile?.text}`); assert.deepEqual(a.bad, [], `${name} ${k.name}`); show(`── ${name} [${k.name}] ${k.args.join(" ")} < ${k.input.replace(/\n/g, "|")}\n${a.out}${a.err ? `! ${a.err}` : ""}`);
      if (b.compile || b.bad.length || differences(a, b).length) wrong++;
      if (kind === "c" ? !GCC : !BASH) continue;
      if (kind === "c") { const data = Object.fromEntries([...k.body.matchAll(/^\/\/ file (\S+): (.*)$/gm)].map((m) => [m[1], lines(m[2])])), g = await real([["main.c", `${pre.solution}\n${k.body}\n`]], { args: k.args, input: k.input, data }); assert.ok(g.ok, `${name}: ${g.err}`); assert.equal(a.screen.filter((x) => x.fd !== 2).map((x) => x.s).join(""), g.out, `${name} ${k.name}`); }
      else if (!("any" in d)) { const cwd = folder({}), g = await go("bash", ["-c", `${o.setup}\n${k.body}\n${kind === "sh" ? `exec bash '${path.join(top, `${path.basename(cwd)}.sh`)}' "$@"` : `. '${path.join(top, `${path.basename(cwd)}.sh`)}'`}`, "bash", ...k.args], { cwd: (fs.writeFileSync(path.join(top, `${path.basename(cwd)}.sh`), `${pre.solution}\n`), cwd), input: k.input }), sort = (s) => (o.loose ? s.split("\n").sort().join("\n") : s); assert.equal(a.out, sort(g.out).replaceAll(cwd, "/home/student"), `${name} ${k.name} ${g.err}`); }
    }
    assert.ok(wrong || !list.length, `${name}: the starting text already passes`); assert.ok(kind === "cmd" || list.length > 1, `${name}: ${list.length} tests`);
  });
});
test("suggested command lines and expansions work", async () => {
  for (const { name, d, pre } of found.terminal) {
    const make = Object.entries({ ...readFiles(d.files), ...pre }).map(([n, x]) => `cat > '${n}' <<'\u0001'\n${x.replace(/\n$/, "")}\n\u0001\n`).join(""), r = await script(`${SETUPS[d.setup] ?? ""}\n${make}${(d.try ?? "").split(";;").map((l) => `echo '\u0002 '${JSON.stringify(l).replace(/[$`]/g, "\\$&").replace(/\\n/g, "\\\\n")}\n${l}`).join("\n")}\n`, { input: "1 2 3\n" }, { total: 2e6 }); show(`── ${name}\n${decode(r.text)}`); assert.ok(!/syntax error/.test(r.text), `${name} ${r.text}`);
  }
  for (const { name, d } of found.expand) { const r = expand(`${d.files ? `touch ${d.files}\n` : ""}${d.vars ?? ""}`, d.line); show(`── ${name} ${d.line}\n${JSON.stringify(r.commands)}\n${r.out?.map((o) => o.s).join("")}`); assert.ok(!r.error, `${name} ${r.error}`); }
  for (const { name, d } of found.regex.filter((x) => x.d.yes)) for (const [s, want] of [...d.yes.split("¦").map((x) => [x, true]), ...d.no.split("¦").map((x) => [x, false])]) assert.equal(tryPattern(d.sol, d.kind ?? "egrep", d.opts ?? "", [s]).lines[0].hit, want, `${name} ${s}`);
});
