// The shared core: heading ids, search, page paths and the HTML reader of the build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { slug, uniqueId } from "../site/shared/js/headings.js";
import { COURSES, courseOf, languagesOf, pagePath } from "../site/shared/js/courses.js";
import { entriesOf, find, fold } from "../site/shared/js/search.js";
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
  assert.equal(at("machine-learning", "w1-intro", "en", "x"), "machine-learning/w1-intro.en.html#x");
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
