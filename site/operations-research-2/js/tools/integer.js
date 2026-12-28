// Integer programs: whole points against the relaxation, branch and bound, Gomory cuts, implicit enumeration.
import { h, t, tool, choice, stats, show } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { bestOf, bound, box, branch, cutting, enumerate, floor, gap, isWhole, points } from "../../../shared/js/lp/integer.js";
import { cmp, feasible, linear, parse, valueAt } from "../../../shared/js/lp/model.js";
import { window2 } from "../../../shared/js/lp/region.js";
import { solve } from "../../../shared/js/lp/simplex.js";
import { F } from "../../../shared/js/stats/num.js";
import { dec, editor, LEGEND, modelBox, num, plane, point, STATUS, tableau } from "../../../shared/js/lp/pictures.js";
import { CLOSE, cutText, lattice, stepText, table, treeKey, treeSvg } from "./drawing.js";

const no = (text) => h("p", { class: "say no" }, text), say = (text, ok) => h("p", { class: `say${ok ? " ok" : ""}` }, text);
const fixedModel = (host) => host.dataset.edit === "no";
/** A 0-1 program is typed without the bounds; data-binary adds them. */
const withBox = (host, m) => (host.dataset.binary === undefined ? m : box(m));
const frame = (host, o, load) => { const ed = editor({ value: host.dataset.lp, onChange: load, n: o.n, rows: 4 }), stay = fixedModel(host); tool(host, { title: host.dataset.title ?? o.title, sub: o.sub, controls: [!stay && ed.el, ...(o.controls ?? [])].filter(Boolean), body: [stay && modelBox(parse(host.dataset.lp), host.dataset.binary === undefined ? {} : { signs: t("bütün x ∈ {0, 1}", "all x ∈ {0, 1}") }), ...o.body].filter(Boolean), note: stay ? undefined : LEGEND }); const m = ed.read(); if (m) load(m); return ed; };

/** data-lp (two variables): whole points, the relaxed optimum, its four roundings, the best whole point */
export function integers(host) {
  const out = h("div");
  frame(host, { n: 2, title: t("Tam sayılı noktalar ve gevşetme", "Whole points and the relaxation"), sub: t("Yeşil nokta en iyi tam sayılı plan, bordo nokta doğrusal programın köşesi.", "The green dot is the best whole plan, the wine-red one the corner of the linear program."), body: [out] }, (m) => {
    const r = solve(m); if (r.status !== "optimal") return show(out, no(STATUS[r.status]));
    const view = window2(m), all = points(m, 40), best = bestOf(m, all), [a, b] = r.x.map(floor), round = [[a, b], [a.plus(1), b], [a, b.plus(1)], [a.plus(1), b.plus(1)]].filter((p, i) => (i % 2 === 0 || !isWhole(r.x[0])) && (i < 2 || !isWhole(r.x[1])));
    show(out, h("div", { class: "side" }, lattice(m, { view, points: all, now: r.x, best: best ? [best] : [], z: r.z.value }), h("div", {},
      stats([[t("gevşetme", "relaxation"), dec(r.z), point(r.x)], best ? [t("tam sayılı en iyi", "best whole plan"), dec(valueAt(m, best)), point(best), true] : [t("tam sayılı en iyi", "best whole plan"), "–", t("hiç tam sayılı plan yok", "there is no whole plan")], [t("uygun tam sayılı nokta", "feasible whole points"), String(all.length)]]),
      r.x.every(isWhole) ? say(t("Köşe zaten tam sayılı: gevşetme problemi çözdü.", "The corner is whole already: the relaxation solved the problem."), true) : table([t("yuvarlama", "rounding"), "z", ""], round.map((p) => { const ok = feasible(m, p), z = valueAt(m, p); return [point(p), dec(z), [!ok ? t("uygun değil", "infeasible") : best && z.eq(valueAt(m, best)) ? t("en iyi", "optimal") : t("uygun ama en iyi değil", "feasible, not optimal"), ok && best && z.eq(valueAt(m, best)) ? "good" : ok ? null : "neg"]]; })))));
  });
}

const ORDERS = [["depth", t("önce derinlik", "depth first")], ["breadth", t("önce genişlik", "breadth first")], ["best", t("en iyi sınır", "best bound")]];
/** data-lp; data-binary; data-order; data-up: visit ≥ first; data-tighten: round the bounds; data-only: hide the order choice */
export function tree(host) {
  const out = h("div"), key = treeKey(); let m, r, full;
  const step = stepper((k) => {
    const seen = new Set(r.order.slice(0, k + 1)), cur = r.nodes[r.order[k]], max = m.sense === "max";
    const list = r.nodes.filter((o) => seen.has(o.id) || (o.parent !== null && seen.has(o.parent))).map((o) => ({ id: o.id, label: seen.has(o.id) ? o.at + 1 : "", parent: o.parent, side: o.step ? (o.step[1] === "<=" ? 0 : 1) : 0, edge: o.step ? stepText(m, o.step) : "", now: o === cur, kind: !seen.has(o.id) ? (o.cut <= k ? "bound" : "open") : o.close ?? "split", lines: !seen.has(o.id) ? [o.cut <= k ? `${max ? "≤" : "≥"} ${num(o.guess)}` : "?"] : o.status !== "optimal" ? [CLOSE.infeasible] : [`z = ${num(o.z)}`, m.names.length < 4 ? point(o.x) : o.close ? CLOSE[o.close] : `${m.names[o.split]} = ${num(o.x[o.split])}`] }));
    const inc = cur.inc, wait = r.nodes.filter((o) => !seen.has(o.id) && seen.has(o.parent) && !(o.cut <= k)), bd = wait.length ? wait.map((o) => r.nodes[o.parent].bound).reduce((a, b) => ((cmp(b, a) > 0) === max ? b : a), inc ?? r.nodes[0].bound) : inc;
    const what = cur.close === "infeasible" ? t("Bu bölge boş: budanır.", "This region is empty: pruned.") : cur.close === "bound" ? t(`Sınırı ${num(cur.bound)}; eldeki plan ${num(inc)}. Bu dalda daha iyisi çıkamaz: budanır.`, `Its bound is ${num(cur.bound)}; the plan in hand gives ${num(inc)}. Nothing better can come from here: pruned.`) : cur.close === "whole" ? t(`Bütün değişkenler tam sayı: eldeki yeni plan z = ${num(cur.z)}.`, `All variables are whole: the new plan in hand, z = ${num(cur.z)}.`) : t(`${m.names[cur.split]} = ${num(cur.x[cur.split])} tam değil: ${stepText(m, [cur.split, "<=", floor(cur.x[cur.split])])} ve ${stepText(m, [cur.split, ">=", floor(cur.x[cur.split]).plus(1)])} diye ikiye ayrılır.`, `${m.names[cur.split]} = ${num(cur.x[cur.split])} is not whole: split into ${stepText(m, [cur.split, "<=", floor(cur.x[cur.split])])} and ${stepText(m, [cur.split, ">=", floor(cur.x[cur.split]).plus(1)])}.`);
    show(out, treeSvg(list), key, say(what, cur.close === "whole"), h("div", { class: m.names.length === 2 ? "side" : "" }, m.names.length === 2 && lattice(cur.model, { view: window2(full), now: cur.x, best: r.nodes.filter((o) => seen.has(o.id) && o.close === "whole" && o.z.eq(inc)).slice(-1).map((o) => o.x) }),
      stats([[t("eldeki en iyi", "best in hand"), inc ? num(inc) : "–", null, true], [max ? t("üst sınır", "upper bound") : t("alt sınır", "lower bound"), bd ? num(bd) : "–"], [t("boşluk", "gap"), inc && bd ? (inc.eq(bd) ? "0" : Number.isFinite(gap(inc, bd)) ? `%${num(F((gap(inc, bd) * 100).toFixed(1)))}` : "–") : "∞"], [t("çözülen DP", "LPs solved"), `${k + 1} / ${r.order.length}`]])));
  }, { speed: 1500 });
  const load = (M) => { m = M; full = withBox(host, M); r = branch(full, { order: order.value, up: host.dataset.up !== undefined, tighten: host.dataset.tighten !== undefined, limit: 60 }); if (r.status === "unbounded") return show(out, no(t("Gevşetme sınırsız.", "The relaxation is unbounded."))); step.load(r.order.length); };
  const order = choice({ label: t("Sıradaki düğüm", "Next node"), options: ORDERS, value: host.dataset.order ?? "depth", onChange: () => { const M = ed.read(); if (M) load(M); } }); if (host.dataset.only !== undefined) order.el.hidden = true;
  const ed = frame(host, { title: t("Dal–sınır ağacı", "The branch and bound tree"), sub: t("Her adım bir doğrusal program çözer. Kutunun köşesindeki sayı çözülme sırasıdır.", "Every step solves one linear program. The number in the corner of a box is its turn."), controls: [order.el], body: [step.el, out] }, load);
}

/** data-lp (whole coefficients): Gomory cuts one after the other */
export function cuts(host) {
  const out = h("div"); let m, r, view;
  const step = stepper((k) => {
    const std = { cols: r.cols }, flat = m.names.length === 2, prev = k === 0 ? null : r.rounds[k - 1], next = r.rounds[k], x = k ? prev.x : r.first.x, z = k ? prev.z : r.first.z, done = !next, T = k ? prev.T : r.first.T, M = { ...m, rows: [...m.rows, ...r.rounds.slice(0, k + (done ? 0 : 1)).map((q) => q.own)] }, art = (j) => r.cols[j].kind === "a" || j >= T.z.length;
    const text = !x ? t("Uygun çözüm yok.", "There is no feasible solution.") : done ? (r.status === "optimal" ? t(`Köşe tam sayılı: ${point(x)}, z = ${dec(z)}. Bitti.`, `The corner is whole: ${point(x)}, z = ${dec(z)}. Done.`) : t("Burada duruluyor; kesmeler sürebilir.", "We stop here; more cuts are possible.")) : t(`En büyük kesir ${std.cols[T.basis[next.row]].name} satırında: ${num(T.b[next.row])}, kesri ${num(next.cut.b)}.`, `The largest fraction is in the row of ${std.cols[T.basis[next.row]].name}: ${num(T.b[next.row])}, fractional part ${num(next.cut.b)}.`);
    const names = r.cols.slice(0, T.z.length).map((c) => c.name);
    show(out, h("div", { class: flat ? "side" : "" }, flat && lattice(M, { view, points: pts, now: x, z: z?.value }), h("div", {}, tableau({ cols: r.cols.slice(0, T.z.length) }, T, { leave: next?.row, hide: art }), say(text, done && r.status === "optimal"),
      next && h("div", { class: "model" }, h("span", { class: "row" }, `${t("kesme", "cut")}: ${linear(next.cut.a, names, num)} ≥ ${num(next.cut.b)}`), h("span", { class: "row new" }, `${t("x ile", "in x")}: ${cutText(m, next.own)}`)),
      next && say(t(`Yeni satır dual simplex ile onarılır: ${next.steps.length - 1} pivot.`, `The new row is repaired with the dual simplex method: ${next.steps.length - 1} pivot${next.steps.length === 2 ? "" : "s"}.`)))));
  }, { speed: 1800 }); let pts = [];
  frame(host, { title: t("Gomory kesmeleri", "Gomory cuts"), sub: t("Her adım bir kesme ekler. Hiçbir tam sayılı nokta kesilmez, gevşetmenin köşesi kesilir.", "Every step adds one cut. No whole point is lost, the relaxed corner is cut off."), body: [step.el, out] }, (M) => {
    m = M; if (![...m.c, ...m.rows.flatMap((q) => [...q.a, q.b])].every(isWhole)) return show(out, no(t("Gomory kesmesi için bütün katsayılar tam sayı olmalı (gerekirse kısıtı çarpın).", "Gomory cuts need whole coefficients (multiply a constraint if necessary).")));
    r = cutting(m); if (!r.rounds.length && r.status !== "optimal") return show(out, no(STATUS[r.status])); if (m.names.length === 2) { view = window2(m); pts = points(m, 40); } step.load(r.rounds.length + (r.rounds.at(-1)?.x || !r.rounds.length ? 1 : 0));
  });
}

/** data-lp: a 0-1 program (bounds left out) searched by fixing variables */
export function enumeration(host) {
  const out = h("div"), key = treeKey(); let m, r;
  const step = stepper((k) => {
    const cur = r.nodes[k], seen = r.nodes.slice(0, k + 1), wait = r.nodes.filter((o) => o.id > k && o.parent !== null && o.parent <= k), max = m.sense === "max";
    const list = [...seen, ...wait].map((o) => ({ id: o.id, label: o.id <= k ? o.id : "", parent: o.parent, side: o.step ? 1 - o.step[1] : 0, edge: o.step ? `${m.names[o.step[0]]} = ${o.step[1]}` : "", now: o === cur, kind: o.id > k ? "open" : o.close ?? "split", lines: o.id > k ? ["?"] : [`z = ${num(o.z)}`, o.best.map((v, j) => (o.fix[j] === null ? `${v}` : `${v}`)).join("")] }));
    const why = cur.close === "whole" ? t("En iyi tamamlama bütün kısıtları sağlıyor: eldeki yeni plan.", "The best completion satisfies every constraint: the new plan in hand.") : cur.close === "bound" ? t(`En iyi tamamlama bile z = ${num(cur.z)}; eldeki ${num(cur.inc)}: budanır.`, `Even the best completion gives z = ${num(cur.z)}; we hold ${num(cur.inc)}: pruned.`) : cur.close === "infeasible" ? t(`${cur.dead + 1}. kısıt, serbest değişkenler ne olursa olsun sağlanamaz: budanır.`, `Constraint ${cur.dead + 1} cannot be met whatever the free variables do: pruned.`) : t(`En iyi tamamlama uygun değil, ama hiçbir kısıt tek başına umutsuz değil: ${m.names[cur.split]} üzerinde dallan.`, `The best completion is infeasible, but no constraint is hopeless on its own: branch on ${m.names[cur.split]}.`);
    show(out, treeSvg(list), key, say(why, cur.close === "whole"), table(["", ...m.names], [[t("sabit", "fixed"), ...cur.fix.map((v) => (v === null ? "·" : String(v)))], [t("en iyi tamamlama", "best completion"), ...cur.best.map(String)]]), stats([[t("eldeki en iyi", "best in hand"), cur.inc ? num(cur.inc) : "–", null, true], [max ? t("bu düğümün üst sınırı", "upper bound of this node") : t("bu düğümün alt sınırı", "lower bound of this node"), num(cur.z)], [t("düğüm", "nodes"), `${k + 1} / ${r.nodes.length}`, `${t("bütün planlar", "all plans")}: ${2 ** m.names.length}`]]));
  }, { speed: 1500 });
  frame(host, { title: t("Örtük sayma", "Implicit enumeration"), sub: t("Değişkenler 0 ya da 1. Kutuda z ve en iyi tamamlama yazar.", "Variables are 0 or 1. A box shows z and the best completion."), body: [step.el, out] }, (M) => { m = M; if (m.names.length > 7) return show(out, no(t("En çok 7 değişken.", "At most 7 variables."))); r = enumerate(m, { limit: 80 }); step.load(r.nodes.length); });
}

/** data-lp: constraints on two or three 0-1 variables; the table shows which combinations they allow. data-want: "01 10" combinations asked for */
export function logic(host) {
  const out = h("div"), want = host.dataset.want?.split(" ");
  const ed = editor({ value: host.dataset.lp, rows: 3, label: t("Kısıtlar (0–1 değişkenler)", "Constraints (0-1 variables)"), onChange: (m) => draw(m) });
  const draw = (m) => {
    if (m.names.length > 4) return show(out, no(t("En çok 4 değişken.", "At most 4 variables.")));
    const n = m.names.length, rows = Array.from({ length: 2 ** n }, (_, k) => [...k.toString(2).padStart(n, "0")].map(Number)), got = rows.filter((x) => feasible(m, x.map((v) => F(v)))).map((x) => x.join("")), same = want && want.length === got.length && want.every((w) => got.includes(w));
    show(out, table([...m.names, t("izin", "allowed"), ...(want ? [t("istenen", "wanted")] : [])], rows.map((x) => { const k = x.join(""), a = got.includes(k), w = want?.includes(k); return [...x.map(String), [a ? "✓" : "–", a ? "good" : null], ...(want ? [[w ? "✓" : "–", w === a ? null : "neg"]] : [])]; }), "logic"),
      want && say(same ? t("Kısıtlarınız tam olarak istenen durumlara izin veriyor.", "Your constraints allow exactly the wanted cases.") : t("Kırmızı satırlarda kısıtlarınız isteğe uymuyor.", "In the red rows your constraints do not do what was asked."), same));
  };
  tool(host, { title: host.dataset.title ?? t("Mantık denetimi", "Logic check"), sub: host.dataset.sub ?? t("Kısıtı yazın; hangi 0–1 durumlara izin verdiğini görün.", "Type a constraint and see which 0-1 cases it allows."), controls: [ed.el], body: [out], note: t("İlk satır amaçtır ve burada önemsizdir (max x1 gibi). Birden çok kısıt yazabilirsiniz.", "The first line is the objective and does not matter here (say max x1). You may type several constraints.") });
  const m = ed.read(); if (m) draw(m);
}

/** Two models with the same whole points. data-weak, data-strong: models in the same variables; data-binary: x ≤ 1 for all of them */
export function strength(host) {
  const [a, b] = ["weak", "strong"].map((k) => parse(host.dataset[k])), view = host.dataset.view?.split(",").map(Number) ?? window2(a), side = (m, name) => { const r = solve(m), all = points(m, 12), best = bestOf(m, all); return h("div", {}, h("h4", {}, name), modelBox(m), m.names.length === 2 && plane(m, { view, now: r.x, height: 300, extra: undefined, best: [best], dots: "corners" }), stats([[t("gevşetme", "relaxation"), dec(r.z), point(r.x)], [t("tam sayılı en iyi", "best whole plan"), dec(valueAt(m, best)), point(best), true]])); };
  tool(host, { title: host.dataset.title ?? t("Aynı planlar, iki model", "The same plans, two models"), sub: t("Tam sayılı noktalar aynı; gevşetmeler farklı.", "The whole points are the same; the relaxations are not."), body: [h("div", { class: "side" }, side(a, t("zayıf", "weak")), side(b, t("güçlü", "strong")))] });
}
export { bound };
