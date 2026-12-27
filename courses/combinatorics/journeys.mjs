import assert from "node:assert/strict";

export default {
  async "a proof is written line by line, checked and remembered"(open) {
    const page = await open("proof-lab.html");
    const line = (n) => page.locator(".proof.edit .pl").nth(n - 1).locator("input");
    await line(2).first().waitFor();
    const add = async (n, formula, rule) => { await page.getByRole("button", { name: "+ Satır" }).click(); await line(n).first().fill(formula); await line(n).nth(1).fill(rule); };
    await add(3, "p", "∧e2 1");
    await page.locator(".pl.bad").waitFor();
    await line(3).first().fill("q");
    await add(4, "q/\\r", "∧i 3,2");
    await page.getByText("Kanıt tamam.").waitFor();
    await page.getByText("1 / 58 çözüldü").waitFor();
  },
  async "a sequent without a proof gets a counterexample"(open) {
    const page = await open("proof-lab.en.html");
    await page.locator(".lab-pick select").selectOption("own");
    await page.getByRole("textbox", { name: "Your own sequent" }).fill("p -> q, q |- p");
    await page.getByText("Counterexample: p = F, q = T").waitFor();
  },
  async "a generator question is answered with one press"(open) {
    const page = await open("master.html");
    const options = page.locator(".dr-options button");
    await options.first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 4 && !(await page.locator(".say.ok").count()); i++) await options.nth(i).click();
    assert.ok(await page.locator(".steps-out li").count() > 0);
  },
  async "the mock exam is marked and the best score stays"(open) {
    const page = await open("mock-exams.en.html");
    await page.getByRole("button", { name: "Start the exam" }).first().click();
    await page.locator("fieldset input").first().check();
    await page.getByRole("button", { name: "Finish and mark" }).first().click();
    await page.getByText("Look again at:").waitFor();
    assert.notEqual(await page.evaluate(() => localStorage.getItem("comb-mock-midterm") ?? Object.keys(localStorage).find((k) => k.includes("comb-mock-midterm"))), undefined);
  },
  async "a section read in Turkish is not looked for on the English page"(open) {
    const page = await open("drill.html");
    await page.locator("h2").last().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("courses:last") ?? "{}").combinatorics?.hash);
    const next = async (address) => { await page.goto(new URL(address, page.url()).href); return page.locator("#resume a").first().getAttribute("href"); };
    assert.match(await next("index.html"), /^drill\.html#./);
    assert.equal(await next("index.en.html"), "drill.en.html");
  },
};
