import assert from "node:assert/strict";

const box = (page, title) => page.locator("section.fig", { hasText: title }).first();

export default {
  async "a guess is tested ten thousand times, and the exact value then shows"(open) {
    const page = await open("index.en.html"), tool = box(page, "Guess first");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: "10 000" }).click();
    await tool.getByText("0.507", { exact: false }).first().waitFor();
  },
  async "a region is dragged: the probability follows"(open) {
    const page = await open("joint-densities.html"), tool = page.locator("section.fig", { hasText: "Koyu yer daha yoğun" }).first();
    await tool.scrollIntoViewIfNeeded();
    const value = tool.locator(".stat, .tile, [class*=stat]").first(), before = await value.textContent();
    await tool.locator("input[type=range]").first().press("ArrowLeft");
    await tool.locator("input[type=range]").first().press("ArrowLeft");
    await page.waitForFunction(([el, x]) => el.textContent !== x, [await value.elementHandle(), before]);
  },
  async "the test of a mean changes its decision with the side"(open) {
    const page = await open("lab.en.html"), tool = box(page, "A test about a mean");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByText("Reject H₀.", { exact: true }).waitFor();
    await tool.getByText("μ ≠ μ₀", { exact: true }).click();
    await tool.getByText("Do not reject H₀.", { exact: true }).waitFor();
  },
  async "an answer may be typed as a fraction"(open) {
    const page = await open("events.en.html"), type = page.locator(".dr-q"), next = page.getByRole("button", { name: /New question/ });
    await next.scrollIntoViewIfNeeded();
    for (let i = 0; i < 80 && !/two numbers differ by/.test(await type.textContent()); i++) await next.click();
    const d = Number(/differ by (\d)/.exec(await type.textContent())[1]);
    await page.locator(".tool-body input, section.fig input").last().fill(`${2 * (6 - d)}/36`);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.locator(".steps-out li").first().waitFor();
    assert.equal(await page.locator(".say.ok, .ok").count() > 0, true);
  },
  async "the mock exam is marked topic by topic"(open) {
    const page = await open("mock-exams.html");
    await page.getByRole("button", { name: "Sınavı başlat" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Bitir ve puanla" }).first().click();
    await page.getByText("Bunlara yeniden bakın:").or(page.getByText("yeniden bakın", { exact: false })).first().waitFor();
  },
};
