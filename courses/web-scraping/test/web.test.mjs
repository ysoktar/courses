// What the pages stand on: the HTML reader, the selectors, the database, the invented network, robots.txt and the small models.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createWorld, parseRobots, robotsAllow } from "../../../site/web-scraping/js/world.js";
import { crawlSteps, herd, normal, schedule } from "../../../site/web-scraping/js/lib/plans.js";
import { parseHtml, parseXml, select, textOf } from "../../../site/shared/java/html.js";
import { absUrl, joinUrl } from "../../../site/shared/java/web.js";
import { library } from "../../../site/shared/java/index.js";
import "../../../site/shared/java/sql.js";

const texts = (html, q) => select(parseHtml(html), q).map(textOf);

test("broken HTML is repaired as a browser does it", () => {
  assert.deepEqual(texts("<ul><li>a<li>b</ul>", "li"), ["a", "b"]);
  assert.deepEqual(texts("<p>one<p>two<div>three</div>", "p"), ["one", "two"]);
  assert.deepEqual(texts("<table><tr><td>1<td>2</table>", "tbody > tr > td"), ["1", "2"]);
  assert.deepEqual(texts("<b>x &amp; y &lt;z&gt; &#350;</b>", "b"), ["x & y <z> Ş"]);
  assert.equal(select(parseHtml("<p>a</p>"), "html > body > p").length, 1);
  assert.equal(select(parseHtml("<!-- <p>no</p> --><script>'<p>'</script>"), "p").length, 0);
});
test("selectors", () => {
  const html = '<div id=d><p class="a b">1</p><p class=a>2</p><span>3</span><p>4 <i lang="tr-TR">x</i></p></div>';
  for (const [q, want] of [[".a.b", ["1"]], [".a:not(.b)", ["2"]], ["#d > p", ["1", "2", "4 x"]], ["p + span", ["3"]], ["p ~ p", ["2", "4 x"]], ["p:has(i)", ["4 x"]], ["p:contains(4)", ["4 x"]], ["[lang^=tr]", ["x"]], ["p:nth-child(2)", ["2"]], ["p:last-child", ["4 x"]], ["span, .b", ["1", "3"]], ["p:nth-of-type(3)", ["4 x"]], ["[class~=b]", ["1"]]]) assert.deepEqual(texts(html, q), want, q);
  for (const bad of ["p >", ".", "p[", ":nope"]) assert.throws(() => select(parseHtml(html), bad), undefined, bad);
});
test("XML keeps its names and has no html around it", () => {
  const d = parseXml("<?xml version='1.0'?><urlset><url><loc>a</loc></url><Url/></urlset>");
  assert.deepEqual([select(d, "loc").length, select(d, "body").length], [1, 0]);
});
test("relative addresses", () => {
  for (const [b, l, w] of [["https://a.example/x/y.html", "z", "https://a.example/x/z"], ["https://a.example/x/y.html", "/z", "https://a.example/z"], ["https://a.example/x/y/", "../z", "https://a.example/x/z"], ["https://a.example/x?a=1", "?b=2", "https://a.example/x?b=2"], ["https://a.example/x", "//b.example/z", "https://b.example/z"]]) assert.equal(absUrl(b, l), w);
  // java.net.URI drops the last part of the path here, and so must URI.resolve in the page
  assert.equal(joinUrl("https://a.example/x?a=1", "?b=2"), "https://a.example/?b=2");
});
test("robots.txt: one group, the longest rule, Allow on a tie", () => {
  const r = parseRobots("User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /*?s=\nDisallow: /x$\n\nUser-agent: Bot\nCrawl-delay: 2\nDisallow: /b\n"), ok = (who, p) => robotsAllow(r, who, p).allowed;
  assert.deepEqual([ok("X", "/a"), ok("X", "/a/b/c"), ok("X", "/l?s=1"), ok("X", "/x"), ok("X", "/xy"), ok("X", "/")], [false, true, false, false, true, true]);
  assert.deepEqual([ok("Bot/1.0", "/a"), ok("Bot/1.0", "/b"), robotsAllow(r, "bot", "/").delay], [true, false, 2]);
  assert.equal(robotsAllow(parseRobots("User-agent: *\nDisallow: /p\nAllow: /p"), "X", "/p").allowed, true);
});
for (const en of [false, true]) test(`every link inside the ${en ? "English" : "Turkish"} network leads to a page`, () => {
  const w = createWorld(en), start = `https://${en ? "bookshelf" : "kitaplik"}.example/`, seen = new Set([start]), queue = [start]; let at = 0;
  while (queue.length && seen.size < 400) {
    const u = queue.shift(), r = w.handle({ method: "GET", url: new URL(u), headers: new Map(), body: null, at: (at += 2000) });
    if (r.fail || /flaky|arizali/.test(u)) continue;
    assert.ok([200, 301, 302].includes(r.status), `${u}: ${r.status}`);
    if (r.status !== 200 || !/html/.test(new Map(r.headers).get("Content-Type"))) continue;
    for (const a of select(parseHtml(r.body), "a[href]")) { const v = absUrl(u, a.attrs.get("href")).replace(/#.*/, ""); if (/^https:/.test(v) && !/(ay|month)=/.test(v) && !seen.has(v)) { seen.add(v); queue.push(v); } }
  }
  assert.ok(seen.size > 60 && !queue.length, `${seen.size}`);
});
test("the models behind the tools", () => {
  const plain = crawlSteps(), loose = crawlSteps({ seen: false }), trap = crawlSteps({ trap: true });
  assert.equal(plain.end, "empty"); assert.equal(loose.end, "limit"); assert.equal(trap.end, "limit");
  assert.ok([...plain.steps.at(-1).visits.values()].every((n) => n === 1));
  assert.equal(normal("/2?sira=ad#x"), "/2");
  const most = (o) => Math.max(...herd(o).load.slice(1));
  assert.ok(most({ plan: "exp", jitter: true }) < most({ plan: "exp" }) && most({ plan: "exp" }) <= most({ plan: "now" }));
  const one = schedule({ workers: 1 }), four = schedule({ workers: 4 }), eight = schedule({ workers: 8 });
  assert.ok(four.total < one.total / 2 && four.total - eight.total < 200 && four.gap >= 1000);
  assert.ok(schedule({ workers: 12, hosts: 1, pages: 16 }).total >= 15000);
});
test("the database answers as SQLite does", async (t) => {
  let Real; try { Real = (await import("node:sqlite")).DatabaseSync; } catch { t.skip("no node:sqlite"); return; }
  const { Database } = await import("../../../site/shared/java/sql.js"), a = new Real(":memory:"), b = new Database();
  const both = (sql) => { const get = (f) => { try { return JSON.stringify(f()); } catch { return "error"; } }; return [get(() => a.prepare(sql).all().map((r) => Object.values(r))), get(() => (b.run(sql).rows ?? []).map((r) => r.map((v) => (typeof v === "bigint" ? Number(v) : v))))]; };
  for (const sql of ["CREATE TABLE b (id INTEGER PRIMARY KEY, t TEXT NOT NULL, y INTEGER)", "CREATE TABLE p (b INTEGER, d TEXT, a REAL, PRIMARY KEY (b, d))", "INSERT INTO b VALUES (1,'x',2001),(2,'y',NULL),(3,'O''H',2020)", "INSERT INTO p VALUES (1,'a',10.5),(1,'b',9.0),(2,'a',7.25),(2,'b',7.25)"]) { a.exec(sql); b.run(sql); }
  for (const sql of ["SELECT * FROM b ORDER BY t DESC", "SELECT t FROM b WHERE y IS NULL", "SELECT count(*), count(y), min(y), max(t) FROM b", "SELECT b.t, p.a FROM b JOIN p ON p.b = b.id WHERE p.d = 'b' ORDER BY p.a", "SELECT b.t, p.a FROM b LEFT JOIN p ON p.b = b.id AND p.d = 'a' ORDER BY b.id", "SELECT b, min(a) FROM p GROUP BY b HAVING min(a) = max(a)", "SELECT t FROM b WHERE t LIKE '%h%'", "SELECT t FROM b WHERE id IN (1, 3) AND NOT y > 2010", "SELECT DISTINCT a FROM p WHERE a BETWEEN 7 AND 10 ORDER BY 1", "SELECT id * 2 + 1 AS n FROM b ORDER BY n LIMIT 1 OFFSET 1", "INSERT INTO b VALUES (1,'z',1)", "INSERT INTO b (id) VALUES (9)", "INSERT INTO p VALUES (1,'a',3) ON CONFLICT (b, d) DO UPDATE SET a = excluded.a", "SELECT a FROM p WHERE b = 1 ORDER BY d", "UPDATE b SET y = y + 1 WHERE y IS NOT NULL", "SELECT y FROM b ORDER BY id", "DELETE FROM p WHERE a > 7.0", "SELECT * FROM p", "SELECT nope FROM b"]) { const [x, y] = both(sql); assert.equal(y, x, sql); }
});
test("the library itself is right Java, every method body included", () => {
  for (const src of ["import java.net.*;", "import java.sql.*;", "import java.net.*;\nimport java.sql.*;"]) {
    const l = library(src), found = [];
    const go = (d) => { for (const m of [...d.methods, ...d.ctors]) if (!m.checked && !m.native && !m.mods.has("abstract")) { l.body(m); for (const e of [...l.errors, ...l.flow]) if (!e.seen) { e.seen = 1; found.push(`${d.name}.${m.name}: ${e.message}`); } } d.inner.forEach(go); };
    l.tops.forEach(go);
    assert.deepEqual(found, []);
  }
});
test("the selectors offered on the pages pick something there", () => {
  let n = 0;
  for (const en of [false, true]) {
    const w = createWorld(en), src = readFileSync(new URL(`../../../site/web-scraping/selectors${en ? ".en" : ""}.html`, import.meta.url), "utf8"); let at = 0;
    for (const [, path, list] of src.matchAll(/data-widget="selector"(?: data-path="([^"]*)")? data-try="([^"]*)"/g)) {
      const r = w.handle({ method: "GET", url: new URL(path ?? (en ? "/books" : "/kitaplar"), `https://${en ? "bookshelf" : "kitaplik"}.example`), headers: new Map(), body: null, at: (at += 5000) });
      for (const q of list.replaceAll("&gt;", ">").split(" ;; ")) { n++; assert.ok(select(parseHtml(r.body), q).length, `${en} ${path}: ${q}`); }
    }
  }
  assert.ok(n >= 20, `${n}`);
});
test("no translation marks are left on a page, and the coloured HTML is whole", () => {
  const dir = new URL("../../../site/web-scraping/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) {
    const s = readFileSync(new URL(f, dir), "utf8");
    assert.doesNotMatch(s, /\[\[[^\]\n]*\||\{\{|‹|(?<!<i )class="j-/, f);
  }
});
