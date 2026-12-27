import assert from "node:assert/strict";

export default {
  async "practice questions show typeset solutions"(open) {
    for (const f of ["soru-bankasi.html", "soru-bankasi.en.html"]) {
      const page = await open(f);
      await page.waitForFunction(() => !document.querySelector("[data-widget]"));
      assert.ok(await page.evaluate(() => [...document.styleSheets].some((s) => s.href?.includes("katex"))));
    }
  },
  async "a week marked as studied shows on the course page and the platform page"(open) {
    const page = await open("w1-intro.html");
    await page.locator(".studied input, .studied button").first().click();
    assert.ok(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("studied:"))));
    await page.goto(new URL("../index.html", page.url()).href);
    await page.getByText("1 sayfa bitti").waitFor();
  },
};
