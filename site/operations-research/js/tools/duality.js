// The dual program written with reasons, bounds from combined constraints, complementary slackness, and the report of a solver.
import { h, t, tool, slider, field, stats, button, show, parseNum, EN } from "../../../shared/js/ui.js";
import { F, Frac } from "../../../shared/js/stats/num.js";
import { cmp, dot, dual, feasible, holds, isZero, linear, lp, parse, relation, valueAt } from "../../../shared/js/lp/model.js";
import { sensitivity, solve } from "../../../shared/js/lp/simplex.js";
import { dec, editor, LEGEND, modelBox, point, STATUS } from "../../../shared/js/lp/pictures.js";

const ZERO = new Frac(0), signText = { "+": "≥ 0", "-": "≤ 0", u: "urs" };
/** data-lp: the primal; data-hide: the dual appears after a press */
export function dualise(host) {
  const out = h("div"), load = (m) => {
    const d = dual(m), a = solve(m), b = solve(d), max = m.sense === "max", paint = () => show(out, h("div", { class: "side" }, h("div", {}, h("p", { class: "small muted" }, "Primal"), modelBox(m, { notes: m.rows.map((_, i) => `← ${d.names[i]}`) })), h("div", {}, h("p", { class: "small muted" }, "Dual"), modelBox(d, { z: "w", notes: d.rows.map((_, j) => `← ${m.names[j]}`) }))),
      h("ul", { class: "steps-out" }, m.rows.map((r, i) => h("li", {}, t(`${i + 1}. kısıt ${relation(r.op)} ve amaç ${m.sense}: ${d.names[i]} ${signText[d.sign[i]]}`, `Constraint ${i + 1} is ${relation(r.op)} and the objective is ${m.sense}: ${d.names[i]} ${signText[d.sign[i]]}`), ` (${normal(max, r.op)})`)), m.names.map((n, j) => h("li", {}, t(`${n} ${signText[m.sign[j]]}: dualin ${j + 1}. kısıtı ${relation(d.rows[j].op)}`, `${n} ${signText[m.sign[j]]}: constraint ${j + 1} of the dual is ${relation(d.rows[j].op)}`)))),
      stats([["primal", a.z ? dec(a.z) : STATUS[a.status], a.status === "optimal" && `${m.names.join(", ")} = ${point(a.x)}`], ["dual", b.z ? dec(b.z) : STATUS[b.status], b.status === "optimal" && `${d.names.join(", ")} = ${point(b.x)}`, true]]));
    if (host.dataset.hide !== undefined && first) { first = false; show(out, modelBox(m), h("p", {}, t("Önce kâğıtta yazın.", "Write it on paper first."), " ", button(t("Duali göster", "Show the dual"), paint, "primary"))); } else paint();
  };
  const normal = (max, op) => (op === "=" ? t("eşitlik → serbest", "equation → free") : (max ? op === "<=" : op === ">=") ? t("olağan yön → olağan işaret", "normal direction → normal sign") : t("ters yön → ters işaret", "reversed direction → reversed sign"));
  let first = true; const ed = editor({ value: host.dataset.lp, onChange: load });
  tool(host, { title: t("Primalden duale", "From primal to dual"), sub: t("Her kısıta bir dual değişken, her değişkene bir dual kısıt.", "One dual variable per constraint, one dual constraint per variable."), controls: [ed.el], body: [out], note: LEGEND }); load(ed.read());
}
/** Multipliers for the constraints of a max program with ≤: is the combination a bound? data-lp; data-max: the largest multiplier */
export function bounds(host) {
  const m = parse(host.dataset.lp), out = h("div"), best = solve(dual(m)), top = Number(host.dataset.max ?? 3), S = "y";
  let low = null;
  const read = () => bars.map((b) => F(String(Math.round(b.value * 100) / 100))), paint = () => {
    const y = read(), row = m.c.map((_, j) => dot(m.rows.map((r) => r.a[j]), y)), b = dot(m.rows.map((r) => r.b), y), ok = row.map((v, j) => cmp(v, m.c[j]) >= 0), all = ok.every(Boolean);
    if (all && (!low || cmp(b, low) < 0)) low = b;
    show(out, h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}), m.names.map((n) => h("th", {}, n)), h("th", {}, t("sağ taraf", "right side")))), h("tbody", {}, h("tr", {}, h("th", {}, t("toplam", "combination")), row.map((v) => h("td", {}, dec(v))), h("td", {}, dec(b))), h("tr", {}, h("th", {}, t("amaç z", "objective z")), m.c.map((v) => h("td", {}, dec(v))), h("td")), h("tr", { class: all ? "best" : null }, h("th", {}, t("kapsıyor mu?", "does it cover?")), ok.map((k) => h("td", {}, k ? "✓" : "✗")), h("td"))))),
      h("p", { class: `say ${all ? "ok" : "no"}` }, all ? t(`Her x ≥ 0 için z ≤ ${linear(row, m.names, dec)} ≤ ${dec(b)}. Kanıtlanmış bir üst sınır.`, `For every x ≥ 0, z ≤ ${linear(row, m.names, dec)} ≤ ${dec(b)}. A proven upper bound.`) : t(`${m.names.filter((_, j) => !ok[j]).join(", ")} için toplamın katsayısı amaçtakinden küçük: bu toplam z'yi sınırlamaz.`, `For ${m.names.filter((_, j) => !ok[j]).join(", ")} the combination has a smaller coefficient than the objective: it does not bound z.`)),
      stats([[t("bu sınır", "this bound"), all ? dec(b) : "–"], [t("bulduğunuz en iyi sınır", "your best bound"), low ? dec(low) : "–", low?.eq(best.z) ? t("daha iyisi yok: bu, z*'dır", "none is better: this is z*") : undefined, true]]));
  };
  const bars = m.rows.map((_, i) => slider({ label: `${S}${"₁₂₃₄₅"[i]}`, min: 0, max: top, step: top / 60, value: top / 2, format: (v) => dec(F(String(Math.round(v * 100) / 100))), onInput: paint }));
  tool(host, { title: t("En küçük üst sınırı arayın", "Look for the smallest upper bound"), sub: t("Her kısıtı bir y ≥ 0 ile çarpıp toplayın. Toplam amacı kapsıyorsa sağ taraf bir sınırdır.", "Multiply each constraint by some y ≥ 0 and add. If the sum covers the objective, its right side is a bound."), controls: [...bars.map((b) => b.el), button(t("En iyi çarpanlar", "Best multipliers"), () => { bars.forEach((b, i) => { b.value = best.x[i].value; }); exact(); })], body: [modelBox(m), out] });
  const exact = () => { const y = best.x; low = best.z; paintAt(y); };
  const paintAt = (y) => { show(out, h("p", { class: "say ok" }, t(`y = ${point(y)} ile toplam: ${linear(m.c.map((_, j) => dot(m.rows.map((r) => r.a[j]), y)), m.names, dec)} ≤ ${dec(best.z)}. Bu, z'nin en büyük değeridir; dual problem tam bu çarpanları arar.`, `With y = ${point(y)} the sum is ${linear(m.c.map((_, j) => dot(m.rows.map((r) => r.a[j]), y)), m.names, dec)} ≤ ${dec(best.z)}. That is the largest z; the dual problem looks for exactly these multipliers.`)), stats([[t("en iyi sınır", "best bound"), dec(best.z), `y = ${point(y)}`, true]])); };
  paint();
}
/** Is a candidate optimal? data-lp; data-x: numbers separated by spaces */
export function slackness(host) {
  const out = h("div"), holder = h("div", { class: "fig-controls" }); let m, inputs;
  const paint = () => {
    const x = inputs.map((f) => { const v = f.input.value.trim().replace("−", "-"); try { return F(v); } catch { return Number.isNaN(parseNum(v)) ? null : F(String(parseNum(v))); } });
    if (x.includes(null)) { show(out, h("p", { class: "say no" }, t("Her değişken için bir sayı yazın.", "Type a number for every variable."))); return; }
    const d = dual(m), broken = m.rows.findIndex((r) => !holds(r, x)), li = [];
    if (!feasible(m, x)) { show(out, h("p", { class: "say no" }, broken >= 0 ? t(`Aday uygun değil: ${broken + 1}. kısıt bozuluyor.`, `The candidate is infeasible: it breaks constraint ${broken + 1}.`) : t("Aday uygun değil: işaret koşulu bozuluyor.", "The candidate is infeasible: it breaks a sign condition."))); return; }
    const extra = [], unit = (i) => m.rows.map((_, k) => (k === i ? 1 : 0));
    m.rows.forEach((r, i) => { const s = r.b.minus(dot(r.a, x)); if (isZero(s)) li.push(t(`${i + 1}. kısıt bağlıyor: ${d.names[i]} serbestçe pozitif olabilir.`, `Constraint ${i + 1} binds: ${d.names[i]} may be positive.`)); else { li.push(t(`${i + 1}. kısıtta ${dec(s.n < 0n ? ZERO.minus(s) : s)} boşluk var: ${d.names[i]} = 0.`, `Constraint ${i + 1} has a gap of ${dec(s.n < 0n ? ZERO.minus(s) : s)}: ${d.names[i]} = 0.`)); extra.push(lp("max", unit(i), [[unit(i), "=", 0]]).rows[0]); } });
    d.rows.forEach((r, j) => { if (!isZero(x[j])) { li.push(t(`${m.names[j]} ≠ 0: dualin ${j + 1}. kısıtı eşitlik: ${linear(r.a, d.names, dec)} = ${dec(r.b)}.`, `${m.names[j]} ≠ 0: constraint ${j + 1} of the dual is an equation: ${linear(r.a, d.names, dec)} = ${dec(r.b)}.`)); extra.push({ ...r, op: "=" }); } });
    const free = solve({ ...d, c: d.c.map(() => ZERO), rows: extra.length ? extra : d.rows, sign: d.sign.map(() => "u") }), full = solve({ ...d, c: d.c.map(() => ZERO), rows: [...d.rows, ...extra] }), z = valueAt(m, x);
    show(out, h("ul", { class: "steps-out" }, li.map((q) => h("li", {}, q))), full.status === "optimal" ? h("p", { class: "say ok" }, t(`Bu koşullarla y = ${point(full.x)} bulunur ve dualde uygundur. Aday en iyi çözümdür: z = w = ${dec(z)}.`, `These conditions give y = ${point(full.x)}, which is feasible in the dual. The candidate is optimal: z = w = ${dec(z)}.`)) : h("p", { class: "say no" }, free.status === "optimal" ? t(`Koşulların verdiği y = ${point(free.x)} dualde uygun değil. Aday en iyi değil (z = ${dec(z)}).`, `The y the conditions give, ${point(free.x)}, is not feasible in the dual. The candidate is not optimal (z = ${dec(z)}).`) : t(`Bu koşulları birlikte sağlayan y yok. Aday en iyi değil (z = ${dec(z)}).`, `No y satisfies these conditions together. The candidate is not optimal (z = ${dec(z)}).`)));
  };
  const load = (M) => { m = M; const start = (host.dataset.x ?? "").split(" "); inputs = m.names.map((n, j) => field({ label: n, value: (start[j] ?? "0").replace(".", EN ? "." : ","), width: 5, onInput: paint })); show(holder, inputs.map((f) => f.el)); paint(); };
  const ed = editor({ value: host.dataset.lp, onChange: load, rows: 4 });
  tool(host, { title: t("Aday en iyi mi?", "Is the candidate optimal?"), sub: t("Adayı yazın; tümler gevşeklik y'yi belirler, y de kararı verir.", "Type a candidate; complementary slackness settles y, and y decides."), controls: [ed.el], body: [holder, out] }); load(ed.read());
}
/** The sensitivity report of a program. data-lp; data-names, data-rows: what variables and constraints are called, separated by | */
export function report(host) {
  const out = h("div"), load = (m) => {
    const r = solve(m); if (r.status !== "optimal") { show(out, h("p", { class: "say no" }, STATUS[r.status])); return; }
    if (m.sign.some((s) => s !== "+")) { show(out, h("p", { class: "say no" }, t("Rapor, bütün değişkenleri ≥ 0 olan modeller için kurulur.", "The report is built for models whose variables are all ≥ 0."))); return; }
    const S = sensitivity(m, r), end = (v, s) => (v ? dec(v) : s), row = (cells, cls) => h("tr", { class: cls }, cells.map((c, i) => h(i ? "td" : "th", {}, c))), own = (k, list) => (host.dataset[k] ?? "").split("|")[list] || "", table = (head, body) => h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, body)));
    show(out, stats([["z*", dec(r.z), undefined, true], r.degenerate && [t("dikkat", "note"), t("yozlaşmış", "degenerate"), t("gölge fiyatlar tek olmayabilir", "shadow prices may not be unique")], r.many && [t("dikkat", "note"), t("başka çözüm var", "other optima exist")]]),
      table([t("değişken", "variable"), t("değer", "value"), t("indirgenmiş maliyet", "reduced cost"), "c", t("c en az", "c from"), t("c en çok", "c to")], m.names.map((n, j) => row([own("names", j) ? `${n} ${own("names", j)}` : n, dec(r.x[j]), dec(ZERO.minus(S.reduced[j])), dec(m.c[j]), end(S.cost[j].lo, "−∞"), end(S.cost[j].hi, "∞")]))),
      table([t("kısıt", "constraint"), t("kullanılan", "activity"), t("boşluk", "slack"), t("gölge fiyat", "shadow price"), "b", t("b en az", "b from"), t("b en çok", "b to")], m.rows.map((q, i) => { const u = dot(q.a, r.x); return row([own("rows", i) || `(${i + 1})`, dec(u), dec(q.b.minus(u)), dec(S.y[i]), dec(q.b), end(S.rhs[i].lo, "−∞"), end(S.rhs[i].hi, "∞")], isZero(q.b.minus(u)) ? "hit" : null); })),
      h("p", { class: "small muted" }, t("Renkli satırlar bağlayan kısıtlar. İndirgenmiş maliyet, değişken bir birim zorlanırsa z'nin değişimidir (çözücülerin işaretiyle).", "Coloured rows are binding constraints. The reduced cost is the change of z when the variable is forced up by one unit (the sign solvers use).")));
  };
  const ed = editor({ value: host.dataset.lp, onChange: load });
  tool(host, { title: t("Duyarlılık raporu", "Sensitivity report"), sub: t("Çözücülerin verdiği iki tablo: değişkenler ve kısıtlar.", "The two tables solvers print: variables and constraints."), controls: [ed.el], body: [out], note: LEGEND }); load(ed.read());
}
