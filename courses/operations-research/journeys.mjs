import assert from "node:assert/strict";

const box = (page, title) => page.locator("section.fig", { hasText: title }).first();

export default {
  async "a typed model is drawn and solved"(open) {
    const page = await open("lab.en.html"), tool = page.locator("section.fig").first();
    await tool.locator("textarea").fill("max 2x1 + 5x2\nx1 + 2x2 <= 16\nx1 + x2 <= 11\nx2 - x1 <= 2");
    await tool.getByText("38", { exact: true }).first().waitFor();
  },
  async "the simplex method is stepped to the optimum"(open) {
    const page = await open("simplex.en.html"), tool = page.locator('[data-widget="simplex"] section.fig, section.fig:has(input[type=range])').first();
    await tool.scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) { const next = tool.getByRole("button", { name: "Next step" }); if (await next.isDisabled()) break; await next.click(); }
    await tool.locator(".tab").getByText("1320").first().waitFor();
  },
  async "a wrong model is answered with a plan that proves it"(open) {
    const page = await open("lab.en.html"), tool = page.locator("#cases ~ * section.fig, #cases ~ section.fig").first();
    await tool.scrollIntoViewIfNeeded();
    await tool.locator("textarea").fill("max 90x1 + 100x2\n3x1 + 2x2 <= 36\n20x1 + 30x2 <= 340");
    await tool.getByRole("button", { name: "Check" }).click();
    const said = await tool.innerText();
    await tool.locator("textarea").fill("max 90x1 + 100x2\n3x1 + 2x2 <= 36\n20x1 + 30x2 <= 340\nx2 <= 9");
    await tool.getByRole("button", { name: "Check" }).click();
    assert.notEqual(await tool.innerText(), said);
  },
  async "a question can be solved step by step"(open) {
    const page = await open("dual-simplex.html"), tool = box(page, "Bu konudan sınırsız soru");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: "Çözümü göster" }).click();
    await tool.locator(".steps-out li").first().waitFor();
  },
  async "the mock exam is marked topic by topic"(open) {
    const page = await open("mock-exams.html");
    await page.getByRole("button", { name: "Sınavı başlat" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Bitir ve puanla" }).first().click();
    await page.getByText("yeniden bakın", { exact: false }).first().waitFor();
  },
};
