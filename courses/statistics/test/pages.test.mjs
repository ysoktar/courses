// What the pages state in numbers: the printed tables, the answers of the written problems, and the first settings of the tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as D from "../../../site/shared/js/stats/dist.js";
import { Phi } from "../../../site/shared/js/stats/num.js";
import * as S from "../../../site/statistics/js/lib/describe.js";
import * as I from "../../../site/statistics/js/lib/infer.js";
import * as R from "../../../site/statistics/js/lib/regress.js";
import { TOOLS } from "../../../site/statistics/js/widgets.js";

const dir = new URL("../../../site/statistics/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8");
const num = (s) => Number(s.replace(",", ".").replace("−", "-"));
for (const f of ["tables.html", "tables.en.html"]) test(`${f}: every printed number`, () => {
  const tables = [...read(f).matchAll(/<table class="simple nums">[\s\S]*?<\/table>/g)].map(([t]) => ({ head: [...t.matchAll(/<th>([^<]*)<\/th>/g)].map((m) => m[1]), rows: [...t.matchAll(/<tr>(<th>[^<]*<\/th>(?:<td>[^<]*<\/td>)+)<\/tr>/g)].map(([, r]) => [...r.matchAll(/>([^<]+)</g)].map((m) => m[1])) }));
  assert.equal(tables.length, 5);
  const [z, t, c, f5, f25] = tables, alpha = (x) => num(x.replace("α = ", "")), ok = (cell, x, m) => { const d = (/[.,](\d+)$/.exec(cell)?.[1] ?? "").length; assert.ok(Math.abs(num(cell) - x) <= 0.5001 * 10 ** -d, `${m}: ${cell}, computed ${x}`); };
  assert.equal(z.rows.length, 35);
  for (const [r, ...cells] of z.rows) cells.forEach((x, i) => ok(x, Phi(num(r) + i / 100), `z ${r} ${i}`));
  for (const [r, ...cells] of t.rows) cells.forEach((x, i) => ok(x, D.quantile(r.startsWith("∞") ? D.normal(0, 1) : D.student(num(r)), 1 - alpha(t.head[i + 1])), `t ${r}`));
  for (const [r, ...cells] of c.rows) cells.forEach((x, i) => ok(x, D.quantile(D.chi2(num(r)), 1 - alpha(c.head[i + 1])), `χ² ${r}`));
  for (const [fi, q] of [[f5, 0.95], [f25, 0.975]]) for (const [r, ...cells] of fi.rows) cells.forEach((x, i) => ok(x, D.quantile(D.fisher(num(fi.head[i + 1]), num(r)), q), `F ${r}`));
});

const says = (page, list) => test(`${page}: the numbers of the solutions`, () => {
  for (const [f, comma] of [[`${page}.html`, true], [`${page}.en.html`, false]]) { const html = read(f); for (const [what, x, text] of list) { assert.ok(Math.abs(num(text) - x) <= 0.5001 * 10 ** -(text.split(".")[1]?.length ?? 0), `${what}: ${text}, computed ${x}`); assert.ok(html.includes(comma ? text.replace(".", ",") : text), `${f}: ${text} (${what}) is not on the page`); } }
});
const waits = [3, 5, 6, 7, 8, 8, 9, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 17, 18, 18, 19, 21, 22, 24, 26, 29, 33, 38], rows = S.classes(waits, { m: 6 }).rows;
const A = [41, 44, 45, 46, 47, 48, 49, 50, 52, 58], B = [30, 38, 42, 45, 47, 49, 51, 55, 62, 81], shift = [9.4, 10.1, 11, 12.7, 16.8], root = Math.sqrt;
test("the boxes of the written problems", () => {
  assert.deepEqual(S.box(waits).out, [33, 38]); assert.deepEqual(S.box(A).out, [58]); assert.deepEqual(S.box(B).out, [81]);
  assert.deepEqual([S.box(A).hi, S.box(B).hi, S.box(waits).hi], [57.5, 74.5, 32.5]);
});
says("problems-midterm", [
  ["grouped mean", S.grouped.mean(rows), "16"], ["grouped median", S.grouped.median(rows).value, "14.4"], ["grouped mode", S.grouped.mode(rows).value, "12.23"], ["raw mean", S.mean(waits), "15.57"],
  ["s of A", S.sd(A), "4.71"], ["s of B", S.sd(B), "14.04"], ["CV of A", (100 * S.sd(A)) / 48, "9.8"], ["CV of B", 2 * S.sd(B), "28.1"],
  ["mean put right", 290 / 20, "14.5"], ["variance put right", (4404 - 290 ** 2 / 20) / 19, "10.47"], ["s put right", root(199 / 19), "3.24"],
  ["lift", 1 - Phi(2), "0.023"], ["one more", 1 - D.normal(17 * 74, 12 * root(17)).cdf(1280), "0.33"], ["variance of 16", 1 - D.chi2(15).cdf((15 * 240) / 144), "0.05"],
  ["standard error", root(4 / 12), "0.577"], ["bus, moments", 2 * S.mean([1.4, 9.6, 2.7, 3.5, 0.8]), "7.2"], ["bus, corrected", (9.6 * 6) / 5, "11.52"], ["ratio", 35 / 15, "2.33"],
  ["lamps", -1000 / Math.log(0.65), "2321"], ["2000 hours", 0.65 ** 2, "0.42"], ["weight", 9 / 13, "0.692"], ["best variance", 36 / 13, "2.77"],
  ["b", root(S.popVar(shift)), "2.64"], ["a", 12 - root(S.popVar(shift)), "9.36"], ["b, likelihood", S.mean(shift) - 9.4, "2.6"],
]);
const of = (x) => ({ xbar: S.mean(x), s: S.sd(x), n: x.length }), bat = of([8.6, 9.4, 7.9, 9.1, 8.8, 10.2, 8.3, 9.5, 8.9, 9.3]), claim = I.test("meanT", bat, { null0: 9.5 });
const a = of([23.1, 25.4, 24.2, 26.8, 25, 24.5, 26]), b = of([21.9, 23, 24.1, 22.4, 23.6, 22, 23.4, 22.8]), two = { xbar1: a.xbar, s1: a.s, n1: a.n, xbar2: b.xbar, s2: b.s, n2: b.n }, pooled = I.test("diffPooled", two), welch = I.test("diffWelch", two);
const no = { x1: 54, n1: 300, x2: 87, n2: 340 }, remind = I.test("propTwo", no, { side: "less" }), after = [137, 149, 139, 141, 153, 144, 146, 150, 143], d = [142, 156, 138, 149, 161, 145, 152, 158, 147].map((x, i) => x - after[i]), pair = { dbar: S.mean(d), sd: S.sd(d), n: 9 };
const salt = I.test("paired", pair, { side: "more" }), pump = { s: root(0.052), n: 21 }, sigma = I.interval("variance", pump);
const line = R.fit([10, 20, 30, 40, 50, 60], [52, 71, 79, 96, 113, 122]), band = line.band(45), power = { delta: -3, sigma: 6, alpha: 0.05, side: "less" };
const px = [1, 2, 4, 8, 16], py = [3.1, 4.2, 6.1, 8.3, 12.2], law = R.CURVES.power.of(px, py), tx = [2, 3, 4, 5, 6, 7, 8, 20], ty = [6, 4, 7, 5, 6, 4, 5, 15];
says("problems-final", [
  ["s", bat.s, "0.655"], ["lower", I.interval("meanT", bat).lo, "8.53"], ["upper", I.interval("meanT", bat).hi, "9.47"], ["t", -claim.stat, "2.41"], ["p", claim.p, "0.039"], ["n", I.sizeMean(bat.s, 0.2), "42"],
  ["poll", I.interval("prop", { x: 312, n: 650 }).lo, "0.442"], ["poll", I.interval("prop", { x: 312, n: 650 }).hi, "0.518"], ["poll n", I.sizeProp(0.02), "2401"],
  ["limit", 500 - (D.quantile(D.normal(0, 1), 0.95) * 6) / 4, "497.53"], ["power", I.power({ ...power, n: 16 }), "0.64"],
  ["pump", I.test("variance", pump, { null0: 0.03, side: "more" }).stat, "34.67"], ["its p", I.test("variance", pump, { null0: 0.03, side: "more" }).p, "0.022"], ["σ", root(sigma.lo), "0.174"], ["σ", root(sigma.hi), "0.329"],
  ["reminder", -remind.stat, "2.31"], ["its p", remind.p, "0.010"], ["half-width", I.interval("propTwo", no).e, "0.064"],
  ["F", (a.s / b.s) ** 2, "2.44"], ["pooled variance", pooled.sp2, "1.012"], ["pooled t", pooled.stat, "4.03"], ["low", I.interval("diffPooled", two).lo, "0.98"], ["high", I.interval("diffPooled", two).hi, "3.22"], ["Welch", welch.stat, "3.91"], ["Welch p", welch.p, "0.003"],
  ["mean fall", pair.dbar, "5.11"], ["paired t", salt.stat, "4.71"], ["paired p", salt.p, "0.0008"], ["more than 3", I.test("paired", pair, { null0: 3, side: "more" }).stat, "1.94"], ["its p", I.test("paired", pair, { null0: 3, side: "more" }).p, "0.044"],
  ["slope", line.b1, "1.409"], ["intercept", line.b0, "39.5"], ["R²", line.r2, "0.990"], ["se", line.se1, "0.0704"], ["at 45", line.at(45), "102.9"], ["mean band", band.mean, "3.9"], ["one band", band.one, "9.0"],
  ["exponent", law.b, "0.494"], ["factor", law.a, "3.05"], ["SSE", law.sse, "0.11"], ["SSE of the line", R.CURVES.linear.of(px, py).sse, "1.11"], ["at 32", law.f(32), "16.9"],
  ["r", R.corr(tx, ty), "0.868"], ["without", -R.corr(tx.slice(0, 7), ty.slice(0, 7)), "0.277"], ["ranks", R.spearman(tx, ty), "0.16"], ["t of r", R.slopeTest(R.fit(tx, ty)).t, "4.28"],
]);
test("35 packets are the first number to reach a power of 0.90", () => { assert.ok(I.power({ ...power, n: 35 }) >= 0.9 && I.power({ ...power, n: 34 }) < 0.9); });
for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) test(`${f}: the tools start with settings that make sense`, () => {
  for (const [, name, rest] of read(f).matchAll(/<div data-widget="([\w-]+)"([^>]*)>/g)) {
    assert.ok(TOOLS[name], name);
    const pairs = /data-data="([^"]*)"/.exec(rest)?.[1];
    if (name === "regress" && pairs) { const [x, y] = pairs.split("|").map((s) => s.trim().split(/\s+/).map(Number)); assert.ok(x.length === y.length && [...x, ...y].every(Number.isFinite), `${f}: ${pairs}`); }
  }
});
