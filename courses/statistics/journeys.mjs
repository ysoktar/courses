import assert from "node:assert/strict";

const box = (page, title) => page.locator("section.fig", { hasText: title }).first();

export default {
  async "samples pile up and the statistic gets a distribution"(open) {
    const page = await open("index.en.html"), tool = box(page, "pile up the statistic");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: "1000 samples" }).click();
    await tool.getByText(/100[01]/).first().waitFor();
  },
  async "a test changes its decision with the side"(open) {
    const page = await open("test-mean.en.html"), tool = page.locator("section.fig", { hasText: "H₁" }).first(), body = tool.locator(".tool-body");
    await tool.scrollIntoViewIfNeeded();
    await body.getByText("Reject H₀", { exact: false }).first().waitFor();
    await tool.getByText("<", { exact: true }).click();
    await body.getByText("Do not reject H₀", { exact: false }).first().waitFor();
  },
  async "the method finder leads to a formula and its page"(open) {
    const page = await open("chooser.en.html"), tool = box(page, "Method finder");
    await tool.getByRole("button", { name: "two means" }).click();
    for (let i = 0; i < 4 && !(await tool.locator(".found").count()); i++) await tool.getByRole("button").last().click();
    assert.match(await tool.locator(".found a").first().getAttribute("href"), /test-two-means/);
  },
  async "a question can be solved step by step"(open) {
    const page = await open("test-paired.html"), tool = box(page, "Bu konudan sınırsız soru");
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
