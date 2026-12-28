// What the pages state in numbers: every model on this list is solved again and its result must be printed on the page named.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "../../../site/shared/js/lp/model.js";
import { sensitivity, solve } from "../../../site/shared/js/lp/simplex.js";
import { compare } from "../../../site/operations-research/js/lib/compare.js";
import { CASES } from "../../../site/operations-research/js/lib/cases.js";

const read = (f) => readFileSync(new URL(`../../../site/operations-research/${f}`, import.meta.url), "utf8");
/** The visible text of a page; a formula is read from its spoken form */
const bare = (html) => html.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]*>/g, "").replace(/&nbsp;|\s+/g, " ");
const BAKERY = "max 90x1 + 100x2; 3x1 + 2x2 <= 36; 2x1 + 3x2 <= 34; x2 <= 9", SHELF = "max 4x1 + 3x2; 2x1 + x2 <= 10; x1 + x2 <= 7", THREE = "max 4x1 + 5x2 + 3x3; x1 + x2 + x3 <= 12; 2x1 + x3 <= 10; x2 + 2x3 <= 9";
const JAM = "max 40x1 + 75x2 + 10x3 + 45x4; x1 + x3 <= 120; x2 + x4 <= 200; 0.4x1 - 0.6x2 >= 0; 0.7x3 - 0.3x4 >= 0", WOOD = "max 50x1 + 40x2; 2x1 + x2 <= 22; x1 + 2x2 <= 20; x2 <= 8", REPORT = "max 80x1 + 60x2 + 90x3; 2x1 + x2 + 3x3 <= 100; x1 + 2x2 + 2x3 <= 80; x1 <= 45";
// page, model, z, x, shadow prices
const LIST = [
  ["simplex", SHELF, "24", "3 4", "1 2"], ["sensitivity-graph", BAKERY, "1320", "8 6", "14 24 0"], ["economics", BAKERY, "1320", "8 6", "14 24 0"], ["big-m", "min 2x1 + 3x2; x1 + x2 >= 6; x1 + 3x2 >= 12", "15", "3 3", "3/2 1/2"],
  ["two-phase", "min x1 + 4x2; 2x1 + x2 >= 8; x1 + 2x2 = 7", "7", "7 0", "0 1"], ["slackness", "max 6x1 + 8x2 + 3x3; 2x1 + x2 + x3 <= 40; x1 + 2x2 + x3 <= 50", "220", "10 20 0", "4/3 10/3"], ["dual-simplex", `${SHELF}; x2 <= 3`, "23", "7/2 3", "2 0 1"],
  ["problems-midterm", JAM, "12600", "48 32 72 168", "80 15 −100 −100"], ["problems-midterm", "min 40x1+40x2+40x3+55x4+55x5+55x6+5x7+5x8; x1<=90; x2<=90; x3<=90; x4<=30; x5<=30; x6<=30; x1+x4-x7=70; x7+x2+x5-x8=125; x8+x3+x6=100", "12275"], ["problems-midterm", "min x1+x2+x3+x4+x5+x6; x6+x1>=6; x1+x2>=14; x2+x3>=11; x3+x4>=9; x4+x5>=13; x5+x6>=5", "30"],
  ["problems-midterm", "max 2x1 + 5x2; x1 + 2x2 <= 16; x1 + x2 <= 11; x2 - x1 <= 2", "38", "4 6"], ["problems-midterm", THREE, "57", "3 9 0", "4 0 1"], ["problems-midterm", `${THREE}; x3 = 1`, "54", "4 7 1"], ["problems-midterm", "min 3x1 + 2x2; x1 + x2 = 8; 3x1 + x2 >= 12; x2 <= 5", "19", "3 5"], ["problems-midterm", "max x3; x1 + x2 <= 20; x3 - 3x1 <= 0; x3 - 2x2 <= 0", "24", "8 12 24"],
  ["problems-final", WOOD, "640", "8 6", "20 10 0"], ["problems-final", WOOD.replace("22", "27").replace("<= 20", "<= 19"), "730"], ["problems-final", "max 12x1 + 10x2 + 9x3; 2x1 + x2 + 2x3 <= 60; x1 + 2x2 + x3 <= 48", "408", "24 12 0", "14/3 8/3"], ["problems-final", "max 12x1 + 10x2 + 9x3; 2x1 + x2 + 2x3 <= 72; x1 + 2x2 + x3 <= 48", "464", "32 8 0"],
  ["problems-final", REPORT, "4400", "40 20 0", "100/3 40/3 0"], ["problems-final", REPORT.replace("60x2", "100x2"), "5200", "40 20 0"], ["problems-final", "min 10x1 + 6x2 + 14x3 + 9x4; x1 + x2 + 2x3 + x4 >= 8; 2x1 + x2 + x3 + 3x4 >= 12", "54", "0 6 0 2", "9/2 3/2"],
  ["problems-final", "min 3x1 + 4x2 + 5x3; x1 + 2x2 + x3 >= 8; 2x1 + x2 + 3x3 >= 10", "20", "4 2 0"], ["problems-final", "min 3x1 + 4x2 + 5x3; x1 + 2x2 + x3 >= 8; 2x1 + x2 + 3x3 >= 10; x1 <= 3", "104/5", "3 11/5 3/5", "7/5 6/5 −4/5"],
];
for (const [page, text, z, x, y] of LIST) test(`${page}: ${text.slice(0, 40)}… gives ${z}`, () => {
  const m = parse(text), r = solve(m); assert.equal(r.status, "optimal"); assert.equal(String(r.z), z);
  if (x) assert.equal(r.x.join(" "), x);
  if (y) assert.equal(sensitivity(m, r).y.join(" "), y);
  const v = r.z.value; for (const f of [`${page}.html`, `${page}.en.html`]) assert.ok(bare(read(f)).includes(f.includes(".en.") ? String(v) : String(v).replace(".", ",")), `${f}: ${v}`);
});
test("the ranges of the written problems", () => {
  const s = sensitivity(parse(WOOD)), t = sensitivity(parse(REPORT)), say = (o) => `${o.lo} ${o.hi}`;
  assert.deepEqual([say(s.cost[0]), say(s.rhs[0]), say(s.rhs[1])], ["20 80", "16 40", "11 23"]);
  assert.deepEqual([...t.cost.map(say), ...t.rhs.map(say)], ["105/2 120", "40 160", "null 380/3", "40 215/2", "65 200", "40 null"]);
  assert.ok(solve(parse(REPORT.replace("<= 80", "<= 60"))).z.value < 4400 - 20 * 13.34);
});
test("modelling exercises: the right model passes, a changed one is caught with a plan that proves it", () => {
  for (const [id, c] of Object.entries(CASES)) {
    const want = parse(c.model ?? c.lp), r = solve(want); assert.equal(r.status, "optimal", id); assert.ok(compare(want, want).ok, id);
    want.rows.forEach((_, i) => { const less = { ...want, rows: want.rows.filter((q, k) => k !== i) }; if (!less.rows.length) return; const o = compare(want, less); assert.ok(o.ok || o.kind === "loose", `${id} ${i}: ${o.kind}`); });
    assert.equal(compare(want, { ...want, sense: want.sense === "max" ? "min" : "max" }).kind, "sense");
  }
});
