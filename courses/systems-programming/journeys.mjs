import assert from "node:assert/strict";

const tool = (page, name) => page.locator("section.fig", { hasText: name }).first();
/** Type a line in a terminal and press Enter. */
const type = async (box, line) => { await box.locator("input.tm-in").fill(line); await box.locator("input.tm-in").press("Enter"); };

export default {
  async "the terminal: a pipe, a program of the reader, Ctrl-C, and the files are still there after a reload"(open) {
    const page = await open("terminal.en.html"), box = page.locator("section.fig[aria-label=Terminal]"), out = box.locator(".tm-out");
    await box.scrollIntoViewIfNeeded();
    await type(box, "printf 'b\\na\\nb\\n' | sort | uniq -c > counts");
    await type(box, "cat counts");
    await out.getByText(/2 b/).waitFor();
    await type(box, "gcc hello.c -o hello && ./hello Ada");
    await out.getByText(/Ada/).last().waitFor();
    await type(box, "sleep 100");
    await box.getByRole("button", { name: "Ctrl-C" }).click();
    await type(box, "echo code $?");
    await out.getByText("code 130", { exact: true }).waitFor();
    await page.waitForTimeout(400);
    await page.reload();
    await box.scrollIntoViewIfNeeded();
    await type(box, "ls");
    await out.getByText(/counts/).waitFor();
  },
  async "a program runs, is stepped through, and shows its arrows"(open) {
    const page = await open("pointers.html"), box = tool(page, "Kutular ve oklar");
    await box.scrollIntoViewIfNeeded();
    await box.locator(".jframe").first().waitFor();
    assert.ok(await box.locator("svg.arrows path").count() > 0);
    await box.getByRole("button", { name: "Düzenle" }).click();
    await box.locator("textarea").first().fill('#include <stdio.h>\nint main(void) {\n  int x = 6 * 7;\n  printf("%d\\n", x)\n  return 0;\n}');
    await box.getByRole("button", { name: /Çalıştır/ }).click();
    await box.getByText(/expected ‘;’|expected ';'/).first().waitFor();
    await box.locator("textarea").first().fill('#include <stdio.h>\nint main(void) {\n  int x = 6 * 7;\n  printf("%d\\n", x);\n  return 0;\n}');
    await box.getByRole("button", { name: /Çalıştır/ }).click();
    await box.locator(".jout, .jconsole, pre", { hasText: /^42/ }).first().waitFor();
  },
  async "other orders of the same processes give other outputs"(open) {
    const page = await open("threads.en.html"), box = tool(page, "Other orders");
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: "Other orders" }).click();
    await box.getByText(/different outputs? in 60 runs/).waitFor();
  },
  async "an exercise fails its tests at first and passes with the solution"(open) {
    const page = await open("shell-exercises.html"), box = page.locator("section.fig", { has: page.getByRole("button", { name: /Testleri çalıştır/ }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Testleri çalıştır/ }).click();
    await box.locator(".say.no").first().waitFor();
    await box.getByRole("button", { name: "Çözüm" }).click();
    const answer = (await box.locator(".jcode:not(:has(textarea)) .jl").allTextContents()).join("\n").replaceAll("\u200b", "");
    await box.locator("textarea").first().fill(answer);
    await box.getByRole("button", { name: /Testleri çalıştır/ }).click();
    await box.locator(".say.ok").waitFor();
  },
  async "a pattern puzzle is solved"(open) {
    const page = await open("patterns.en.html"), box = tool(page, "must match");
    await box.scrollIntoViewIfNeeded();
    await box.getByLabel("Pattern").fill("[0-9]{4}-[0-9]{3}-[0-9]{4}");
    await box.getByText("✓ Everything as wanted.").waitFor();
  },
  async "a generator question is answered with one press, and the mock exam is marked"(open) {
    let page = await open("processes.html");
    const options = page.locator(".dr-options button"), solved = page.locator(".steps-out li"), next = page.getByRole("button", { name: /Yeni soru/ });
    await next.scrollIntoViewIfNeeded();
    for (let i = 0; i < 40 && !(await options.count()); i++) await next.click();
    for (let i = 0; i < 4 && !(await solved.count()); i++) await options.nth(i).click();
    assert.ok(await solved.count() > 0);
    page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
  },
  async "the real gcc gets the program only when its button is pressed"(open) {
    const page = await open("lab.en.html"), sent = [];
    await page.route("https://godbolt.org/**", async (route) => { sent.push(route.request().postDataJSON()); await route.fulfill({ json: { code: 3, didExecute: true, stdout: [{ text: "from the real one" }], stderr: [], buildResult: { code: 0, stderr: [] } }, headers: { "Access-Control-Allow-Origin": "*" } }); });
    const box = page.locator("section.fig", { has: page.getByRole("button", { name: "Real gcc" }) }).first();
    await box.scrollIntoViewIfNeeded();
    await box.getByRole("button", { name: /Run/ }).click();
    await box.locator(".jout").first().waitFor(); assert.equal(sent.length, 0);
    await box.getByRole("button", { name: "Real gcc" }).click();
    await box.getByText("from the real one").waitFor(); await box.getByText("Exit code: 3").waitFor();
    assert.equal(sent.length, 1);
  },
};
