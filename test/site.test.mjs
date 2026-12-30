// Rules every course follows: pages and links exist, scripts parse and their imports resolve, the search data is sound.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import vm from "node:vm";
import { COURSES, languagesOf, pageFile, pagesOf, SITE } from "../scripts/lib/courses.mjs";
import { searchData } from "../scripts/lib/search-index.mjs";
import { siteFiles } from "../scripts/lib/site.mjs";

const files = siteFiles(), list = [...files.keys()];
const html = new Map();
for (const f of list) if (f.endsWith(".html") && f !== "404.html") html.set(f, String(await files.get(f).read()));
const ids = (f) => new Set([...html.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
// headings made by scripts (exercise boxes, the list of corrections) are followed by scripts/verify.mjs in the browser
const comments = /<!--[\s\S]*?-->/g;
const made = (f) => /\.zip$/.test(f) || f.includes("/vendor/mysql/"); // written by the build, or by `npm run engine`

for (const course of COURSES.filter((c) => c.layout !== "app")) for (const lang of languagesOf(course)) {
  test(`${course.id} (${lang}): the site map and the page files match`, async () => {
    const pages = await pagesOf(course, lang);
    assert.ok(pages.length > 15);
    assert.equal(new Set(pages.map((p) => p.id)).size, pages.length, "a page is listed twice");
    for (const p of pages) {
      const file = `${course.id}/${pageFile(course, p.id, lang)}`;
      assert.ok(html.has(file), `missing ${file}`);
      assert.match(html.get(file), new RegExp(`<body[^>]*data-page="${p.id}"`), file);
      assert.ok(p.title, `${file}: title in the site map`);
    }
  });
}

test("no text uses the long dash", () => {
  const maths = ["shared/js/search.js", "combinatorics/js/lib/proof.js", "graph-theory/js/errata.js"], found = []; // they read it in what others typed
  for (const f of list) if (/\.(?:html|js|css|json)$/.test(f) && !f.includes("/vendor/") && !f.startsWith("shared/search/") && !maths.includes(f)) for (const line of String(files.get(f).read()).split("\n")) if (/—(?!["'])|&mdash;/.test(line)) found.push(`${f}: ${line.trim().slice(0, 120)}`);
  assert.deepEqual(found, []);
});

test("every page loads the shared start script and starts a module", () => {
  for (const [f, s] of html) {
    if (f.includes("/i18n/") || f === "spanish/final.html") continue;
    assert.match(s, /<script src="(?:\.\.\/)*shared\/js\/boot\.js"/, f);
    assert.match(s, /<script type="module"/, f);
  }
});

test("no formula is served as raw TeX or typeset inside an attribute", () => {
  for (const [f, page] of html) {
    if (f.startsWith("graph-theory/")) continue; // runs KaTeX in the browser
    const s = page.replace(/ data-(?:try|files|vars|line)="[^"]*"/g, ""); // commands for a terminal: $x is a variable there
    if (!s.includes('class="katex')) assert.doesNotMatch(s.replace(comments, "").replace(/<(script|pre|code)\b[\s\S]*?<\/\1>/g, "").replace(/<[^>]*>/g, ""), /\\\((?:.*?)\\\)|\\\[(?:.*?)\\\]/, `${f}: a formula, but the course is not in TYPESET (scripts/lib/pages.mjs)`);
    if (!s.includes("katex")) { assert.doesNotMatch(s.replace(comments, "").replace(/<(script|pre|code|annotation)\b[\s\S]*?<\/\1>/g, ""), /\$[A-Za-z](?:[^$<\n\w][^$<\n]*)?\$/, f); continue; }
    assert.doesNotMatch(s, /="[^"<]*<span class="katex/, f);
    assert.doesNotMatch(s.replace(comments, "").replace(/<(script|pre|code|annotation)\b[\s\S]*?<\/\1>/g, "").replace(/<[^>]*>/g, ""), /\\[()[\]]|\$[A-Za-z\\][^$\n]*\$/, f);
  }
});

test("links, images, stylesheets and #sections resolve", () => {
  for (const [f, s] of html) {
    const base = f.includes("/i18n/tr/pages/") ? f.replace("i18n/tr/pages/", "") : f; // shown inside the page of that name
    for (const [, raw] of s.replace(comments, "").replace(/<(script|template|pre)\b(?![^>]*src=)[\s\S]*?<\/\1>/g, "").matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      if (/^(?:[a-z]+:|\/\/)/i.test(raw) || raw === "#" || raw.includes("${")) continue;
      const [address, hash] = raw.split("#"), path = address.replace(/\?.*/, "");
      let target = path ? normalize(join(dirname(base), decodeURIComponent(path))) : base;
      if (target === "." || target.endsWith("/")) target = join(target, "index.html");
      if (made(target)) continue;
      assert.ok(files.has(target), `${f}: ${raw}`);
      if (hash && html.has(target) && !/[=/]/.test(hash) && !/^ex\d+$/.test(hash) && !target.endsWith("/notebook-check.html")) assert.ok(ids(target).has(decodeURIComponent(hash)), `${f}: no section ${raw}`);
    }
  }
});

test("every script parses and its imports exist", () => {
  const scripts = readdirSync(SITE, { recursive: true }).filter((f) => f.endsWith(".js"));
  assert.ok(scripts.length > 100);
  for (const f of scripts) {
    const src = readFileSync(join(SITE, f), "utf8");
    const imports = [...src.matchAll(/^(?:import|export)\s[^"';]*?from\s*["'](\.[^"']+)["']|^import\s*["'](\.[^"']+)["']|import\(["'](\.[^"']+)["']\)/gm)].map((m) => m[1] ?? m[2] ?? m[3]);
    for (const spec of imports) assert.ok(existsSync(join(SITE, dirname(f), spec)), `${f} imports ${spec}`);
    if (!/^(?:import|export)\b/m.test(src)) assert.doesNotThrow(() => new vm.Script(`(async()=>{${src}\n})`), f);
  }
});

test("shared code never reaches into a course", () => {
  for (const f of readdirSync(join(SITE, "shared"), { recursive: true }).filter((x) => /\.(js|css)$/.test(x)))
    for (const [, spec] of readFileSync(join(SITE, "shared", f), "utf8").matchAll(/(?:from|@import)\s*["'](\.[^"']+)["']/g))
      assert.ok(normalize(join("shared", dirname(f), spec)).startsWith("shared"), `shared/${f}: ${spec}`);
});

for (const course of COURSES) for (const lang of languagesOf(course)) {
  test(`search data of ${course.id} (${lang}) points to pages and sections that exist`, async () => {
    const { pages, sections, terms } = await searchData(course, lang);
    assert.ok(pages.length > 15 && sections.length > 80 && terms.length > 20, `${pages.length} pages, ${sections.length} sections, ${terms.length} terms`);
    for (const [name, , def, page] of terms) assert.ok(name && page && typeof def === "string", name);
    if (course.layout === "app") return;
    // a term defined by a script (the glossary pages) has no id in the file; the walk in the browser covers those
    for (const [p, hash, head, text] of sections) {
      const file = `${course.id}/${pageFile(course, pages[p][0], lang)}`;
      if (hash) assert.ok(ids(file).has(hash), `${file}#${hash}`);
      if (course.id === "web-scraping" && /[;{>]/.test(text)) continue; // its programs and examples are about markup and regular expressions
      assert.doesNotMatch((head + text).replaceAll("#include <span>", ""), /<\/?(?:p|div|span|a|strong|code)\b|\\[()[\]]/, `${file}#${hash}: markup left in the text`);
    }
  });
}

test("forwarded addresses lead to pages and sections that exist", () => {
  const src = readFileSync(join(SITE, "404.html"), "utf8");
  const MOVED = vm.runInNewContext(`(${src.match(/var MOVED = (\{[\s\S]*?\n {2}\});/)[1]})`);
  for (const [id, map] of Object.entries(MOVED)) for (const [from, to] of Object.entries(map)) for (const lang of ["tr", "en"]) {
    const course = COURSES.find((c) => c.id === id), [page, hash] = to.split("#"), file = `${id}/${pageFile(course, page, lang)}`;
    assert.ok(!html.has(`${id}/${pageFile(course, from, lang)}`), `${from} still exists`);
    assert.ok(html.has(file), `${from} → ${file}`);
    if (hash) assert.ok(ids(file).has(hash), `${from} → ${file}#${hash}`);
  }
});

test("a course that shows code blocks loads their styles", () => {
  // without them every line of a block runs on in one line
  for (const course of COURSES) {
    const shows = [...html].some(([f, text]) => f.startsWith(`${course.id}/`) && text.includes('class="jcode'));
    if (shows) assert.match(readFileSync(join(SITE, course.id, "css/style.css"), "utf8"), /shared\/css\/java\.css/, course.id);
  }
});
