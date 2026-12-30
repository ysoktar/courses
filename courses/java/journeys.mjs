import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();
const TEXT = ".jedit textarea, textarea[aria-label='Java kodu'], textarea[aria-label='Java code']";

export default {
  async "a program is changed, runs, and its error is explained"(open) {
    const page = await open("lab.html"), code = page.locator(TEXT).first();
    await code.waitFor();
    await code.fill('public class Main {\n  public static void main(String[] args) {\n    int[] a = {3, 4};\n    System.out.println("sum " + (a[0] + a[1]));\n  }\n}');
    await page.getByRole("button", { name: /Çalıştır/ }).first().click();
    await page.locator(".jout", { hasText: "sum 7" }).waitFor();
    await code.fill('public class Main {\n  public static void main(String[] args) {\n    int x = "a";\n  }\n}');
    await page.getByRole("button", { name: /Çalıştır/ }).first().click();
    await page.getByText("incompatible types").first().waitFor();
  },
  async "an exercise fails its tests at first and passes with the solution"(open) {
    const page = await open("recursion.en.html"), box = page.locator("section.fig", { has: page.getByRole("button", { name: /Run the tests/ }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.locator(".no, .bad").first().waitFor();
    await box.getByRole("button", { name: "Solution" }).click();
    const lines = await box.locator(".jcode:not(:has(textarea)) .jl").allTextContents(), text = lines.join("\n").replaceAll("\u200b", "");
    await box.locator("textarea").first().fill(text.slice(text.lastIndexOf("class Brackets")));
    await box.getByRole("button", { name: /Run the tests/ }).click();
    await box.getByText("✓ All 6 tests pass.").waitFor();
  },
  async "a window opens, and its button works"(open) {
    const page = await open("gui.en.html"), box = tool(page, "Run it and press the button");
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run/ }).click();
    for (let i = 0; i < 2; i++) await box.locator(".jwin").getByRole("button", { name: "+1" }).click();
    await box.locator(".jwin").getByText("2", { exact: true }).waitFor();
  },
  async "with the locks in one order the two threads never block each other"(open) {
    const page = await open("synchronization.en.html"), box = tool(page, "Two forks");
    await box.scrollIntoViewIfNeeded();
    const next = box.getByRole("button", { name: "Another schedule" });
    for (let i = 0; i < 30 && !(await box.getByText("Deadlock").count()); i++) await next.click();
    assert.equal(await box.getByText("Deadlock").count(), 1);
    await box.locator("select").first().selectOption({ index: 1 });
    for (let i = 0; i < 8; i++) { await next.click(); assert.equal(await box.getByText("Deadlock").count(), 0); }
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("polymorphism.html");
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
  async "the real Java gets the program only when its button is pressed"(open) {
    const page = await open("lab.en.html"), sent = [];
    await page.route("https://godbolt.org/**", async (route) => { sent.push(route.request().postDataJSON()); await route.fulfill({ json: { code: 3, didExecute: true, stdout: [{ text: "from the real one" }], stderr: [], buildResult: { code: 0, stderr: [] } }, headers: { "Access-Control-Allow-Origin": "*" } }); });
    const box = page.locator("section.fig", { has: page.getByRole("button", { name: "Real Java" }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run/ }).click();
    await box.locator(".jout").first().waitFor(); assert.equal(sent.length, 0);
    await box.getByRole("button", { name: "Real Java" }).click();
    await box.getByText("from the real one").waitFor(); await box.getByText("Exit code: 3").waitFor();
    assert.equal(sent.length, 1);
  },
};
