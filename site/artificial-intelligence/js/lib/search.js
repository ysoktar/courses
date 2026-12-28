// Searching: one loop, and the order in which the frontier is emptied decides which algorithm it is. A problem is
//   { start, goal(s) → bool, next(s) → [[action, state, cost], …], h(s) → number, key(s) → string }
// Everything here is plain data, so the tools, the questions and the tests share it.

/** name → what a waiting node is chosen by. Smaller first; the later-made one first for "depth". */
export const PRIORITY = { breadth: (n) => n.depth, depth: (n) => -n.depth, uniform: (n) => n.g, greedy: (n) => n.h, astar: (n) => n.g + n.h };
const EPS = 1e-9;
const named = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Runs a search and keeps every step.
 * @param seen  false: a tree search, nothing is remembered; "expanded": a state is opened once; a state on the way from the
 *              start to a node is never entered again when noLoops is set
 * @param tie   (a, b) → order of nodes that are equally good; by default the name of the state, as exams ask for
 * @returns {{ steps: {node, frontier: object[], made: object[], skipped: object[]}[], found: object | null, made: number, end: string }}
 */
export function search(p, kind, { seen = "expanded", noLoops = true, limit = 500, depth = Infinity, tie = (a, b) => named(p.key(a.state), p.key(b.state)) } = {}) {
  let made = 1; const root = { state: p.start, g: 0, h: p.h?.(p.start) ?? 0, depth: 0, parent: null, action: null, id: 0 }, value = PRIORITY[kind], stack = kind === "depth";
  // depth first: the children of the last opened node come first, in order of name; breadth first: levels, in the order they were made
  const before = (a, b) => (stack || kind === "breadth" ? a.rank - b.rank : value(a) - value(b)) || tie(a, b) || a.id - b.id;
  root.rank = 0; const frontier = [root], opened = new Set(), steps = [];
  while (frontier.length) {
    if (steps.length >= limit) return { steps, found: null, made, end: "limit" };
    frontier.sort((a, b) => (stack || kind === "breadth" ? a.rank - b.rank : Math.abs(value(a) - value(b)) < EPS ? tie(a, b) || a.id - b.id : before(a, b)));
    const node = frontier.shift();
    if (seen && opened.has(p.key(node.state))) continue;
    const step = { node, made: [], skipped: [], frontier: [] }; steps.push(step);
    if (p.goal(node.state)) { step.frontier = [...frontier]; return { steps, found: node, made, end: "goal" }; }
    if (seen) opened.add(p.key(node.state));
    if (node.depth < depth) {
      const kids = p.next(node.state).map(([action, state, cost]) => ({ state, action, g: node.g + cost, h: p.h?.(state) ?? 0, depth: node.depth + 1, parent: node }));
      kids.sort(tie);
      for (const k of kids) {
        const name = p.key(k.state);
        if ((seen && opened.has(name)) || (noLoops && path(node).some((s) => p.key(s.state) === name))) { step.skipped.push(k); continue; }
        k.id = made++; step.made.push(k);
      }
      if (stack) step.made.forEach((k, i) => { k.rank = -steps.length + i / (step.made.length + 1); }); else step.made.forEach((k) => { k.rank = k.id; });
      frontier.push(...step.made);
    } else if (p.next(node.state).length) step.cut = true;
    step.frontier = [...frontier].sort((a, b) => (stack || kind === "breadth" ? a.rank - b.rank : Math.abs(value(a) - value(b)) < EPS ? tie(a, b) || a.id - b.id : before(a, b)));
  }
  return { steps, found: null, made, end: steps.some((s) => s.cut) ? "cut" : "empty" };
}
/** The nodes from the start to n. */
export function path(n) { const out = []; for (let x = n; x; x = x.parent) out.unshift(x); return out; }

/** Depth-first search again and again with the limit 0, 1, 2, …: a list of runs. */
export function deepening(p, { most = 20, ...o } = {}) {
  const runs = [];
  for (let limit = 0; limit <= most; limit++) { const r = search(p, "depth", { seen: false, ...o, depth: limit }); runs.push({ limit, ...r }); if (r.found || r.end !== "cut") break; }
  return runs;
}

/** From both ends at once, a whole level at a time, on states with moves that can be undone: { meet, path, made } and what one search alone makes. */
export function bothEnds(p, goal, { most = 200000 } = {}) {
  const side = (s) => ({ came: new Map([[p.key(s), null]]), level: [s] }), a = side(p.start), b = side(goal); let made = 2, meet = a.came.has(p.key(goal)) ? p.start : null;
  while (meet === null && a.level.length && b.level.length && made < most) {
    const [x, y] = a.level.length <= b.level.length ? [a, b] : [b, a], next = [];
    for (const s of x.level) for (const [, t] of p.next(s)) { const k = p.key(t); if (x.came.has(k)) continue; x.came.set(k, s); made++; next.push(t); if (y.came.has(k)) meet ??= t; }
    x.level = next;
  }
  if (meet === null) return { meet: null, path: [], made };
  const walk = (side_, s) => { const out = [s]; for (let c = side_.came.get(p.key(s)); c !== null; c = side_.came.get(p.key(c))) out.push(c); return out; };
  return { meet, path: [...walk(a, meet).reverse(), ...walk(b, meet).slice(1)], made };
}

// ---------- a graph or a tree that is typed ----------
/** "S-A 2, S-B 4, …" with "h: S=6, A=4" and "goal: G" → a problem with its edges. Edges with > go one way; two-way edges need no sign.
 *  @returns {{ problem, edges: [from, to, cost, oneWay][], h: Map, goals: Set, start } | { error: string }} */
export function parseGraph(text, { oneWay = false } = {}) {
  const edges = [], h = new Map(), goals = new Set(); let start = null;
  for (const raw of text.split(/\n|;/)) {
    const line = raw.trim(); if (!line) continue;
    const head = /^(h|goal|hedef|amaç|amac|start|başla|basla)\s*:\s*(.*)$/i.exec(line);
    if (head) {
      const k = head[1].toLowerCase();
      if (k === "h") for (const x of head[2].split(/[,\s]+/).filter(Boolean)) { const m = /^([\p{L}\d']+)=(\d+(?:\.\d+)?)$/u.exec(x); if (!m) return { error: x }; h.set(m[1], Number(m[2])); }
      else if (/^(start|başla|basla)$/.test(k)) start = head[2].trim(); else for (const x of head[2].split(/[,\s]+/).filter(Boolean)) goals.add(x);
      continue;
    }
    for (const x of line.split(",").map((s) => s.trim()).filter(Boolean)) {
      const m = /^([\p{L}\d']+)\s*(-|>|→)\s*([\p{L}\d']+)(?:\s+|\s*[:=]\s*)?(\d+(?:\.\d+)?)?$/u.exec(x); if (!m) return { error: x };
      edges.push([m[1], m[3], m[4] === undefined ? 1 : Number(m[4]), oneWay || m[2] !== "-"]);
    }
  }
  if (!edges.length) return { error: "" };
  start ??= edges[0][0];
  const names = new Set(edges.flatMap(([a, b]) => [a, b]));
  for (const x of [start, ...goals, ...h.keys()]) if (!names.has(x)) return { error: x };
  if (!goals.size) return { error: "goal" };
  const out = new Map([...names].map((n) => [n, []]));
  for (const [a, b, c, one] of edges) { out.get(a).push([b, b, c]); if (!one) out.get(b).push([a, a, c]); }
  return { edges, h, goals, start, names: [...names], problem: { start, goal: (s) => goals.has(s), next: (s) => out.get(s), h: (s) => h.get(s) ?? 0, key: (s) => s } };
}
/** The true cheapest cost from every state of a small graph to a goal. */
export function trueCosts({ edges, goals, names }) {
  const d = new Map(names.map((n) => [n, goals.has(n) ? 0 : Infinity]));
  for (let i = 0; i < names.length; i++) for (const [a, b, c, one] of edges) { if (d.get(b) + c < d.get(a)) d.set(a, d.get(b) + c); if (!one && d.get(a) + c < d.get(b)) d.set(b, d.get(a) + c); }
  return d;
}
/** What is wrong with the heuristic: { over: states where h > true cost, broken: edges with h(a) > c + h(b) }. */
export function judge(g) {
  const real = trueCosts(g), h = (s) => g.h.get(s) ?? 0, broken = [];
  for (const [a, b, c, one] of g.edges) { if (h(a) > c + h(b) + EPS) broken.push([a, b, c]); if (!one && h(b) > c + h(a) + EPS) broken.push([b, a, c]); }
  return { real, over: g.names.filter((n) => h(n) > real.get(n) + EPS), broken };
}

// ---------- grids ----------
/** Rows of characters: S start, G goal, # wall, ~ mud (cost 5), . floor. Moves: up, left, right, down. */
export function gridProblem(rows, { h = "manhattan" } = {}) {
  const at = (c) => { for (let y = 0; y < rows.length; y++) { const x = rows[y].indexOf(c); if (x >= 0) return [x, y]; } return null; }, start = at("S"), goal = at("G"), W = rows[0].length;
  const cost = (x, y) => (rows[y][x] === "~" ? 5 : 1), est = { manhattan: ([x, y]) => Math.abs(x - goal[0]) + Math.abs(y - goal[1]), straight: ([x, y]) => Math.hypot(x - goal[0], y - goal[1]), zero: () => 0, double: ([x, y]) => 2 * (Math.abs(x - goal[0]) + Math.abs(y - goal[1])) };
  return { start, goalAt: goal, goal: ([x, y]) => x === goal[0] && y === goal[1], key: ([x, y]) => String(y * W + x).padStart(4, "0"), h: est[h],
    next: ([x, y]) => [["↑", 0, -1], ["←", -1, 0], ["→", 1, 0], ["↓", 0, 1]].map(([a, i, j]) => [a, x + i, y + j]).filter(([, i, j]) => rows[j]?.[i] && rows[j][i] !== "#").map(([a, i, j]) => [a, [i, j], cost(i, j)]) };
}

// ---------- the sliding puzzle ----------
export const SOLVED = "123456780";
const SIDE = Array.from({ length: 9 }, (_, i) => [[i - 3, "↑"], [i % 3 ? i - 1 : -1, "←"], [i % 3 < 2 ? i + 1 : -1, "→"], [i + 3, "↓"]].filter(([j]) => j >= 0 && j < 9));
/** Neighbours of a board: the hole (0) changes place with a tile beside it. The action is the tile that moves. */
export const slide = (s) => { const i = s.indexOf("0"); return SIDE[i].map(([j]) => { const a = [...s]; a[i] = a[j]; a[j] = "0"; return [s[j], a.join(""), 1]; }); };
/** Tiles that are not in their place. */
export const misplaced = (s, goal = SOLVED) => [...s].filter((c, i) => c !== "0" && goal[i] !== c).length;
/** Sum of the rows and columns every tile is away from its place. */
export const manhattan = (s, goal = SOLVED) => [...s].reduce((sum, c, i) => { if (c === "0") return sum; const j = goal.indexOf(c); return sum + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) + Math.abs((i % 3) - (j % 3)); }, 0);
/** Only half of the boards can be reached from another: those with the same parity of inversions. */
export const inversions = (s) => { const t = [...s].filter((c) => c !== "0"); let n = 0; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[i] > t[j]) n++; return n; };
export const reachable = (s, goal = SOLVED) => inversions(s) % 2 === inversions(goal) % 2;
export const puzzle = (start, h, goal = SOLVED) => ({ start, goal: (s) => s === goal, key: (s) => s, next: slide, h: (s) => h(s, goal) });
/** Best-first search with a heap and no record of the steps, for big spaces: { cost, opened, made, path } (path: states). weight · h is added to the cost. */
export function solve(p, { weight = 1, cost = 1, most = 400000 } = {}) {
  const heap = [], push = (n) => { heap.push(n); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (less(heap[q], heap[i])) break; [heap[i], heap[q]] = [heap[q], heap[i]]; i = q; } };
  const less = (a, b) => (a.f - b.f || b.g - a.g || a.id - b.id) <= 0, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (less(heap[i], heap[c])) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
  const best = new Map([[p.key(p.start), 0]]); let made = 1, opened = 0;
  push({ state: p.start, g: 0, f: weight * p.h(p.start), id: 0, parent: null });
  while (heap.length && made < most) {
    const n = pop(), k = p.key(n.state);
    if (n.g > best.get(k)) continue;
    if (p.goal(n.state)) return { cost: n.g, opened, made, path: path(n).map((x) => x.state) };
    opened++;
    for (const [, s, c] of p.next(n.state)) { const q = p.key(s), g = n.g + c; if (best.has(q) && best.get(q) <= g) continue; best.set(q, g); push({ state: s, g, f: cost * g + weight * p.h(s), id: made++, parent: n }); }
  }
  return { cost: Infinity, opened, made, path: [] };
}

// ---------- crossing a river ----------
/** The ones who may not be left alone: a state is "side of the boat | side of each". The farmer always rows. */
export function ferry(items = ["wolf", "sheep", "greens"], bad = [["wolf", "sheep"], ["sheep", "greens"]]) {
  const n = items.length, safe = (s) => !bad.some(([a, b]) => { const i = items.indexOf(a) + 1, j = items.indexOf(b) + 1; return s[i] === s[j] && s[i] !== s[0]; }), flip = (c) => (c === "0" ? "1" : "0");
  return { items, start: "0".repeat(n + 1), end: "1".repeat(n + 1), safe, goal: (s) => !s.includes("0"), key: (s) => s, h: (s) => [...s].slice(1).filter((c) => c === "0").length,
    next: (s) => [-1, ...items.keys()].filter((i) => i < 0 || s[i + 1] === s[0]).map((i) => { const a = [...s]; a[0] = flip(a[0]); if (i >= 0) a[i + 1] = flip(a[i + 1]); return [i < 0 ? "alone" : items[i], a.join(""), 1]; }).filter(([, t]) => safe(t)) };
}
/** Missionaries and cannibals (or any two groups): [first group on the left, second group on the left, boat on the left]. */
export function crossing(m = 3, c = 3, boat = 2) {
  const safe = (a, b) => (a === 0 || a >= b) && (m - a === 0 || m - a >= c - b), loads = []; for (let i = 0; i <= boat; i++) for (let j = 0; i + j <= boat; j++) if (i + j > 0 && (i === 0 || i >= j)) loads.push([i, j]);
  return { start: [m, c, 1], goal: ([a, b]) => a === 0 && b === 0, key: (s) => s.join(","), h: ([a, b]) => Math.ceil((a + b) / boat), safe,
    next: ([a, b, left]) => loads.map(([i, j]) => [`${i},${j}`, left ? [a - i, b - j, 0] : [a + i, b + j, 1], 1]).filter(([, [x, y]]) => x >= 0 && y >= 0 && x <= m && y <= c && safe(x, y)) };
}
/** Two jugs: fill, empty, pour. */
export const jugs = (A, B, want) => ({ start: [0, 0], goal: ([a, b]) => a === want || b === want, key: (s) => s.join(","), h: () => 0, next: ([a, b]) => { const p = Math.min(a, B - b), q = Math.min(b, A - a), l = [["fillA", A, b], ["fillB", a, B], ["emptyA", 0, b], ["emptyB", a, 0], ["A→B", a - p, b + p], ["B→A", a + q, b - q]]; return l.filter(([, x, y]) => x !== a || y !== b).map(([n, x, y]) => [n, [x, y], 1]); } });
