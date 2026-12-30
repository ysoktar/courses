import assert from "node:assert/strict";

/** Compiler Explorer is not called from the tests: `reply` gets the text that would be sent. */
const compiler = async (page, reply) => { const sent = []; await page.route("https://godbolt.org/**", async (route) => { const { source } = route.request().postDataJSON(); sent.push(source); await route.fulfill({ json: reply(source), headers: { "access-control-allow-origin": "*" } }); }); return sent; };
const lines = (s) => s.split("\n").map((text) => ({ text }));
const ran = (out, err = "") => ({ code: 0, stdout: [], stderr: [], execResult: { didExecute: true, code: 0, stdout: lines(out), stderr: err ? lines(err) : [], buildResult: { code: 0, stderr: [] } }, didExecute: true, buildResult: { code: 0, stdout: [], stderr: [] } });

export default {
  async "a changed program goes to the compiler, and its message is explained"(open) {
    const page = await open("lab.html"), sent = await compiler(page, () => ({ code: 1, stdout: [], stderr: lines("main.cpp: In function 'int main()':\nmain.cpp:4:11: error: 'x' was not declared in this scope"), buildResult: { code: 1, stdout: [], stderr: lines("main.cpp:4:11: error: 'x' was not declared in this scope") } })), text = page.locator("textarea[aria-label='C++ kodu']").first();
    await text.waitFor();
    await text.fill("#include <iostream>\n\nint main() {\n  std::cout << x;\n}");
    await page.getByRole("button", { name: /Çalıştır/ }).first().click();
    await page.getByText("was not declared in this scope").first().waitFor();
    await page.locator(".jerr li").first().waitFor();
    assert.equal(sent.length, 1); assert.match(sent[0], /cout << x/);
  },
  async "the memory of a program is shown step by step without a connection"(open) {
    const page = await open("pointers.en.html"), sent = await compiler(page, () => ran(""));
    const box = page.locator("section.fig", { has: page.getByRole("button", { name: "Step through" }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: "Step through" }).click();
    await box.getByRole("button", { name: "Edit" }).waitFor();
    await box.locator(".jframe", { hasText: "main" }).first().waitFor();
    assert.equal(sent.length, 0);
  },
  async "an exercise sends the reader's text with the tests and shows which pass"(open) {
    const page = await open("exercises.en.html"), sent = await compiler(page, () => ran("nothing", "")), box = page.locator("section.fig", { has: page.getByRole("button", { name: "Solution" }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run the tests|Check|Test/ }).first().click();
    await box.getByText(/0 of \d+ tests pass/).waitFor();
    assert.match(sent[0], /int main\(\)/);
  },
  async "a choice in a program shows its recorded result"(open) {
    const page = await open("types.html"), box = page.locator("section.fig", { has: page.locator("select") }).first();
    await box.scrollIntoViewIfNeeded();
    const say = box.locator(".say"), seen = new Set(), select = box.locator("select").first();
    for (let i = 0; i < await select.locator("option").count(); i++) { await select.selectOption({ index: i }); seen.add(await box.locator(".jresult").textContent() + await say.textContent()); }
    assert.ok(seen.size > 1);
  },
  async "a generator question is answered, a written one opened, and the mock exam is marked"(open) {
    let page = await open("drill.html");
    const options = page.locator(".dr-options button"), solved = page.locator(".steps-out li");
    await options.first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 4 && !(await solved.count()); i++) await options.nth(i).click();
    assert.ok(await solved.count() > 0);
    page = await open("polymorphism.html");
    const written = page.locator("#practice ~ .problem details, .problem details").first();
    await written.locator("summary").click(); assert.ok(await written.locator("p, pre, ol, table").first().isVisible());
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
};
