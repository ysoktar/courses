import assert from "node:assert/strict";

export default {
  async "a generator question is marked and shows its solution"(open) {
    const page = await open("drill.html");
    const box = page.locator(".dr-answer input");
    await box.waitFor();
    await box.fill("-123456");
    await box.press("Enter");
    await page.locator(".say.no").waitFor();
    await page.getByRole("button", { name: "Çözümü göster" }).click();
    assert.ok(await page.locator(".steps-out li").count() > 0);
  },
  async "the mock exam is marked and the best score stays"(open) {
    const page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
    assert.notEqual(await page.evaluate(() => Object.keys(localStorage).find((k) => k.includes("chem-mock-midterm"))), undefined);
  },
  async "a studied topic shows on the course page and the platform page"(open) {
    const page = await open("gases.html");
    await page.locator(".studied input").first().check();
    await page.goto(new URL("index.html", page.url()).href);
    await page.getByText("20 konunun 1 tanesini çalıştınız.").waitFor();
    await page.goto(new URL("../index.html", page.url()).href);
    await page.getByText("1 sayfa bitti").waitFor();
  },
};
