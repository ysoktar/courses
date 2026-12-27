import assert from "node:assert/strict";

const box = (page, title) => page.locator("section.fig", { hasText: title }).first();

export default {
  async "an algorithm runs on the reader's own graph"(open) {
    const page = await open("dijkstra.en.html"), tool = page.locator("section.fig", { has: page.getByRole("button", { name: "Run", exact: true }) }).first();
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: "Run", exact: true }).waitFor();
    await tool.locator("input[type=text], input:not([type])").first().fill("AB2 BC2 AC9");
    await tool.getByRole("button", { name: "Run", exact: true }).click();
    await tool.locator("input[type=range]").first().fill("99").catch(() => {});
    await tool.getByText("the queue is empty", { exact: false }).or(tool.locator(".ds-note", { hasText: /./ })).first().waitFor();
    assert.ok(await tool.locator("svg g").count() > 3);
  },
  async "with “Let me do it” a wrong place is refused"(open) {
    const page = await open("graph-search.html"), tool = page.locator("section.fig", { has: page.getByLabel("Kendim yapayım") }).first();
    await tool.scrollIntoViewIfNeeded();
    await tool.getByLabel("Kendim yapayım").check();
    await tool.getByRole("button", { name: "Çalıştır", exact: true }).click();
    await tool.locator(".ds-note", { hasText: "Tıklayın" }).waitFor();
    await tool.locator("svg text", { hasText: /^H$/ }).first().click({ force: true });
    await tool.locator(".ds-note", { hasText: "Orası değil" }).waitFor();
  },
  async "a design problem fails its tests at first and passes with the solution"(open) {
    const page = await open("problems.en.html"), tool = box(page, "Peak: ");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: /Run the tests/ }).click();
    await tool.locator(".no, .bad").first().waitFor();
    await tool.locator("textarea").first().fill("Peak(A, n)\n  low = 1;  high = n\n  while low < high\n    m = floor((low + high) / 2)\n    if A[m] < A[m + 1]  low = m + 1\n    else  high = m\n  return low");
    await tool.getByRole("button", { name: /Run the tests/ }).click();
    await tool.getByText("✓ All 5 tests pass.").waitFor();
  },
  async "the lab runs what is typed and counts its lines"(open) {
    const page = await open("lab.html"), tool = page.locator("section.fig").first();
    await tool.scrollIntoViewIfNeeded();
    await tool.locator("textarea").first().fill("F(n)\n  s = 0\n  for i = 1 to n\n    s = s + i\n  return s");
    await tool.locator("input").first().fill("F(100)");
    await tool.getByRole("button", { name: /Çalıştır/ }).click();
    await tool.getByText("5050").first().waitFor();
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("spanning-trees.html");
    const options = page.locator(".dr-options button"), solved = page.locator(".steps-out li"), next = page.getByRole("button", { name: /Yeni soru/ });
    await next.scrollIntoViewIfNeeded();
    for (let i = 0; i < 40 && !(await options.count()); i++) await next.click();
    for (let i = 0; i < 4 && !(await solved.count()); i++) await options.nth(i).click();
    assert.ok(await solved.count() > 0);
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
