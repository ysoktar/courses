// Heuristics on small instances, every step kept. Random numbers come from a function r() in [0, 1) so that a run can be repeated.

/** mulberry32: the same seed gives the same run */
export const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sum = (l) => l.reduce((a, b) => a + b, 0);

/* ---------- tours: D[i][j], a tour is an order of all cities, closed at the end ---------- */
export const length = (D, tour) => sum(tour.map((c, i) => D[c][tour[(i + 1) % tour.length]]));
export const distances = (P) => P.map((a) => P.map((b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]))));
/** → { tour, steps: [{ at, to, choices: [[city, distance]] }] } */
export function nearest(D, from = 0) {
  const tour = [from], steps = [];
  while (tour.length < D.length) { const at = tour.at(-1), choices = D.map((_, j) => [j, D[at][j]]).filter(([j]) => !tour.includes(j)), to = choices.reduce((a, b) => (b[1] < a[1] ? b : a))[0]; steps.push({ at, to, choices }); tour.push(to); }
  return { tour, steps };
}
/** Cheapest insertion from the two closest cities. → { tour, steps: [{ city, after, extra, tour }] } */
export function insertion(D) {
  let best = [Infinity]; D.forEach((r, i) => r.forEach((d, j) => { if (i < j && d + D[j][i] < best[0]) best = [d + D[j][i], i, j]; }));
  let tour = best.slice(1); const steps = [{ tour }];
  while (tour.length < D.length) {
    let b = { extra: Infinity }; for (let c = 0; c < D.length; c++) if (!tour.includes(c)) tour.forEach((a, k) => { const n = tour[(k + 1) % tour.length], extra = D[a][c] + D[c][n] - D[a][n]; if (extra < b.extra) b = { extra, city: c, after: a, k }; });
    tour = tour.toSpliced(b.k + 1, 0, b.city); steps.push({ ...b, tour });
  }
  return { tour, steps };
}
/** Neighbourhoods of an order; the first position stays where it is when `fixed` is set (a tour has no beginning). */
export const NEIGHBOURS = {
  adjacent: (x, fixed) => pairs(x.length, fixed).filter(([i, j]) => j === i + 1).map(([i, j]) => ({ move: [x[i], x[j]], x: swap(x, i, j) })),
  swap: (x, fixed) => pairs(x.length, fixed).map(([i, j]) => ({ move: [x[i], x[j]], x: swap(x, i, j) })),
  reverse: (x, fixed) => pairs(x.length, fixed).map(([i, j]) => ({ move: [x[i], x[j]], x: [...x.slice(0, i), ...x.slice(i, j + 1).toReversed(), ...x.slice(j + 1)] })),
};
const pairs = (n, fixed) => { const out = []; for (let i = fixed ? 1 : 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]); return out; };
const swap = (x, i, j) => { const y = [...x]; [y[i], y[j]] = [y[j], y[i]]; return y; };

/** Improvement search (always minimises). best: take the best neighbour, else the first better one. → { x, f, steps: [{ x, f, list: [{ move, x, f }], to }] } */
export function descend(f, x, near, { best = true, limit = 200 } = {}) {
  const steps = []; let v = f(x);
  for (let k = 0; k < limit; k++) { const list = near(x).map((q) => ({ ...q, f: f(q.x) })), to = best ? list.reduce((a, b) => (b.f < a.f ? b : a), { f: Infinity }) : list.find((q) => q.f < v); steps.push({ x, f: v, list, to: to && to.f < v ? to : null }); if (!to || to.f >= v) break; x = to.x; v = to.f; }
  return { x, f: v, steps };
}
/**
 * Tabu search: the best neighbour that is not forbidden, even if it is worse. A move is the pair exchanged; it stays forbidden for `tenure` steps
 * unless it leads to a new record (aspiration). → { x, f: the best found, steps: [{ x, f, list: [{ move, f, tabu, free }], to, tabu, best }] }
 */
export function tabu(f, x, near, { tenure = 2, steps: n = 10 } = {}) {
  const key = (m) => [...m].sort((a, b) => a - b).join("-"), until = new Map(), steps = []; let best = { x, f: f(x) }, v = best.f;
  for (let k = 0; k < n; k++) {
    const list = near(x).map((q) => { const w = f(q.x), t = (until.get(key(q.move)) ?? 0) > k; return { ...q, f: w, tabu: t, free: t && w < best.f }; }), open = list.filter((q) => !q.tabu || q.free); if (!open.length) { steps.push({ x, f: v, list, to: null, best }); break; }
    const to = open.reduce((a, b) => (b.f < a.f ? b : a)); steps.push({ x, f: v, list, to, tabu: [...until].filter(([, u]) => u > k).map(([m, u]) => [m, u - k]), best });
    until.set(key(to.move), k + 1 + tenure); x = to.x; v = to.f; if (v < best.f) best = { x, f: v };
  }
  return { ...best, steps, last: { x, f: v } };
}
/** The chance that annealing takes a neighbour that is worse by delta. */
export const accept = (delta, T) => (delta <= 0 ? 1 : Math.exp(-delta / T));
/** Simulated annealing. → { x, f, steps: [{ x, f, to, delta, p, u, taken, T, best }] } */
export function anneal(f, x, near, { T = 10, cool = 0.9, steps: n = 100, r = random(1) } = {}) {
  let v = f(x), best = { x, f: v }; const steps = [];
  for (let k = 0; k < n; k++) { const l = near(x), q = l[Math.floor(r() * l.length)], w = f(q.x), delta = w - v, p = accept(delta, T), u = delta > 0 ? r() : null, taken = u === null || u < p; steps.push({ x, f: v, to: { ...q, f: w }, delta, p, u, taken, T, best }); if (taken) { x = q.x; v = w; if (v < best.f) best = { x, f: v }; } T *= cool; }
  return { ...best, steps };
}
/** Order crossover: a slice of the first parent stays, the rest comes in the order of the second. */
export const cross = (a, b, i, j) => { const keep = a.slice(i, j + 1), rest = b.filter((c) => !keep.includes(c)); return [...rest.slice(0, i), ...keep, ...rest.slice(i)]; };
/** A genetic algorithm on orders. → { x, f, steps: [{ people: [{ x, f }], best, mean }] } */
export function evolve(f, n, { size = 12, steps: gens = 30, mutate = 0.2, elite = 2, r = random(1) } = {}) {
  const shuffle = () => { const x = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }, one = (x) => ({ x, f: f(x) }), by = (l) => l.toSorted((a, b) => a.f - b.f), steps = [];
  let people = by(Array.from({ length: size }, () => one(shuffle()))); const log = () => steps.push({ people, best: people[0].f, mean: sum(people.map((p) => p.f)) / size }); log();
  const parent = () => { const a = people[Math.floor(r() * size)], b = people[Math.floor(r() * size)]; return a.f <= b.f ? a.x : b.x; };
  for (let g = 0; g < gens; g++) {
    const next = people.slice(0, elite);
    while (next.length < size) { const i = Math.floor(r() * n), j = i + Math.floor(r() * (n - i)); let c = cross(parent(), parent(), i, j); if (r() < mutate) c = swap(c, Math.floor(r() * n), Math.floor(r() * n)); next.push(one(c)); }
    people = by(next); log();
  }
  return { ...people[0], steps };
}

/* ---------- one machine: jobs [{ p, d, r, w }], a sequence is an order of the jobs ---------- */
/** → { rows: [{ job, start, end, late }], makespan, flow: Σ C, tardiness: Σ T, weighted: Σ wT, worst: max T, count: late jobs } */
export function schedule(jobs, order) {
  let t = 0; const rows = order.map((job) => { const { p, d = Infinity, r = 0 } = jobs[job], start = Math.max(t, r), end = start + p; t = end; return { job, start, end, late: Math.max(0, end - d) }; });
  return { rows, makespan: t, flow: sum(rows.map((q) => q.end)), tardiness: sum(rows.map((q) => q.late)), weighted: sum(rows.map((q) => q.late * (jobs[q.job].w ?? 1))), worst: Math.max(...rows.map((q) => q.late)), count: rows.filter((q) => q.late > 0).length };
}
/** Priority rules; ties go to the smaller number. */
export const RULES = { spt: (j) => j.p, edd: (j) => j.d ?? 0, release: (j) => j.r ?? 0, wspt: (j) => j.p / (j.w ?? 1) };
export const sequence = (jobs, rule) => jobs.map((_, i) => i).sort((a, b) => RULES[rule](jobs[a]) - RULES[rule](jobs[b]) || a - b);
export const orders = (l) => (l.length ? l.flatMap((x, i) => orders(l.toSpliced(i, 1)).map((p) => [x, ...p])) : [[]]);

/* ---------- knapsack: items [{ v, w }] ---------- */
/** Greedy by value per weight. whole = false gives the relaxation, which breaks one item. many: any number of each item. → { x, value, order, steps } */
export function greedy(items, cap, { whole = true, many = false } = {}) {
  const order = items.map((_, i) => i).sort((a, b) => items[b].v / items[b].w - items[a].v / items[a].w || a - b), x = items.map(() => 0), steps = []; let room = cap;
  for (const i of order) { const most = many ? Infinity : 1, q = Math.min(most, whole ? Math.floor(room / items[i].w) : room / items[i].w), before = room; x[i] = q; room -= q * items[i].w; steps.push({ i, take: q, before, room }); if (!whole && room <= 1e-12) break; }
  return { x, value: sum(x.map((q, i) => q * items[i].v)), order, steps, room };
}
/** The best 0-1 packing by dynamic programming over the capacity. */
export function pack(items, cap) {
  const best = [Array(cap + 1).fill(0)]; items.forEach(({ v, w }, i) => best.push(best[i].map((b, c) => (c >= w ? Math.max(b, best[i][c - w] + v) : b))));
  const x = items.map(() => 0); for (let i = items.length, c = cap; i > 0; i--) if (best[i][c] !== best[i - 1][c]) { x[i - 1] = 1; c -= items[i - 1].w; }
  return { x, value: best.at(-1)[cap], best };
}
