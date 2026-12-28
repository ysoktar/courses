const box = (page, title) => page.locator("section.fig", { hasText: title }).first();
const run = async (tool, times = 40) => { for (let i = 0; i < times; i++) { const next = tool.getByRole("button", { name: "Next step" }); if (await next.isDisabled()) return; await next.click(); } };

export default {
  async "a typed integer program is searched to its optimum"(open) {
    const page = await open("lab.en.html"), tool = box(page, "The branch and bound tree");
    await tool.scrollIntoViewIfNeeded();
    await tool.locator("textarea").fill("max 9x1 + 5x2\n4x1 + 6x2 <= 36\n4x1 + x2 <= 14");
    await run(tool);
    await tool.getByText("38").first().waitFor();
  },
  async "a transportation table is improved step by step"(open) {
    const page = await open("transportation-simplex.en.html"), tool = page.locator("section.fig:has(.tr-tab)").first();
    await tool.scrollIntoViewIfNeeded();
    await run(tool);
    await tool.getByText("750").first().waitFor();
  },
  async "the wrong tour is not taken for a tour"(open) {
    const page = await open("routing.en.html"), tool = box(page, "An assignment or a tour?");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByText("There are subtours").waitFor();
    await tool.getByRole("button", { name: "Shortest tour" }).click();
    await tool.getByText("A single tour").waitFor();
  },
  async "a question can be solved step by step"(open) {
    const page = await open("assignment.html"), tool = box(page, "Bu konudan sınırsız soru");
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
