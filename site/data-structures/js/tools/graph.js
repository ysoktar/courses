// A graph to edit: the same graph as edge list, adjacency lists and matrix, and DFS and BFS on it.
import { h, t, button, choice, select, show, stats, tool } from "../../../shared/js/ui.js";
import { GRAPHS, GRAPH_JAVA, Graph, graphScene, searchFrames } from "../lib/graphs.js";
import { method } from "../lib/method.js";
import { player } from "./player.js";
import { stage } from "../../../shared/stage/stage.js";

export function graph(host) {
  let g = new Graph(GRAPHS[host.dataset.graph ?? "city"]), picked = null, look = null;
  const st = stage(t("Çizge", "Graph")), side = h("div", {}), facts = h("div", {}), say = h("p", { class: "ds-note", "aria-live": "polite" });
  const draw = () => {
    const near = look ? g.neighbours(look) : [], scene = graphScene(g, { fresh: picked ? [picked] : [], focus: null, on: look ? [look] : [], hit: near });
    st.fit([scene, { nodes: [{ x: -20, y: -20, shape: "cell" }, { x: 460, y: 150, shape: "cell" }] }]); st.draw(scene, false);
    const vs = g.vertices, m = g.matrix(), kind = form.value, over = (v) => ({ class: v === look ? "on" : near.includes(v) ? "near" : null, onpointerenter: () => { look = v; draw(); } });
    show(side, kind === "edges" ? h("p", { class: "mono ds-rep" }, g.edges.map(([a, b]) => h("span", { class: look && (a === look || b === look) ? "on" : null }, g.directed ? `(${a},${b}) ` : `{${a},${b}} `)))
      : kind === "lists" ? h("table", { class: "simple ds-rep mono" }, h("tbody", {}, vs.map((v) => h("tr", over(v), h("th", {}, v), h("td", {}, g.neighbours(v).join(" → ") || "∅")))))
        : h("table", { class: "simple ds-rep ds-matrix mono" }, h("tbody", {}, h("tr", {}, h("th", {}), vs.map((v) => h("th", {}, v))), vs.map((v, i) => h("tr", over(v), h("th", {}, v), m[i].map((x) => h("td", { class: x ? "one" : null }, String(x))))))));
    const n = vs.length, e = g.edges.length, sum = vs.reduce((s, v) => s + g.degree(v), 0);
    show(facts, stats([["n", String(n)], ["m", String(e)], [g.directed ? t("Σ çıkış derecesi", "Σ out-degree") : t("Σ derece", "Σ degree"), String(sum), g.directed ? "= m" : "= 2m", true], [t("Bileşen", "Components"), String(g.components().length)], [t("Bellek", "Memory"), kind === "matrix" ? `${n * n}` : kind === "edges" ? `${n + e}` : `${n + (g.directed ? e : 2 * e)}`, kind === "matrix" ? "n²" : kind === "edges" ? "n + m" : g.directed ? "n + m" : "n + 2m"]]));
  };
  st.onPick = (v) => { if (!g.at[v]) return; if (mode.value === "del") { g.removeVertex(v); look = picked = null; } else if (!picked) { picked = look = v; say.textContent = t(`${v} seçildi. İkinci düğüme tıklayın: kenar yoksa eklenir, varsa silinir.`, `${v} is chosen. Click a second vertex: a missing edge is added, an existing one removed.`); } else { g.toggle(picked, v); say.textContent = picked === v ? "" : t(`${picked}–${v}: ${g.has(picked, v) ? "kenar eklendi" : "kenar silindi"}.`, `${picked}–${v}: ${g.has(picked, v) ? "edge added" : "edge removed"}.`); picked = null; } draw(); };
  const mode = choice({ label: t("Tıklama", "Clicking"), options: [["edge", t("kenar ekler / siler", "adds / removes an edge")], ["del", t("düğümü siler", "removes a vertex")]], value: "edge", onChange: () => { picked = null; draw(); } });
  const form = choice({ label: t("Gösterim", "Representation"), options: [["lists", t("komşuluk listesi", "adjacency list")], ["matrix", t("komşuluk matrisi", "adjacency matrix")], ["edges", t("kenar listesi", "edge list")]], value: "lists", onChange: () => draw() });
  const dir = choice({ label: t("Kenarlar", "Edges"), options: [["0", t("yönsüz", "undirected")], ["1", t("yönlü", "directed")]], value: g.directed ? "1" : "0", onChange: (v) => { g.directed = v === "1"; draw(); } });
  const add = button(t("Düğüm ekle", "Add a vertex"), () => { const spots = [[170, 60], [285, 60], [400, 60], [0, 0], [0, 120], [170, 150], [285, 150]].filter(([x, y]) => g.vertices.every((v) => Math.hypot(g.at[v][0] - x, g.at[v][1] - y) > 38)); if (spots.length) g.addVertex(...spots[0]); draw(); }, "small");
  tool(host, { title: t("Bir çizge, üç gösterim", "One graph, three representations"), sub: t("İki düğüme art arda tıklayın. Tabloda bir satırın üstüne gelin: komşuları yeşil olur.", "Click two vertices one after the other. Point to a row of the table: its neighbours turn green."), controls: [form.el, dir.el, mode.el], body: [h("div", { class: "ds-two" }, h("div", { class: "ds-left" }, st.el, say, h("div", { class: "btn-row" }, add, button(t("İlk hâli", "Reset"), () => { g = new Graph(GRAPHS[host.dataset.graph ?? "city"]); dir.value = g.directed ? "1" : "0"; look = picked = null; draw(); }, "small"))), side), facts] });
  draw();
}

export function search(host) {
  let g = new Graph(GRAPHS[host.dataset.graph ?? "city"]);
  const view = player(t("Çizge dolaşması", "Graph traversal")), out = h("p", { class: "mono" }), start = select({ label: t("Başlangıç", "Start"), options: g.vertices.map((v) => [v, v]), value: "A", onChange: () => still() });
  const code = () => { const m = method(GRAPH_JAVA, kind.value); return { text: m.text, lines: m.lines }; };
  const still = () => { view.code.set(code()); view.still(graphScene(g, { fresh: [start.value] })); show(out); view.note.textContent = t("Komşular alfabe sırasıyla denenir. Sırayı önce kendiniz yazın.", "Neighbours are tried in alphabetical order. Write the order down yourself first."); };
  const run = () => { view.code.set(code()); const r = searchFrames(g, kind.value, start.value); view.play(r.frames); show(out, t("Ziyaret sırası: ", "Order of visits: "), h("details", { class: "ds-hide" }, h("summary", {}, t("göster", "show")), ` ${r.order.join(" ")}${r.order.length < g.vertices.length ? t(` · ulaşılmayan: ${g.vertices.filter((v) => !r.order.includes(v)).join(" ")}`, ` · not reached: ${g.vertices.filter((v) => !r.order.includes(v)).join(" ")}`) : ""}`)); };
  const kind = choice({ label: t("Yöntem", "Method"), options: [["dfs", t("DFS: derine", "DFS: deep first")], ["bfs", t("BFS: enine", "BFS: wide first")]], value: host.dataset.kind ?? "dfs", onChange: still });
  const which = choice({ label: t("Çizge", "Graph"), options: [["city", t("yönsüz", "undirected")], ["course", t("yönlü", "directed")], ["tree", t("ağaç", "tree")]], value: host.dataset.graph ?? "city", onChange: (k) => { g = new Graph(GRAPHS[k]); start.value = "A"; still(); } });
  tool(host, { title: host.dataset.title ?? t("DFS ve BFS", "DFS and BFS"), sub: t("Kalın yeşil kenarlar dolaşma ağacıdır. Altta DFS'nin yığını ya da BFS'nin kuyruğu durur.", "The thick green edges form the traversal tree. Below it is the stack of DFS or the queue of BFS."), controls: [kind.el, which.el, start.el, button(t("Çalıştır", "Run"), run, "small primary")], body: [view.el, out] });
  still();
}
