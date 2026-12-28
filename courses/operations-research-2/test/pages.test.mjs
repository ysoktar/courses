// What the pages state in numbers: every example on this list is solved again and its result must be printed on the page named.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "../../../site/shared/js/lp/model.js";
import { solve } from "../../../site/shared/js/lp/simplex.js";
import { box, branch, cutting, enumerate } from "../../../site/shared/js/lp/integer.js";
import { descend, greedy, insertion, length, nearest, NEIGHBOURS, orders, pack, schedule, sequence, tabu } from "../../../site/operations-research-2/js/lib/heuristics.js";
import { balance, costOf, hungarian, improve, start, transport } from "../../../site/operations-research-2/js/lib/transport.js";
import { maxFlow, networkSimplex, shortest } from "../../../site/operations-research-2/js/lib/network.js";

const read = (f) => readFileSync(new URL(`../../../site/operations-research-2/${f}`, import.meta.url), "utf8");
const bare = (html) => html.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]*>/g, " ").replace(/&nbsp;|\s+/g, " ");
/** Each number must stand on the page in both languages, with the decimal mark of the language */
const printed = (page, ...values) => { for (const f of [`${page}.html`, `${page}.en.html`]) for (const v of values) { const s = f.includes(".en.") ? String(v) : String(v).replace(".", ","); assert.match(bare(read(f)), new RegExp(`(?<![\\d.,])${s.replace(/[.]/g, "\\.")}(?![\\d]|[.,]\\d)`), `${f}: ${s}`); } };
const network = (text, key) => { const arcs = text.split(" ").map((a) => { const [ft, x] = a.split(":"); return { from: ft[0], to: ft[1], [key]: +x }; }); return { nodes: [...new Set(arcs.flatMap((a) => [a.from, a.to]))].map((id) => ({ id })), arcs }; };
const jobs = (p, d) => p.map((x, i) => ({ p: x, d: d[i], w: 1 }));

// page, integer program, its optimum, the value of its relaxation
for (const [page, text, z, lp] of [
  ["branch-and-bound", "max 4x1 + 7x2; 2x1 + 3x2 <= 14; 3x1 + 7x2 <= 28", 30, 30.8],
  ["search-order", "max 6x1 + 9x2; 3x1 + 8x2 <= 17; 5x1 + 4x2 <= 15", 21],
  ["problems-midterm", "max 9x1 + 5x2; 4x1 + 6x2 <= 36; 4x1 + x2 <= 14", 38, 43.6],
  ["problems-midterm", "min 4x1 + 6x2 + 4x3 + 7x4 + 5x5 + 3x6; x1 + x3 >= 1; x1 + x2 >= 1; x2 + x5 >= 1; x2 + x4 >= 1; x3 + x5 >= 1; x4 + x6 >= 1; x4 + x5 >= 1", 16, 14.5],
]) test(`${page}: ${text.slice(0, 36)}… gives ${z}`, () => { const m = parse(text); assert.equal(branch(m).z.value, z); printed(page, z); if (lp) { assert.equal(solve(m).z.value, lp); printed(page, lp); } });

test("the written midterm problems", () => {
  const P = "problems-midterm", best = (obj) => solve(parse(`max ${obj}; x1 + 2x2 + 2x3 <= 80; 2x1 + x2 + 4x3 <= 100`)).z.value;
  assert.deepEqual([best("32x1"), best("0x1 + 45x2"), best("0x1 + 0x2 + 60x3"), best("32x1 + 45x2"), best("0x1 + 45x2 + 60x3"), best("32x1 + 45x2 + 60x3")], [1600, 1800, 1500, 2180, 2100, 2180]);
  const coffee = parse("min 400x1 + 34000x2 + 370x3 + 900x4; x1 + 100x2 + x3 >= 90; x3 - 90x4 <= 0; x2 <= 1; x4 <= 1");
  assert.equal(branch(coffee, { whole: [1, 3] }).z.value, 34000); assert.equal(solve(coffee).z.value, 30600); printed(P, 34200, 30600);
  const strong = "x1 - x4 <= 0; x2 - x4 <= 0; x3 - x4 <= 0", weak = "x1 + x2 + x3 - 3x4 <= 0", v = (rows) => String(solve(box(parse(`max 5x1 + 4x2 + 3x3 - 10x4; ${rows}`))).z);
  assert.deepEqual([v(weak), v(strong)], ["7/3", "2"]);
  const four = jobs([9, 4, 7, 2], [17, 8, 7, 19]), T = (o) => schedule(four, o).tardiness;
  assert.deepEqual([Math.min(...orders([0, 1, 2, 3]).map(T)), T([2, 1, 3, 0]), T([2, 1, 0, 3]), T(sequence(four, "spt"))], [8, 8, 9, 11]);
  const D = [[0, 11, 11, 4, 14], [11, 0, 4, 5, 11], [11, 4, 0, 5, 13], [4, 5, 5, 0, 14], [14, 11, 13, 14, 0]];
  assert.equal(hungarian(D.map((r, i) => r.map((x, j) => (i === j ? null : x)))).value, 36); assert.equal(Math.min(...orders([1, 2, 3, 4]).map((o) => length(D, [0, ...o]))), 38);
  const items = [[36, 3], [19, 2], [17, 3], [29, 8], [26, 8]].map(([a, w]) => ({ v: a, w })); assert.deepEqual([greedy(items, 13).value, pack(items, 13).value], [72, 84]); printed(P, 72, 84, 90.125, 88.25);
  const e = enumerate(box(parse("min 9x1 + 9x2 + 3x3 + 6x4; 3x1 + 5x2 + 4x3 + 2x4 >= 7; x1 - 3x2 + 3x3 - x4 >= 1")), { first: 0 }); assert.equal(e.x.join(""), "1010"); assert.equal(e.nodes.length, 9);
  const g = cutting(parse("max 4x1 + 5x2; 2x1 + 2x2 <= 16; x1 + 3x2 <= 17")); assert.equal(g.rounds.length, 1); assert.equal(g.rounds[0].own.a.join(), "2,3"); assert.equal(g.x.join(), "4,4");
});
test("the written final problems", () => {
  const P = "problems-final", M = [[0, 21, 7, 9, 11, 16], [21, 0, 22, 12, 26, 17], [7, 22, 0, 13, 4, 11], [9, 12, 13, 0, 18, 15], [11, 26, 4, 18, 0, 13], [16, 17, 11, 15, 13, 0]], len = (o) => length(M, o), nn = nearest(M, 0).tour;
  assert.deepEqual([len(nn), len(insertion(M).tour), descend(len, nn, (x) => NEIGHBOURS.reverse(x, true)).f, Math.min(...orders([1, 2, 3, 4, 5]).map((o) => len([0, ...o])))], [72, 64, 62, 62]); printed(P, 72, 64, 62);
  const j = jobs([3, 8, 7, 2], [9, 14, 11, 13]), f = (o) => schedule(j, o).tardiness, near = (x) => NEIGHBOURS.adjacent(x), id = [0, 1, 2, 3];
  assert.equal(descend(f, id, near).f, 9); assert.deepEqual(tabu(f, id, near, { tenure: 2, steps: 5 }).steps.slice(0, 5).map((s) => s.f), [14, 9, 9, 7, 6]); assert.equal(Math.min(...orders(id).map(f)), 6);
  assert.equal(pack([[9, 5], [7, 3], [12, 7], [5, 2], [10, 6]].map(([v, w]) => ({ v, w })), 14).value, 26);
  const b = balance({ cost: [[12, 11, 5], [6, 4, 10], [3, 2, 10]], supply: [80, 40, 70], demand: [20, 80, 60] }), r = improve(b, start(b, "least").cells); assert.deepEqual(r.steps.map((s) => s.cost), [650, 600, 580]); assert.equal(costOf(b.cost, r.cells), 580); printed(P, 650, 600, 580);
  assert.equal(hungarian([[66, 50, 64], [61, 86, 58], [74, 87, 63], [84, 58, 93]], { max: true }).value, 253); printed(P, 253, 246);
  assert.equal(transport({ cost: [[3, 6, 10, null], [5, 2, null, null], [0, 1, 4, 9], [null, 0, 7, 3]], supply: [40, 30, 35, 50], demand: [35, 50, 25, 45] }).cost, 440); printed(P, 440);
  const d = [40, 60, 30, 50], lots = { nodes: [..."12345"].map((x) => ({ id: x })), arcs: [] };
  for (let i = 0; i < 4; i++) for (let k = i + 1; k < 5; k++) lots.arcs.push({ from: String(i + 1), to: String(k + 1), cost: d.slice(i, k).reduce((s, x, t) => s + 4 * t * x, 400) });
  assert.equal(shortest(lots, "1").dist[5], 1240); printed(P, 1240, ...lots.arcs.map((a) => a.cost));
  const pipes = network("sa:9 sb:11 ab:5 ac:7 ad:6 bc:12 bd:6 ct:5 dt:12", "cap"), wider = (from, by) => maxFlow({ ...pipes, arcs: pipes.arcs.map((a) => (a.from === from && a.to === "t" ? { ...a, cap: a.cap + by } : a)) }, "s", "t").value;
  assert.deepEqual([wider("d", 0), wider("d", 5), wider("c", 1), wider("c", 3), wider("c", 9)], [17, 17, 18, 20, 20]);
  const net = network("AB:9 AC:1 BC:3 BD:1 CD:4 CE:3 DE:4 BE:2", "cost"), need = { A: 20, B: 10, C: 0, D: -20, E: -10 }; net.nodes.forEach((v) => { v.b = need[v.id]; });
  assert.deepEqual(networkSimplex(net, [0, 2, 3, 5]).steps.map((s) => s.cost), [260, 150, 100]);
});
test("the worked examples of the topic pages", () => {
  const five = jobs([6, 3, 8, 2, 5], [9, 14, 12, 5, 20]); assert.equal(Math.min(...orders([0, 1, 2, 3, 4]).map((o) => schedule(five, o).tardiness)), 11); printed("sequencing", 11);
  const p = { cost: [[7, 4, 9, 6], [5, 8, 6, 11], [10, 3, 7, 8]], supply: [50, 60, 40], demand: [30, 45, 35, 40] }; assert.equal(transport(p).cost, 750); printed("transportation-simplex", 1020, 870, 855, 750); assert.equal(costOf(p.cost, start(p, "vogel").cells), 750); printed("transportation", 1020, 755, 750);
  assert.equal(hungarian([[9, 4, 7, 8], [6, 3, 8, 5], [7, 6, 5, 9], [8, 5, 6, 4]]).value, 19); printed("assignment", 19);
  assert.equal(enumerate(box(parse("max 7x1 + 9x2 + 10x3 + 4x4; 3x1 + 5x2 + 4x3 + 4x4 <= 12; -x1 + 3x2 + x3 <= 1"))).z.value, 21); printed("implicit-enumeration", 21);
  const bag = [[24, 6], [13, 3], [6, 2], [29, 8], [21, 2]].map(([v, w]) => ({ v, w })); assert.deepEqual([greedy(bag, 16).value, pack(bag, 16).value], [64, 74]); printed("binary", 64, 74);
});
