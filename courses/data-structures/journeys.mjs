import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "an insertion plays, and its last step is the result"(open) {
    const page = await open("avl-trees.en.html"), box = tool(page, "Run an operation");
    await box.scrollIntoViewIfNeeded();
    await box.locator("input.ds-in").first().fill("54");
    await box.getByRole("button", { name: "Insert", exact: true }).click();
    await box.locator(".stepper button, .steps button").first().waitFor();
    await box.locator("input[type=range]").first().fill("99").catch(() => {});
    await box.locator(".ds-note", { hasText: /./ }).waitFor();
    assert.ok(await box.locator("svg .nd, svg g").count() > 5);
  },
  async "with “Let me do it” the reader points to the next place"(open) {
    const page = await open("search-trees.html"), box = tool(page, "Bir işlem çalıştırın");
    await box.scrollIntoViewIfNeeded();
    await box.getByLabel("Kendim yapayım").check();
    await box.locator("input.ds-in").first().fill("48");
    await box.getByRole("button", { name: "Ara", exact: true }).click();
    await box.locator(".ds-note", { hasText: "Tıklayın" }).waitFor();
    await box.locator("svg text", { hasText: /^88$/ }).first().click({ force: true });
    await box.locator(".ds-note", { hasText: "Orası değil" }).waitFor();
    await box.locator("svg text", { hasText: /^17$/ }).first().click({ force: true });
    await page.waitForTimeout(100);
  },
  async "an exercise fails its tests at first and passes with the solution"(open) {
    const page = await open("avl-trees.en.html"), box = page.locator("section.fig", { has: page.getByRole("button", { name: /Run the tests/ }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.locator(".no, .bad").first().waitFor();
    await box.getByRole("button", { name: "Solution" }).click();
    const all = (await box.locator(".jcode:not(:has(textarea)) .jl").allTextContents()).join("\n").replaceAll("\u200b", "");
    await box.locator("textarea").first().fill(all.slice(all.lastIndexOf("class Node")));
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.getByText("✓ All 7 tests pass.").waitFor();
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("trees.html");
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
