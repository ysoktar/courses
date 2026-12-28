import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "a derivative is worked out step by step, and a formula that cannot be read is explained"(open) {
    const page = await open("rules.html"), box = tool(page, "Adım adım türev"), cell = box.locator("input").first();
    await box.scrollIntoViewIfNeeded();
    await cell.fill("x^2 sin x"); await box.getByText("çarpım kuralı").first().waitFor();
    await cell.fill("ln(x^2+1)"); await box.getByText("zincir kuralı").first().waitFor(); assert.equal(await box.getByText("çarpım kuralı").count(), 0);
    await cell.fill("x^2 +"); assert.equal(await cell.getAttribute("aria-invalid"), "true");
  },
  async "an antiderivative is checked by differentiating it"(open) {
    const page = await open("lab.html"), box = tool(page, "İntegral denetleyicisi"), cells = box.locator("input");
    await box.scrollIntoViewIfNeeded();
    await cells.nth(0).fill("x e^x"); await cells.nth(1).fill("x e^x"); await box.locator(".no, .bad").first().waitFor();
    await cells.nth(1).fill("(x-1)e^x"); await box.getByText("cevabınız doğru").waitFor();
  },
  async "a root is cornered by halving"(open) {
    const page = await open("continuity.html"), box = tool(page, "Kökü köşeye sıkıştırmak");
    await box.scrollIntoViewIfNeeded(); await box.getByRole("button", { name: "10 adım" }).click();
    await box.locator("tbody tr").last().getByText(/^0,792/).first().waitFor();
  },
  async "a generator question is marked and solved, and the mock exam is marked"(open) {
    let page = await open("chain-rule.html"); const box = tool(page, "Bu konudan sınırsız soru");
    await box.scrollIntoViewIfNeeded(); await box.locator("input").first().fill("98765"); await box.getByRole("button", { name: "Denetle" }).click();
    await box.getByRole("button", { name: "Çözümü göster" }).click(); await box.locator(".steps-out li").first().waitFor();
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
