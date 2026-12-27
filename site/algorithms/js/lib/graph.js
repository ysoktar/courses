// The graphs of the pages: vertices with places, edges with weights, and the text the reader edits them with ("AB4 AC2").
import { Arr } from "../lang/run.js";
import { tone } from "./play.js";

const six = { A: [0, 70], B: [120, 0], C: [120, 140], D: [250, 0], E: [250, 140], F: [370, 70] };
export const GRAPHS = {
  walk: { at: { A: [0, 60], B: [110, 0], C: [110, 120], D: [230, 0], E: [230, 120], F: [340, 60], G: [440, 0], H: [440, 120] }, edges: "AB AC BC BD CE DF EF FG FH GH" },
  digraph: { directed: true, at: { A: [0, 0], B: [120, 0], C: [240, 0], D: [0, 120], E: [120, 120], F: [240, 120] }, edges: "AB AD BE CE CF DB ED FF" },
  dag: { directed: true, at: { A: [0, 60], B: [110, 0], C: [110, 120], D: [230, 60], E: [340, 0], F: [340, 120], G: [450, 60] }, edges: "AB AC BD BE CD CF DE DF EG FG" },
  dress: { directed: true, at: { U: [0, 0], P: [120, 0], K: [240, 60], S: [0, 120], T: [120, 120], C: [240, 160] }, edges: "UP PK TK SP TC" },
  cut: { at: { A: [0, 0], B: [0, 120], C: [100, 60], D: [210, 60], E: [310, 0], F: [310, 120], G: [410, 60] }, edges: "AB AC BC CD DE DF EF FG" },
  strong: { directed: true, at: { A: [0, 0], B: [0, 120], C: [100, 60], D: [220, 0], E: [220, 120], F: [330, 60], G: [430, 60] }, edges: "AB BC CA CD DE ED EF FG GF BE" },
  weighted: { weighted: true, at: { A: [0, 70], B: [120, 0], C: [120, 140], D: [260, 0], E: [260, 140], F: [380, 70] }, edges: "AB4 AC3 BC5 BD6 CE7 BE2 DE8 DF1 EF9" },
  roads: { weighted: true, directed: true, at: six, edges: "AB10 AC3 BC1 CB4 BD2 CD8 CE2 DE7 EF9 DF3" },
  small: { weighted: true, directed: true, at: { A: [0, 60], B: [130, 0], C: [130, 120], D: [260, 60] }, edges: "AB2 AC3 BD4 CD1" },
  debts: { weighted: true, directed: true, at: { S: [0, 70], A: [120, 0], B: [120, 140], C: [260, 0], D: [260, 140] }, edges: "SA6 SB7 AC5 AB8 AD-4 BC-3 BD9 CA-2 DC7 DS2" },
  matrix: { weighted: true, directed: true, at: { 1: [0, 0], 2: [130, 0], 3: [130, 120], 4: [0, 120] }, edges: "12:3 13:8 24:1 32:4 41:2 43:-5" },
};
const ITEM = /^([A-Za-z\d])-?([A-Za-z\d])(?::?(-?\d{1,3}))?$/;

export class Graph {
  constructor({ directed = false, weighted = false, at = {}, edges = "" }) { this.directed = directed; this.weighted = weighted; this.at = { ...at }; this.edges = typeof edges === "string" ? Graph.read(edges, { directed, weighted, at }).edges : edges.map((e) => [...e]); }
  /** "AB4 BC-2" → { edges } or { error: [tr, en] } */
  static read(text, { directed, weighted, at }) {
    const edges = [], seen = new Set();
    for (const w of text.trim().split(/[\s,;]+/).filter(Boolean)) {
      const m = ITEM.exec(w.replace("−", "-")); if (!m) return { error: [`“${w}” okunamadı. Örnek: ${weighted ? "AB4" : "AB"}`, `Cannot read “${w}”. Example: ${weighted ? "AB4" : "AB"}`] };
      const [a, b] = [m[1].toUpperCase(), m[2].toUpperCase()]; for (const v of [a, b]) if (at && !at[v]) return { error: [`${v} diye bir köşe yok.`, `There is no vertex ${v}.`] };
      if (weighted && m[3] === undefined) return { error: [`${a}${b} kenarının ağırlığı eksik.`, `Edge ${a}${b} has no weight.`] };
      const key = directed || a < b ? a + b : b + a; if (seen.has(key)) return { error: [`${a}${b} iki kez yazılmış.`, `${a}${b} is written twice.`] };
      seen.add(key); edges.push(m[3] === undefined ? [a, b] : [a, b, Number(m[3])]);
    }
    return { edges };
  }
  get text() { return this.edges.map(([a, b, w]) => `${a}${b}${w === undefined ? "" : /\d/.test(b) ? `:${w}` : w}`).join(" "); }
  get vertices() { return Object.keys(this.at).sort(); }
  find(a, b) { return this.edges.find(([x, y]) => (x === a && y === b) || (!this.directed && x === b && y === a)); }
  w(a, b) { return this.find(a, b)?.[2] ?? 1; }
  neighbours(v) { return this.edges.flatMap(([a, b]) => (a === v ? [b] : !this.directed && b === v ? [a] : [])).sort(); }
  reversed() { return new Graph({ ...this, edges: this.edges.map(([a, b, ...w]) => [b, a, ...w]) }); }
  /** What the pseudocode sees: G.V, G.E and G.Adj[u]. */
  value(name = "G") { const V = this.vertices, Adj = Arr.named(V); Adj.a = V.map((v) => Arr.of(this.neighbours(v))); return { name, V: new Arr(V), E: new Arr(this.edges.map(([a, b]) => [a, b])), Adj }; }
}
/** The picture. m: marks of a step, with edges: Map "AB" → tone; sub, top: Map vertex → text; labels: Map edge → text */
export function drawn(g, m = {}, { tones = {}, sub = {}, top = {}, edges = {}, labels = {}, extra = [], x = 0, y = 0 } = {}) {
  const key = (a, b) => (edges[a + b] !== undefined || g.directed ? a + b : b + a), focus = m.edge && (g.directed ? m.edge : m.edge);
  return {
    nodes: [...g.vertices.map((v) => ({ id: v, x: g.at[v][0] + x, y: g.at[v][1] + y, w: 36, shape: "circle", text: v, sub: sub[v] == null ? null : String(sub[v]), top: top[v] ?? "", tone: tone(v, m) ?? tones[v] })), ...extra],
    edges: g.edges.filter(([a, b]) => a !== b).map(([a, b, w]) => ({ a, b, id: `${a}${b}`, arrow: g.directed, side: g.directed && g.edges.some(([p, q]) => p === b && q === a), mark: true, label: labels[a + b] ?? labels[key(a, b)] ?? (g.weighted ? String(w).replace("-", "−") : undefined), tone: focus && ((focus[0] === a && focus[1] === b) || (!g.directed && focus[0] === b && focus[1] === a)) ? "on" : edges[a + b] ?? (g.directed ? undefined : edges[b + a]) })),
  };
}
