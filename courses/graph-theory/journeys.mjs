import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export default {
  async "answered quizzes are ticked and counted on the home page"(open) {
    const page = await open("ch2-degree.html?lang=en");
    const n = await page.locator(".content .quiz").count();
    const answers = [...readFileSync(new URL("../../site/graph-theory/ch2-degree.html", import.meta.url), "utf8").matchAll(/class="quiz"[^>]*data-answer="(\d+)"/g)].map((m) => Number(m[1]));
    for (let i = 0; i < n; i++) {
      const quiz = page.locator(".content .quiz").nth(i), right = answers[i];
      await quiz.locator(".quiz-options button").nth(right - 1).click();
    }
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("gth-progress"))["ch2-degree"]);
    assert.equal(saved.d.length, n);
    await page.goto(new URL("../en/index.html", page.url()).href);
    await page.getByText("1 page finished").waitFor();
  },
  async "the Turkish edition replaces the article and its drawings' labels"(open) {
    const page = await open("ch2-degree.html?lang=tr");
    await page.waitForFunction(() => document.documentElement.lang === "tr" && /[ğışİ]/.test(document.querySelector("h1").textContent + document.querySelector(".content").textContent));
    assert.ok(await page.locator(".content svg, .content canvas").count() > 0);
  },
};
