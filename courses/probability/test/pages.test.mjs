// What the pages state in numbers: the printed tables, the answers of the written problems, and the first settings of the tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as D from "../../../site/probability/js/lib/dist.js";
import { choose, integral, Phi, F } from "../../../site/probability/js/lib/num.js";
import { errors, meanTest } from "../../../site/probability/js/lib/infer.js";
import { TOOLS } from "../../../site/probability/js/widgets.js";

const dir = new URL("../../../site/probability/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8");
const num = (s) => Number(s.replace(",", ".").replace("−", "-"));
for (const f of ["tables.html", "tables.en.html"]) test(`${f}: every printed number`, () => {
  const tables = [...read(f).matchAll(/<table class="simple nums">[\s\S]*?<\/table>/g)].map(([t]) => ({ head: [...t.matchAll(/<th>([^<]*)<\/th>/g)].map((m) => m[1]), rows: [...t.matchAll(/<tr>(<th>[^<]*<\/th>(?:<td>[^<]*<\/td>)+)<\/tr>/g)].map(([, r]) => [...r.matchAll(/>([^<]+)</g)].map((m) => m[1])) }));
  assert.equal(tables.length, 4);
  const [z, t, c, fi] = tables, alpha = (x) => num(x.replace("α = ", "")), ok = (cell, x, m) => { const d = (/[.,](\d+)$/.exec(cell)?.[1] ?? "").length; assert.ok(Math.abs(num(cell) - x) <= 0.5001 * 10 ** -d, `${m}: ${cell}, computed ${x}`); };
  assert.equal(z.rows.length, 35);
  for (const [r, ...cells] of z.rows) cells.forEach((x, i) => ok(x, Phi(num(r) + i / 100), `z ${r} ${i}`));
  for (const [r, ...cells] of t.rows) cells.forEach((x, i) => ok(x, D.quantile(r.startsWith("∞") ? D.normal(0, 1) : D.student(num(r)), 1 - alpha(t.head[i + 1])), `t ${r}`));
  for (const [r, ...cells] of c.rows) cells.forEach((x, i) => ok(x, D.quantile(D.chi2(num(r)), 1 - alpha(c.head[i + 1])), `χ² ${r}`));
  for (const [r, ...cells] of fi.rows) cells.forEach((x, i) => ok(x, D.quantile(D.fisher(num(fi.head[i + 1]), num(r)), 0.95), `F ${r}`));
});

const says = (page, list) => test(`${page}: the numbers of the solutions`, () => {
  for (const [f, comma] of [[`${page}.html`, true], [`${page}.en.html`, false]]) { const html = read(f); for (const [what, x, text] of list) { assert.ok(Math.abs(num(text) - x) <= 0.5001 * 10 ** -(text.split(".")[1]?.length ?? 0), `${what}: ${text}, computed ${x}`); assert.ok(html.includes(comma ? text.replace(".", ",") : text), `${f}: ${text} (${what}) is not on the page`); } }
});
const over = D.binomial(12, 0.85), k = [1, 2, 3, 4], fault = (g) => k.reduce((s, x) => s + (1.25 / x / (x + 1)) * g(x), 0);
let W = 0.5; for (let i = 0; i < 200; i++) W = 0.36 + 0.48 * W;
says("problems-midterm", [
  ["one alarm", (0.01 * 0.95) / (0.01 * 0.95 + 0.99 * 0.02), "0.324"], ["two alarms", 0.00855 / (0.00855 + 0.99 * 0.001), "0.896"],
  ["different digits", (10 * 9 * 8 * 7) / 1e4, "0.504"], ["increasing digits", choose(10, 4) / 1e4, "0.021"], ["two digits", (choose(10, 2) * 14) / 1e4, "0.063"],
  ["two points ahead", W, "0.692"], ["points to play", 2 / 0.52, "3.85"],
  ["faults", fault((x) => x), "1.604"], ["their variance", fault((x) => x * x) - fault((x) => x) ** 2, "0.82"], ["payment", fault((x) => 10 * Math.min(2, x)), "13.75"],
  ["left behind", over.p(11) + over.p(12), "0.443"], ["how many", over.p(11) + 2 * over.p(12), "0.586"],
  ["nobody", D.poisson(2).p(0), "0.135"], ["cakes", 1 - D.poisson(3).cdf(1), "0.801"], ["three of ten", D.binomial(10, 0.25).p(3), "0.250"],
  ["lit pairs", 9 * 0.09, "0.81"], ["patches", 0.3 + 9 * 0.21, "2.19"], ["one more throw", (4 + 5 + 6 + 3 * 3.5) / 6, "4.25"], ["two more", (5 + 6 + 4 * 4.25) / 6, "4.67"],
]);
const logs = [0.9, 0.8, 0.95, 0.6, 0.85].reduce((s, x) => s + Math.log(x), 0), battery = { mu0: 12, xbar: 11.2, s: 1.2, n: 9, alpha: 0.05, known: false }, fuel = (x) => integral((u) => 0.75 * u * (2 - u), 0, x, 40);
says("problems-final", [
  ["the tank runs out", 1 - fuel(1.5), "0.156"], ["met", integral((x) => 1 - fuel(x), 0, 1.5, 40), "0.973"], ["wait", D.exponential(0.5).cdf(Infinity) - D.exponential(0.5).cdf(4), "0.135"],
  ["filling", 500 + 4 * D.quantile(D.normal(0, 1), 0.98), "508.2"], ["six bottles", 0.98 ** 6, "0.886"], ["their sum", D.normal(3049.2, Math.sqrt(96)).cdf(3030), "0.025"],
  ["bus", 7 / 9, "0.778"], ["short wait", integral((x) => (Math.min(40, x + 10) - Math.max(10, x)) * (x + 10 > 10), 0, 30, 300) / 700, "0.357"],
  ["sum below 1", integral((z) => 1 - Math.exp(-z), 0, 1), "0.368"], ["both below 1", 1 - Math.exp(-1), "0.632"],
  ["shift", 1 - Phi(2), "0.023"], ["time to set aside", D.quantile(D.normal(320, 16), 0.95), "346.3"],
  ["likelihood", -1 - 5 / logs, "3.75"], ["from the mean", 0.64 / 0.18, "3.56"], ["half-width", D.quantile(D.student(8), 0.975) * 0.4, "0.92"],
  ["one-sided p", meanTest({ ...battery, side: "less" }).p, "0.040"], ["two-sided p", meanTest({ ...battery, side: "two" }).p, "0.08"],
  ["threshold", D.quantile(D.gamma(2, 1), 0.95), "4.744"], ["β with two", D.gamma(2, 1 / 3).cdf(D.quantile(D.gamma(2, 1), 0.95)), "0.469"],
  ["twenty tests", 1 - 0.95 ** 20, "0.642"], ["with a small α", 1 - 0.9975 ** 20, "0.049"],
]);
test("a detector's errors: moving the threshold trades one for the other", () => {
  const p = { h0: D.exponential(1), h1: D.exponential(1 / 3) }, a = errors(p, 2.996), b = errors(p, 2);
  assert.ok(Math.abs(a.alpha - 0.05) < 1e-4 && Math.abs(a.beta - 0.632) < 1e-3); assert.ok(b.alpha > a.alpha && b.beta < a.beta);
});
for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) test(`${f}: the tools start with settings that make sense`, () => {
  for (const [, name, rest] of read(f).matchAll(/<div data-widget="([\w-]+)"([^>]*)>/g)) {
    assert.ok(TOOLS[name], name); const at = Object.fromEntries([...rest.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, a, b]) => [a, b])), one = (list) => assert.equal(String(list.reduce((s, x) => s.plus(x), F(0))), "1", `${name}: ${rest}`);
    if (name === "pmf") { const p = at.p.split(" "); assert.equal(p.length, at.x.split(" ").length); one(p.map((x) => F(x))); }
    if (name === "joint") one(at.cells.split(/; ?/).flatMap((r) => r.trim().split(" ")).map((x) => F(x)));
    if (name === "bayes") one(at.rows.split("; ").map((r) => F(r.split(":")[1])));
  }
});
