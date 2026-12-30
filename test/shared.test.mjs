// The shared core: heading ids, search, page paths and the HTML reader of the build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { python } from "../site/shared/js/code/highlight.js";
import { slug, uniqueId } from "../site/shared/js/headings.js";
import { COURSES, courseOf, languagesOf, pagePath } from "../site/shared/js/courses.js";
import { entriesOf, find, fold } from "../site/shared/js/search.js";
import { compileAndRun, compileOnly, mainClass } from "../site/shared/js/code/compiler.js";
import { headingIds, headings, plainText, sections, stampIds } from "../scripts/lib/html.mjs";

test("heading ids: Turkish letters become plain, repeats get a number", () => {
  assert.equal(slug("Çok katmanlı ağ: İLERİ yayılım"), "cok-katmanli-ag-ileri-yayilim");
  assert.equal(slug("→"), "section");
  const used = new Set(["ozet"]);
  assert.deepEqual([uniqueId("Özet", used), uniqueId("Özet", used)], ["ozet-2", "ozet-3"]);
});

test("headings: the article's own headings choose their ids first; templates, code and comments do not count", () => {
  const html = `<main><div class="content"><h1>T</h1><div class="box"><h3>Aynı</h3></div><!-- <h2>no</h2> --><template><h2>no</h2></template>
    <pre>&lt;h2&gt;</pre><section><h2 data-toc="Aynı">Aynı <em>şey</em></h2></section><h2 id="own">Own</h2></div></main>`;
  assert.deepEqual(headings(html).map((x) => x.top), [false, true, true]);
  assert.deepEqual(headingIds(html), ["ayni-2", "ayni", "own"]);
  const out = stampIds(html);
  assert.match(out, /<h3 id="ayni-2">Aynı/);
  assert.match(out, /<h2 id="ayni" data-toc=/);
  assert.equal(stampIds(out), out, "stamping twice changes nothing");
  assert.throws(() => stampIds(html, ["one"]), /3 headings but 1 ids/);
});

test("text for the search leaves out scripts, drawings and TeX", () => {
  assert.equal(plainText("<p>A <strong>b</strong>&amp;c</p><script>x()</script><svg><text>no</text></svg><p>\\(x^2\\) son</p>"), "A b&c … son");
  assert.deepEqual(sections('<main><h1>T</h1><p>giriş</p><h2 id="a">A</h2><p>bir</p></main>').map((s) => [s.id, s.label, s.text]), [["", "", "giriş"], ["a", "A", "bir"]]);
});

test("page addresses follow each course's way of keeping two languages", () => {
  const at = (id, page, lang, hash) => pagePath(courseOf(id), page, lang, hash);
  assert.equal(at("machine-learning", "find-s", "en", "x"), "machine-learning/find-s.en.html#x");
  assert.equal(at("parallel-computing", "lab", "en"), "parallel-computing/en/lab.html");
  assert.match(at("graph-theory", "data", "tr"), /^graph-theory\/data\.html\?lang=tr/);
  assert.match(at("spanish", "lesson/001-ser", "tr"), /^spanish\/index\.html#\/lesson\/001-ser/);
  for (const c of COURSES) assert.ok(c.title && c.title_en && c.desc && c.desc_en && c.accent.length === 2 && languagesOf(c).includes("tr"), c.id);
});

test("search: folds Turkish letters, needs every word, puts names before text and the open course first", () => {
  assert.equal(fold("İNDEKS Işık çöğüş"), "indeks isik cogus");
  const index = { pages: [["a", "Shared memory ile tiling", "", ""], ["b", "Warp'lar", "", "32 thread"]], sections: [[0, "bank", "Bank conflict", "shared memory bankaları"]], terms: [["Warp", "", "32 thread birlikte", "glossary", "warp"]] };
  const pc = entriesOf(courseOf("parallel-computing"), "tr", index), db = entriesOf(courseOf("database-systems"), "tr", { pages: [["x", "Shared lock", "", ""]], sections: [], terms: [] });
  const titles = (q, home) => find([...db, ...pc], q, home)?.items.map((r) => r.title) ?? null;
  assert.equal(titles("SHARED  memory")[0], "Shared memory ile tiling");
  assert.ok(titles("shared memory").includes("Bank conflict"));
  assert.ok(titles("warp 32").includes("Warp"));
  assert.equal(titles("shared", "parallel-computing")[0], "Shared memory ile tiling");
  assert.equal(titles("   "), null);
  assert.deepEqual(titles("texture"), []);
});

test("the class whose main starts a Java program", () => {
  assert.deepEqual(mainClass("class Node { int k; class In {} }\npublic class Main {\n  static class Pair {}\n  public static void main(String[] a) {}\n}\nclass Late {}"), { name: "Main", full: "Main" });
  assert.deepEqual(mainClass("package shop;\n// class No { static void main(\nrecord P(int x) {}\nclass Go { static void main(String[] a) { String s = \"class X {\"; } }"), { name: "Go", full: "shop.Go" });
  assert.equal(mainClass("void main() { }").name, "Main");
});

test("a program goes to the real compiler with its files and flags, and its answer comes back clean", async (c) => {
  const lines = (s) => s.split("\n").map((text) => ({ text })), sent = [];
  let reply;
  c.mock.method(globalThis, "fetch", async (url, o) => { sent.push({ url, ...JSON.parse(o.body) }); return Response.json(reply); });
  reply = { code: 1, didExecute: true, stdout: lines("Ağaç"), stderr: lines("Exception in thread \"main\" java.lang.IllegalStateException: x\n\tat Main.main(Main.java:3)\n\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)\n\tat Launch__.main(example.java:12)"), buildResult: { code: 0 } };
  const java = await compileAndRun("java", [["Main.java", "class Main { public static void main(String[] a) {} }"], ["a.txt", "1\n"]], { flags: "-Xlint", stdin: "5\n" });
  assert.deepEqual([java.ok, java.code, java.out], [true, 1, "Ağaç"]);
  assert.equal(java.err, "Exception in thread \"main\" java.lang.IllegalStateException: x\n\tat Main.main(Main.java:3)");
  assert.match(sent[0].source, /Class\.forName\("Main"\)/); assert.deepEqual(sent[0].files.map((f) => f.filename), ["Main.java", "a.txt"]);
  assert.equal(sent[0].options.userArguments, "-Xlint Main.java"); assert.equal(sent[0].options.executeParameters.stdin, "5\n");
  reply = { code: 1, didExecute: false, stdout: [], stderr: [], buildResult: { code: 1, stderr: lines("\x1b[01m<source>:2:3:\x1b[m error: expected ';'") } };
  const cc = await compileAndRun("c", [["main.c", "int main"], ["b.h", ""], ["b.c", ""]], { flags: "-Wall" });
  assert.equal(cc.ok, false); assert.deepEqual(cc.list, [{ file: "main.c", line: 2, kind: "error", text: "expected ';'" }]);
  reply = { code: 0, stdout: [], stderr: lines("<source>(3): warning #177-D: unused"), asm: lines("host"), devices: { PTX: { asm: lines(".visible .entry k()\n{\n}") } } };
  const cu = await compileOnly("cuda", [["k.cu", "__global__ void k() {}"]], { flags: "-O2" });
  assert.deepEqual([cu.ok, cu.text, cu.devices], [true, "k.cu(3): warning #177-D: unused", { PTX: ".visible .entry k()\n{\n}" }]);
  assert.ok(sent.every((x) => x.allowStoreCodeDebug === false));
  assert.equal(sent[1].options.userArguments, "-Wall b.c"); assert.equal(sent[1].source, "int main");
});

test("Python in colours: every character stays, comments and texts are found", () => {
  const src = "import numpy as np  # say\ndef f(x):\n    return f\"{x:.2f}\" + '#no' + str(1e-3)", l = python(src);
  assert.equal(l.map((x) => x.map(([, s]) => s).join("")).join("\n"), src);
  const of = (c) => l.flat().filter(([k]) => k === c).map(([, s]) => s);
  assert.deepEqual([of("c"), of("s"), of("n"), of("k"), of("m")], [["# say"], ["f\"{x:.2f}\"", "'#no'"], ["1e-3"], ["import", "as", "def", "return"], ["f"]]);
});
