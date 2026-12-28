import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "a right solution is confirmed, a wrong one is refused"(open) {
    const page = await open("laplace-ivp.html"), box = tool(page, "Çözüm denetleyicisi"), cell = box.locator("input").nth(1);
    await box.scrollIntoViewIfNeeded(); await cell.fill("2t"); await box.getByText("bu bir çözümdür").waitFor();
    await cell.fill("2t+1"); await box.getByText("bu bir çözümdür").waitFor({ state: "detached" }); assert.equal(await box.locator(".say.no").count(), 1);
  },
  async "the picture of a system is named after its matrix"(open) {
    const page = await open("complex-eigenvalues.html"), box = tool(page, "Faz düzlemi");
    await box.scrollIntoViewIfNeeded(); await box.getByText("sarmal", { exact: true }).waitFor();
    await box.getByRole("button", { name: "(0 −4; 1 0)" }).click(); await box.getByText("merkez", { exact: true }).waitFor();
  },
  async "a generator question is solved, and the mock exam is marked"(open) {
    let page = await open("undetermined.html"); const box = tool(page, "Bu konudan sınırsız soru");
    await box.scrollIntoViewIfNeeded(); await box.getByRole("button", { name: "Çözümü göster" }).click(); await box.locator(".steps-out li").first().waitFor();
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
