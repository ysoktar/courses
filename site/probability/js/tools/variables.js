// Distributions with sliders, a PMF the reader types in, and a joint table with its margins and slices.
import { h, t, fix, tool, slider, select, choice, field, stats, show, chart, sample } from "../../../shared/js/ui.js";
import * as D from "../../../shared/js/stats/dist.js";
import { Frac, F, total } from "../../../shared/js/stats/num.js";
import { bars, density, fmt, pr } from "../../../shared/js/stats/plot.js";

const N = (label, min, max, step, value) => ({ label, min, max, step, value });
export const FAMILIES = {
  binomial: { name: ["binom", "binomial"], sym: "Bin(n, p)", make: D.binomial, params: [N("n", 1, 60, 1, 10), N("p", 0, 1, 0.01, 0.3)], story: ["n bağımsız denemede başarı sayısı", "successes in n independent trials"] },
  geometric: { name: ["geometrik", "geometric"], sym: "Geo(p)", make: D.geometric, params: [N("p", 0.05, 1, 0.01, 0.25)], story: ["ilk başarının geldiği deneme", "the trial of the first success"] },
  pascal: { name: ["Pascal", "Pascal"], sym: "Pas(r, p)", make: D.pascal, params: [N("r", 1, 10, 1, 3), N("p", 0.05, 1, 0.01, 0.4)], story: ["r. başarının geldiği deneme", "the trial of the r-th success"] },
  hypergeometric: { name: ["hipergeometrik", "hypergeometric"], sym: "Hip(N, K, n)", make: D.hypergeometric, params: [N("N", 2, 100, 1, 30), N("K", 0, 100, 1, 12), N("n", 1, 30, 1, 8)], fix: ([a, k, n]) => [a, Math.min(k, a), Math.min(n, a)], story: ["geri koymadan n çekişte işaretli sayısı", "marked ones in n draws without replacement"] },
  poisson: { name: ["Poisson", "Poisson"], sym: "Poi(λ)", make: D.poisson, params: [N("λ", 0.1, 30, 0.1, 4)], story: ["bir aralıkta, ortalaması λ olan seyrek olayların sayısı", "rare events in an interval, λ on average"] },
  die: { name: ["kesikli düzgün", "discrete uniform"], sym: "a … b", make: D.die, params: [N("a", -5, 5, 1, 1), N("b", -5, 20, 1, 6)], fix: ([a, b]) => [a, Math.max(a, b)], story: ["eşit olası tam sayılar", "equally likely whole numbers"] },
  uniform: { name: ["düzgün", "uniform"], sym: "U(a, b)", make: D.uniform, params: [N("a", -5, 5, 0.5, 0), N("b", -4, 15, 0.5, 10)], fix: ([a, b]) => [a, Math.max(a + 0.5, b)], story: ["aralıkta her yer eşit", "no place in the interval is preferred"] },
  exponential: { name: ["üstel", "exponential"], sym: "Exp(λ)", make: D.exponential, params: [N("λ", 0.1, 4, 0.05, 0.5)], story: ["Poisson sürecinde sıradaki olaya kadar süre", "time to the next event of a Poisson process"] },
  normal: { name: ["normal", "normal"], sym: "N(μ, σ²)", make: D.normal, params: [N("μ", -10, 10, 0.5, 0), N("σ", 0.2, 6, 0.1, 1)], story: ["çok sayıda küçük etkinin toplamı", "the sum of many small effects"] },
  gamma: { name: ["gama", "gamma"], sym: "Γ(r, λ)", make: D.gamma, params: [N("r", 1, 12, 1, 3), N("λ", 0.1, 4, 0.05, 1)], story: ["r. olaya kadar süre", "time to the r-th event"] },
  chi2: { name: ["ki-kare", "chi-squared"], sym: "χ²(ν)", make: D.chi2, params: [N("ν", 1, 30, 1, 5)], story: ["ν tane bağımsız Z²'nin toplamı", "the sum of ν independent Z²"] },
  student: { name: ["t", "t"], sym: "t(ν)", make: D.student, params: [N("ν", 1, 40, 1, 4)], story: ["σ yerine S konunca", "when S takes the place of σ"] },
};
/** data-kinds: names in FAMILIES (the first is shown); data-params, data-from, data-to */
export function dist(host) {
  const names = (host.dataset.kinds ?? Object.keys(FAMILIES).join()).split(","), out = h("div", { class: "tool-body" }), box = h("div", { class: "fig-controls inner" });
  let fam, sl, a, b;
  const paint = () => {
    let v = sl.map((x) => x.value); if (fam.fix) { const w = fam.fix(v); w.forEach((x, i) => { if (x !== v[i]) sl[i].value = x; }); v = w; }
    const d = fam.make(...v), lo = Number.isNaN(a.value) ? -Infinity : a.value, hi = Number.isNaN(b.value) ? Infinity : b.value, P = D.between(d, lo, hi), cum = mode.value === "cdf";
    const items = d.discrete ? Array.from({ length: d.view[1] - d.view[0] + 1 }, (_, i) => { const x = d.view[0] + i; return { x, p: cum ? d.cdf(x) : d.p(x), on: x >= lo && x <= hi }; }) : null;
    show(out, cum && !d.discrete ? chart({ x: { label: "x", min: d.view[0], max: d.view[1] }, y: { label: "F(x)", min: 0, max: 1.05 }, height: 250, series: [{ name: "F", color: "var(--s1)", points: sample(d.cdf, ...d.view) }] }) : d.discrete ? bars({ items, x: "k", y: cum ? "F(k)" : "P(X = k)", mean: cum ? null : d.mean, max: cum ? 1.05 : undefined }) : density(d, { a: lo, b: hi, guides: Number.isFinite(d.mean) ? [{ x: d.mean, label: "E[X]" }] : [] }),
      stats([["E[X]", fmt(d.mean, 4)], ["Var(X)", fmt(d.var, 4), `σ = ${fmt(Math.sqrt(d.var), 4)}`], [`P(${lo === -Infinity ? "" : `${fmt(lo, 4)} ≤ `}X${hi === Infinity ? "" : ` ≤ ${fmt(hi, 4)}`})`, pr(P), d.discrete ? t("uçlar dahil", "ends included") : t("boyalı alan", "the shaded area"), true]]), h("p", { class: "small muted" }, `${fam.sym}: ${t(...fam.story)}.`));
  };
  const load = (k, first) => {
    fam = FAMILIES[k]; const given = first && host.dataset.params ? host.dataset.params.split(",").map(Number) : [];
    sl = fam.params.map((p, i) => slider({ ...p, value: given[i] ?? p.value, format: (x) => fix(x, p.step < 0.1 ? 2 : p.step < 1 ? 1 : 0), onInput: paint }));
    const d = fam.make(...sl.map((x) => x.value)), m = d.discrete ? Math.round(d.mean) : d.mean, q = (x) => (d.discrete ? Math.round(x) : Number(x.toFixed(1)));
    a = field({ label: t("alt sınır a", "from a"), number: true, width: 6, value: first && host.dataset.from != null ? (host.dataset.from === "" ? "" : Number(host.dataset.from)) : q(m), onInput: paint }); b = field({ label: t("üst sınır b", "to b"), number: true, width: 6, value: first && host.dataset.to != null ? (host.dataset.to === "" ? "" : Number(host.dataset.to)) : q(m + Math.sqrt(Number.isFinite(d.var) ? d.var : 1)), onInput: paint });
    show(box, sl.map((x) => x.el), a.el, b.el); paint();
  };
  const mode = choice({ label: t("Göster", "Show"), options: [["p", t("PMF / PDF", "PMF / PDF")], ["cdf", "CDF"]], value: "p", onChange: paint });
  const pick = names.length > 1 ? select({ label: t("Dağılım", "Distribution"), options: names.map((k) => [k, t(...FAMILIES[k].name)]), value: names[0], onChange: (k) => load(k) }) : null;
  tool(host, { title: host.dataset.title ?? t("Dağılımı kurcalayın", "Explore the distribution"), sub: t("Parametreleri kaydırın; a ile b arasındaki olasılığı okuyun. Boş bırakılan sınır sonsuzdur.", "Move the parameters; read the probability between a and b. An empty limit means infinity."), controls: [pick?.el, mode.el].filter(Boolean), body: [box, out] });
  load(names[0], true);
}

const GS = { x: ["x", (x) => x], sq: ["x²", (x) => x.times(x)], lin: ["2x + 1", (x) => x.times(2).plus(1)], abs: ["|x|", (x) => (x.value < 0 ? x.times(-1) : x)], inv: ["1/(x + 1)", (x) => new Frac(1).over(x.plus(1))] };
const list = (s) => s.trim().split(/[\s;]+/).filter(Boolean).map((x) => F(x)), shown = (s) => t(s.replaceAll(".", ","), s);
/** A PMF typed in: values and probabilities. data-x="0 1 2", data-p="1/4 1/2 1/4", data-g */
export function pmf(host) {
  const out = h("div", { class: "tool-body" }), sum = (l) => total(l);
  const paint = () => {
    let x, p, err = ""; try { x = list(X.value); p = list(P.value); } catch { err = t("Sayıları boşlukla ayırın: 0,2 ya da 1/5 yazabilirsiniz.", "Separate the numbers with blanks; write 0.2 or 1/5."); }
    if (!err && x.length !== p.length) err = t(`${x.length} değer, ${p.length} olasılık var.`, `There are ${x.length} values but ${p.length} probabilities.`);
    if (!err && (!x.length || x.length > 12)) err = t("1 ile 12 arasında değer yazın.", "Type between 1 and 12 values.");
    if (!err && new Set(x.map(String)).size < x.length) err = t("Aynı değer iki kez yazılmış.", "A value is written twice.");
    if (!err && p.some((q) => q.value < 0)) err = t("Olasılık negatif olamaz.", "A probability cannot be negative.");
    if (!err && !sum(p).eq(1)) err = t(`Olasılıkların toplamı ${sum(p)}; 1 olmalı.`, `The probabilities add up to ${sum(p)}; they must give 1.`);
    if (err) { show(out, h("p", { class: "say no" }, err)); return; }
    const rows = x.map((v, i) => [v, p[i]]).sort((a, b) => a[0].value - b[0].value), [name, g] = GS[G.value], E = (f) => sum(rows.map(([v, q]) => f(v).times(q))), m = E((v) => v), m2 = E((v) => v.times(v)), vr = m2.minus(m.times(m));
    let gs; try { gs = rows.map(([v, q]) => [g(v), q]); } catch { gs = null; }
    const eg = gs && sum(gs.map(([a, q]) => a.times(q))), show1 = (f) => `${f}${f.d > 1n ? ` = ${fmt(f.value, 4)}` : ""}`;
    show(out, bars({ items: rows.map(([v, q]) => ({ x: v.value, p: q.value })), x: "x", mean: m.value, height: 210, format: (v) => fmt(v, 3) }), h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("tbody", {}, [["x", ...rows.map((r) => r[0])], ["p(x)", ...rows.map((r) => r[1])], ["x·p(x)", ...rows.map((r) => r[0].times(r[1]))], ...(G.value !== "x" && gs ? [[`g(x) = ${name}`, ...gs.map((r) => r[0])], ["g(x)·p(x)", ...gs.map((r) => r[0].times(r[1]))]] : [])].map(([a, ...b]) => h("tr", {}, h("th", {}, a), b.map((c) => h("td", {}, String(c)))))))),
      stats([["E[X]", show1(m), t("üçgenin yeri", "where the wedge stands")], ["E[X²]", show1(m2)], ["Var(X)", show1(vr), `E[X²] − E[X]², σ = ${fmt(Math.sqrt(vr.value), 4)}`, G.value === "x"], G.value !== "x" && [`E[${name.replaceAll("x", "X")}]`, eg ? show1(eg) : "–", eg ? t(`g(E[X]) = ${show1(g(m))}`, `g(E[X]) = ${show1(g(m))}`) : t("x = −1'de tanımsız", "undefined at x = −1"), true]]));
  };
  const X = field({ label: t("değerler x", "values x"), value: shown(host.dataset.x ?? "0 1 2"), width: 18, onInput: paint }), P = field({ label: t("olasılıklar p(x)", "probabilities p(x)"), value: shown(host.dataset.p ?? "1/4 1/2 1/4"), width: 22, onInput: paint }), G = choice({ label: "g(X)", options: Object.entries(GS).map(([k, v]) => [k, v[0]]), value: host.dataset.g ?? "x", onChange: paint });
  tool(host, { title: host.dataset.title ?? t("Kendi PMF'niz", "Your own PMF"), sub: t("Değerleri ve olasılıkları yazın; hesaplar kesirlerle yapılır.", "Type values and probabilities; everything is worked out in fractions."), controls: [X.el, P.el, G.el], body: [out] });
  paint();
}

const REGIONS = { none: ["–", null], lt: ["X < Y", (x, y) => x < y], eq: ["X = Y", (x, y) => x === y], sum3: ["X + Y = 3", (x, y) => x + y === 3], sum: ["X + Y ≤ 3", (x, y) => x + y <= 3], prod: ["XY < 3", (x, y) => x * y < 3] };
/** What a joint table says; rows are values of y. */
export function tableOf(xs, ys, cells) {
  const px = xs.map((_, i) => total(cells.map((r) => r[i]))), py = cells.map((r) => total(r)), E = (f) => total(ys.flatMap((y, j) => xs.map((x, i) => cells[j][i].times(f(x, y)))));
  const ex = E((x) => x), ey = E((_, y) => y), exy = E((x, y) => x * y), vx = E((x) => x * x).minus(ex.times(ex)), vy = E((_, y) => y * y).minus(ey.times(ey)), cov = exy.minus(ex.times(ey));
  return { px, py, E, ex, ey, exy, vx, vy, cov, independent: cells.every((r, j) => r.every((c, i) => c.eq(px[i].times(py[j])))) };
}
/** A joint PMF. data-x="1 2", data-y="1 2 3", data-cells="rows for each y, ; between rows" */
export function joint(host) {
  const xs = (host.dataset.x ?? "0 1 2").split(" ").map(Number), ys = (host.dataset.y ?? "0 1").split(" ").map(Number), start = (host.dataset.cells ?? "0.1 0.2 0.1; 0.2 0.3 0.1").split(";").map((r) => r.trim().split(/\s+/)), out = h("div", { class: "tool-body" });
  let slice = null; // ["x", i] or ["y", j]
  const cells = ys.map((y, j) => xs.map((x, i) => h("input", { type: "text", inputmode: "decimal", value: t(start[j][i].replace(".", ","), start[j][i]), "aria-label": `x = ${x}, y = ${y}`, oninput: () => paint() })));
  const sums = { x: xs.map(() => h("td", { class: "margin" })), y: ys.map(() => h("td", { class: "margin" })), all: h("td", { class: "margin" }) }, press = (k, i) => () => { slice = slice?.[0] === k && slice[1] === i ? null : [k, i]; paint(); };
  const heads = { x: xs.map((x, i) => h("button", { type: "button", onclick: press("x", i) }, `x = ${x}`)), y: ys.map((y, j) => h("button", { type: "button", onclick: press("y", j) }, `y = ${y}`)) };
  const grid = h("table", { class: "simple jointt" }, h("thead", {}, h("tr", {}, h("th", {}), heads.x.map((b) => h("th", {}, b)), h("th", {}, "p(y)"))), h("tbody", {}, cells.map((r, j) => h("tr", {}, h("th", {}, heads.y[j]), r.map((c) => h("td", {}, c)), sums.y[j]))), h("tfoot", {}, h("tr", {}, h("th", {}, "p(x)"), sums.x, sums.all)));
  const paint = () => {
    let c; try { c = cells.map((r) => r.map((f) => { const v = F(f.value); if (v.value < 0) throw new RangeError(); return v; })); } catch { show(out, h("p", { class: "say no" }, t("Hücrelere 0,2 ya da 1/5 gibi, negatif olmayan sayılar yazın.", "Fill the cells with non-negative numbers such as 0.2 or 1/5."))); return; }
    const T = tableOf(xs, ys, c), all = total(T.px), R = REGIONS[region.value][1], num = (f) => fmt(f.value, 4);
    sums.x.forEach((d, i) => { d.textContent = num(T.px[i]); }); sums.y.forEach((d, j) => { d.textContent = num(T.py[j]); }); sums.all.textContent = num(all);
    cells.forEach((r, j) => r.forEach((f, i) => { f.parentElement.className = `${R?.(xs[i], ys[j]) ? "in" : ""} ${slice && (slice[0] === "x" ? slice[1] === i : slice[1] === j) ? "cutrow" : ""}`; }));
    for (const k of ["x", "y"]) heads[k].forEach((b, i) => b.setAttribute("aria-pressed", String(slice?.[0] === k && slice[1] === i)));
    if (!all.eq(1)) { show(out, h("p", { class: "say no" }, t(`Toplam ${num(all)}; 1 olmalı.`, `The total is ${num(all)}; it must be 1.`))); return; }
    let cond = null; if (slice) { const [k, i] = slice, w = k === "x" ? T.px[i] : T.py[i], l = k === "x" ? c.map((r, j) => [ys[j], r[i]]) : c[i].map((q, m) => [xs[m], q]), o = k === "x" ? "Y" : "X"; cond = w.value === 0 ? h("p", {}, t("Bu dilimin olasılığı 0; koşullu PMF tanımsız.", "This slice has probability 0; no conditional PMF.")) : h("div", {}, h("p", { class: "small" }, t(`${o}'in koşullu PMF'si: dilimi ${num(w)} ile böldük. `, `The conditional PMF of ${o}: the slice divided by ${num(w)}. `), h("b", {}, `E[${o} | ${k === "x" ? `X = ${xs[i]}` : `Y = ${ys[i]}`}] = ${num(total(l.map(([v, q]) => q.over(w).times(v))))}`)), bars({ items: l.map(([v, q]) => ({ x: v, p: q.over(w).value })), x: o.toLowerCase(), height: 170, narrow: true, max: 1 })); }
    const sx = Math.sqrt(T.vx.value), sy = Math.sqrt(T.vy.value);
    show(out, R && stats([[`P(${REGIONS[region.value][0]})`, num(total(c.flatMap((r, j) => r.filter((_, i) => R(xs[i], ys[j]))))), t("boyalı hücrelerin toplamı", "the sum of the coloured cells"), true]]), stats([["E[X]", num(T.ex), `Var = ${num(T.vx)}`], ["E[Y]", num(T.ey), `Var = ${num(T.vy)}`], ["E[XY]", num(T.exy), t(`E[X]·E[Y] = ${num(T.ex.times(T.ey))}`, `E[X]·E[Y] = ${num(T.ex.times(T.ey))}`)], ["Cov(X, Y)", num(T.cov), sx && sy ? `ρ = ${fmt(T.cov.value / sx / sy, 3)}` : ""], [t("bağımsız mı?", "independent?"), T.independent ? t("evet", "yes") : t("hayır", "no"), T.independent ? t("her hücre p(x)·p(y)", "every cell is p(x)·p(y)") : (() => { const j = c.findIndex((r, a) => r.some((q, i) => !q.eq(T.px[i].times(T.py[a])))), i = c[j].findIndex((q, m) => !q.eq(T.px[m].times(T.py[j]))); return `${num(c[j][i])} ≠ ${num(T.px[i])} · ${num(T.py[j])}`; })()]]), cond ?? h("p", { class: "small muted" }, t("Bir satır ya da sütun başlığına tıklayın: o dilimin koşullu PMF'si açılır.", "Click the head of a row or column to see the conditional PMF of that slice.")));
  };
  const region = select({ label: t("Olay", "Event"), options: Object.entries(REGIONS).map(([k, v]) => [k, v[0]]), value: host.dataset.event ?? "none", onChange: paint });
  tool(host, { title: host.dataset.title ?? t("Birleşik PMF tablosu", "A joint PMF"), sub: t("Hücreleri değiştirin; kenarlar, koşullu dağılımlar ve kovaryans yeniden hesaplanır.", "Change the cells; margins, conditional distributions and the covariance follow."), controls: [region.el], body: [h("div", { class: "scroll-x" }, grid), out] });
  paint();
}
