import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();
const TEXT = "textarea[aria-label='Java kodu'], textarea[aria-label='Java code']";

export default {
  async "a scraper is written in the lab; the requests and the manners are shown"(open) {
    const page = await open("lab.en.html"), box = page.locator("section.fig", { has: page.locator(TEXT) }).first(), code = box.locator(TEXT);
    await box.scrollIntoViewIfNeeded(); await code.waitFor();
    await code.fill('import org.jsoup.*;\npublic class Main {\n  public static void main(String[] args) throws Exception {\n    for (int i = 1; i <= 2; i++)\n      System.out.println(Jsoup.connect("https://bookshelf.example/books?page=" + i).get().select("article").size());\n  }\n}');
    await box.getByRole("button", { name: /Run/ }).first().click();
    await box.locator(".jout", { hasText: /8\s+8/ }).waitFor();
    assert.equal(await box.locator(".net tbody tr").count(), 2);
    await box.getByText("pretended to be a browser").waitFor();
  },
  async "the practice browser follows a link and shows the source"(open) {
    const page = await open("lab.html"), box = tool(page, "Deneme ağının tarayıcısı");
    await box.locator(".bpage a", { hasText: "Kitaplar" }).first().click();
    await box.locator(".bpage article").nth(7).waitFor();
    await box.getByRole("button", { name: "Kaynak" }).click();
    await box.getByText('class="kitap').first().waitFor();
  },
  async "a selector shows what it picks"(open) {
    const page = await open("selectors.en.html"), box = tool(page, "Selector bench");
    await box.scrollIntoViewIfNeeded();
    await box.locator("input").first().fill("article.sale h3");
    await box.getByText("The Island Behind the Fog").first().waitFor();
    await box.locator("input").first().fill("article.nothing");
    await box.getByText("No element matches.").waitFor();
  },
  async "an exercise fails at first and passes with the solution"(open) {
    const page = await open("projects.en.html"), box = page.locator("section.fig", { hasText: "class Contents" }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.locator(".no, .bad").first().waitFor();
    await box.getByRole("button", { name: "Solution" }).click();
    const lines = await box.locator(".jcode:not(:has(textarea)) .jl").allTextContents(), text = lines.join("\n").replaceAll("\u200b", "");
    await box.locator("textarea").first().fill(text.slice(text.lastIndexOf("import java.util.*;")));
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.getByText("✓ All 5 tests pass.").waitFor();
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("http.html");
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
