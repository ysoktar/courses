// An algorithm the reader feeds and watches: <div data-widget="algo" data-name="mergeSort"></div>.
//   data-<input>="…"   another first value for an input (data-a, data-g, …)     data-choose   the reader picks the algorithm
import { h, t, button, choice, field, select, show, tool } from "../../../shared/js/ui.js";
import { ALGORITHMS } from "../lib/all.js";
import { GRAPHS } from "../lib/graph.js";
import { drawInput, readInput, startValues, writeInput } from "../lib/inputs.js";
import { codeOf, listing, play } from "../lib/play.js";
import { NAV } from "../nav.js";
import { player } from "./player.js";

const two = (p) => t(...p);
const GRAPH_NAMES = { walk: ["yönsüz", "undirected"], digraph: ["yönlü", "directed"], dag: ["çevrimsiz (DAG)", "acyclic (DAG)"], dress: ["giyinme sırası", "getting dressed"], cut: ["köprülü", "with bridges"], strong: ["bileşenli", "with components"] };
const PAGES = new Map(NAV.flatMap((p) => p.items).map((p) => [p.id, p]));

export function algo(host) {
  const choose = host.dataset.choose !== undefined, names = Object.keys(ALGORITHMS), body = h("div", { class: "ds" }), given = { ...host.dataset };
  let name = given.name ?? new URLSearchParams(location.hash.slice(1)).get("algo") ?? "mergeSort"; if (!ALGORITHMS[name]) name = "mergeSort";
  const build = () => {
    const def = ALGORITHMS[name], start = startValues(def), say = h("p", { class: "say no", "aria-live": "polite" }), fields = {}, base = {};
    for (const [k, f] of Object.entries(def.input)) if (!choose && given[k.toLowerCase()] !== undefined) { if (f.type === "graph") { base[k] = given[k.toLowerCase()]; start[k] = readInput(f, writeInput(f, base[k]), base[k]).value; } else start[k] = readInput(f, given[k.toLowerCase()]).value; }
    const view = player(two(def.name), { tries: true });
    const read = () => { const out = {}; for (const [k, f] of Object.entries(def.input)) { const r = readInput(f, fields[k].value, base[k]); if (r.error) { say.textContent = `${two(f.label)}: ${two(r.error)}`; return null; } out[k] = r.value; } const e = def.check?.(out); say.textContent = e ? two(e) : ""; return e ? null : out; };
    const idle = () => { const v = read(); if (!v) return; view.code.set(listing(codeOf(def, v))); const r = play(def, v); view.still(r.frames[0].scene); view.note.textContent = t("“Çalıştır” ile başlayın; ok tuşlarıyla ileri geri gidebilirsiniz.", "Press “Run” to start; the arrow keys go back and forth."); };
    const run = () => { const v = read(); if (!v) return; view.code.set(listing(codeOf(def, v))); view.play(play(def, v).frames); };
    const vertices = () => { const g = Object.entries(def.input).find(([, f]) => f.type === "graph"); return g ? Object.keys(GRAPHS[base[g[0]] ?? g[1].value].at) : []; };
    const make = ([k, f]) => {
      if (f.type === "pick") { const c = choice({ label: two(f.label), options: f.options.map(([v, a, b]) => [v, t(a, b)]), value: start[k], onChange: idle }); fields[k] = c; return c.el; }
      if (f.type === "vertex") { const c = select({ label: two(f.label), options: vertices().map((v) => [v, v]), value: vertices().includes(start[k]) ? start[k] : vertices()[0], onChange: idle }); fields[k] = c; return c.el; }
      const wide = f.type === "int" ? 4 : f.type === "word" ? 8 : f.type === "list" ? 13 : 24, x = field({ label: f.type === "graph" ? t("Kenarlar (düzenlenebilir)", "Edges (you can edit them)") : two(f.label), value: writeInput(f, start[k]), width: wide });
      x.input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); }); fields[k] = x;
      if (f.type !== "graph" || !f.choices) return x.el;
      const pick = choice({ label: two(f.label), options: f.choices.map((g) => [g, two(GRAPH_NAMES[g])]), value: base[k] ?? f.value, onChange: (g) => { base[k] = g; start[k] = readInput(f, writeInput(f, g), g).value; for (const [q, o] of Object.entries(def.input)) if (o.type === "vertex") start[q] = vertices()[q === "t" ? vertices().length - 1 : 0]; controls(); idle(); } });
      return [pick.el, x.el];
    };
    const box = h("div", { class: "fig-controls al-inputs" }), controls = () => show(box, Object.entries(def.input).map(make), h("div", { class: "btn-row" }, button(t("Çalıştır", "Run"), run, "small primary"), button(t("Rastgele", "Random"), () => { for (const [k, f] of Object.entries(def.input)) if (!["pick", "vertex"].includes(f.type)) { let v; for (let i = 0; i < 20; i++) { v = drawInput(f, Math.random, base[k]); if (!def.check?.({ ...start, [k]: v })) break; } fields[k].value = writeInput(f, v); start[k] = v; } idle(); }, "small"), button(t("İlk hâli", "Reset"), build, "small")));
    controls();
    const page = PAGES.get(def.page);
    show(body, box, say, view.el, choose && page && h("p", { class: "small" }, t("Konusu: ", "Explained in: "), h("a", { href: `${def.page}${document.documentElement.lang === "en" ? ".en" : ""}.html` }, t(page.title, page.title_en))));
    idle();
  };
  const pick = choose && select({ label: t("Algoritma", "Algorithm"), options: names.map((n) => [n, two(ALGORITHMS[n].name)]), value: name, onChange: (v) => { name = v; history.replaceState(null, "", `#algo=${v}`); build(); } });
  tool(host, { title: given.title ?? (choose ? t("Algoritma atölyesi", "Algorithm workshop") : two(ALGORITHMS[name].name)), sub: t("Girdiyi değiştirin, adım adım izleyin; “Kendim yapayım” ile sıradaki yeri siz gösterin.", "Change the input and follow the steps; tick “Let me do it” and point to the next place yourself."), controls: pick ? [pick.el] : [], body: [body] });
  build();
}
