// What belongs to no single course: the home page, search across courses, moving between courses, offline use, the zips.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COURSES, ROOT } from "./lib/courses.mjs";
import { OFFLINE } from "./lib/offline.mjs";

const PHONE = { width: 390, height: 844 };
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme ?? "");

export default {
  async "the home page lists every course and remembers where you stopped"(open) {
    const page = await open("index.html");
    assert.equal(await page.locator(".hub-course").count(), COURSES.length);
    assert.equal(await page.locator("#hub-continue").isVisible(), false);
    await page.locator(".hub-course", { hasText: "Paralel" }).click();
    await page.waitForURL(/parallel-computing\/index\.html/);
    await page.goto(new URL("l8-streams.html", page.url()).href);
    await page.locator(".course-menu > summary").click();
    await page.locator(".course-menu-panel a").first().click();
    await page.locator("#hub-continue a").first().click();
    await page.waitForURL(/parallel-computing\/l8-streams\.html/);
  },
  async "one search covers all courses"(open) {
    const page = await open("en/index.html");
    await page.keyboard.press("/");
    await page.keyboard.type("normalization");
    await page.locator(".search-item", { hasText: /normal/i }).first().waitFor();
    const urls = await page.locator(".search-item").evaluateAll((all) => all.map((a) => a.href));
    assert.ok(urls.some((u) => u.includes("/database-systems/en/")), urls.join("\n"));
    await page.keyboard.press("Enter");
    await page.waitForURL(/(database-systems|machine-learning|graph-theory|parallel-computing)\//);
  },
  async "the search is an ordinary box: it stays in place, the page behind it stays usable"(open) {
    for (const size of [{ width: 1440, height: 850 }, { width: 390, height: 800 }]) for (const path of ["index.html", "graph-theory/index.html"]) {
      const page = await open(path); await page.setViewportSize(size);
      const box = page.locator(".search-box"), panel = page.locator(".search-panel");
      await box.click();
      assert.ok(await panel.isHidden(), "nothing opens before something is typed");
      const before = await box.boundingBox();
      await page.keyboard.type("gra");
      await page.locator(".search-item").first().waitFor();
      const now = await box.boundingBox(), list = await panel.boundingBox();
      for (const side of ["x", "y", "width"]) assert.ok(Math.abs(now[side] - before[side]) <= 1, `${side}: ${before[side]} → ${now[side]} at ${size.width} px`);
      assert.ok(now.width > 180 && list.y >= now.y + now.height && list.y - now.y - now.height < 12 && list.x >= 0 && list.x + list.width <= size.width, `the list hangs under the box: ${path} at ${size.width} px`);
      assert.equal(await page.locator("dialog[open]").count(), 0);
      await page.keyboard.press("Escape");
      assert.ok(await panel.isHidden());
      await box.click(); await page.locator(".search-item").first().waitFor();
      await page.mouse.click(5, size.height - 5);
      assert.ok(await panel.isHidden(), "a click on the page closes the list");
    }
  },
  async "search inside a course ignores Turkish letters and starts with that course"(open) {
    const page = await open("machine-learning/index.html");
    await page.keyboard.press("/");
    await page.keyboard.type("cok katmanli");
    const first = page.locator(".search-item[href*=html]").first();
    await first.waitFor();
    assert.match(await first.evaluate((a) => a.href), /machine-learning/);
  },
  async "language and theme follow the reader from course to course"(open) {
    const page = await open("database-systems/index.html");
    await page.locator(".site-header .theme-btn").click();
    const chosen = await theme(page);
    assert.ok(chosen);
    await page.locator(".site-header a.lang-btn").click();
    await page.waitForURL(/database-systems\/en\//);
    await page.locator(".course-menu > summary").click();
    for (const name of ["Graph", "Parallel", "Machine"]) {
      await page.locator(".course-menu-panel a", { hasText: name }).click();
      await page.locator("h1").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.lang), "en", name);
      assert.equal(await theme(page), chosen, name);
      await page.locator(".course-menu > summary").click();
    }
  },
  async "an opened course works without internet"(open) {
    const page = await open("parallel-computing/index.html", { serviceWorkers: "allow", viewport: PHONE });
    await page.locator("#offline-status", { hasText: "✓" }).waitFor({ timeout: 30_000 });
    await page.context().setOffline(true);
    await page.goto(new URL("en/l5-tiling.html#ozet", page.url()).href.replace("#ozet", ""));
    await page.locator(".sidebar a[aria-current]").first().waitFor({ state: "attached" });
    await page.goto(new URL("../../index.html", page.url()).href);
    await page.locator(".hub-course").first().waitFor();
  },
  async "renamed pages forward, other addresses get a helpful page"(open) {
    const page = await open("machine-learning/index.html", {}, /404/);
    await page.goto(new URL("deneme-final.en.html", page.url()).href);
    await page.waitForURL(/mock-exams\.en\.html#final$/);
    await page.goto(new URL("../parallel-computing/en/final-calc.html", page.url()).href);
    await page.waitForURL(/parallel-computing\/en\/calculations\.html$/);
  },
  async "the downloadable copies run from files"(open) {
    const dir = mkdtempSync(join(tmpdir(), "courses-zip-"));
    try {
      for (const [id, { zip, folder }] of Object.entries(OFFLINE)) {
        execFileSync("unzip", ["-q", join(ROOT, "dist", id, zip), "-d", dir]);
        const page = await open(`file://${dir}/${folder}/index.html`);
        await page.waitForURL(new RegExp(`${id}/index\\.html$`));
        await page.locator(".sidebar a[aria-current]").first().waitFor({ state: "attached" });
        await page.keyboard.press("/");
        await page.keyboard.type(id === "machine-learning" ? "perceptron" : "barrier");
        await page.locator(".search-item[href*=html]").first().click();
        await page.waitForURL((u) => !u.href.endsWith("index.html"));
        await page.locator(".sidebar a[aria-current]").first().waitFor({ state: "attached" });
        await page.waitForFunction(() => !document.querySelector("[data-widget], [data-learning]:not(.learning-widget)"));
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
};
