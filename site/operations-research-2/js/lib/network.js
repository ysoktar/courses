// Networks: { nodes: [{ id, x, y, b? }], arcs: [{ from, to, cost?, cap? }] }. Nodes are named by their id.

/** Dijkstra. → { steps: [{ at, dist, prev, done, looked: [{ to, old, now }] }], dist, prev } */
export function shortest({ nodes, arcs }, from) {
  const dist = Object.fromEntries(nodes.map((n) => [n.id, n.id === from ? 0 : Infinity])), prev = {}, done = [], steps = [];
  for (;;) {
    const u = nodes.map((n) => n.id).filter((k) => !done.includes(k) && dist[k] < Infinity).reduce((a, k) => (a === null || dist[k] < dist[a] ? k : a), null); if (u === null) break;
    done.push(u); const looked = [];
    for (const a of arcs) if (a.from === u && !done.includes(a.to)) { const now = dist[u] + a.cost; looked.push({ to: a.to, old: dist[a.to], now, better: now < dist[a.to] }); if (now < dist[a.to]) { dist[a.to] = now; prev[a.to] = u; } }
    steps.push({ at: u, dist: { ...dist }, prev: { ...prev }, done: [...done], looked });
  }
  return { steps, dist, prev };
}
export function pathTo(prev, to) { const p = [to]; while (prev[p[0]] !== undefined) p.unshift(prev[p[0]]); return p; }

/** Ford–Fulkerson with the shortest augmenting path. → { steps: [{ flow, path: [{ k, back }], add, value }], flow, value, cut: ids on the source's side } */
export function maxFlow({ arcs }, s, t) {
  let flow = arcs.map(() => 0), value = 0; const steps = [];
  for (;;) {
    const from = { [s]: null }, queue = [s];
    while (queue.length && !(t in from)) { const u = queue.shift(); arcs.forEach((a, k) => { if (a.from === u && !(a.to in from) && flow[k] < a.cap) { from[a.to] = { k, back: false, u }; queue.push(a.to); } if (a.to === u && !(a.from in from) && flow[k] > 0) { from[a.from] = { k, back: true, u }; queue.push(a.from); } }); }
    if (!(t in from)) { const cut = Object.keys(from); steps.push({ flow, value, cut }); return { steps, flow, value, cut, across: arcs.filter((a) => cut.includes(String(a.from)) && !cut.includes(String(a.to))) }; }
    const path = []; for (let v = t; from[v]; v = from[v].u) path.unshift(from[v]);
    const add = Math.min(...path.map(({ k, back }) => (back ? flow[k] : arcs[k].cap - flow[k]))); steps.push({ flow, value, path, add });
    flow = flow.map((f, k) => { const p = path.find((q) => q.k === k); return p ? f + (p.back ? -add : add) : f; }); value += add;
  }
}

/** Node prices of a spanning tree: y_i − y_j = c_ij on its arcs, y = 0 at the root (the first node). */
export function prices({ nodes, arcs }, tree) {
  const y = { [nodes[0].id]: 0 };
  for (let k = 0; k < nodes.length; k++) for (const e of tree) { const a = arcs[e]; if (a.from in y && !(a.to in y)) y[a.to] = y[a.from] - a.cost; else if (a.to in y && !(a.from in y)) y[a.from] = y[a.to] + a.cost; }
  return y;
}
/** The flow a tree must carry so that every node sends out b more than it receives; arcs at their capacity are fixed. */
export function treeFlow({ nodes, arcs }, tree, full = []) {
  const need = Object.fromEntries(nodes.map((n) => [n.id, n.b ?? 0])), flow = arcs.map((a, k) => (full.includes(k) ? a.cap : 0)); arcs.forEach((a, k) => { need[a.from] -= flow[k]; need[a.to] += flow[k]; });
  let left = [...tree];
  while (left.length) { const deg = {}; for (const e of left) for (const v of [arcs[e].from, arcs[e].to]) deg[v] = (deg[v] ?? 0) + 1; const e = left.find((q) => deg[arcs[q].from] === 1 || deg[arcs[q].to] === 1), a = arcs[e]; if (deg[a.from] === 1) flow[e] = need[a.from]; else flow[e] = -need[a.to]; need[a.from] -= flow[e]; need[a.to] += flow[e]; left = left.filter((q) => q !== e); }
  return flow;
}
/** The arcs of the cycle that arc e closes in a tree, travelled in the direction of e: [{ k, back }] */
export function cycle(arcs, tree, e) {
  const go = (v, seen) => { if (v === arcs[e].from) return []; for (const k of tree) { if (seen.includes(k)) continue; const a = arcs[k], w = a.from === v ? a.to : a.to === v ? a.from : null; if (w === null) continue; const r = go(w, [...seen, k]); if (r) return [{ k, back: a.to === v }, ...r]; } return null; };
  return [{ k: e, back: false }, ...go(arcs[e].to, [])];
}
/** The network simplex method from a feasible tree. → { steps: [{ tree, full, flow, y, reduced, enter, ring, theta, out, cost }], flow, cost } */
export function networkSimplex(net, tree, full = [], limit = 80) {
  const { arcs } = net, cap = (k) => arcs[k].cap ?? Infinity, steps = []; let flow = treeFlow(net, tree, full);
  if (flow.some((f, k) => f < 0 || f > cap(k))) throw new RangeError("the tree is not feasible");
  for (let n = 0; n < limit; n++) {
    const y = prices(net, tree), reduced = arcs.map((a, k) => (tree.includes(k) ? 0 : y[a.from] - y[a.to] - a.cost)), gain = reduced.map((r, k) => (tree.includes(k) ? 0 : full.includes(k) ? -r : r)), cost = arcs.reduce((s, a, k) => s + a.cost * flow[k], 0), good = gain.map((g, k) => k).filter((k) => gain[k] > 1e-9);
    const step = { tree, full, flow, y, reduced, cost }; steps.push(step); if (!good.length) return { steps, flow, cost, tree, full, y, many: gain.some((g, k) => g === 0 && !tree.includes(k)) };
    const e = n > 30 ? good[0] : good.reduce((a, k) => (gain[k] > gain[a] ? k : a)), down = full.includes(e), ring = cycle(arcs, tree, e).map((q) => ({ ...q, less: q.back !== down })), room = ring.map((q) => (q.less ? flow[q.k] : cap(q.k) - flow[q.k])), theta = Math.min(...room), out = ring[room.findLastIndex((r) => r === theta)];
    Object.assign(step, { enter: e, ring, theta, out: out.k });
    flow = flow.map((f, k) => { const q = ring.find((r) => r.k === k); return q ? f + (q.less ? -theta : theta) : f; });
    full = full.filter((k) => k !== e); if (out.k !== e) tree = [...tree.filter((k) => k !== out.k), e]; if (!out.less) full = [...full, out.k];
  }
  throw new Error("network simplex: no end");
}
