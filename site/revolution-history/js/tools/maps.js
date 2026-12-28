// Two maps: the factories of the industrial plan and the pacts Turkey joined.
import { h, t, tool, choice, show } from "../../../shared/js/ui.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { OUTLINES } from "../lib/outlines.js";
import { FACTORIES, PACTS, project } from "../lib/places.js";

const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
const base = (view, label, cls = () => "", ...over) => h("div", { class: "scroll-x", tabindex: 0 }, s("svg", { viewBox: `0 0 ${view.W} ${view.H}`, class: "map", role: "img", "aria-label": label }, Object.entries(view.shapes).map(([n, d]) => s("path", { d, class: `land ${cls(n)}` })), over));

export function factories(host) {
  const view = OUTLINES.turkey, out = h("div", {}), info = h("div", { class: "map-info", role: "status" }), r = randomFrom();
  let mode = "look", ask = null, picked = null, good = 0, tries = 0;
  const text = (f) => [h("b", {}, `${f.tr}, ${f.year}`), h("br"), t(f.what, f.en)];
  const next = () => { ask = r.pick(FACTORIES.filter((f) => f !== ask)); show(info, h("p", {}, t("Haritada bulun: ", "Find on the map: "), h("b", {}, `${t(ask.what.split(/[;(]/)[0].trim(), ask.en.split(/[;(]/)[0].trim())}, ${ask.year}`))); };
  const press = (f) => {
    if (mode === "look") { picked = f; show(info, h("p", {}, text(f))); } else { tries++; const ok = f === ask; if (ok) good++; const was = ask; next(); info.prepend(h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? t(`✓ ${was.tr}. `, `✓ ${was.tr}. `) : t(`✗ Bastığınız yer ${f.tr}; aranan ${was.tr} idi. `, `✗ You pressed ${f.tr}; it was ${was.tr}. `), t(`${tries} soruda ${good} doğru.`, `${good} of ${tries} right.`))); }
    paint();
  };
  const paint = () => show(out, base(view, t("Türkiye haritası üzerinde fabrikalar", "Factories on a map of Turkey"), (n) => (n === "Turkey" ? "home" : ""), FACTORIES.map((f, i) => { const [x, y] = project(view, f.at), left = f.side < 0; return s("g", { class: `pin${picked === f && mode === "look" ? " on" : ""}`, tabindex: 0, role: "button", "aria-label": mode === "look" ? `${f.tr}, ${f.year}` : t(`${i + 1}. nokta`, `point ${i + 1}`), onclick: () => press(f), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(f); } } }, s("circle", { cx: x, cy: y, r: 17, class: "hit" }), s("circle", { cx: x, cy: y, r: 7 }), mode === "look" && s("text", { x: x + (left ? -11 : 11), y: y + 5 + f.down, "text-anchor": left ? "end" : "start" }, f.tr.replace(/ \(.*/, ""))); })));
  tool(host, { title: t("Fabrikalar haritası", "Map of the factories"), sub: t("Bir noktaya basın. “Bul” düğmesi adları kaldırır ve size sorar.", "Press a point. “Find” takes the names away and asks you."), controls: [choice({ label: t("Kip", "Mode"), options: [["look", t("incele", "look")], ["find", t("bul", "find")]], value: mode, onChange: (v) => { mode = v; good = tries = 0; picked = null; if (v === "find") next(); else show(info, h("p", { class: "muted" }, t("Bir fabrika seçin.", "Choose a factory."))); paint(); } }).el], body: [out, info], note: t("Yıl, üretime açılış yılıdır. Sınırlar bugünküdür.", "The year is that of the opening. The borders are today's.") });
  show(info, h("p", { class: "muted" }, t("Bir fabrika seçin.", "Choose a factory."))); paint();
}

/** data-pact: the pact shown first */
export function pacts(host) {
  const view = OUTLINES.region, out = h("div", {}), info = h("div", { class: "map-info", role: "status" });
  const paint = (id) => {
    const p = PACTS.find((x) => x.id === id), of = (list) => new Set(list.flatMap((m) => m.shapes)), inside = of(p.members), outside = of(p.out), name = (m, cls) => { const [x, y] = project(view, m.at); return s("text", { x, y, class: `map-name ${cls}`, "text-anchor": "middle" }, t(m.tr, m.en)); };
    show(out, base(view, t(p.tr, p.en), (n) => (inside.has(n) ? "in" : outside.has(n) ? "out" : ""), p.members.map((m) => name(m, "in")), p.out.map((m) => name(m, "out"))));
    show(info, h("p", {}, h("b", {}, `${t(p.tr, p.en)}: ${t(...p.place)}. `), t(...p.why)), h("p", { class: "small" }, h("i", { class: "key-in" }), t("üye", "member"), " ", h("i", { class: "key-out" }), t("dışarıda kalan", "stayed outside")));
  };
  const first = host.dataset.pact ?? "balkan";
  tool(host, { title: t("Paktlar haritası", "Map of the pacts"), sub: t("Üyeleri ve kimin neden dışarıda kaldığını görün.", "See the members, and who stayed outside and why."), controls: [choice({ label: t("Pakt", "Pact"), options: PACTS.map((p) => [p.id, `${t(p.tr, p.en)} (${p.year})`]), value: first, onChange: paint }).el], body: [out, info], note: t("Sınırlar bugünküdür; Yugoslavya'nın yerinde onun ardılı devletler boyalıdır.", "The borders are today's; in place of Yugoslavia its successor states are coloured.") });
  paint(first);
}
