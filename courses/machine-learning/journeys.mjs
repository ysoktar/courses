import assert from "node:assert/strict";
const box = (page, title) => page.locator("section.fig", { hasText: title }).first();

export default {
  async "a typed formula becomes a network that agrees with it"(open) {
    const page = await open("mlp-design.en.html"), tool = box(page, "Type a formula");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("textbox").first().fill("x1 | (x2 & !x3)");
    await tool.getByText("8 inputs", { exact: false }).first().waitFor();
  },
  async "a robot finds the best action of every square"(open) {
    const page = await open("q-learning.html"), tool = box(page, "Robot haritayı bilmeden öğreniyor");
    await tool.scrollIntoViewIfNeeded();
    for (let i = 0; i < 4; i++) await tool.getByRole("button", { name: "5000 adım" }).click();
    await tool.getByText("11 / 11").first().waitFor();
  },
  async "every topic ends with questions to answer in writing"(open) {
    const page = await open("svm.html"), asks = page.locator(".problem.ask");
    assert.ok(await asks.count() >= 2);
    await asks.first().locator("summary").click();
    await asks.first().locator("details .katex").first().waitFor();
  },
  async "a question can be solved step by step"(open) {
    const page = await open("entropy.html"), tool = box(page, "Bu konudan sınırsız soru");
    await tool.scrollIntoViewIfNeeded();
    await tool.getByRole("button", { name: "Çözümü göster" }).click();
    await tool.locator(".steps-out li").first().waitFor();
  },
  async "the open half of a mock exam is marked step by step"(open) {
    const page = await open("mock-exams.html"), exam = box(page, "Final denemesi");
    await exam.getByRole("button", { name: "Sınavı başlat" }).click();
    await exam.locator("textarea").first().fill("Gizli katmanda VEYA, çıkışta VE");
    await exam.getByRole("button", { name: "Bitir ve puanla" }).first().click();
    await exam.getByText("Gizli katmanda VEYA, çıkışta VE").first().waitFor();
    await exam.getByText("0 / 44 puan").waitFor();
    await exam.locator(".mock-q.open input[type=checkbox]").first().check();
    await exam.getByText("1 / 44 puan").waitFor();
  },
  async "a topic marked as studied counts on the course page and the platform page"(open) {
    const page = await open("what-is-ml.html");
    await page.locator(".studied input").first().check();
    await page.goto(new URL("index.html", page.url()).href);
    await page.getByText("49 konunun 1 tanesini", { exact: false }).waitFor();
    await page.goto(new URL("../index.html", page.url()).href);
    await page.getByText("1 sayfa bitti").waitFor();
  },
  async "a Python program shows its recorded output; without a connection the page says how to run it elsewhere"(open) {
    const page = await open("entropy.en.html"), asked = [], box = page.locator("section.fig", { has: page.getByLabel("Python code") }).first();
    await page.context().route("https://cdn.jsdelivr.net/**", (route) => { asked.push(route.request().url()); return route.abort(); });
    await box.scrollIntoViewIfNeeded();
    await box.locator(".jout", { hasText: "0.459" }).waitFor(); assert.equal(asked.length, 0);
    await box.getByLabel("Python code").fill("print(1)");
    await box.getByRole("button", { name: /Run/ }).click();
    await box.getByText("Python could not be loaded").waitFor(); await box.getByText("python main.py").waitFor();
    await box.getByRole("button", { name: "Reset" }).click();
    await box.locator(".jout", { hasText: "0.459" }).waitFor();
  },
};
