import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();

export default {
  async "a spreadsheet cell works out a formula, and says what is wrong with one"(open) {
    const page = await open("excel.html"), box = tool(page, "Hesap tablosu hücresi"), cell = box.locator("input").first(), go = box.getByRole("button", { name: "Hesapla" });
    await box.scrollIntoViewIfNeeded();
    await cell.fill("=BD(0,01;60;-450)"); await go.click(); await box.getByText("20.229,77").waitFor();
    await cell.fill("=NPER(0,02;0;5000;10000)"); await go.click(); await box.getByText("20.229,77").waitFor({ state: "detached" });
  },
  async "a margin account is closed before the price recovers, and paying in keeps it open"(open) {
    const page = await open("futures.html"), box = tool(page, "Kaldıraçlı hesap");
    await box.scrollIntoViewIfNeeded(); await box.getByText("kapatıldı").first().waitFor();
    await box.getByRole("button", { name: "teminatı tamamla" }).click(); assert.equal(await box.getByText("kapatıldı").count(), 0);
  },
  async "a card is sorted into the group it belongs to"(open) {
    const page = await open("project.html"), box = tool(page, "Projenin hesabına girer mi?");
    await box.scrollIntoViewIfNeeded();
    const left = async () => Number(/Kalan: (\d+)/.exec(await box.textContent())?.[1]), n = await left(); assert.ok(n >= 5);
    // A card put in the wrong group goes to the back, so one group's button is pressed until a card of that group comes up.
    for (let i = 0; i < n && (await left()) === n; i++) await box.getByRole("button", { name: "hesaba katılır", exact: true }).click();
    assert.equal(await left(), n - 1);
  },
  async "a generator question is solved, and the mock exam is marked"(open) {
    let page = await open("compounding.html");
    await page.getByRole("button", { name: "Çözümü göster" }).last().click(); await page.locator(".steps-out li").first().waitFor();
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
