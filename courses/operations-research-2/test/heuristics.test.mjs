import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "../../../site/operations-research-2/js/lib/heuristics.js";

const tools = (seed) => { const r = H.random(seed); return { r, int: (a, b) => a + Math.floor(r() * (b - a + 1)) }; }, times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), whole = (x, n) => assert.deepEqual([...x].sort((a, b) => a - b), times(n, (i) => i));
test("tours: every heuristic returns a tour, none beats the best one, a descent ends in a local optimum", () => {
  const { int } = tools(2); let equal = 0;
  for (let k = 0; k < 40; k++) {
    const n = 6, D = H.distances(times(n, () => [int(0, 100), int(0, 100)])), f = (t) => H.length(D, t), best = Math.min(...H.orders([1, 2, 3, 4, 5]).map((p) => f([0, ...p])));
    const near = (x) => H.NEIGHBOURS.reverse(x, true), nn = H.nearest(D, k % n).tour, ins = H.insertion(D).tour, down = H.descend(f, nn, near), t = H.tabu(f, nn, near, { tenure: 3, steps: 15 }), a = H.anneal(f, nn, near, { T: 30, cool: 0.95, steps: 200, r: H.random(k) }), g = H.evolve(f, n, { r: H.random(k) });
    for (const x of [nn, ins, down.x, t.x, a.x, g.x]) { whole(x, n); assert.ok(f(x) >= best); }
    assert.ok(down.f <= f(nn) && t.f <= f(nn) && a.f <= f(nn)); assert.ok(near(down.x).every((q) => f(q.x) >= down.f)); if (t.f === best) equal++;
    for (const s of t.steps) if (s.to) assert.ok(!s.to.tabu || s.to.free); g.steps.slice(1).forEach((s, i) => assert.ok(s.best <= g.steps[i].best));
  }
  assert.ok(equal > 30, equal);
});
test("one machine: SPT minimises the total completion time, EDD the largest tardiness, sorting by release the makespan", () => {
  const { int } = tools(6), least = (jobs, key) => Math.min(...H.orders(times(jobs.length, (i) => i)).map((o) => H.schedule(jobs, o)[key]));
  for (let k = 0; k < 60; k++) {
    const jobs = times(5, () => ({ p: int(1, 12), d: int(3, 40), w: int(1, 5) })), held = jobs.map((j) => ({ ...j, r: int(0, 15) }));
    assert.equal(H.schedule(jobs, H.sequence(jobs, "spt")).flow, least(jobs, "flow")); assert.equal(H.schedule(jobs, H.sequence(jobs, "edd")).worst, least(jobs, "worst")); assert.equal(H.schedule(held, H.sequence(held, "release")).makespan, least(held, "makespan"));
  }
});
test("knapsack: greedy ≤ best ≤ broken greedy; the packing fits", () => {
  const { int } = tools(12); let short = 0;
  for (let k = 0; k < 200; k++) { const items = times(6, () => ({ v: int(1, 30), w: int(1, 15) })), cap = int(10, 45), g = H.greedy(items, cap), u = H.greedy(items, cap, { whole: false }), b = H.pack(items, cap); const w = b.x.reduce((s, x, i) => s + x * items[i].w, 0); assert.ok(w <= cap); assert.equal(b.x.reduce((s, x, i) => s + x * items[i].v, 0), b.value); assert.ok(g.value <= b.value && b.value <= u.value + 1e-9); if (g.value < b.value) short++; }
  assert.ok(short > 10);
});
test("annealing takes a worse neighbour with the stated chance; crossover keeps every city once", () => {
  assert.equal(H.accept(-3, 2), 1); assert.ok(Math.abs(H.accept(2, 2) - Math.exp(-1)) < 1e-12);
  const { int } = tools(5); for (let k = 0; k < 50; k++) { const i = int(0, 6), j = int(i, 6), a = [0, 1, 2, 3, 4, 5, 6], b = [3, 6, 0, 5, 1, 4, 2], c = H.cross(a, b, i, j); whole(c, 7); assert.deepEqual(c.slice(i, j + 1), a.slice(i, j + 1)); }
});
