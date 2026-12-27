// Site structure: every page in the navigation exists, every internal link and #anchor resolves, every widget exists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { headingIds } from "../../../scripts/lib/html.mjs";
import { NAV } from "../../../site/machine-learning/js/nav.js";

const site = join(import.meta.dirname, "../../../site/machine-learning");
const pages = readdirSync(site).filter((f) => f.endsWith(".html"));
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(join(site, p), "utf8")]));
const widgets = readFileSync(join(site, "js", "widgets.js"), "utf8");

test("every navigation entry has a page with the right data-page", () => {
  const ids = NAV.flatMap((p) => p.items.map((it) => it.id));
  assert.ok(ids.length >= 15);
  for (const id of ids) {
    const f = id === "index" ? "index.html" : `${id}.html`;
    assert.ok(html[f], `missing page ${f}`);
    assert.match(html[f], new RegExp(`data-page="${id}"`), f);
  }
});

test("every data-widget is implemented", () => {
  for (const [p, src] of Object.entries(html)) for (const m of src.matchAll(/data-widget="([^"]+)"/g))
    assert.ok(new RegExp(`W\\.${m[1]} = `).test(widgets), `${p}: unknown widget ${m[1]}`);
});

test("quizzes have a valid answer and options", () => {
  for (const [p, src] of Object.entries(html)) for (const m of src.matchAll(/<div class="quiz" data-answer="(\d)">([\s\S]*?)<\/ol>/g)) {
    const n = (m[2].match(/<li/g) || []).length;
    assert.ok(Number(m[1]) >= 1 && Number(m[1]) <= n, `${p}: answer ${m[1]} of ${n}`);
  }
});

test("nothing on the site is tied to the calendar of one term", () => {
  // exam days, rooms and due dates of a past term and the name of a term make the site look out of date
  const dated = /\b(Güz|Bahar|Fall|Spring) 20\d\d|\bbu dönem\b|this term\b|\b\d{1,2} (Eylül|Ekim|Kasım|Aralık|September|October|November|December|Sep|Oct|Nov|Dec)\b|finalde (yok|var)\b|not on the final\b|data-widget="countdown"/i;
  for (const [p, src] of Object.entries(html)) assert.doesNotMatch(src, dated, p);
  assert.doesNotMatch(JSON.stringify(NAV), dated);
});

// English copies: <id>.en.html next to every <id>.html, with the same sections in the same order
const enPages = pages.filter((p) => p.endsWith(".en.html"));

test("every page has an English copy that is marked as English and mirrors the Turkish sections", () => {
  assert.equal(enPages.length * 2, pages.length);
  for (const p of enPages) {
    const id = p.replace(".en.html", "");
    assert.match(html[p], /<html lang="en">/, p);
    assert.match(html[p], new RegExp(`data-page="${id}"`), p);
    assert.deepEqual(headingIds(html[p]), headingIds(html[`${id}.html`]), `${p}: headings differ from the Turkish page (run node scripts/en-ids.mjs)`);
    const tr = [...html[`${id}.html`].matchAll(/data-widget="([^"]+)"/g)].map((m) => m[1]);
    const en = [...html[p].matchAll(/data-widget="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(en, tr, `${p}: widgets differ from the Turkish page`);
  }
});

// Proper names keep their Turkish letters, and text marked lang="tr" (the Turkish names in the glossary) is Turkish on purpose; anything else with ğ, ı, ş or İ is text left untranslated.
const TURKISH_NAMES = /^(BİL|Yumuşak|Türkçe|İngilizce)$/;
test("English pages contain no untranslated Turkish", () => {
  for (const p of enPages) {
    const text = html[p].replace(/<script[\s\S]*?<\/script>/g, "").replace(/<span[^>]*lang="tr"[^>]*>[^<]*<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/data-[a-z-]+="[^"]*"/g, "");
    const left = [...new Set(text.match(/[\p{L}']*[ğışĞİŞ][\p{L}']*/gu) || [])].filter((w) => !TURKISH_NAMES.test(w));
    assert.deepEqual(left, [], `${p}: Turkish words left`);
  }
});

