// Every method of the course against a second, slower and simpler one on random data.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../../../site/artificial-intelligence/js/lib/search.js";
import * as C from "../../../site/artificial-intelligence/js/lib/csp.js";
import * as G from "../../../site/artificial-intelligence/js/lib/games.js";
import * as L from "../../../site/artificial-intelligence/js/lib/logic.js";
import * as F from "../../../site/artificial-intelligence/js/lib/fol.js";
import * as P from "../../../site/artificial-intelligence/js/lib/chance.js";
import * as M from "../../../site/artificial-intelligence/js/lib/learn.js";
import * as Z from "../../../site/artificial-intelligence/js/lib/fuzzy.js";
import * as O from "../../../site/artificial-intelligence/js/lib/local.js";

const rnd = P.seeded(7), int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (x) => x[int(0, x.length - 1)], close = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why ?? ""} ${a} ≠ ${b}`), times = (n, f) => { for (let i = 0; i < n; i++) f(i); };

test("search: the cheapest and the shortest path are the ones found by listing every path", () => {
  times(200, () => {
    const names = [..."SABCDEG"], edges = []; for (const a of names) for (const b of names) if (a !== b && a !== "G" && b !== "S" && rnd() < 0.35) edges.push(`${a}>${b} ${int(1, 9)}`);
    if (!edges.some((e) => e.startsWith("S")) || !edges.some((e) => e.includes(">G"))) return;
    const g = S.parseGraph(`${edges.join(", ")}\nstart: S\ngoal: G`), all = [], walk = (at, way, cost) => { if (at === "G") { all.push([way.length, cost]); return; } for (const [, b, c] of g.problem.next(at)) if (!way.includes(b)) walk(b, [...way, b], cost + c); };
    walk("S", ["S"], 0);
    const real = S.trueCosts(g), h = (s) => Math.floor((real.get(s) ?? 0) * 0.7), runs = Object.fromEntries(["breadth", "depth", "uniform", "greedy"].map((k) => [k, S.search(g.problem, k)]));
    if (!all.length) { for (const r of Object.values(runs)) assert.equal(r.found, null); return; }
    const cheapest = Math.min(...all.map((x) => x[1])), shortest = Math.min(...all.map((x) => x[0])) - 1;
    for (const r of Object.values(runs)) assert.ok(r.found);
    assert.equal(runs.breadth.found.depth, shortest); assert.equal(runs.uniform.found.g, cheapest); assert.equal(real.get("S"), cheapest);
    assert.equal(S.deepening(g.problem).at(-1).found.depth, shortest);
    assert.equal(S.search({ ...g.problem, h: (s) => (real.get(s) === Infinity ? 99 : h(s)) }, "astar", { seen: false }).found.g, cheapest);
    assert.equal(S.search({ ...g.problem, h: (s) => real.get(s) }, "astar").found.g, cheapest);
  });
});
test("eight puzzle: both heuristics give the shortest solution, the better one opens fewer boards", () => {
  times(6, () => {
    let s = S.SOLVED; times(24, () => { s = pick(S.slide(s))[1]; });
    const [zero, h1, h2] = [() => 0, S.misplaced, S.manhattan].map((h) => S.solve(S.puzzle(s, h)));
    assert.equal(h1.cost, zero.cost); assert.equal(h2.cost, zero.cost); assert.ok(h2.opened <= h1.opened && h1.opened <= zero.opened); assert.ok(S.reachable(s));
  });
});
test("constraints: propagation and the order of choice never lose a solution", () => {
  times(80, () => {
    const vars = [..."ABCDE"], pairs = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (rnd() < 0.5) pairs.push([vars[i], vars[j]]);
    if (!pairs.length) return;
    const c = C.colouring(vars, pairs, [1, 2, 3]); let n = 0;
    times(243, (k) => { const x = vars.map((_, i) => Math.floor(k / 3 ** i) % 3); if (pairs.every(([a, b]) => x[vars.indexOf(a)] !== x[vars.indexOf(b)])) n++; });
    assert.equal(C.countSolutions(c), n);
    c.domains.set("A", [1]); const before = C.countSolutions(c), r = C.ac3(c); assert.equal(C.countSolutions({ ...c, domains: r.domains }), before);
  });
  assert.equal(C.countSolutions(C.queens(6)), 4);
});
test("games: alpha–beta gives the value of minimax and never looks at more leaves", () => {
  times(300, () => {
    const make = (d) => (d ? `[${Array.from({ length: int(2, 3) }, () => make(d - 1)).join(" ")}]` : String(int(0, 20))), t = G.parseTree(make(int(1, 4))), max = rnd() < 0.5;
    const value = (n, m) => (n.kids?.length ? Math[m ? "max" : "min"](...n.kids.map((k) => value(k, !m))) : n.value), a = G.alphaBeta(t, max);
    assert.equal(a.value, value(t, max)); assert.equal(G.minimax(t, max).get(t.id), a.value); assert.ok(a.looked <= a.leaves);
  });
});
test("propositional logic: clause form keeps the meaning, resolution agrees with the truth table", () => {
  const make = (d) => (d === 0 || rnd() < 0.2 ? pick(["A", "B", "C", "D"]) : rnd() < 0.2 ? `¬(${make(d - 1)})` : `(${make(d - 1)} ${pick(["∧", "∨", "→", "↔"])} ${make(d - 1)})`);
  const models = Array.from({ length: 16 }, (_, k) => new Map([..."ABCD"].map((v, i) => [v, Boolean((k >> i) & 1)]))), truth = (e, m) => { switch (e.op) { case "var": return m.get(e.name); case "const": return e.v; case "not": return !truth(e.a, m); case "and": return truth(e.a, m) && truth(e.b, m); case "or": return truth(e.a, m) || truth(e.b, m); case "imp": return !truth(e.a, m) || truth(e.b, m); default: return truth(e.a, m) === truth(e.b, m); } };
  times(150, () => {
    const e = L.parse(make(3)), steps = L.cnfSteps(e).map((s) => s.e ?? s[1] ?? s).filter((x) => x?.op);
    for (const s of steps) for (const m of models) assert.equal(truth(s, m), truth(e, m));
    const kb = [make(2), make(2), make(1)].map(L.parse), q = L.parse(make(1)), follows = models.every((m) => !kb.every((k) => truth(k, m)) || truth(q, m));
    assert.equal(L.entails(kb, q).entails, follows); const r = L.refute(kb.flatMap(L.clauses), L.clauses({ op: "not", a: q }), { most: 2000, support: false }); assert.equal(r.proved, follows);
  });
});
test("chaining: forwards and backwards give the same answers as resolution", () => {
  times(150, () => {
    const V = [..."ABCDEF"], kb = Array.from({ length: 6 }, () => { const head = pick(V), body = V.filter((v) => v !== head && rnd() < 0.25); return body.length ? `${body.join(" ∧ ")} → ${head}` : head; }).map(L.parse), rules = kb.map(L.horn), known = new Set(); let grew = true;
    while (grew) { grew = false; for (const r of rules) if (!known.has(r.head) && r.body.every((b) => known.has(b))) { known.add(r.head); grew = true; } }
    for (const q of V) { const yes = known.has(q); assert.equal(Boolean(L.forward(rules, q).proved), yes); assert.equal(Boolean(L.backward(rules, q).proved), yes); assert.equal(L.entails(kb, L.parse(q)).entails, yes); }
  });
});
test("first-order logic: a proof is only found where no small world speaks against it", () => {
  const kb = ["∀x (P(x) → ∃y (Q(y) ∧ R(x, y)))", "∀x ∀y ((R(x, y) ∧ Q(y)) → S(x))", "P(A)"].map(F.parse), subsets = (xs) => Array.from({ length: 2 ** xs.length }, (_, k) => xs.filter((_, i) => (k >> i) & 1));
  for (const [q, yes] of [["S(A)", true], ["∃x S(x)", true], ["∃y Q(y)", true], ["S(B)", false], ["Q(A)", false], ["∀x S(x)", false]]) {
    const e = F.parse(q); let against = false;
    for (const p of subsets(["A", "B"])) for (const u of subsets(["A", "B"])) for (const s of subsets(["A", "B"])) for (const r of subsets(["A,A", "A,B", "B,A", "B,B"])) { const w = { things: ["A", "B"], rel: { P: p, Q: u, S: s, R: r } }; if (kb.every((k) => F.holds(k, w)) && !F.holds(e, w)) against = true; }
    assert.equal(F.prove(kb, e).proved, yes, q); assert.equal(against, !yes, q);
  }
  const s = F.unify(F.parseAtom("P(x, f(x))"), F.parseAtom("P(A, y)")); assert.equal(F.showSub(s.s), "{x/A, y/f(A)}"); assert.equal(F.unify(F.parseAtom("P(x)"), F.parseAtom("P(f(x))")).s, null);
});
test("hidden Markov models: filtering, smoothing and the best path against every sequence of states", () => {
  times(100, () => {
    const row = (k) => P.normalise(Array.from({ length: k }, () => int(1, 9))), m = { start: row(2), T: [row(2), row(2)], E: [row(2), row(2)] }, seen = Array.from({ length: 4 }, () => int(0, 1)), all = Array.from({ length: 16 }, (_, k) => { const s = [0, 1, 2, 3].map((i) => (k >> i) & 1); return { s, p: s.reduce((q, x, i) => q * (i ? m.T[s[i - 1]][x] : m.start[x]) * m.E[x][seen[i]], 1) }; }), sum = all.reduce((a, x) => a + x.p, 0);
    const at = (t) => all.filter((x) => x.s[t] === 0).reduce((a, x) => a + x.p, 0) / sum;
    close(P.filter(m, seen).at(-1).belief[0], at(3)); P.smooth(m, seen).smoothed.forEach((b, t) => close(b[0], at(t)));
    const v = P.viterbi(m, seen), best = Math.max(...all.map((x) => x.p)); close(all.find((x) => x.s.join() === v.path.join()).p, best);
  });
  const T = [[0.7, 0.3], [0.2, 0.8]], far = P.run([1, 0], T, 200).at(-1); P.stationary(T).forEach((x, i) => close(x, far[i]));
  const b = P.bayes(0.02, 0.9, 0.08); close(b.post, (0.02 * 0.9) / (0.02 * 0.9 + 0.98 * 0.08));
});
test("learning: gradients, trees, counting and clusters", () => {
  times(40, () => {
    const net = M.randomNet([2, 3, 1], int(1, 999)), x = [rnd() * 2 - 1, rnd() * 2 - 1], t = [int(0, 1)], loss = (n) => (t[0] - M.forward(n, x).at(-1)[0]) ** 2 / 2, r = M.backprop(net, x, t, 1), after = r.net ?? r.next;
    net.forEach((layer, l) => layer.forEach((unit, i) => unit.forEach((w, j) => { const move = (d) => { const c = structuredClone(net); c[l][i][j] += d; return loss(c); }; const slope = (move(1e-5) - move(-1e-5)) / 2e-5; assert.ok(Math.abs(after[l][i][j] - (w - slope)) < 1e-6, `${after[l][i][j]} ${w - slope}`); })));
  });
  times(60, () => {
    const rows = Array.from({ length: 12 }, () => { const a = int(0, 2), b = int(0, 1), c = int(0, 1); return { a, b, c, y: (a + b * c) % 2 ? "+" : "−" }; }), H = (rs) => [..."+−"].map((s) => rs.filter((r) => r.y === s).length / (rs.length || 1)).reduce((s, p) => (p ? s - p * Math.log2(p) : s), 0);
    for (const k of ["a", "b", "c"]) close(M.gain(rows, k, "y").gain, H(rows) - [0, 1, 2].reduce((s, v) => { const part = rows.filter((r) => r[k] === v); return s + (part.length / 12) * H(part); }, 0));
    const tree = M.id3(rows, ["a", "b", "c"], "y"); for (const r of rows) assert.equal(M.classify(tree, r), r.y);
  });
  const pts = Array.from({ length: 30 }, () => [rnd() * 10, rnd() * 10]), sums = M.kmeans(pts, pts.slice(0, 3)).map((s) => s.cost); assert.ok(sums.length > 1); sums.forEach((s, i) => assert.ok(i === 0 || s <= sums[i - 1] + 1e-9));
  const sc = Array.from({ length: 40 }, () => [int(1, 99) / 100, int(0, 1)]), pos = sc.filter((x) => x[1]), neg = sc.filter((x) => !x[1]), auc = pos.reduce((s, [p]) => s + neg.reduce((q, [n]) => q + (p > n ? 1 : p === n ? 0.5 : 0), 0), 0) / (pos.length * neg.length); close(M.roc(sc).area, auc);
});
test("genetic algorithm and fuzzy control", () => {
  times(200, () => { const n = 9, a = [...Array(n).keys()].sort(() => rnd() - 0.5), b = [...Array(n).keys()].sort(() => rnd() - 0.5), i = int(0, n - 1), j = int(i, n), kid = O.orderCross(a, b, i, j); assert.deepEqual([...kid].sort((x, y) => x - y), [...Array(n).keys()]); assert.deepEqual(kid.slice(i, j), a.slice(i, j)); });
  assert.deepEqual([0.1, 0.45, 0.75, 0.95].map((r) => O.wheel([8, 6, 4, 2], r)), [0, 1, 2, 3]);
  close(Z.combine(0.6, 0.5), 0.8); close(Z.combine(0.8, -0.5), 0.6); close(Z.combine(-0.6, -0.5), -0.8); close(Z.degree([[20, 1], [60, 0]], 50), 0.25);
});
