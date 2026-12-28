import { test } from "node:test";
import assert from "node:assert/strict";
import { lp } from "../../../site/shared/js/lp/model.js";
import { solve } from "../../../site/shared/js/lp/simplex.js";
import { balance, costOf, cover, hungarian, improve, start, total } from "../../../site/operations-research-2/js/lib/transport.js";
import { maxFlow, networkSimplex, pathTo, shortest } from "../../../site/operations-research-2/js/lib/network.js";

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tools = (seed) => { const r = random(seed); return { r, int: (a, b) => a + Math.floor(r() * (b - a + 1)) }; }, times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const perms = (l) => (l.length ? l.flatMap((x, i) => perms(l.toSpliced(i, 1)).map((p) => [x, ...p])) : [[]]);

test("transportation: every start is a basis of the right size, every end is the optimum of the linear program", () => {
  const { int } = tools(4);
  for (let k = 0; k < 60; k++) {
    const m = int(2, 3), n = int(2, 4), p = balance({ cost: times(m, () => times(n, () => int(1, 20))), supply: times(m, () => int(1, 9) * 5), demand: times(n, () => int(1, 9) * 5) }), M = p.supply.length, N = p.demand.length;
    assert.equal(total(p.supply), total(p.demand));
    const rows = [...p.supply.map((s, i) => [times(M * N, (q) => (Math.floor(q / N) === i ? 1 : 0)), "=", s]), ...p.demand.slice(1).map((d, j) => [times(M * N, (q) => (q % N === j + 1 ? 1 : 0)), "=", d])], z = solve(lp("min", p.cost.flat(), rows)).z.value;
    for (const how of ["corner", "least", "vogel"]) {
      const { cells } = start(p, how); assert.equal(cells.length, M + N - 1, `${how} ${JSON.stringify(p)}`);
      const r = improve(p, cells); assert.equal(r.cost, z); assert.ok(r.cost <= costOf(p.cost, cells));
      for (const s of r.steps) { p.supply.forEach((v, i) => assert.equal(total(s.cells.filter((c) => c.i === i).map((c) => c.q)), v)); p.demand.forEach((v, j) => assert.equal(total(s.cells.filter((c) => c.j === j).map((c) => c.q)), v)); assert.equal(s.cells.length, M + N - 1); }
    }
  }
});
test("assignment: the Hungarian method against every permutation, also for maxima, forbidden cells and tables that are not square", () => {
  const { r, int } = tools(8);
  for (let k = 0; k < 200; k++) {
    const m = int(2, 5), n = k % 2 ? m : int(2, 5), max = r() < 0.4, A = times(m, () => times(n, () => (m === n && r() < 0.08 ? null : int(1, 30)))), size = Math.max(m, n), h = hungarian(A, { max });
    const all = perms(times(size, (i) => i)).map((p) => p.map((j, i) => A[i]?.[j])).filter((l) => !l.includes(null)).map((l) => total(l.map((x) => x ?? 0)));
    if (!all.length) { assert.ok(!h.possible); continue; }
    assert.ok(h.possible); assert.equal(h.value, max ? Math.max(...all) : Math.min(...all), JSON.stringify([A, max]));
    for (const s of h.steps) if (s.kind === "lines") { const c = cover(s.A); assert.ok(s.A.every((q, i) => q.every((x, j) => x !== 0 || c.rows.includes(i) || c.cols.includes(j)))); }
  }
});
test("shortest paths against the linear program of a unit flow", () => {
  const { r, int } = tools(15);
  for (let k = 0; k < 50; k++) {
    const n = int(4, 6), nodes = times(n, (i) => ({ id: `v${i}` })), arcs = nodes.flatMap((a, i) => nodes.filter((b, j) => j !== i && (j === i + 1 || r() < 0.35)).map((b) => ({ from: a.id, to: b.id, cost: int(1, 15) }))), g = { nodes, arcs }, s = shortest(g, "v0"), end = `v${n - 1}`;
    const z = solve(lp("min", arcs.map((a) => a.cost), nodes.slice(1).map((v) => [arcs.map((a) => (a.from === v.id ? 1 : a.to === v.id ? -1 : 0)), "=", v.id === end ? -1 : 0]))).z.value; assert.equal(s.dist[end], z);
    const p = pathTo(s.prev, end); assert.equal(p[0], "v0"); assert.equal(total(p.slice(1).map((v, i) => arcs.find((a) => a.from === p[i] && a.to === v).cost)), z);
  }
});
test("largest flow equals smallest cut; the network simplex method equals the linear program", () => {
  const { r, int } = tools(22);
  for (let k = 0; k < 60; k++) {
    const n = int(4, 6), nodes = times(n, (i) => ({ id: `v${i}` })), arcs = nodes.flatMap((a, i) => nodes.filter((b, j) => j !== i && (j === i + 1 || r() < 0.4)).map((b) => ({ from: a.id, to: b.id, cap: int(1, 12), cost: int(1, 9) }))), f = maxFlow({ arcs }, "v0", `v${n - 1}`);
    assert.equal(f.value, total(f.across.map((a) => a.cap)));
    for (const v of nodes.slice(1, -1)) assert.equal(total(arcs.map((a, q) => (a.to === v.id ? f.flow[q] : a.from === v.id ? -f.flow[q] : 0))), 0);
    // a chain with room for everything gives a first tree; the other arcs keep their capacities
    const b = times(n - 1, () => int(0, 6)); b.push(-total(b)); const net = { nodes: nodes.map((v, i) => ({ ...v, b: b[i] })), arcs: arcs.map((a) => (Number(a.to.slice(1)) === Number(a.from.slice(1)) + 1 ? { ...a, cap: undefined, cost: a.cost + 6 } : a)) };
    const tree = net.arcs.map((_, q) => q).filter((q) => net.arcs[q].cap === undefined), s = networkSimplex(net, tree);
    const z = solve(lp("min", net.arcs.map((a) => a.cost), [...net.nodes.slice(1).map((v) => [net.arcs.map((a) => (a.from === v.id ? 1 : a.to === v.id ? -1 : 0)), "=", v.b]), ...net.arcs.flatMap((a, q) => (a.cap ? [[net.arcs.map((_, w) => (w === q ? 1 : 0)), "<=", a.cap]] : []))])).z.value;
    assert.equal(s.cost, z); for (const q of s.steps) assert.ok(q.flow.every((x, e) => x >= 0 && x <= (net.arcs[e].cap ?? Infinity)));
  }
});
