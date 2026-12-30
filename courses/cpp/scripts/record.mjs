// Compiles every program of the pages with the g++ of this machine, runs it and writes down what happened, so that a page shows
// the result of a real compiler before the reader asks for it.
//   node courses/cpp/scripts/record.mjs [page …]   writes into the pages and site/cpp/steps
//   import { programs, record } …                  the tests do the same and compare
// data-std (c++20)  data-flags  data-stdin  data-args  data-fails: must not compile  data-any: its output differs from run to run
// data-crashes: ends with a signal or an error code   data-steps: memory line by line    data-remote: needs a newer compiler than this one
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFile } from "node:child_process"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { slots } from "../../../site/shared/js/choices.js";
import { report } from "../../../site/shared/js/code/compiler.js";
import { FLAGS, parts, harness, lines } from "../../../site/cpp/js/lib/program.js";

const here = path.dirname(fileURLToPath(import.meta.url)); export const SITE = path.join(here, "../../../site/cpp"), STEPS = path.join(SITE, "steps");
const unhtml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"), html = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const top = fs.mkdtempSync(path.join(os.tmpdir(), "cpp-")); process.on("exit", () => fs.rmSync(top, { recursive: true, force: true })); let count = 0;
const run = (cmd, args, { cwd, input = "", env = {}, ms = 60000 } = {}) => new Promise((done) => { const c = execFile(cmd, args, { cwd, timeout: ms, maxBuffer: 1 << 24, env: { PATH: process.env.PATH, HOME: cwd, LC_ALL: "C.UTF-8", ...env } }, (e, out, err) => done({ code: e ? (e.signal ? 128 + (os.constants.signals[e.signal] ?? 0) : e.code ?? 1) : 0, out, err })); c.stdin.on("error", () => {}); c.stdin.end(input); });
/** What a sanitizer reports, without addresses and process numbers. */
const tidy = (s) => report(s);
const shorten = (s, n = 26) => { const l = s.trimEnd().split("\n"); return l.length > n ? [...l.slice(0, n), `… (+${l.length - n})`].join("\n") : l.join("\n"); };
/** → { ok, text, out, err, code } */
export async function real(files, { std = "c++20", flags = "", input = "", args = [], extra = [] } = {}) {
  const cwd = path.join(top, String(count++)); fs.mkdirSync(cwd); for (const [n, s] of files) fs.writeFileSync(path.join(cwd, n), s);
  const c = await run("g++", [`-std=${std}`, ...FLAGS.split(" "), ...flags.split(" ").filter(Boolean), ...files.map(([n]) => n).filter((n) => n.endsWith(".cpp")), ...extra, "-o", "a.out", "-pthread"], { cwd }), text = shorten((c.err + c.out).replace(/^In file included from \/usr\/include[^\n]*\n(?: +from [^\n]*\n)*/gm, "").replace(/^\/usr\/include\/c\+\+\/\d+\//gm, "").replace(/\/usr\/bin\/ld: \S+\.o: /g, "ld: ").replace(/\/tmp\/\w+\.o/g, "main.o"));
  if (c.code) return { ok: false, text, cwd };
  const r = await run("./a.out", args, { cwd, input, ms: 20000 }); return { ok: true, text, out: r.out, err: tidy(r.err), code: r.code, cwd };
}
/** Line by line in gdb → { steps, code } */
export async function steps(files, { std = "c++20", input = "", max = 90, extra = [] } = {}) {
  const r = await real(files, { std, input, extra: ["-g", "-O0", path.join(here, "heap.cpp"), ...extra] }); if (!r.ok) throw new Error(r.text);
  fs.writeFileSync(path.join(r.cwd, "in.txt"), input);
  const g = await run("gdb", ["-batch", "-nx", "-x", path.join(here, "trace.py"), "./a.out"], { cwd: r.cwd, env: { SRC: files[0][0], OUT: "o.json", PRINTED: "p.txt", INPUT: "in.txt", MAX: String(max) } });
  if (!fs.existsSync(path.join(r.cwd, "o.json"))) throw new Error(g.out + g.err);
  return { ...JSON.parse(fs.readFileSync(path.join(r.cwd, "o.json"), "utf8")), out: fs.readFileSync(path.join(r.cwd, "p.txt"), "utf8") };
}
/** The same key for both languages: comments do not count. */
export const keyOf = (src) => createHash("sha1").update(src.replace(/[ \t]*\/\/[^\n]*/g, "")).digest("hex").slice(0, 12);

const TOOL = /<div data-widget="(cpp|vary|exercise)"((?:[^>"]|"[^"]*")*)>([\s\S]*?)<\/div>/g;
/** The programs of a page: [{ page, kind, d, pre: {class: text}, at, whole, attrs, body }] */
export function programs(page) {
  const s = fs.readFileSync(path.join(SITE, `${page}.html`), "utf8");
  return [...s.matchAll(TOOL)].map((m) => ({ page, kind: m[1], attrs: m[2], body: m[3], whole: m[0], d: Object.fromEntries([...m[2].matchAll(/data-([\w-]+)(?:="([^"]*)")?/g)].map((x) => [x[1], unhtml(x[2] ?? "")])), pre: Object.fromEntries([...m[3].matchAll(/<pre(?: class="(\w+)")?[^>]*>([\s\S]*?)<\/pre>/g)].map((x) => [x[1] ?? "src", unhtml(x[2])])) }));
}
const optionsOf = (d) => ({ std: d.std ?? "c++20", flags: d.flags ?? "", input: lines(d.stdin), args: (d.args ?? "").split(" ").filter(Boolean) });
/** The steps of a program of a page. */
export const stepsOf = (p) => steps(parts(p.pre.src), { ...optionsOf(p.d), max: Number(p.d.max ?? 90) });
/** Runs one program → the elements that belong after its source, and what to complain about. */
export async function record(p, { trace: traced = true } = {}) {
  const o = optionsOf(p.d), name = `${p.page}: ${p.d.title ?? p.d.name ?? p.pre.src?.split("\n").find((l) => !l.startsWith("#"))}`, wrong = [];
  if (p.kind === "exercise") {
    const go = (src) => real([["main.cpp", harness(src, p.pre.tests)]], { ...o, flags: `${o.flags} -fsanitize=address,undefined` }), good = await go(p.pre.solution), start = await go(p.pre.start);
    if (!good.ok) wrong.push(`${name}: the solution does not compile\n${good.text}`); else { if (good.code || good.err) wrong.push(`${name}: the solution ends with ${good.code}\n${good.err}`); if (good.text) wrong.push(`${name}: warnings\n${good.text}`); }
    if (start.ok && start.out === good.out && !start.err) wrong.push(`${name}: the starting text already passes`);
    return { wrong, add: `<pre class="expected">${html(good.out ?? "")}</pre>`, results: [good] };
  }
  if (p.kind === "vary") {
    const { list, fill } = slots(p.pre.src), n = list.reduce((a, b) => a * b.length, 1), results = []; if (n > 64) throw new Error(`${name}: ${n} combinations`);
    await Promise.all(Array.from({ length: n }, async (_, i) => { let k = i; const pick = list.map((l) => { const c = k % l.length; k = Math.floor(k / l.length); return c; }); const r = await real(parts(fill(pick)), o); results[i] = { ok: r.ok ? 1 : 0, ...(r.text && { text: r.text }), ...(r.ok && { out: r.out, ...(r.err && { err: r.err }), ...(r.code && { code: r.code }) }) }; }));
    if (new Set(results.map((r) => JSON.stringify(r))).size < 2) wrong.push(`${name}: the choices change nothing`);
    return { wrong, add: `<script type="application/json">${JSON.stringify(results).replace(/</g, "\\u003c")}</script>`, results };
  }
  const files = parts(p.pre.src); if ("remote" in p.d) return { wrong, add: p.pre.out === undefined ? "" : `<pre class="out"${/<pre class="out"( [^>]*)?>/.exec(p.body)?.[1] ?? ""}>${html(p.pre.out)}</pre>`, results: [], skipped: true };
  const r = await real(files, o); if (r.ok === "fails" in p.d) wrong.push(`${name}: ${r.ok ? "compiles" : r.text}`); if (r.ok && r.code && !("crashes" in p.d)) wrong.push(`${name}: ends with ${r.code}\n${r.err}`); if (r.ok && r.text && !("warns" in p.d)) wrong.push(`${name}: warnings\n${r.text}`);
  let add = r.ok ? `<pre class="out"${r.code ? ` data-code="${r.code}"` : ""}>${html(r.out)}</pre>${r.err ? `<pre class="err">${html(r.err)}</pre>` : ""}${r.text ? `<pre class="said">${html(r.text)}</pre>` : ""}` : `<pre class="said">${html(r.text)}</pre>`, trace = null;
  if (traced && "steps" in p.d) { trace = await stepsOf(p); if (trace.cut) wrong.push(`${name}: the steps are cut off at ${trace.steps.length}`); add += `<pre class="key" hidden>${keyOf(p.pre.src)}</pre>`; }
  return { wrong, add, results: [r], trace, key: keyOf(p.pre.src) };
}
/** A few at a time. */
export const each = async (list, job) => { let i = 0; await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { while (i < list.length) { const x = list[i++]; await job(x); } })); };
const SOURCE = /<pre(?: class="(?:start|tests|solution)")?>[\s\S]*?<\/pre>/g;
export const pagesOf = () => fs.readdirSync(SITE).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2), pages = pagesOf().filter((p) => !want.length || want.includes(p.replace(/\.en$/, ""))); let bad = 0, n = 0; fs.mkdirSync(STEPS, { recursive: true });
  await each(pages, async (page) => {
    const file = path.join(SITE, `${page}.html`); let s = fs.readFileSync(file, "utf8");
    const list = programs(page), out = await Promise.all(list.map((p) => record(p)));
    list.forEach((p, i) => { n++; for (const w of out[i].wrong) { bad++; console.log(w); } s = s.replace(p.whole, () => `<div data-widget="${p.kind}"${p.attrs}>${p.body.match(SOURCE).filter((x) => !/^<pre class="(out|err|said|key|expected)"/.test(x)).join("")}${out[i].add}</div>`); if (out[i].trace) fs.writeFileSync(path.join(STEPS, `${out[i].key}.json`), JSON.stringify(out[i].trace)); });
    fs.writeFileSync(file, s);
  });
  if (!want.length) { const used = new Set(pages.flatMap((p) => programs(p).map((x) => x.pre.key))); for (const f of fs.readdirSync(STEPS)) if (!used.has(f.slice(0, -5))) fs.rmSync(path.join(STEPS, f)); }
  console.log(`${n} programs on ${pages.length} pages, ${bad} problems`); process.exitCode = bad ? 1 : 0;
}
