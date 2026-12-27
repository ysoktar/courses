// The graph algorithms of the course. d, color, pred … have one element per vertex; neighbours are taken in alphabetical order.
import { Arr, write } from "../lang/run.js";
import { cells, word } from "./play.js";
import { drawn } from "./graph.js";

const G = (value, extra = {}) => ({ type: "graph", label: ["Çizge", "Graph"], value, ...extra }), START = (value) => ({ type: "vertex", label: ["Başlangıç", "Start"], value });
const COLORS = { white: "white", gray: "gray", black: "black" }, TONE = { white: undefined, gray: "new", black: "hit" };
const named = (g, ...keys) => Object.fromEntries(keys.map((k) => [k, Arr.named(g.vertices)]));
const at = (a, v) => a.a[a.names.indexOf(v)], num = (x) => (x === undefined ? null : write(x));
const bottom = (g) => Math.max(...Object.values(g.at).map((p) => p[1])) + 74;
const line = (g, list, title, y = bottom(g), marks) => cells(list, { y, x: 40, w: 38, id: `q${title}`, title, index: false, m: marks ?? {} });
const colored = (s) => Object.fromEntries(s.g.vertices.map((v) => [v, TONE[at(s.color, v)]]));

export const bfs = {
  name: ["Enine arama (BFS)", "Breadth-first search"], page: "graph-search",
  code: `
BFS(G, s)
  for each u in G.V
    color[u] = white;  d[u] = ∞;  pred[u] = NIL
  color[s] = gray;  d[s] = 0
  Q = Queue();  Q.enqueue(s)            //@start
  while not Q.isEmpty()
    u = Q.dequeue()                     //@take
    for each v in G.Adj[u]
      if color[v] == white              //@look
        color[v] = gray
        d[v] = d[u] + 1
        pred[v] = u
        Q.enqueue(v)                    //@add
    color[u] = black                    //@done
`,
  input: { G: G("walk"), s: START("A") },
  given: ({ G }, s) => { s.g = G; Object.assign(s, named(G, "color", "d", "pred")); s.color.a.fill("white"); return { ...COLORS, color: s.color, d: s.d, pred: s.pred }; },
  view: (s, m) => drawn(s.g, m, { tones: colored(s), sub: Object.fromEntries(s.g.vertices.map((v) => [v, num(at(s.d, v))])), edges: s.tree, extra: line(s.g, s.Q ?? [], "Q") }),
  start: (s) => { s.tree = {}; s.Q = []; },
  at: {
    start: (e, s) => { s.Q = [s.in.s]; return [[`${s.in.s}: uzaklığı 0, kuyruğa girer. Ötekiler ∞.`, `${s.in.s}: distance 0, it joins the queue. The others are ∞.`], { focus: s.in.s }]; },
    take: (e, s) => { s.u = s.Q.shift(); return [[`Kuyruktan ${s.u} çıktı (d = ${write(at(s.d, s.u))}).`, `${s.u} leaves the queue (d = ${write(at(s.d, s.u))}).`], { focus: s.u }]; },
    look: (e, s, rec) => { const v = e.vars("v"); rec.count("edges"); return e.value ? null : [[`${s.u}–${v}: ${v} daha önce keşfedilmiş.`, `${s.u}–${v}: ${v} was discovered before.`], { on: [s.u], edge: [s.u, v] }]; },
    add: (e, s) => { const v = e.vars("v"); s.Q.push(v); s.tree[s.u + v] = "hit"; return [[`${v} ilk kez görüldü: d[${v}] = d[${s.u}] + 1 = ${write(at(s.d, v))}, kuyruğa girer.`, `${v} is seen for the first time: d[${v}] = d[${s.u}] + 1 = ${write(at(s.d, v))}, and it joins the queue.`], { on: [s.u], focus: v }]; },
    done: (e, s) => [[`${s.u} bitti (siyah).`, `${s.u} is finished (black).`], {}],
  },
  run: (api, { G, s: v }, s) => { api.call("BFS", G.value(), v); return Object.fromEntries(G.vertices.map((x) => [x, at(s.d, x)])); },
  end: (s) => [["Kuyruk boş. Sayılar, başlangıçtan en az kaç kenar uzakta olunduğu; yeşil kenarlar BFS ağacı.", "The queue is empty. The numbers are the fewest edges from the start; the green edges form the BFS tree."], {}],
};

const KIND = { T: ["ağaç kenarı", "tree edge"], B: ["geri kenar", "back edge"], F: ["ileri kenar", "forward edge"], C: ["çapraz kenar", "cross edge"] };
const visitSteps = {
  open: (e, s) => { const u = e.vars("u"); s.line.push(u); return [[`${u} keşfedildi: d[${u}] = ${at(s.d, u)}.`, `${u} is discovered: d[${u}] = ${at(s.d, u)}.`], { focus: u }]; },
  look: (e, s, rec) => {
    const u = e.vars("u"), v = e.vars("v"), c = at(s.color, v); rec.count("edges");
    if (!s.g.directed && s.kinds[v + u]) return null;
    const k = c === "white" ? "T" : c === "gray" ? "B" : at(s.d, u) < at(s.d, v) ? "F" : "C"; s.kinds[u + v] = k; s.edges[u + v] = k === "T" ? "hit" : undefined;
    return [k === "T" ? [`${u} → ${v}: ${v} beyaz, oraya inilir.`, `${u} → ${v}: ${v} is white, go down there.`] : [`${u} → ${v}: ${v} ${c === "gray" ? "gri, hâlâ açık" : "siyah, bitmiş"}: ${KIND[k][0]}.`, `${u} → ${v}: ${v} is ${c === "gray" ? "grey, still open" : "black, finished"}: a ${KIND[k][1]}.`], { on: [u], edge: [u, v] }];
  },
  close: (e, s) => { const u = e.vars("u"); s.line.pop(); return [[`${u} köşesinin bütün komşularına bakıldı: f[${u}] = ${at(s.f, u)}.`, `All neighbours of ${u} have been looked at: f[${u}] = ${at(s.f, u)}.`], {}]; },
};
const VISIT = `
DFSVisit(G, u)
  color[u] = gray
  time = time + 1;  d[u] = time         //@open
  for each v in G.Adj[u]
    if color[v] == white                //@look
      pred[v] = u
      DFSVisit(G, v)
  color[u] = black
  time = time + 1;  f[u] = time         //@close`;
const DFS = `
DFS(G)
  for each u in G.V
    color[u] = white;  pred[u] = NIL
  time = 0
  for each u in G.V
    if color[u] == white  DFSVisit(G, u)
${VISIT}
`;
const dfsGiven = ({ G }, s) => { s.g = G; Object.assign(s, named(G, "color", "d", "f", "pred")); s.color.a.fill("white"); return { ...COLORS, color: s.color, d: s.d, f: s.f, pred: s.pred, time: 0 }; };
const times = (s) => Object.fromEntries(s.g.vertices.map((v) => [v, at(s.d, v) === undefined ? null : `${at(s.d, v)}/${at(s.f, v) ?? ""}`]));
const dfsStart = (s) => { s.line = []; s.kinds = {}; s.edges = {}; };
export const dfs = {
  name: ["Derine arama (DFS)", "Depth-first search"], page: "graph-search", code: DFS, input: { G: G("digraph", { choices: ["digraph", "walk", "dag"] }) }, given: dfsGiven, start: dfsStart,
  view: (s, m) => drawn(s.g, m, { tones: colored(s), sub: times(s), edges: s.edges, labels: Object.fromEntries(Object.entries(s.kinds).filter(([, k]) => k !== "T")), extra: line(s.g, s.line, "") }), at: visitSteps,
  run: (api, { G }, s) => { api.call("DFS", G.value()); return { times: times(s), kinds: s.kinds }; },
  end: (s) => { const back = Object.values(s.kinds).includes("B"); return [[`Bitti. Yeşil kenarlar DFS ormanı; B geri, F ileri, C çapraz kenar. ${back ? "Geri kenar var: çizgede çevrim var." : "Geri kenar yok: çizge çevrimsiz."}`, `Done. The green edges are the DFS forest; B back, F forward, C cross edge. ${back ? "There is a back edge: the graph has a cycle." : "No back edge: the graph has no cycle."}`], {}]; },
};

export const topological = {
  name: ["Topolojik sıralama", "Topological sort"], page: "topological-sort",
  code: `
TopologicalSort(G)
  L = Stack()  // ‹üstü listenin başı¦its top is the head of the list›
  for each u in G.V
    color[u] = white
  for each u in G.V
    if color[u] == white  Visit(G, u)
  return L

Visit(G, u)
  color[u] = gray                       //@open
  for each v in G.Adj[u]
    if color[v] == white  Visit(G, v)   //@look
  color[u] = black
  L.push(u)                             //@close
`,
  input: { G: G("dag", { choices: ["dag", "dress"], acyclic: true }) },
  given: (input, s) => ({ ...dfsGiven(input, s), L: null }), start: (s) => { dfsStart(s); s.L = []; },
  view: (s, m) => drawn(s.g, m, { tones: colored(s), edges: s.edges, extra: line(s.g, s.L, "L", undefined, m) }),
  at: {
    open: (e, s) => [[`${e.vars("u")} açıldı.`, `${e.vars("u")} is opened.`], { focus: e.vars("u") }],
    look: (e, s, rec) => { const u = e.vars("u"), v = e.vars("v"); rec.count("edges"); if (e.value) { s.edges[u + v] = "hit"; return null; } return [[`${u} → ${v}: ${v} zaten bitti, listede ${u} köşesinden sonra gelecek.`, `${u} → ${v}: ${v} is finished already; it will stand after ${u} in the list.`], { on: [u], edge: [u, v] }]; },
    close: (e, s) => { const u = e.vars("u"); s.L.unshift(u); return [[`${u} bitti: listenin başına yazılır. Ondan çıkan bütün kenarlar sağa gider.`, `${u} is finished: it goes to the front of the list. All its edges lead to the right.`], { fresh: ["qL1"] }]; },
  },
  run: (api, { G }, s) => { api.call("TopologicalSort", G.value()); return s.L; },
  end: (s) => [[`Topolojik sıra: ${s.L.join(" ")}.`, `Topological order: ${s.L.join(" ")}.`], {}],
};

export const paths = {
  name: ["DAG'de yol sayma", "Counting paths in a DAG"], page: "topological-sort",
  code: `
CountPaths(G, u, t)  // ‹P önce hep NIL¦P is NIL at first›
  if P[u] ≠ NIL  return P[u]            //@known
  if u == t
    P[u] = 1                            //@goal
  else
    P[u] = 0                            //@open
    for each v in G.Adj[u]
      P[u] = P[u] + CountPaths(G, v, t) //@add
  return P[u]
`,
  input: { G: G("dag", { acyclic: true, choices: ["dag", "dress"] }), s: { type: "vertex", label: ["s", "s"], value: "A" }, t: { type: "vertex", label: ["t", "t"], value: "G" } },
  given: ({ G }, s) => { s.g = G; s.P = Arr.named(G.vertices, null); s.fin = {}; return { P: s.P }; }, start: (s) => { s.edges = {}; },
  view: (s, m) => drawn(s.g, m, { tones: s.fin, sub: Object.fromEntries(s.g.vertices.map((v) => [v, at(s.P, v)])), edges: s.edges }),
  back: (e, s) => { s.fin[e.args[1]] = "hit"; },
  at: {
    known: (e, s) => { if (!e.value) return null; const u = e.vars("u"); return [[`${u} için sonuç hazır: ${at(s.P, u)}. Yeniden hesaplanmaz.`, `The result for ${u} is ready: ${at(s.P, u)}. It is not computed again.`], { on: [u] }]; },
    goal: (e) => { const u = e.vars("u"); return [[`${u} hedefin kendisi: bir yol (boş yol).`, `${u} is the target itself: one path (the empty one).`], { focus: u }]; },
    open: (e) => { const u = e.vars("u"); return [[`P[${u}] = 0; komşuların yolları toplanacak.`, `P[${u}] = 0; the paths of the neighbours will be added.`], { focus: u }]; },
    add: (e, s, rec) => { const u = e.vars("u"), v = e.vars("v"); rec.count("edges"); return [[`P[${u}] += P[${v}] = ${at(s.P, v)} → ${at(s.P, u)}.`, `P[${u}] += P[${v}] = ${at(s.P, v)} → ${at(s.P, u)}.`], { on: [u], edge: [u, v] }]; },
  },
  run: (api, { G, s: a, t: b }) => api.call("CountPaths", G.value(), a, b),
  end: (s, r) => [[`${s.in.s} köşesinden ${s.in.t} köşesine ${r} farklı yol var.`, `There are ${r} different paths from ${s.in.s} to ${s.in.t}.`], { hit: [s.in.s] }],
};

const lowGiven = (input, s) => { Object.assign(s, { g: input.G }, named(input.G, "color", "d", "Low", "pred")); s.color.a.fill("white"); s.pred.a.fill(null); return { ...COLORS, color: s.color, d: s.d, Low: s.Low, pred: s.pred, time: 0 }; };
const lows = (s) => Object.fromEntries(s.g.vertices.map((v) => [v, at(s.d, v) === undefined ? null : `${at(s.d, v)} | ${at(s.Low, v)}`]));
const lowSteps = {
  open: (e, s) => { const u = e.vars("u"); return [[`${u}: d = ${at(s.d, u)}, Low şimdilik aynı.`, `${u}: d = ${at(s.d, u)}, and Low is the same for now.`], { focus: u }]; },
  tree: (e, s) => { const u = e.vars("u"), v = e.vars("v"); if (e.value) { s.edges[u + v] = "hit"; return [[`${u} → ${v}: ağaç kenarı, aşağı inilir.`, `${u} → ${v}: a tree edge, go down.`], { on: [u], edge: [u, v] }]; } return null; },
  up: (e, s) => { const u = e.vars("u"), v = e.vars("v"); return [[`${v} bitti; Low[${u}] = min(Low[${u}], Low[${v}]) = ${at(s.Low, u)}.`, `${v} is finished; Low[${u}] = min(Low[${u}], Low[${v}]) = ${at(s.Low, u)}.`], { on: [u, v] }]; },
  back: (e, s) => { const u = e.vars("u"), v = e.vars("v"); s.edges[u + v] ??= "new"; return [[`${u} → ${v}: geri kenar. Low[${u}] = min(Low[${u}], d[${v}]) = ${at(s.Low, u)}.`, `${u} → ${v}: a back edge. Low[${u}] = min(Low[${u}], d[${v}]) = ${at(s.Low, u)}.`], { on: [u], edge: [u, v] }]; },
};
const lowCode = (name, middle) => `
${name}(u)
  color[u] = gray
  time = time + 1
  d[u] = time;  Low[u] = time             //@open
${middle.root ?? ""}  for each v in G.Adj[u]
    if color[v] == white                  //@tree
      pred[v] = u
      ${name}(v)
      Low[u] = min(Low[u], Low[v])        //@up
${middle.test}    else if v ≠ pred[u]
      Low[u] = min(Low[u], d[v])          //@back
  color[u] = black
${middle.after ?? ""}`;
export const articulation = {
  name: ["Kesme köşeleri", "Cut vertices"], page: "cut-vertices",
  code: lowCode("FindCutVertices", { root: "  children = 0\n", test: "      children = children + 1\n      if pred[u] ≠ NIL and Low[v] ≥ d[u]      //@test\n        add(u)\n", after: "  if pred[u] == NIL and children ≥ 2  add(u)          //@root\n" }),
  input: { G: G("cut", { choices: ["cut", "walk"] }), s: START("A") },
  given: (input, s) => ({ ...lowGiven(input, s), G: input.G.value() }), start: (s) => { s.edges = {}; s.cut = new Set(); s.gone = {}; },
  natives: (input, s) => ({ add: (u) => { s.cut.add(u); } }),
  view: (s, m) => drawn(s.g, m, { tones: { ...colored(s), ...Object.fromEntries([...s.cut].map((v) => [v, "gone"])) }, sub: lows(s), edges: s.edges }),
  at: {
    ...lowSteps,
    test: (e, s) => { const u = e.vars("u"), v = e.vars("v"); if (at(s.pred, u) === null) return null; if (e.value) s.cut.add(u); return [e.value ? [`Low[${v}] = ${at(s.Low, v)} ≥ d[${u}] = ${at(s.d, u)}: ${v} alt ağacından ${u} köşesinin yukarısına çıkan kenar yok. ${u} kesme köşesi.`, `Low[${v}] = ${at(s.Low, v)} ≥ d[${u}] = ${at(s.d, u)}: nothing under ${v} reaches above ${u}. ${u} is a cut vertex.`] : [`Low[${v}] = ${at(s.Low, v)} < d[${u}] = ${at(s.d, u)}: ${v} alt ağacı ${u} olmadan da yukarı bağlı.`, `Low[${v}] = ${at(s.Low, v)} < d[${u}] = ${at(s.d, u)}: the subtree of ${v} is tied to what is above even without ${u}.`], { on: [u, v] }]; },
    root: (e, s) => { const u = e.vars("u"), k = e.vars("children"); if (at(s.pred, u) !== null) return null; if (e.value) s.cut.add(u); return [[`Kök ${u}: ${k} çocuğu var, ${e.value ? "kesme köşesi" : "kesme köşesi değil"}.`, `The root ${u} has ${k} ${k === 1 ? "child" : "children"}: ${e.value ? "a cut vertex" : "no cut vertex"}.`], { on: [u] }]; },
  },
  run: (api, { s: a }, s) => { api.call("FindCutVertices", a); return [...s.cut].sort(); },
  end: (s, r) => [[r.length ? `Kesme köşeleri: ${r.join(", ")}.` : "Kesme köşesi yok: çizge çift bağlı.", r.length ? `Cut vertices: ${r.join(", ")}.` : "No cut vertices: the graph is biconnected."], {}],
};
export const bridges = {
  name: ["Köprüler", "Bridges"], page: "cut-vertices",
  code: lowCode("FindBridges", { test: "      if Low[v] > d[u]  addBridge(u, v)   //@test\n" }),
  input: { G: G("cut", { choices: ["cut", "walk"] }), s: START("A") },
  given: articulation.given, start: articulation.start, natives: () => ({ addBridge: () => {} }),
  view: (s, m) => drawn(s.g, m, { tones: colored(s), sub: lows(s), edges: { ...s.edges, ...s.gone } }),
  at: { ...lowSteps, test: (e, s) => { const u = e.vars("u"), v = e.vars("v"); if (e.value) s.gone[u + v] = "gone"; return [e.value ? [`Low[${v}] = ${at(s.Low, v)} > d[${u}] = ${at(s.d, u)}: ${u}–${v} köprü.`, `Low[${v}] = ${at(s.Low, v)} > d[${u}] = ${at(s.d, u)}: ${u}–${v} is a bridge.`] : [`Low[${v}] = ${at(s.Low, v)} ≤ d[${u}] = ${at(s.d, u)}: ${u}–${v} bir çevrimin üstünde, köprü değil.`, `Low[${v}] = ${at(s.Low, v)} ≤ d[${u}] = ${at(s.d, u)}: ${u}–${v} lies on a cycle, no bridge.`], { on: [u, v] }]; } },
  run: (api, { s: a }, s) => { api.call("FindBridges", a); return Object.keys(s.gone).sort(); },
  end: (s, r) => [[r.length ? `Köprüler: ${r.map((e) => [...e].join("–")).join(", ")}.` : "Köprü yok.", r.length ? `Bridges: ${r.map((e) => [...e].join("–")).join(", ")}.` : "There are no bridges."], {}],
};

const GROUP = ["hit", "new", "on", "gone", "dim"];
export const strong = {
  name: ["Güçlü bağlı bileşenler", "Strongly connected components"], page: "strong-components",
  code: `
StrongComponents(G)
  L = Stack()
  for each u in G.V: color[u] = white
  for each u in G.V
    if color[u] == white  Finish(G, u)  // ‹1. dolaşma¦first search›
  R = Reverse(G)                            //@reverse
  for each u in G.V: color[u] = white
  while not L.isEmpty()  // ‹f azalırken¦by decreasing f›
    u = L.pop()
    if color[u] == white                    //@pick
      C = {}
      Collect(R, u)  // ‹2. dolaşma¦second search›
      print(C)                              //@component

Finish(G, u)
  color[u] = gray                           //@open
  for each v in G.Adj[u]
    if color[v] == white  Finish(G, v)
  color[u] = black
  L.push(u)                                 //@close

Collect(R, u)
  color[u] = black
  C = C ∪ {u}                               //@collect
  for each v in R.Adj[u]
    if color[v] == white  Collect(R, v)
`,
  input: { G: G("strong", { choices: ["strong", "digraph"] }) },
  given: ({ G }, s) => { s.g = G; Object.assign(s, named(G, "color")); s.color.a.fill("white"); return { ...COLORS, color: s.color, L: null, C: null }; },
  start: (s) => { s.L = []; s.found = []; s.cur = []; },
  natives: (input, s) => ({ Reverse: () => { s.g = input.G.reversed(); return s.g.value("R"); } }),
  view: (s, m) => drawn(s.g, m, { tones: s.second ? Object.fromEntries([...s.found, s.cur].flatMap((c, i) => c.map((v) => [v, GROUP[i % 3]]))) : colored(s), extra: line(s.g, s.L, "L", undefined, m) }),
  at: {
    open: (e) => [[`1. dolaşma: ${e.vars("u")} açıldı.`, `First search: ${e.vars("u")} is opened.`], { focus: e.vars("u") }],
    close: (e, s) => { s.L.unshift(e.vars("u")); return [[`${e.vars("u")} bitti: L'nin başına. Son biten hep en başta.`, `${e.vars("u")} is finished: to the front of L. The last to finish is always first.`], {}]; },
    reverse: (e, s) => { s.second = true; return [["Bütün kenarlar ters çevrildi. Bileşenler değişmez, aralarındaki yollar tersine döner.", "All edges are reversed. The components stay the same; the roads between them turn round."], {}]; },
    pick: (e, s) => { const u = s.L.shift(); if (!e.value) return [[`${u} bir bileşene girmiş, geçilir.`, `${u} is in a component already; skip it.`], { on: [u] }]; s.cur = []; return [[`Sıradaki beyaz köşe ${u}: ondan ulaşılanlar yeni bir bileşen.`, `The next white vertex is ${u}: what it reaches is a new component.`], { focus: u }]; },
    collect: (e, s) => { s.cur.push(e.vars("u")); return [[`2. dolaşma: ${e.vars("u")} bu bileşende.`, `Second search: ${e.vars("u")} is in this component.`], { focus: e.vars("u") }]; },
    component: (e, s) => { s.found.push([...s.cur].sort()); s.cur = []; return [[`Bileşen: {${s.found.at(-1).join(", ")}}.`, `A component: {${s.found.at(-1).join(", ")}}.`], {}]; },
  },
  run: (api, { G }, s) => { api.call("StrongComponents", G.value()); return s.found; },
  end: (s) => [[`${s.found.length} güçlü bağlı bileşen: ${s.found.map((c) => `{${c.join(", ")}}`).join(" ")}.`, `${s.found.length} strongly connected components: ${s.found.map((c) => `{${c.join(", ")}}`).join(" ")}.`], {}],
};

export const kruskal = {
  name: ["Kruskal", "Kruskal"], page: "spanning-trees",
  code: `
Kruskal(G, w)
  A = {}
  for each u in G.V: CreateSet(u)
  E = SortByWeight(G.E, w)                  //@sort
  for each edge (u, v) in E
    if FindSet(u) ≠ FindSet(v)              //@look
      A = A ∪ {(u, v)}
      Union(u, v)                           //@add
  return A
`,
  input: { G: G("weighted", { positive: false }) },
  given: ({ G }, s) => { s.g = G; return { w: "w" }; }, start: (s) => { s.edges = {}; s.set = Object.fromEntries(s.g.vertices.map((v) => [v, v])); s.k = -1; s.sum = 0; },
  natives: (input, s) => ({ CreateSet: () => {}, FindSet: (u) => s.set[u], Union: (u, v) => { const a = s.set[u], b = s.set[v], to = a < b ? a : b; for (const x in s.set) if (s.set[x] === a || s.set[x] === b) s.set[x] = to; }, SortByWeight: () => { s.order = [...s.g.edges].sort((a, b) => a[2] - b[2]); return new Arr(s.order.map(([a, b]) => [a, b])); } }),
  view: (s, m) => { const y = bottom(s.g); return drawn(s.g, m, { sub: s.set, edges: s.edges, extra: (s.order ?? []).map(([a, b, w], i) => ({ id: `e${a}${b}`, x: i * 46, y, w: 44, h: 32, shape: "cell", text: `${a}${b}`, sub: String(w), tone: i === s.k ? "on" : i < s.k ? { hit: "hit", gone: "gone" }[s.edges[a + b]] : undefined })) }); },
  at: {
    sort: () => [["Kenarlar ağırlığa göre sıralandı. Her köşe tek başına bir ağaç (altındaki harf, kümesinin adı).", "The edges are sorted by weight. Every vertex is a tree of its own (the letter below is the name of its set)."], {}],
    look: (e, s) => { const u = e.vars("u"), v = e.vars("v"); s.k++; if (e.value) return [[`${u}${v} (${s.g.w(u, v)}): ${u} ile ${v} farklı kümelerde (${s.set[u]} ≠ ${s.set[v]}).`, `${u}${v} (${s.g.w(u, v)}): ${u} and ${v} are in different sets (${s.set[u]} ≠ ${s.set[v]}).`], { edge: [u, v] }]; s.edges[u + v] = "gone"; return [[`${u}${v} (${s.g.w(u, v)}): ikisi de ${s.set[u]} kümesinde. Kenar çevrim yapardı, atlanır.`, `${u}${v} (${s.g.w(u, v)}): both are in set ${s.set[u]}. The edge would close a cycle; skip it.`], { on: [u, v], edge: [u, v] }]; },
    add: (e, s) => { const u = e.vars("u"), v = e.vars("v"); s.edges[u + v] = "hit"; s.sum += s.g.w(u, v); return [[`${u}${v} ağaca girdi, kümeler birleşti. Toplam ${s.sum}.`, `${u}${v} joins the tree and the sets are united. Total ${s.sum}.`], { hit: [u, v] }]; },
  },
  run: (api, { G }, s) => { const A = api.call("Kruskal", G.value(), "w"); return { edges: A.items.map((e) => e.join("")).sort(), sum: s.sum }; },
  end: (s, r) => { s.k = 99; return [[`En küçük yayılan ağaç: ${r.edges.join(" ")}, toplam ağırlık ${r.sum}.`, `The minimum spanning tree: ${r.edges.join(" ")}, total weight ${r.sum}.`], {}]; },
};

const heapRow = (s, key, m) => { const q = s.g.vertices.filter((v) => s.Q.has(v)).map((v, i) => [v, at(s[key], v), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]); return [word("Qt", 6, bottom(s.g), "Q"), ...q.map(([v, k], i) => ({ id: `q${v}`, x: 40 + i * 44, y: bottom(s.g), w: 42, h: 32, shape: "cell", text: v, sub: write(k), tone: m?.q?.includes(v) ? "on" : k === Infinity ? "dim" : undefined }))]; };
export const prim = {
  name: ["Prim", "Prim"], page: "spanning-trees",
  code: `
Prim(G, w, r)
  Q = PriorityQueue()
  for each u in G.V
    key[u] = ∞;  pred[u] = NIL
  key[r] = 0
  for each u in G.V: Q.insert(u, key[u])    //@fill
  while not Q.isEmpty()
    u = Q.extractMin()                      //@take
    for each v in G.Adj[u]
      if v ∈ Q and w(u, v) < key[v]         //@look
        key[v] = w(u, v);  pred[v] = u
        Q.decreaseKey(v, key[v])            //@lower
`,
  input: { G: G("weighted"), r: START("A") },
  given: ({ G }, s) => { s.g = G; Object.assign(s, named(G, "key", "pred")); return { key: s.key, pred: s.pred }; }, start: (s) => { s.edges = {}; s.Q = new Set(); s.inn = {}; s.sum = 0; },
  natives: ({ G }) => ({ w: (u, v) => G.w(u, v) }),
  view: (s, m) => drawn(s.g, m, { tones: s.inn, sub: Object.fromEntries(s.g.vertices.map((v) => [v, num(at(s.key, v))])), edges: s.edges, extra: heapRow(s, "key", m) }),
  at: {
    fill: (e, s) => { if (e.value !== true) return null; s.Q.add(e.vars("u")); return s.Q.size === s.g.vertices.length ? [[`Bütün köşeler kuyrukta; en küçük anahtar ${s.in.r} köşesinin (0).`, `All vertices are in the queue; ${s.in.r} has the smallest key (0).`], {}] : null; },
    take: (e, s) => { const u = e.vars("u"), p = at(s.pred, u); s.Q.delete(u); s.inn[u] = "hit"; if (p) { for (const k of [p + u, u + p]) if (s.edges[k]) s.edges[k] = "hit"; s.sum += at(s.key, u); } return [p ? [`En küçük anahtar ${u} (${at(s.key, u)}): ${p}${u} kenarı ağaca girer. Toplam ${s.sum}.`, `The smallest key is ${u} (${at(s.key, u)}): edge ${p}${u} joins the tree. Total ${s.sum}.`] : [`${u} ile başlanır.`, `Start with ${u}.`], { focus: u }]; },
    look: (e, s, rec) => { rec.count("edges"); const u = e.vars("u"), v = e.vars("v"); if (e.value) return null; return s.Q.has(v) ? [[`${u}${v} (${s.g.w(u, v)}): ${v} için eldeki ${write(at(s.key, v))} daha iyi.`, `${u}${v} (${s.g.w(u, v)}): the ${write(at(s.key, v))} that ${v} has is better.`], { on: [u], edge: [u, v] }] : null; },
    lower: (e, s) => { const u = e.vars("u"), v = e.vars("v"); for (const x of s.g.vertices) for (const k of [x + v, v + x]) if (s.edges[k] === "new") delete s.edges[k]; s.edges[s.g.edges.some(([a, b]) => a === u && b === v) ? u + v : v + u] = "new"; return [[`key[${v}] = w(${u}, ${v}) = ${at(s.key, v)}: ağaca en ucuz bağı artık bu kenar.`, `key[${v}] = w(${u}, ${v}) = ${at(s.key, v)}: this edge is now its cheapest link to the tree.`], { on: [u], q: [v] }]; },
  },
  run: (api, { G, r }, s) => { api.call("Prim", G.value(), "w", r); return { edges: G.vertices.filter((v) => at(s.pred, v)).map((v) => [at(s.pred, v), v].sort().join("")).sort(), sum: s.sum }; },
  end: (s, r) => [[`En küçük yayılan ağaç: ${r.edges.join(" ")}, toplam ağırlık ${r.sum}.`, `The minimum spanning tree: ${r.edges.join(" ")}, total weight ${r.sum}.`], {}],
};

const treeEdge = (s, u, v) => { for (const x of s.g.vertices) if (s.edges[x + v] === "hit") delete s.edges[x + v]; s.edges[u + v] = "hit"; };
export const dijkstra = {
  name: ["Dijkstra", "Dijkstra"], page: "dijkstra",
  code: `
Dijkstra(G, w, s)
  for each v in G.V
    d[v] = ∞;  pred[v] = NIL
  d[s] = 0
  Q = PriorityQueue()
  for each v in G.V: Q.insert(v, d[v])      //@fill
  while not Q.isEmpty()
    u = Q.extractMin()                      //@take
    for each v in G.Adj[u]
      if d[v] > d[u] + w(u, v)              //@look
        d[v] = d[u] + w(u, v);  pred[v] = u
        Q.decreaseKey(v, d[v])              //@relax
`,
  input: { G: G("roads", { positive: true }), s: START("A") },
  given: ({ G }, s) => { s.g = G; Object.assign(s, named(G, "d", "pred")); return { d: s.d, pred: s.pred }; }, start: (s) => { s.edges = {}; s.Q = new Set(); s.inn = {}; },
  natives: ({ G }) => ({ w: (u, v) => G.w(u, v) }),
  view: (s, m) => drawn(s.g, m, { tones: s.inn, sub: Object.fromEntries(s.g.vertices.map((v) => [v, num(at(s.d, v))])), edges: s.edges, extra: heapRow(s, "d", m) }),
  at: {
    fill: (e, s) => { if (e.value !== true) return null; s.Q.add(e.vars("v")); return s.Q.size === s.g.vertices.length ? [[`d[${s.in.s}] = 0, ötekiler ∞. Hepsi kuyrukta.`, `d[${s.in.s}] = 0, the others ∞. All are in the queue.`], {}] : null; },
    take: (e, s) => { const u = e.vars("u"); s.Q.delete(u); s.inn[u] = "hit"; return [at(s.d, u) === Infinity ? [`${u} köşesine yol yok (∞).`, `There is no path to ${u} (∞).`] : [`Kuyruktaki en küçük uzaklık ${u}: d[${u}] = ${at(s.d, u)} artık kesin.`, `The smallest distance in the queue is ${u}: d[${u}] = ${at(s.d, u)} is final now.`], { focus: u }]; },
    look: (e, s, rec) => { rec.count("edges"); const u = e.vars("u"), v = e.vars("v"); return e.value ? null : [[`${u} → ${v}: ${at(s.d, u)} + ${s.g.w(u, v)} = ${at(s.d, u) + s.g.w(u, v)}, eldeki ${write(at(s.d, v))} daha büyük değil.`, `${u} → ${v}: ${at(s.d, u)} + ${s.g.w(u, v)} = ${at(s.d, u) + s.g.w(u, v)}; the ${write(at(s.d, v))} we have is not larger.`], { on: [u], edge: [u, v] }]; },
    relax: (e, s) => { const u = e.vars("u"), v = e.vars("v"); treeEdge(s, u, v); return [[`${u} → ${v} gevşetildi: d[${v}] = ${at(s.d, u)} + ${s.g.w(u, v)} = ${at(s.d, v)}.`, `${u} → ${v} is relaxed: d[${v}] = ${at(s.d, u)} + ${s.g.w(u, v)} = ${at(s.d, v)}.`], { on: [u], q: [v], edge: [u, v] }]; },
  },
  run: (api, { G, s: a }, s) => { api.call("Dijkstra", G.value(), "w", a); return Object.fromEntries(G.vertices.map((v) => [v, at(s.d, v)])); },
  end: (s) => [["Kuyruk boş: d değerleri en kısa uzaklıklar, yeşil kenarlar en kısa yol ağacı.", "The queue is empty: the d values are the shortest distances, the green edges the shortest-path tree."], {}],
};

export const bellman = {
  name: ["Bellman–Ford", "Bellman–Ford"], page: "bellman-ford",
  code: `
BellmanFord(G, w, s)
  for each v in G.V
    d[v] = ∞;  pred[v] = NIL
  d[s] = 0
  for i = 1 to G.V.length − 1               //@round
    for each edge (u, v) in G.E
      if d[v] > d[u] + w(u, v)              //@look
        d[v] = d[u] + w(u, v);  pred[v] = u //@relax
  for each edge (u, v) in G.E
    if d[v] > d[u] + w(u, v)                //@check
      return false
  return true
`,
  input: { G: G("debts"), s: START("S") }, limit: 200000,
  given: dijkstra.given, start: (s) => { s.edges = {}; s.log = []; }, natives: dijkstra.natives,
  view: (s, m) => drawn(s.g, m, { sub: Object.fromEntries(s.g.vertices.map((v) => [v, num(at(s.d, v))])), edges: s.edges, extra: [...(s.i ? [word("rd", 30, bottom(s.g), `i = ${s.i}`)] : [])] }),
  at: {
    round: (e, s) => { if (s.i && !s.changed) s.quiet = true; s.i = e.vars("i"); s.changed = false; return s.quiet ? null : [[`${s.i}. tur: bütün kenarlar sırayla gevşetilir.`, `Round ${s.i}: relax all edges one after the other.`], {}]; },
    look: (e, s, rec) => { rec.count("edges"); if (e.value || s.quiet) return null; const u = e.vars("u"), v = e.vars("v"); return [[`${u} → ${v}: ${write(at(s.d, u))} + (${write(s.g.w(u, v))}), eldeki ${write(at(s.d, v))} değerinden küçük değil.`, `${u} → ${v}: ${write(at(s.d, u))} + (${write(s.g.w(u, v))}) is not smaller than ${write(at(s.d, v))}.`], { edge: [u, v] }]; },
    relax: (e, s) => { s.changed = true; const u = e.vars("u"), v = e.vars("v"); treeEdge(s, u, v); return [[`${u} → ${v}: d[${v}] = ${write(at(s.d, u))} + (${write(s.g.w(u, v))}) = ${write(at(s.d, v))}.`, `${u} → ${v}: d[${v}] = ${write(at(s.d, u))} + (${write(s.g.w(u, v))}) = ${write(at(s.d, v))}.`], { fresh: [v], edge: [u, v] }]; },
    check: (e, s) => { if (s.checked && !e.value) return null; s.checked = true; const u = e.vars("u"), v = e.vars("v"); s.i = null; return e.value ? [[`Denetim: ${u} → ${v} hâlâ gevşetilebiliyor. Başlangıçtan ulaşılan negatif çevrim var.`, `Check: ${u} → ${v} can still be relaxed. A negative cycle can be reached from the start.`], { gone: [u, v], edge: [u, v] }] : [["Denetim turu: gevşetilebilen kenar kaldı mı?", "The checking round: can any edge still be relaxed?"], {}]; },
  },
  run: (api, { G, s: a }, s) => { const ok = api.call("BellmanFord", G.value(), "w", a); return { ok, d: Object.fromEntries(G.vertices.map((v) => [v, at(s.d, v)])) }; },
  end: (s, r) => { s.i = null; return [r.ok ? ["Değişen bir şey yok: d değerleri en kısa uzaklıklar.", "Nothing changes: the d values are the shortest distances."] : ["Sonuç: false. d değerlerine güvenilmez.", "The result is false: the d values mean nothing."], {}]; },
};

export const floyd = {
  name: ["Floyd–Warshall", "Floyd–Warshall"], page: "floyd-warshall",
  code: `
FloydWarshall(W, n)
  D = W
  for k = 1 to n                            //@k
    for i = 1 to n
      for j = 1 to n
        if D[i, k] + D[k, j] < D[i, j]      //@look
          D[i, j] = D[i, k] + D[k, j]
          mid[i, j] = k                     //@set
  return D
`,
  input: { G: G("matrix") }, limit: 200000,
  given: ({ G }, s) => { s.g = G; const V = G.vertices, n = V.length; s.n = n; s.W = Arr.of(V.map((a) => V.map((b) => (a === b ? 0 : G.find(a, b)?.[2] ?? Infinity)))); s.mid = Arr.of(V.map(() => V.map(() => 0))); return { mid: s.mid }; },
  view: (s, m) => { const g = drawn(s.g, m, {}), x0 = Math.max(...Object.values(s.g.at).map((p) => p[0])) + 100, w = 42, V = s.g.vertices; return { ...g, nodes: [...g.nodes, ...V.flatMap((a, i) => [word(`r${i + 1}`, x0 - 30, i * 36 - 6, a), word(`h${i + 1}`, x0 + i * w, -40, a), ...V.map((b, j) => ({ id: `m${i + 1}_${j + 1}`, x: x0 + j * w, y: i * 36 - 6, w, h: 36, shape: "cell", text: write(s.W.a[i].a[j]), tone: m.fresh?.includes(`m${i + 1}_${j + 1}`) ? "new" : m.on?.includes(`m${i + 1}_${j + 1}`) || s.k === i + 1 || s.k === j + 1 ? "on" : undefined }))])] }; },
  at: {
    k: (e, s) => { s.k = e.vars("k"); return [[`k = ${s.k}: yollar artık ${s.g.vertices[s.k - 1]} köşesinden de geçebilir. ${s.k}. satır ve sütun bu turda değişmez.`, `k = ${s.k}: paths may now pass through ${s.g.vertices[s.k - 1]} too. Row and column ${s.k} do not change in this round.`], { fresh: [s.g.vertices[s.k - 1]] }]; },
    set: (e, s, rec) => { const [i, j] = [e.vars("i"), e.vars("j")], D = s.W.a, k = s.k; rec.count("writes"); return [[`D[${i}, ${j}] = D[${i}, ${k}] + D[${k}, ${j}] = ${write(D[i - 1].a[k - 1])} + (${write(D[k - 1].a[j - 1])}) = ${write(D[i - 1].a[j - 1])}.`, `D[${i}, ${j}] = D[${i}, ${k}] + D[${k}, ${j}] = ${write(D[i - 1].a[k - 1])} + (${write(D[k - 1].a[j - 1])}) = ${write(D[i - 1].a[j - 1])}.`], { fresh: [`m${i}_${j}`], on: [`m${i}_${k}`, `m${k}_${j}`] }]; },
    look: (e, s, rec) => { rec.count("compares"); return null; },
  },
  run: (api, input, s) => api.call("FloydWarshall", s.W, s.n).plain(),
  end: (s, D) => { s.k = null; return [D.some((r, i) => r[i] < 0) ? ["Köşegende negatif sayı var: negatif çevrim.", "There is a negative number on the diagonal: a negative cycle."] : ["Bütün köşe çiftleri arasındaki en kısa uzaklıklar.", "The shortest distances between all pairs of vertices."], {}]; },
};
