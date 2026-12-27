import assert from "node:assert/strict";

export default {
  async "a SQL box runs a query on MySQL in the browser"(open) {
    for (const lang of ["", "en/"]) {
      const page = await open(`${lang}lab.html`);
      page.setDefaultTimeout(60_000);
      const run = page.getByRole("button", { name: lang ? /^▶?\s*Run/ : /^▶?\s*Çalıştır/ }).first();
      await run.click();
      await page.locator(".content table td").first().waitFor();
      assert.ok(await page.locator(".content table td").count() > 0);
    }
  },
  async "the ER studio turns a diagram into tables"(open) {
    const page = await open("er-studio.html#example=company");
    await page.locator("svg", { hasText: "EMPLOYEE" }).first().waitFor();
    await page.getByText(/CREATE TABLE/).first().waitFor({ state: "attached" });
  },
};
