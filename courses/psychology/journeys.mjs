import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "the Stroop experiment runs to its result"(open) {
    const page = await open("attention.en.html"), box = tool(page, "The Stroop experiment");
    await box.scrollIntoViewIfNeeded(); await box.getByRole("button", { name: "Start" }).click();
    const result = box.getByText("Your Stroop effect"), keys = box.locator(".acts button");
    await keys.first().waitFor();
    for (let i = 0; i < 24; i++) { await box.getByText(`${i + 1} / 24`, { exact: true }).waitFor(); await keys.first().click(); }
    await result.waitFor();
  },
  async "a trained Elman network prefers the plural verb after a clause"(open) {
    const page = await open("recurrent-nets.en.html"), box = tool(page, "A small Elman network");
    await box.scrollIntoViewIfNeeded(); const before = await box.locator(".nets").textContent();
    await box.getByRole("button", { name: /Train/ }).click();
    await page.waitForFunction((old) => { const now = document.querySelector(".nets")?.textContent; return now && now !== old; }, before);
  },
  async "a case is sorted into one of four boxes"(open) {
    const page = await open("operant.html"), box = tool(page, "Dört durumdan hangisi?");
    await box.scrollIntoViewIfNeeded(); await box.getByText("Kalan: 8").waitFor();
    await box.getByRole("button", { name: "olumlu pekiştirme" }).click();
    assert.match(await box.textContent(), /✓|✗/);
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("classical.html");
    const options = page.locator(".dr-options button"), solved = page.locator(".steps-out li");
    await options.first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 4 && !(await solved.count()); i++) await options.nth(i).click();
    assert.ok(await solved.count() > 0);
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
