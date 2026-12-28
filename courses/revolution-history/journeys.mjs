import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "events are put in order and the right order is shown"(open) {
    const page = await open("republic.en.html"), box = tool(page, "Put them in order");
    await box.scrollIntoViewIfNeeded();
    const rows = box.locator(".ord li"), n = await rows.count(); assert.ok(n >= 3);
    const before = await rows.first().textContent(); await rows.first().getByRole("button").last().click();
    assert.notEqual(await rows.first().textContent(), before);
    await box.getByRole("button", { name: "Check" }).click();
    await box.locator(".ord .tl-more").nth(n - 1).waitFor();
  },
  async "a date is read in three calendars"(open) {
    const page = await open("measures.en.html"), box = page.locator("section.fig", { has: page.locator("input[type=date]") }).first();
    await box.scrollIntoViewIfNeeded(); await box.locator("input[type=date]").fill("1909-04-13");
    await box.getByText(/31 (March|Mart) 1325/).first().waitFor();
  },
  async "the timeline hides its dates and shows them again"(open) {
    const page = await open("chronology.html"), box = tool(page, "Zaman çizelgesi");
    await box.scrollIntoViewIfNeeded(); await box.getByRole("button", { name: "Tarihleri gizle" }).click();
    const hidden = box.locator(".tl-date.hide"), n = await hidden.count(); assert.ok(n > 50);
    await hidden.first().click(); assert.equal(await hidden.count(), n - 1);
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("republic.html");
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
