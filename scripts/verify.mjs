// Opens every page of the built site in Chromium, in every language, and reports what a reader would trip over: script
// errors, failed requests, links to missing pages or sections, sideways scrolling. Run it with `npm run verify`.
//   node scripts/verify.mjs [--only <text in the address>] [--dark] [--shots <folder>] [--site]
// --site checks the development server instead of dist/. Playwright must be installed (npm i -g playwright).
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { COURSES, languagesOf, pagePath, pagesOf, spanishPages } from "./lib/courses.mjs";
import { serve } from "./serve.mjs";

const { values: args } = parseArgs({ options: { only: { type: "string", default: "" }, dark: { type: "boolean", default: false }, shots: { type: "string" }, site: { type: "boolean", default: false } } });
const { chromium } = createRequire(import.meta.url)("playwright");
const WIDTHS = [[1366, 850], [390, 844]];
const DEAD = "[data-widget], [data-learning]:not(.learning-widget), .err"; // tools that did not start; a running tool drops the mark
/** The frame and the tools load their code after the page: wait for them, however busy the machine. What is still missing after 15 s is broken. */
const started = (page) => page.waitForFunction((q) => (!document.body.dataset.page || document.querySelector(".site-header, .topbar, main.hub")) && ![...document.querySelectorAll(q)].some((e) => !e.closest("template")), DEAD, { timeout: 15000 }).catch(() => {});

const paths = ["index.html", "en/index.html"];
for (const course of COURSES) for (const lang of languagesOf(course)) {
  const pages = course.layout === "app" ? [{ id: "index" }, { id: "home" }, ...await spanishPages()] : await pagesOf(course, lang);
  paths.push(...pages.map((p) => pagePath(course, p.id, lang)));
}
if (!args.only) paths.push("spanish/final.html");
const todo = paths.filter((p) => p.includes(args.only));

const server = await serve(args.site ? "site" : "dist"), base = `http://localhost:${server.address().port}/courses/`;
const browser = await chromium.launch();
const problems = [], links = new Map(), anchors = new Map(); // address without hash → ids seen in the page
const report = (path, text) => { problems.push(`${path}: ${text}`); };
if (args.shots) mkdirSync(args.shots, { recursive: true });

async function check(page, path) {
  const errors = [], onConsole = (m) => { if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 300)} ${m.location().url ?? ""}`); };
  const onError = (e) => errors.push(`error: ${String(e.stack ?? e).slice(0, 400)}`), onBad = (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); };
  page.on("console", onConsole); page.on("pageerror", onError); page.on("response", onBad);
  for (const [i, [width, height]] of WIDTHS.entries()) {
    await page.setViewportSize({ width, height });
    if (i === 0) { await page.goto(base + path, { waitUntil: "load" }); await started(page); await page.waitForTimeout(250); } else await page.waitForTimeout(120);
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= w + 1) return null;
      const el = [...document.querySelectorAll("body *")].find((e) => { const r = e.getBoundingClientRect(); return r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== "fixed"; });
      return `${document.documentElement.scrollWidth} px of ${w}${el ? `, first: <${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}">` : ""}`;
    });
    if (over) report(path, `scrolls sideways at ${width}: ${over}`);
    if (args.shots) await page.screenshot({ path: join(args.shots, `${path.replace(/[/?#=]+/g, "_")}-${width}${args.dark ? "-dark" : ""}.png`) });
  }
  const seen = await page.evaluate((dead) => ({ ids: [...document.querySelectorAll("[id]")].map((e) => e.id), links: [...document.querySelectorAll("a[href]")].map((a) => new URL(a.getAttribute("href"), document.baseURI).href), title: document.title, h1: !!document.querySelector("h1"),
    frame: ((n) => (document.querySelector(".site-header, .topbar, main.hub") && n < 2 || !document.body.dataset.page ? "" : `${n} times`))(document.querySelectorAll(".site-header").length),
    dead: [...document.querySelectorAll(dead)].filter((e) => !e.closest("template")).map((e) => e.dataset.widget ?? e.dataset.learning ?? e.textContent.slice(0, 80)) }), DEAD);
  if (!seen.h1) report(path, "no <h1>");
  if (seen.frame) report(path, `the frame was built ${seen.frame}`);
  for (const w of seen.dead) report(path, `not mounted: ${w}`);
  const key = (base + path).replace(/#.*/, "");
  if (!path.includes("#/")) anchors.set(key, new Set(seen.ids));
  // "#/…" is a route of the Spanish app and "#name=value" the state of a tool; neither is a section
  for (const l of new Set(seen.links)) if (l.startsWith(base) && !/#(?:\/|\w+=)/.test(l) && !(l.startsWith(`${key}#`) && seen.ids.includes(decodeURIComponent(l.slice(key.length + 1))))) (links.get(l) ?? links.set(l, []).get(l)).push(path);
  for (const e of new Set(errors)) report(path, e);
  page.off("console", onConsole); page.off("pageerror", onError); page.off("response", onBad);
}

const queue = [...todo];
await Promise.all(Array.from({ length: Math.min(12, 3 * availableParallelism()) }, async () => {
  const context = await browser.newContext({ colorScheme: args.dark ? "dark" : "light", serviceWorkers: "block" });
  const page = await context.newPage();
  while (queue.length) {
    const path = queue.shift();
    try { await check(page, path); } catch (e) { report(path, `could not be checked: ${e.message}`); }
  }
  await context.close();
}));

// links: the page must exist; the section must exist on it (in either language of a page that switches in place)
for (const [link, from] of links) {
  const [address, hash] = link.split("#"), bare = address.replace(/\?.*/, "").replace(/\/$/, "/index.html");
  const pages = [...anchors].filter(([k]) => k.replace(/\?.*/, "") === bare);
  if (!pages.length) { const res = await fetch(address); await res.body?.cancel(); if (!res.ok) report(from[0], `link to ${res.status} ${link}`); continue; }
  if (hash && !pages.some(([, ids]) => ids.has(decodeURIComponent(hash)))) report(from[0], `link to a missing section: ${link.slice(base.length)}`);
}

await browser.close();
server.close();
console.log(problems.length ? problems.sort().join("\n") : "No problems.");
console.log(`${todo.length} pages at ${WIDTHS.map((w) => w[0]).join(" and ")} px, ${links.size} links, ${problems.length} problems`);
process.exitCode = problems.length ? 1 : 0;
