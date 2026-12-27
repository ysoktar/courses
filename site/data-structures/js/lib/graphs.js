// A small graph with places for its vertices, its representations, and depth-first and breadth-first search as frames.
import { Recorder, toneOf } from "../../../shared/stage/record.js";

export const GRAPHS = {
  city: { directed: false, at: { A: [0, 60], B: [110, 0], C: [110, 120], D: [230, 0], E: [230, 120], F: [340, 60], G: [440, 0], H: [440, 120] }, edges: "AB AC BC BD CE DE DF EF GH" },
  course: { directed: true, at: { A: [0, 60], B: [110, 0], C: [110, 120], D: [230, 0], E: [230, 120], F: [340, 60] }, edges: "AB AC BD CB CE DF ED EF FC" },
  tree: { directed: false, at: { A: [200, 0], B: [90, 70], C: [310, 70], D: [30, 140], E: [150, 140], F: [250, 140], G: [370, 140] }, edges: "AB AC BD BE CF CG" },
};
export class Graph {
  constructor({ directed = false, at = {}, edges = "" } = {}) { this.directed = directed; this.at = { ...at }; this.edges = edges.split(" ").filter(Boolean).map((e) => [e[0], e[1]]); }
  get vertices() { return Object.keys(this.at).sort(); }
  has(a, b) { return this.edges.some(([x, y]) => (x === a && y === b) || (!this.directed && x === b && y === a)); }
  toggle(a, b) { if (a === b) return; const i = this.edges.findIndex(([x, y]) => (x === a && y === b) || (!this.directed && x === b && y === a)); if (i < 0) this.edges.push([a, b]); else this.edges.splice(i, 1); }
  addVertex(x, y) { const n = [..."ABCDEFGHIJKLMN"].find((c) => !this.at[c]); if (n) this.at[n] = [x, y]; return n; }
  removeVertex(v) { delete this.at[v]; this.edges = this.edges.filter((e) => !e.includes(v)); }
  neighbours(v) { return this.edges.flatMap(([a, b]) => (a === v ? [b] : !this.directed && b === v ? [a] : [])).sort(); }
  degree(v) { return this.neighbours(v).length; }
  matrix() { const vs = this.vertices; return vs.map((a) => vs.map((b) => (this.has(a, b) ? 1 : 0))); }
  components() { const left = new Set(this.vertices), out = []; while (left.size) { const q = [[...left][0]], c = []; left.delete(q[0]); while (q.length) { const v = q.shift(); c.push(v); for (const w of this.vertices) if (left.has(w) && (this.has(v, w) || this.has(w, v))) { left.delete(w); q.push(w); } } out.push(c.sort()); } return out; }
  twoHops(v) { const near = new Set(this.neighbours(v)), out = new Set(); for (const w of near) for (const u of this.neighbours(w)) if (u !== v && !near.has(u)) out.add(u); return [...out].sort(); }
}
export function graphScene(g, m = {}, { tree = [], level, extra = [] } = {}) {
  const on = (a, b) => tree.some(([x, y]) => (x === a && y === b) || (!g.directed && x === b && y === a));
  return {
    nodes: [...g.vertices.map((v) => ({ id: v, x: g.at[v][0], y: g.at[v][1], w: 36, shape: "circle", text: v, tone: toneOf(v, m), sub: level?.has(v) ? String(level.get(v)) : null })), ...extra],
    edges: g.edges.map(([a, b]) => ({ a, b, id: `${a}${b}`, arrow: g.directed, side: g.directed && g.has(b, a), tone: on(a, b) ? "hit" : m.edge && ((m.edge[0] === a && m.edge[1] === b) || (!g.directed && m.edge[0] === b && m.edge[1] === a)) ? "on" : undefined })),
  };
}
export const GRAPH_JAVA = `class Graph {
  private final java.util.Map<String, java.util.Set<String>> adj = new java.util.TreeMap<>();
  void addNode(String v) { adj.putIfAbsent(v, new java.util.TreeSet<>()); }
  void addEdge(String a, String b) { addNode(a); addNode(b); adj.get(a).add(b); adj.get(b).add(a); }

  void dfs(String v, java.util.Set<String> seen) {
    seen.add(v);                                  //@visit
    for (String w : adj.get(v))
      if (!seen.contains(w))                      //@look
        dfs(w, seen);                             //@go
  }                                               //@back
  java.util.Map<String, Integer> bfs(String s) {
    java.util.Map<String, Integer> level = new java.util.LinkedHashMap<>();
    java.util.Queue<String> q = new java.util.ArrayDeque<>();
    level.put(s, 0); q.add(s);                    //@start
    while (!q.isEmpty()) {
      String v = q.remove();                      //@take
      for (String w : adj.get(v))
        if (!level.containsKey(w)) {              //@look
          level.put(w, level.get(v) + 1);         //@level
          q.add(w);
        }
    }
    return level;                                 //@end
  }
}`;
/** → { frames, order, tree, level } */
export function searchFrames(g, kind, start) {
  const order = [], tree = [], level = new Map(), line = [], y = Math.max(...g.vertices.map((v) => g.at[v][1])) + 76;
  const strip = () => [{ id: "sl", x: -6, y, shape: "text", text: kind === "bfs" ? "q" : "st" }, ...line.map((v, i) => ({ id: `q${v}`, x: 40 + i * 36, y, w: 34, h: 30, shape: "cell", text: v }))];
  const rec = new Recorder((m) => { const rest = order.filter((v) => !m.on?.includes(v) && !m.fresh?.includes(v) && !m.hit?.includes(v)); return graphScene(g, { ...m, dim: [], hit: [...(m.hit ?? []), ...rest] }, { tree, level: kind === "bfs" ? level : undefined, extra: strip() }); });
  if (kind === "dfs") {
    const go = (v) => {
      order.push(v); line.push(v); rec.step([`${v} ziyaret edildi.`, `${v} is visited.`], { focus: v }, "visit");
      for (const w of g.neighbours(v)) {
        rec.count("edges");
        if (order.includes(w)) { rec.step([`${v}–${w}: ${w} zaten görülmüş, geç.`, `${v}–${w}: ${w} has been seen, skip it.`], { on: [v], edge: [v, w] }, "look"); continue; }
        rec.step([`${v}–${w}: ${w} yeni, oraya git.`, `${v}–${w}: ${w} is new, go there.`], { on: [v], fresh: [w], edge: [v, w] }, "go"); tree.push([v, w]); go(w);
      }
      line.pop(); rec.step(line.length ? [`${v} bitti: ${line.at(-1)} düğümüne geri dönülür.`, `${v} is done: back to ${line.at(-1)}.`] : [`${v} bitti: dolaşma tamam.`, `${v} is done: the traversal is complete.`], { on: line.length ? [line.at(-1)] : [] }, "back");
    };
    go(start);
  } else {
    order.push(start); level.set(start, 0); line.push(start); rec.step([`${start} 0. düzeyde, kuyruğa girer.`, `${start} is on level 0 and joins the queue.`], { focus: start }, "start");
    while (line.length) {
      const v = line.shift(); rec.step([`Kuyruktan ${v} çıktı.`, `${v} leaves the queue.`], { focus: v }, "take");
      for (const w of g.neighbours(v)) { rec.count("edges"); if (level.has(w)) { rec.step([`${v}–${w}: ${w} zaten görülmüş.`, `${v}–${w}: ${w} has been seen.`], { on: [v], edge: [v, w] }, "look"); continue; } level.set(w, level.get(v) + 1); order.push(w); line.push(w); tree.push([v, w]); rec.step([`${w} yeni: düzeyi ${level.get(w)}, kuyruğa girer.`, `${w} is new: level ${level.get(w)}, it joins the queue.`], { on: [v], fresh: [w] }, "level"); }
    }
    rec.step(["Kuyruk boş. Sayılar, başlangıçtan en az kaç kenar uzakta olduklarıdır.", "The queue is empty. The numbers say how few edges away from the start each vertex is."], {}, "end");
  }
  return { frames: rec.frames, order, tree, level };
}
