// The pseudocode of every tool, run on random inputs and compared with an independent, slower answer.
import test from "node:test";
import assert from "node:assert/strict";
import { ALGORITHMS } from "../../../site/algorithms/js/lib/all.js";
import { GRAPHS, Graph } from "../../../site/algorithms/js/lib/graph.js";
import { codeOf, listing, play } from "../../../site/algorithms/js/lib/play.js";
import { cyclic, drawInput, readInput, startValues, writeInput } from "../../../site/algorithms/js/lib/inputs.js";
import { bellmanOf, chainBest, coinBest, depth, interval, knapBest, latest } from "../../../site/algorithms/js/lib/search.js";

let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const up = (l) => [...l].sort((a, b) => a - b), same = assert.deepEqual, pairs = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: i }, (__, j) => [j, i])).flat();
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} instead of ${b}`);
const orders = (l) => (l.length ? l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])) : [[]]);
const subsequences = (s) => [...s].reduce((S, c) => new Set([...S, ...[...S].map((x) => x + c)]), new Set([""]));
// graphs, by plain reachability
const without = (g, v, edge) => new Graph({ ...g, at: Object.fromEntries(Object.entries(g.at).filter(([x]) => x !== v)), edges: g.edges.filter((e) => e !== edge && e[0] !== v && e[1] !== v) });
const reach = (g, s) => { const seen = new Set([s]); for (const u of seen) for (const w of g.neighbours(u)) seen.add(w); return seen; };
const components = (g) => new Set(g.vertices.map((v) => [...reach(g, v)].sort().join(""))).size;
const forest = (g) => { let best = Infinity; const n = g.vertices.length; for (let m = 0; m < 1 << g.edges.length; m++) { const edges = g.edges.filter((_, i) => m & (1 << i)); if (edges.length === n - 1 && components(new Graph({ ...g, edges })) === 1) best = Math.min(best, edges.reduce((s, e) => s + e[2], 0)); } return best; };
const hops = (g, s) => { const d = Object.fromEntries(g.vertices.map((v) => [v, v === s ? 0 : Infinity])); for (let i = 0; i < g.vertices.length; i++) for (const u of g.vertices) for (const v of g.neighbours(u)) d[v] = Math.min(d[v], d[u] + 1); return d; };
const groups = (l) => l.map((c) => [...c].sort().join("")).sort();
const code = (codes, F) => { const all = Object.values(codes); for (const [i, a] of all.entries()) for (const [j, b] of all.entries()) assert.ok(i === j || !b.startsWith(a), `${a} begins ${b}`); return F.reduce((s, [c, f]) => s + f * codes[c].length, 0); };
/** the least total of the inner nodes over every way to join two trees */
const joined = (l) => (l.length < 2 ? 0 : Math.min(...pairs(l.length).map(([i, j]) => { const sum = l[i] + l[j]; return sum + joined([...l.filter((_, k) => k !== i && k !== j), sum]); })));

const CHECKS = {
  insertion: ({ A }, r) => same(r, up(A)), mergeSort: ({ A }, r) => same(r, up(A)), quicksort: ({ A }, r) => same(r, up(A)), counting: ({ A }, r) => same(r, up(A)), radix: ({ A }, r) => same(r, up(A)),
  merge: ({ L, R }, r) => same(r, up([...L, ...R])),
  greater: ({ A }, r) => same(r, A.map((x, i) => 1 + A.slice(0, i).findLastIndex((y) => y > x))),
  inversions: ({ L, R }, r) => assert.equal(r, pairs(L.length + R.length).filter(([i, j]) => [...L, ...R][i] > [...L, ...R][j]).length),
  closest: ({ P }, r) => near(r, Math.min(...pairs(P.length).map(([i, j]) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])))),
  partition: ({ A }, [q, B]) => { same(up(B), up(A)); assert.equal(B[q - 1], A.at(-1)); B.forEach((x, i) => assert.ok(i < q ? x <= B[q - 1] : x > B[q - 1])); },
  select: ({ A, k }, r) => assert.equal(r, up(A)[k - 1]),
  schedule: ({ R }, r) => assert.equal(r.length, interval(R).length), rooms: ({ R }, r) => assert.equal(r, depth(R)),
  fractional: ({ I, W }, r) => { let left = W, sum = 0; for (const [w, v] of [...I].sort((a, b) => b[1] / b[0] - a[1] / a[0])) { const x = Math.min(w, left); left -= x; sum += (v * x) / w; } near(r, sum); },
  lateness: ({ J }, r) => { if (J.length < 7) assert.equal(r, Math.min(...orders(J.map((_, i) => i)).map((o) => latest(J, o)))); },
  huffman: ({ F }, r) => { if (F.length < 7) assert.equal(code(r, F), joined(F.map((x) => x[1]))); },
  coins: ({ d, n }, r) => assert.equal(r, coinBest(d, n)?.length ?? Infinity),
  lcs: ({ X, Y }, r) => { const other = subsequences(Y); assert.equal(r, Math.max(...[...subsequences(X)].filter((s) => other.has(s)).map((s) => s.length))); },
  chain: ({ p }, r) => { const c = chainBest(p); assert.equal(r, typeof c === "number" ? c : (c.value ?? c.cost)); },
  weighted: ({ R }, r) => { let best = 0; for (let m = 0; m < 1 << R.length; m++) { const l = R.filter((_, i) => m & (1 << i)); if (depth(l) < 2) best = Math.max(best, l.reduce((s, x) => s + x[2], 0)); } assert.equal(r, best); },
  knapsack: ({ I, W }, r) => { const b = knapBest(I, W); assert.equal(r, b.reduce((s, i) => s + I[i][1], 0)); },
  bfs: ({ G, s }, r) => same(Object.fromEntries(Object.keys(hops(G, s)).map((v) => [v, r[v] ?? Infinity])), hops(G, s)),
  dfs: ({ G }, { times }) => { const t = Object.values(times).map((x) => x.split("/").map(Number)); same(up(t.flat()), Array.from({ length: 2 * G.vertices.length }, (_, i) => i + 1)); for (const [a, b] of t) for (const [c, d] of t) assert.ok(!(a < c && c < b && b < d)); },
  topological: ({ G }, r) => { same([...r].sort(), G.vertices); for (const [a, b] of G.edges) assert.ok(r.indexOf(a) < r.indexOf(b)); },
  paths: ({ G, s, t }, r) => { const n = (u) => (u === t ? 1 : G.neighbours(u).reduce((k, v) => k + n(v), 0)); assert.equal(r, n(s)); },
  articulation: ({ G, s }, r) => { const H = [...reach(G, s)]; same([...r].sort(), H.filter((v) => H.length > 2 && (() => { const [x] = H.filter((w) => w !== v), g = without(G, v); return H.some((w) => w !== v && !reach(g, x).has(w)); })()).sort()); },
  bridges: ({ G, s }, r) => { const H = reach(G, s); same(r.map((e) => [...e].sort().join("")).sort(), G.edges.filter((e) => H.has(e[0]) && !reach(without(G, null, e), e[0]).has(e[1])).map(([a, b]) => [a, b].sort().join("")).sort()); },
  strong: ({ G }, r) => same(groups(r), [...new Set(G.vertices.map((v) => G.vertices.filter((w) => reach(G, v).has(w) && reach(G, w).has(v)).join("")))].sort()),
  kruskal: ({ G }, r) => assert.equal(r.sum, forest(G)), prim: ({ G }, r) => assert.equal(r.sum, forest(G)),
  dijkstra: ({ G, s }, r) => { const d = bellmanOf(G, s); same(G.vertices.map((v) => r[v] ?? Infinity), G.vertices.map((v) => d[v])); },
  bellman: ({ G, s }, r) => { const d = bellmanOf(G, s); assert.equal(r.ok, d !== null); if (d) same(G.vertices.map((v) => r.d[v] ?? Infinity), G.vertices.map((v) => d[v])); },
  floyd: ({ G }, r) => { for (const [i, v] of G.vertices.entries()) { const d = bellmanOf(G, v); if (!d) return; same(r[i].map((x) => x ?? Infinity), G.vertices.map((w) => d[w])); } },
};
/** Another graph on the same vertices: some edges fewer, some more, other weights. */
function another(f, name) {
  const g = new Graph(GRAPHS[name]), V = g.vertices, has = new Set(g.edges.map(([a, b]) => a + b)), edges = g.edges.filter(() => random() < 0.8);
  for (let i = 0; i < 3; i++) { const [a, b] = [V[Math.floor(random() * V.length)], V[Math.floor(random() * V.length)]].sort(); if (a !== b && !has.has(a + b) && !has.has(b + a)) { has.add(a + b); edges.push([a, b]); } }
  return new Graph({ ...g, edges: edges.map(([a, b]) => (g.weighted ? [a, b, 1 + Math.floor(random() * 9) - (!f.positive && g.directed && random() < 0.15 ? 5 : 0)] : [a, b])) });
}

test("every algorithm of the tools is compared with another answer", () => same(Object.keys(CHECKS).sort(), Object.keys(ALGORITHMS).sort()));
for (const [name, def] of Object.entries(ALGORITHMS)) test(`${name}: right on ${def.input.G ? "other graphs" : "random inputs"}, and every step names a line`, () => {
  let done = 0;
  for (let i = 0; i < 80; i++) {
    const input = i ? Object.fromEntries(Object.entries(def.input).map(([k, f]) => [k, f.type === "graph" ? another(f, (f.choices ?? [f.value])[i % (f.choices?.length ?? 1)]) : drawInput(f, random)])) : startValues(def);
    if (input.G && "s" in input && !input.G.vertices.includes(input.s)) input.s = input.G.vertices[0];
    if (input.G && "t" in input) input.t = input.G.vertices.at(-1);
    if (def.check?.(input) || (def.input.G?.acyclic && cyclic(input.G)) || ((name === "prim" || name === "kruskal") && components(input.G) > 1)) continue;
    const r = play(def, input); done++;
    CHECKS[name](input, r.result);
    if (i > 5) continue;
    const { lines } = listing(codeOf(def, input));
    for (const f of r.frames) { assert.ok(!f.line || lines.has(f.line), `no line ${f.line}`); assert.ok(f.note, "a step without a sentence"); assert.doesNotMatch(JSON.stringify(f.note), /undefined|NaN|null/); }
  }
  assert.ok(done > 15, `only ${done} inputs`);
});
test("what an input writes, it can read again", () => {
  for (const def of Object.values(ALGORITHMS)) { const v = startValues(def); for (const [k, f] of Object.entries(def.input)) assert.equal(readInput(f, writeInput(f, v[k])).error, undefined, k); }
});
