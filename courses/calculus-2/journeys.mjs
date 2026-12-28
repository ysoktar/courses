import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "a solid follows the formula, and a formula that cannot be read is explained"(open) {
    const page = await open("disks.html"), box = tool(page, "Döndürme atölyesi"), cell = box.locator("input").first();
    await box.scrollIntoViewIfNeeded(); await box.getByText("45,2389").first().waitFor();
    await cell.fill("x+"); assert.equal(await cell.getAttribute("aria-invalid"), "true");
    await cell.fill("x+2"); assert.equal(await cell.getAttribute("aria-invalid"), null);
  },
  async "two paths refute a limit"(open) {
    const page = await open("limits-2d.html"), box = tool(page, "giden yollar"), cell = box.locator("input").first();
    await box.scrollIntoViewIfNeeded(); await box.getByText("limit yok").waitFor();
    await cell.fill("x^3/(x^2+y^2)"); await box.getByText("aynı sayıyı veriyor").waitFor();
  },
  async "an iterated integral is worked out, and a limit in the wrong place is refused"(open) {
    const page = await open("triple.html"), box = tool(page, "Katlı integral denetleyicisi"), cells = box.locator("input");
    await box.scrollIntoViewIfNeeded(); await cells.first().fill("1");
    await box.locator(".katex", { hasText: "6" }).last().waitFor();
    await cells.nth(2).fill("z"); await box.getByText("Sınırlardan biri okunamadı").waitFor();
  },
  async "a generator question is marked and solved, and the mock exam is marked"(open) {
    let page = await open("arc-length.html"); const box = tool(page, "Bu konudan sınırsız soru");
    await box.scrollIntoViewIfNeeded(); await box.getByRole("button", { name: "Çözümü göster" }).click(); await box.locator(".steps-out li").first().waitFor();
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
