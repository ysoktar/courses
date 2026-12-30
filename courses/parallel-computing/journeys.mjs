import assert from "node:assert/strict";

const LANGS = ["", "en/"];
export default {
  async "coalescing widget: stride and offset change the segments"(open) {
    for (const lang of LANGS) {
      const page = await open(`${lang}coalescing.html`);
      const w = page.locator(".learning-widget", { has: page.locator(".learning-lanes") }), segments = w.locator(".learning-seg"), stride = w.getByLabel("stride", { exact: true }), offset = w.getByLabel("offset", { exact: true });
      assert.equal(await segments.count(), 4);
      await stride.selectOption("32");
      assert.equal(await segments.count(), 32);
      assert.ok((await w.locator(".learning-fact").allInnerTexts()).some((f) => /128 \/ 1024/.test(f)), "efficiency 128 / 1024");
      await stride.selectOption("1");
      await offset.fill("1");
      await offset.dispatchEvent("change");
      assert.equal(await segments.count(), 5, "offset 1 crosses a boundary");
      const lane = w.locator(".learning-lane").nth(8);
      await lane.locator("span").first().click(); // on the text: the button must not rebuild it under the pointer
      assert.equal(await lane.getAttribute("aria-pressed"), "true");
    }
  },
  async "a matrix cell and its line of code light each other up"(open) {
    for (const lang of LANGS) {
      const page = await open(`${lang}l4-hierarchy.html`), w = page.locator(".learning-widget", { has: page.locator(".learning-cell") }).first();
      const cell = w.locator(".learning-cell").first();
      await cell.hover();
      assert.ok(await w.locator(".learning-code-line.is-lit").count() > 0);
      await cell.click();
      assert.equal(await cell.getAttribute("aria-pressed"), "true");
    }
  },
  async "the cheat sheet fills exactly two A4 sides"(open) {
    for (const lang of LANGS) {
      const page = await open(`${lang}cheatsheet.html`, { viewport: { width: 1000, height: 1200 } });
      assert.equal(await page.locator("[data-copy-card]").count(), 15);
      for (const side of ["front", "back"]) {
        await page.click(`[data-copy-view="${side}"]`);
        const [w, height, rendered] = await page.locator(`.copy-sheet-page[data-sheet="${side}"]`).evaluate((e) => [Math.round(e.getBoundingClientRect().width), e.scrollHeight, e.getBoundingClientRect().height]);
        assert.ok(w === 794 && height <= 1121 && height <= rendered + 2, `${lang}${side}: ${w} × ${height}`);
      }
    }
  },
  async "mock exam: blanks and grid questions are scored"(open) {
    for (const lang of LANGS) {
      const page = await open(`${lang}mock-exam.html`);
      assert.equal(await page.locator(".mock-question").count(), 12);
      const code = page.locator('[data-question="cuda-kernel"]'), trace = page.locator('[data-question="trace-single"]');
      await code.locator(".mock-inline-input").first().fill("blockIdx.x*blockDim.x+threadIdx.x");
      await code.locator(".mock-actions button").nth(1).click();
      await code.locator(".mock-feedback").waitFor();
      const cell = trace.locator('.mock-grid-cell[aria-label*="1"][aria-label*="6"]').first();
      await cell.click();
      assert.equal(await cell.getAttribute("aria-pressed"), "true");
      await trace.locator(".mock-actions button").nth(1).click();
      await trace.locator(".mock-feedback").waitFor();
    }
  },
  async "algorithm figures: scan steps, sparse formats and the cost estimate answer the reader"(open) {
    for (const lang of LANGS) {
      const scan = await open(`${lang}scan.html`), w = scan.locator(".wgt").first();
      const next = w.locator("button").last();
      for (let i = 0; i < 4; i++) await next.click();
      assert.equal(await next.isDisabled(), true);
      assert.match((await w.locator("tr").last().innerText()).replace(/\s+/g, " "), /exclusive 0 2 3 7 10 10 15 16/);
      await w.locator("input").fill("1 1 1 1");
      assert.equal(await w.locator("input").getAttribute("aria-invalid"), "true");
      for (const page of ["compaction", "sorting", "sparse", "cost-model"]) {
        const p = await open(`${lang}${page}.html`), f = p.locator(".wgt").first(), before = await f.innerText();
        const pick = f.locator("select").last();
        if (await pick.count()) {
          const values = await pick.locator("option").evaluateAll((o) => o.map((x) => x.value)), now = await pick.inputValue();
          await pick.selectOption(values.find((v) => v !== now));
        } else await f.locator("button").last().click();
        assert.notEqual(await f.innerText(), before, `${lang}${page}`);
      }
    }
  },
};
