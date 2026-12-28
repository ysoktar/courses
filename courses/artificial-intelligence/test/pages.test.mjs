// What the pages state in numbers: every example on this list is worked out again and its result must be printed on the page named, in both languages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as S from "../../../site/artificial-intelligence/js/lib/search.js";
import * as C from "../../../site/artificial-intelligence/js/lib/csp.js";
import * as G from "../../../site/artificial-intelligence/js/lib/games.js";
import * as L from "../../../site/artificial-intelligence/js/lib/logic.js";
import * as F from "../../../site/artificial-intelligence/js/lib/fol.js";
import * as P from "../../../site/artificial-intelligence/js/lib/chance.js";
import * as M from "../../../site/artificial-intelligence/js/lib/learn.js";
import * as Z from "../../../site/artificial-intelligence/js/lib/fuzzy.js";

const read = (f) => readFileSync(new URL(`../../../site/artificial-intelligence/${f}`, import.meta.url), "utf8");
const bare = (html) => html.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]*>/g, " ").replace(/&nbsp;|\s+/g, " ");
/** Each value must stand on the page in both languages, with the decimal mark of the language; numbers not as a part of a longer one */
const printed = (page, ...values) => { for (const f of [`${page}.html`, `${page}.en.html`]) { const text = bare(read(f)); for (const v of values) { const s = f.includes(".en.") ? String(v) : String(v).replace(/(\d)\.(\d)/g, "$1,$2"); assert.match(text, new RegExp(`(?<![\\d.,])${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d]|[.,]\\d)`), `${f}: ${s}`); } } };
const states = (r) => r.steps.map((s) => s.node.state).join(" "), way = (r) => S.path(r.found).map((n) => n.state).join("–"), r3 = (x) => String(Math.round(x * 1000) / 1000);

test("problems: the bridge", () => {
  const t = [1, 3, 6, 8], all = [0, 1, 2, 3], problem = (h) => ({ start: "0000L", key: (s) => s, goal: (s) => s === "1111R", h, next: (s) => { const near = s[4] === "L" ? "0" : "1", a = all.filter((i) => s[i] === near), out = []; for (const i of a) for (const j of a) if (i <= j) { const c = [...s]; c[i] = c[j] = near === "0" ? "1" : "0"; c[4] = near === "0" ? "R" : "L"; out.push([`${i}${j}`, c.join(""), Math.max(t[i], t[j])]); } return out; } });
  const star = S.search(problem((s) => Math.max(0, ...all.filter((i) => s[i] === "0").map((i) => t[i]))), "astar"), plain = S.search(problem(() => 0), "uniform");
  assert.deepEqual([star.found.g, plain.found.g], [18, 18]); printed("problems", 18, star.steps.length, plain.steps.length);
});
test("problems: six searches on one graph", () => {
  const code = /S→A 3[\s\S]*?G=0/.exec(read("problems.html").replace(/<span class="jl">/g, "\n").replace(/<[^>]*>/g, ""))[0].replace(/→/g, ">").replace(/\s{2,}(?=[A-Z]>)/g, ", ").replace(/ +/g, " "), g = S.parseGraph(`${code}\ngoal: G`), j = S.judge(g); assert.deepEqual([j.over, j.broken], [[], []]); for (const [s, d] of j.real) assert.equal(g.h.get(s) ?? 0, d);
  for (const k of ["breadth", "depth", "uniform", "greedy", "astar"]) { const r = S.search(g.problem, k); printed("problems", states(r), way(r), r.found.g); }
  printed("problems", S.deepening(g.problem).map(states).join(" · "));
});
test("problems: exams, game tree, door system, library", () => {
  const c = C.colouring([..."ABCDE"], ["AB", "AC", "BC", "BD", "CD", "DE"].map((x) => [...x]), [1, 2, 3]); assert.equal(C.countSolutions(c), 12); c.domains.set("A", [1]); c.domains.set("E", [1, 2]); const d = C.ac3(c).domains; assert.deepEqual([..."BCDE"].map((v) => d.get(v).join("")), ["23", "23", "123", "12"]); assert.equal(C.countSolutions(c), 2);
  const tree = "[[[7 3] [5 9]] [[2 6] [4 8]] [[1 4] [3 2]]]", t = G.parseTree(tree), a = G.alphaBeta(t); assert.deepEqual([a.value, a.looked, G.leaves(t).filter((x) => a.pruned.has(x.id)).map((x) => x.value)], [7, 8, [4, 8, 3, 2]]); assert.equal(G.alphaBeta(t, false).value, 2); assert.equal(G.alphaBeta(G.parseTree("[[[1 4] [3 2]] [[2 6] [4 8]] [[7 3] [5 9]]]")).looked, 12);
  const kb = ["R → (A ∨ B)", "A → ¬C", "B → ¬C", "C ∨ D"].map(L.parse); assert.ok(L.entails(kb, L.parse("R → D")).entails); assert.ok(!L.entails(kb, L.parse("R → A")).entails); const m = { R: 1, A: 0, B: 1, C: 0, D: 1 }; assert.ok(kb.every((k) => L.value(k, m)) && !L.value(L.parse("R → A"), m));
  assert.ok(F.prove(["∀x (Member(x) → ∃y (Book(y) ∧ Holds(x, y)))", "∀x ∀y ((Holds(x, y) ∧ Rare(y)) → Insured(x))", "∀y (Book(y) → Rare(y))", "Member(Deniz)"].map(F.parse), F.parse("Insured(Deniz)")).proved);
});
test("problems: server, loans, cells, threshold, watering", () => {
  const m = { start: [0.7, 0.3], T: [[0.8, 0.2], [0.4, 0.6]], E: [[0.9, 0.1], [0.3, 0.7]] }, f = P.filter(m, [1, 0]); assert.deepEqual(f.map((x) => r3(x.belief[0])), ["0.25", "0.75"]); assert.equal(r3(P.smooth(m, [1, 0]).smoothed[0][0]), "0.325"); assert.deepEqual(P.viterbi(m, [1, 0]).path, [1, 0]); printed("problems", 0.325, 0.0756, 0.0504, 0.0042, 0.0378);
  const rows = "h y s +;h n l +;h n s +;h y l +;m y s −;m n l +;m n s +;l y l −;l n s −;l n l +".split(";").map((x) => { const [income, debt, term, y] = x.split(" "); return { income, debt, term, y }; }), at = ["income", "debt", "term"], tree = M.id3(rows, at, "y"), who = { income: "m", debt: "y", term: "l" };
  for (const a of at) printed("problems", M.gain(rows, a, "y").gain.toFixed(3)); assert.equal(M.classify(tree, who), "−"); const nb = M.naive(rows, at, "y", who); printed("problems", ...nb.map((c) => c.score.toFixed(4)), (nb.find((c) => c.c === "+").score / nb.reduce((s, c) => s + c.score, 0)).toFixed(2));
  const p = M.perceptron([[2, 1, 1], [0, 2, -1], [-1, 0, -1]]).steps; assert.deepEqual(p.at(-1).next, [0, 2, -1]); assert.equal(p.length, 6);
  const [[h], [o]] = [[[0, 1, -1]], [[0.5, 2]]], b = M.backprop([[h], [o]], [1, 0.5], [0], 1), net = b.net ?? b.next; assert.deepEqual(net.flat(2).map((x) => x.toFixed(3)), ["-0.051", "0.949", "-1.025", "0.392", "1.933"]); printed("problems", 0.949, 1.025, 0.392, 1.933);
  const s = [[0.95, 1], [0.9, 1], [0.8, 0], [0.7, 1], [0.6, 0], [0.55, 1], [0.4, 0], [0.3, 0], [0.2, 1], [0.1, 0]].map((x) => x), costs = [0.85, 0.65, 0.5, 0.15].map((at_) => { const c = M.confusion(s, at_); return [`${c.tp}, ${c.fp}, ${c.fn}`, 10 * c.fn + c.fp, c.fn + 5 * c.fp]; }); assert.deepEqual(costs.map((c) => c.slice(1)), [[30, 3], [21, 7], [12, 11], [4, 20]]); printed("problems", ...costs.map((c) => c[0]));
  const dry = Z.degree([[20, 1], [60, 0]], 50), cool = Z.degree([[10, 1], [40, 0]], 25), z = (w) => (w[0] * 30 + w[1] * 15 + w[2] * 5) / (w[0] + w[1] + w[2]); assert.equal(z([Math.min(dry, 1 - cool), Math.min(dry, cool), 1 - dry]), 12); assert.equal(z([Math.min(dry, 1 - cool), Math.max(dry, cool), 1 - dry]), 12.5);
});
test("topics: the hardest eight puzzle, the empty noughts-and-crosses board, the letters", () => {
  const h = (f) => S.solve(S.puzzle("867254301", f)); for (const f of [() => 0, S.misplaced, S.manhattan]) assert.equal(h(f).cost, 31); printed("heuristics", h(S.manhattan).opened, 31);
  assert.equal(S.manhattan("867254301"), 21); assert.equal(C.cryptarithm(["KAR", "KAR"], "ARTI").solutions.length, 3); printed("csp", 714, 816, 918);
});
