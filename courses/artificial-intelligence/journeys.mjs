const box = (page, title) => page.locator("section.fig", { hasText: title }).first();
const run = async (tool, times = 60) => { for (let i = 0; i < times; i++) { const next = tool.getByRole("button", { name: "Next step" }); if (await next.isDisabled()) return; await next.click(); } };

export default {
  async "a typed game tree is pruned to its value"(open) {
    const page = await open("alpha-beta.en.html"), tool = box(page, "Game tree");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("textbox", { name: "Tree" }).fill("[[6 9 4] [3 8 7] [5 5 2]]");
    await run(tool);
    await tool.getByText("7 / 9").first().waitFor();
  },
  async "a wall sends the search round it"(open) {
    const page = await open("lab.en.html"), tool = box(page, "Searching a maze");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByText("the cheapest").waitFor();
    await tool.getByRole("button", { name: "Greedy" }).click();
    await tool.getByText("cost of the path").waitFor();
  },
  async "a sentence becomes clauses while it is typed"(open) {
    const page = await open("lab.en.html"), tool = box(page, "Turn it into CNF");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByLabel("Sentence").fill("~(P & Q) -> R");
    await tool.getByText("P ∨ R", { exact: true }).first().waitFor();
    await tool.getByText("Q ∨ R", { exact: true }).first().waitFor();
  },
  async "a proof with variables ends at the empty clause"(open) {
    const page = await open("first-order-resolution.en.html"), tool = box(page, "Proof by refutation");
    await tool.scrollIntoViewIfNeeded();
    await run(tool);
    await tool.getByText("The empty clause").first().waitFor();
  },
  async "a question can be solved step by step"(open) {
    const page = await open("astar.html"), tool = box(page, "Bu konudan sınırsız soru");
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
