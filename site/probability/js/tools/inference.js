// From a sample to a statement: sampling distributions, estimators, likelihood, intervals, tests and the tables.
import { h, t, fix, parseNum, tool, slider, select, choice, field, button, stats, show, chart, sample } from "../../../shared/js/ui.js";
import * as D from "../lib/dist.js";
import { Phi } from "../lib/num.js";
import { MODELS, PAIRS, errors, mean, meanTest, variance } from "../lib/infer.js";
import { fmt, pr, s, shape } from "./plot.js";

const draws = (d, n, r) => Array.from({ length: n }, () => d.draw(r));
const POP = { normal: ["N(10, 4)", D.normal(10, 2)], uniform: ["U(6, 14)", D.uniform(6, 14)], exp: [t("üstel, ort. 10", "exponential, mean 10"), D.exponential(0.1)] };
/** What a statistic does when the sample is drawn again and again. data-stat: mean, var or t */
export function samples(host) {
  const out = h("div", { class: "tool-body" }); let seed = 1;
  const paint = () => {
    const d = POP[pop.value][1], n = N.value, r = D.source(seed), k = stat.value, sd = Math.sqrt(d.var), vals = Array.from({ length: 4000 }, () => { const x = draws(d, n, r), m = mean(x); return k === "mean" ? m : k === "var" ? ((n - 1) * variance(x)) / d.var : (m - d.mean) / Math.sqrt(variance(x) / n); });
    const th = k === "mean" ? D.normal(d.mean, sd / Math.sqrt(n)) : k === "var" ? D.chi2(n - 1) : D.student(n - 1), view = k === "mean" ? [d.mean - (4 * sd) / Math.sqrt(n), d.mean + (4 * sd) / Math.sqrt(n)] : k === "var" ? th.view : [-5, 5], x = { mean: "X̄", var: "(n − 1)S²/σ²", t: "(X̄ − μ)/(S/√n)" }[k];
    show(out, shape(vals, view, th.p, { x, guide: k === "mean" ? { x: d.mean, label: "μ" } : undefined }), stats([[t("4000 örneklemin ortalaması", "mean over 4000 samples"), fmt(mean(vals), 4), t(`kuram: ${fmt(th.mean, 4)}`, `theory: ${fmt(th.mean, 4)}`)], [t("varyansı", "variance"), fmt(variance(vals), 3), t(`kuram: ${k === "mean" ? "σ²/n = " : ""}${fmt(th.var, 3)}`, `theory: ${k === "mean" ? "σ²/n = " : ""}${fmt(th.var, 3)}`), true], k === "t" && [t("|T| > 1,96 oranı", "share of |T| > 1.96"), fix(vals.filter((v) => Math.abs(v) > 1.96).length / 4000, 3), t("normalde 0,050 olurdu", "it would be 0.050 for a normal")], pop.value !== "normal" && [t("Ana kütle normal değil", "The population is not normal"), k === "mean" ? t("n büyüdükçe uyar", "fits as n grows") : t("uyum beklenmez", "no fit expected")]]));
  };
  const stat = choice({ label: t("İstatistik", "Statistic"), options: [["mean", "X̄"], ["var", "S²"], ["t", "T"]], value: host.dataset.stat ?? "mean", onChange: paint }), pop = select({ label: t("Ana kütle", "Population"), options: Object.entries(POP).map(([k, v]) => [k, v[0]]), value: host.dataset.pop ?? "normal", onChange: paint }), N = slider({ label: "n", min: 2, max: 40, step: 1, value: Number(host.dataset.n ?? 5), format: String, onInput: paint });
  tool(host, { title: t("Örneklemi 4000 kez yeniden çekin", "Draw the sample again 4000 times"), sub: t("Her örneklem bir sayı verir; bu sayının da bir dağılımı vardır.", "Every sample gives one number, and that number has a distribution too."), controls: [stat.el, pop.el, N.el, button(t("Yeniden", "Again"), () => { seed++; paint(); }, "small")], body: [out] }); paint();
}

const GOALS = {
  mean: { name: t("μ (normal, μ = 5)", "μ (normal, μ = 5)"), true: 5, d: D.normal(5, 2), of: [["X₁", (x) => x[0]], [t("ortalama X̄", "mean X̄"), mean], [t("ortanca", "median"), (x) => { const a = [...x].sort((p, q) => p - q), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }], [t("0,8·X̄", "0.8·X̄"), (x) => 0.8 * mean(x)]] },
  var: { name: t("σ² (normal, σ² = 4)", "σ² (normal, σ² = 4)"), true: 4, d: D.normal(5, 2), of: [["Σ(Xᵢ − X̄)²/n", (x) => (variance(x) * (x.length - 1)) / x.length], ["Σ(Xᵢ − X̄)²/(n − 1)", variance]] },
  top: { name: t("θ (U(0, θ), θ = 10)", "θ (U(0, θ), θ = 10)"), true: 10, d: D.uniform(0, 10), of: [[t("en büyük M", "largest M"), (x) => Math.max(...x)], ["(n + 1)/n · M", (x) => (Math.max(...x) * (x.length + 1)) / x.length], ["2·X̄", (x) => 2 * mean(x)]] },
};
/** Bias, variance and mean squared error of rival estimators. data-goal */
export function rivals(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const g = GOALS[goal.value], n = N.value, r = D.source(n * 31), S = Array.from({ length: 6000 }, () => draws(g.d, n, r)), rows = g.of.map(([name, f]) => { const v = S.map(f), m = mean(v), vr = (variance(v) * 5999) / 6000; return { name, v, bias: m - g.true, vr, mse: vr + (m - g.true) ** 2 }; }), best = Math.min(...rows.map((q) => q.mse)), lo = Math.max(Math.min(...rows.map((q) => Math.min(...q.v))) < 0 ? -Infinity : 0, g.true - 3.2 * Math.sqrt(best) - Math.abs(rows[0].bias)), hi = g.true + 3.2 * Math.sqrt(best) + Math.abs(rows[0].bias);
    show(out, h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, [t("tahmin edici", "estimator"), t("yanlılık", "bias"), t("varyans", "variance"), t("yanlılık² + varyans", "bias² + variance")].map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((q) => h("tr", { class: q.mse === best ? "best" : "" }, h("th", {}, q.name), h("td", {}, fix(q.bias, 2)), h("td", {}, fix(q.vr, 2)), h("td", {}, h("b", {}, fix(q.mse, 2)))))))), h("div", { class: "tool-row" }, rows.map((q) => h("div", {}, h("p", { class: "small" }, q.name), shape(q.v, [lo, hi], null, { x: "", n: 30, height: 185, narrow: true, guide: { x: g.true, label: "θ" } })))));
  };
  const goal = select({ label: t("Neyi tahmin ediyoruz?", "What do we estimate?"), options: Object.entries(GOALS).map(([k, v]) => [k, v.name]), value: host.dataset.goal ?? "mean", onChange: paint }), N = slider({ label: "n", min: 2, max: 40, step: 1, value: 5, format: String, onInput: paint });
  tool(host, { title: t("Tahmin edicileri yarıştırın", "Let estimators compete"), sub: t("6000 örneklemden hesaplanır; en küçük hatalı satır boyalıdır.", "Worked out from 6000 samples; the row with the smallest error is coloured."), controls: [goal.el, N.el], body: [out] }); paint();
}

/** The likelihood of the data as a function of the parameter. data-model */
export function likelihood(host) {
  const out = h("div", { class: "tool-body" }), names = (host.dataset.models ?? Object.keys(MODELS).join()).split(",");
  const paint = () => {
    const m = MODELS[model.value], x = data.value.trim().split(/[\s;]+/).filter(Boolean).map(parseNum);
    if (!x.length || x.length > 40 || x.some((v) => !Number.isFinite(v))) { show(out, h("p", { class: "say no" }, t("Verileri boşlukla ayırıp yazın.", "Type the data, separated by blanks."))); return; }
    if (!x.every(m.ok)) { show(out, h("p", { class: "say no" }, t(...m.need))); return; }
    const [lo, hi] = m.range(x), q = lo + pos.value * (hi - lo), best = m.best(x), top = m.ln(x, Math.min(Math.max(best, lo), hi)), f = (v) => Math.exp(m.ln(x, v) - top), at = f(q), pts = sample(f, lo, hi, 400).map(([a, b]) => [a, Number.isFinite(b) ? b : 0]);
    show(out, chart({ x: { label: "θ", min: Math.min(lo, lo < 0.1 ? 0 : lo), max: hi }, y: { label: t("L(θ) / en büyüğü", "L(θ) / its maximum"), min: 0, max: 1.12 }, height: 250, series: [{ name: "L", color: "var(--s1)", points: pts }], guides: [{ x: best, label: `${fmt(best, 3)}` }], marks: [{ x: q, y: at, color: "var(--s8)" }] }), stats([["θ", fmt(q, 3), t("sürgüdeki değer", "on the slider")], ["ln L(θ)", Number.isFinite(m.ln(x, q)) ? fix(m.ln(x, q), 3) : "−∞", t(`en büyüğü ${fix(top, 3)}`, `its maximum is ${fix(top, 3)}`)], [t("en çok olabilirlik tahmini", "maximum likelihood estimate"), fmt(best, 4), t(...m.form), true]]));
  };
  const setData = () => { data.value = MODELS[model.value].data.map((v) => t(String(v).replace(".", ","), String(v))).join(" "); paint(); };
  const model = select({ label: "Model", options: names.map((k) => [k, t(...MODELS[k].name)]), value: names[0], onChange: setData }), data = field({ label: t("veriler", "data"), value: "", width: 26, onInput: paint }), pos = slider({ label: "θ", min: 0, max: 1, step: 0.005, value: 0.25, format: () => "", onInput: paint });
  tool(host, { title: t("Hangi θ bu veriyi en olası kılar?", "Which θ makes these data most likely?"), sub: t("Önce θ'yı elle tepeye getirin, sonra formülle karşılaştırın.", "First move θ to the top by hand, then compare with the formula."), controls: [model.el, data.el, pos.el], body: [out] }); setData();
}

/** Fifty intervals from fifty samples. */
export function intervals(host) {
  const out = h("div", { class: "tool-body" }); let seed = 5, seen = [0, 0];
  const paint = (add = true) => {
    const d = D.normal(50, 10), n = N.value, r = D.source(seed), q = 1 - (1 - level.value) / 2, c = known.value === "z" ? D.quantile(D.normal(0, 1), q) : known.value === "t" ? D.quantile(D.student(n - 1), q) : D.quantile(D.normal(0, 1), q), all = Array.from({ length: 50 }, () => { const x = draws(d, n, r), m = mean(x), e = (c * (known.value === "z" ? 10 : Math.sqrt(variance(x)))) / Math.sqrt(n); return [m - e, m, m + e]; }), hit = all.filter(([a, , b]) => a <= 50 && 50 <= b).length; if (add) { seen[0] += hit; seen[1] += 50; }
    const w = 45, X = (v) => 250 + ((v - 50) / w) * 240;
    show(out, s("svg", { viewBox: "0 0 500 320", class: "tool-svg", role: "img", "aria-label": t(`50 aralığın ${hit} tanesi μ'yü içeriyor`, `${hit} of 50 intervals contain μ`) }, s("line", { x1: 250, x2: 250, y1: 4, y2: 306, class: "ln acc" }), s("text", { x: 256, y: 318, class: "mut" }, "μ = 50"), all.map(([a, m, b], i) => { const y = 8 + i * 6, ok = a <= 50 && 50 <= b; return [s("line", { x1: X(Math.max(a, 50 - w)), x2: X(Math.min(b, 50 + w)), y1: y, y2: y, class: `ln ${ok ? "cold" : "hot"}` }), s("circle", { cx: X(m), cy: y, r: 2, class: ok ? "b1" : "b8" })]; })), stats([[t("Bu turda μ'yü yakalayan", "Catching μ this time"), `${hit} / 50`], [t("Şimdiye dek", "So far"), t("%", "") + fix((100 * seen[0]) / seen[1], 1) + t("", "%"), `${seen[0]} / ${seen[1]}`, true], [t("çarpan", "multiplier"), fix(c, 3), known.value === "t" ? `t, ν = ${n - 1}` : "z"]]));
  };
  const fresh = () => { seen = [0, 0]; paint(); }, level = choice({ label: t("Güven düzeyi", "Confidence level"), options: [[0.8, t("%80", "80%")], [0.95, t("%95", "95%")], [0.99, t("%99", "99%")]], value: 0.95, onChange: fresh }), known = select({ label: t("Yöntem", "Method"), options: [["z", t("σ biliniyor: z", "σ known: z")], ["t", t("σ bilinmiyor: S ve t", "σ unknown: S and t")], ["wrong", t("S ile z (yanlış)", "S with z (wrong)")]], value: host.dataset.method ?? "z", onChange: fresh }), N = slider({ label: "n", min: 2, max: 40, step: 1, value: Number(host.dataset.n ?? 8), format: String, onInput: fresh });
  tool(host, { title: t("Elli aralık, bir μ", "Fifty intervals, one μ"), sub: t("μ yerinde durur; değişen aralıktır.", "μ stays put; it is the interval that varies."), controls: [level.el, known.el, N.el, button(t("50 örneklem daha", "50 more samples"), () => { seed++; paint(); }, "small primary")], body: [out] }); paint();
}

/** A test about a mean, worked out in steps. data-set="mu0=50,xbar=52.3,s=6,n=25,alpha=0.05,side=two,known=1" */
export function meantest(host) {
  const o = Object.fromEntries((host.dataset.set ?? "").split(",").filter(Boolean).map((x) => x.split("="))), out = h("div", { class: "tool-body" }), num = (k, label, v, w = 6) => field({ label, number: true, width: w, value: Number(o[k] ?? v), onInput: () => paint() });
  const paint = () => {
    const v = { mu0: mu.value, xbar: xb.value, s: sd.value, n: n.value, alpha: al.value, side: side.value, known: known.value === "z" }; if (!Object.values(v).every((x) => typeof x !== "number" || Number.isFinite(x)) || v.s <= 0 || v.n < 2 || !Number.isInteger(v.n) || v.alpha <= 0 || v.alpha >= 0.5) { show(out, h("p", { class: "say no" }, t("s > 0, n ≥ 2 tam sayı ve 0 < α < 0,5 olmalı.", "Needed: s > 0, a whole n ≥ 2 and 0 < α < 0.5."))); return; }
    const r = meanTest(v), T = v.known ? "z" : "t", c = Math.abs(r.crit), w = Math.max(4.2, Math.min(9, Math.abs(r.stat) + 0.8)), tail = (a, b) => ({ name: t("ret bölgesi", "rejection region"), color: "var(--s8)", area: true, points: sample(r.d.p, a, b, 60) }), series = [{ name: v.known ? "N(0, 1)" : `t(${v.n - 1})`, color: "var(--s1)", points: sample(r.d.p, -w, w, 240) }, ...(v.side !== "less" ? [tail(c, w)] : []), ...(v.side !== "more" ? [tail(-w, -c)] : [])], sign = { two: "≠", less: "<", more: ">" }[v.side];
    show(out, chart({ x: { label: T, min: -w, max: w }, y: { label: t("yoğunluk", "density"), min: 0, max: 0.44 }, height: 230, guides: [{ x: r.stat, label: `${T} = ${fix(r.stat, 2)}` }], series: v.side === "two" ? [series[0], series[1], { ...series[2], name: t("ret bölgesi (sol)", "rejection region (left)") }] : series }), h("ol", { class: "steps-out" }, h("li", {}, `H₀: μ = ${fmt(v.mu0, 5)},  H₁: μ ${sign} ${fmt(v.mu0, 5)}`), h("li", {}, `α = ${fmt(v.alpha, 2)}; ${t("sınır", "critical value")}: ${v.side === "two" ? "±" : v.side === "less" ? "−" : ""}${fix(c, 3)}`), h("li", {}, `${T} = (${fmt(v.xbar, 5)} − ${fmt(v.mu0, 5)}) / (${fmt(v.s, 4)}/√${v.n}) = ${fix(r.stat, 3)}`), h("li", {}, `p = ${pr(r.p)} ${r.reject ? "<" : "≥"} α`), h("li", {}, h("b", {}, r.reject ? t("H₀ reddedilir.", "Reject H₀.") : t("H₀ reddedilemez.", "Do not reject H₀.")))));
  };
  const mu = num("mu0", "μ₀", 50), xb = num("xbar", "x̄", 52.3), known = choice({ label: t("standart sapma", "standard deviation"), options: [["z", t("σ biliniyor", "σ known")], ["t", t("s, örneklemden", "s from the sample")]], value: o.known === "0" ? "t" : "z", onChange: () => paint() }), sd = num("s", "σ / s", 6, 5), n = num("n", "n", 25, 4), al = num("alpha", "α", 0.05, 5), side = choice({ label: "H₁", options: [["two", "μ ≠ μ₀"], ["less", "μ < μ₀"], ["more", "μ > μ₀"]], value: o.side ?? "two", onChange: () => paint() });
  tool(host, { title: host.dataset.title ?? t("Ortalama testi, adım adım", "A test about a mean, step by step"), sub: t("Sayıları değiştirin; kararın hangi anda döndüğünü bulun.", "Change the numbers and find the moment the decision flips."), controls: [mu.el, xb.el, known.el, sd.el, n.el, al.el, side.el], body: [out] }); paint();
}

/** Two hypotheses, one threshold, two kinds of error. */
export function threshold(host) {
  const out = h("div", { class: "tool-body" }); let C;
  const paint = () => {
    const p = PAIRS[pair.value], c = C.value, e = errors(p, c), [lo, hi] = p.view, top = Math.max(...sample(p.h0.p, lo, hi, 100).map((q) => q[1])) * 1.1, area = (d, a, b, name, color) => ({ name, color, area: true, points: sample(d.p, a, b, 120) });
    show(out, chart({ x: { label: "x", min: lo, max: hi }, y: { label: t("yoğunluk", "density"), min: 0, max: top }, height: 270, guides: [{ x: c, label: `ξ: x = ${fix(c, 2)}` }, ...(p.both ? [{ x: -c, label: "" }] : [])], series: [{ name: "H₀", color: "var(--s1)", points: sample(p.h0.p, lo, hi, 240) }, { name: "H₁", color: "var(--s2)", points: sample(p.h1.p, lo, hi, 240) }, area(p.h0, c, hi, t("α: yanlış ret", "α: false rejection"), "var(--s1)"), area(p.h1, p.both ? -c : lo, c, t("β: yanlış kabul", "β: false acceptance"), "var(--s2)")].concat(p.both ? [area(p.h0, lo, -c, t("α (sol)", "α (left)"), "var(--s1)")] : []) }),
      stats([[t("α: H₀ doğruyken ret", "α: rejecting a true H₀"), pr(e.alpha), "", true], [t("β: H₁ doğruyken kabul", "β: accepting a false H₀"), pr(e.beta), t(`güç 1 − β = ${pr(1 - e.beta)}`, `power 1 − β = ${pr(1 - e.beta)}`), true], [t("sınırda f₁/f₀", "f₁/f₀ at the threshold"), fmt(e.ratio, 3), t(...p.ratio)]]));
  };
  const load = () => { const p = PAIRS[pair.value], x = slider({ label: t("eşik", "threshold"), min: p.both ? 0.05 : p.view[0], max: p.view[1], step: 0.05, value: p.start, format: (v) => fix(v, 2), onInput: paint }); if (C) C.el.replaceWith(x.el); C = x; };
  const pair = select({ label: t("Hipotezler", "Hypotheses"), options: Object.entries(PAIRS).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.pair ?? "normal", onChange: () => { load(); paint(); } }); load();
  tool(host, { title: t("Eşiği nereye koymalı?", "Where to put the threshold?"), sub: t("Kaydırın: biri küçülürken öbürü büyür.", "Move it: as one error shrinks, the other grows."), controls: [pair.el, C.el], body: [out] }); paint();
}

/** The printed tables, both ways round. data-table: z, t, chi2 or f */
export function tables(host) {
  const out = h("div", { class: "tool-body" });
  const DIST = { z: [t("standart normal", "standard normal"), () => D.normal(0, 1)], t: ["t", (a) => D.student(a)], chi2: [t("ki-kare", "chi-squared"), (a) => D.chi2(a)], f: ["F", (a, b) => D.fisher(a, b)] };
  const paint = () => {
    const k = which.value, d = DIST[k][1](a.value, b.value), x = X.value, q = Q.value; a.el.hidden = k === "z"; b.el.hidden = k !== "f";
    const printed = () => {
      if (k === "z") { const row = Math.floor(Math.min(3.49, Math.abs(x) || 0) * 10 + 1e-9) / 10, col = Math.round((Math.min(3.49, Math.abs(x) || 0) - row) * 100), from = Math.max(0, Math.min(3, row - 0.2)); return h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}, "z"), Array.from({ length: 10 }, (_, i) => h("th", { class: i === col ? "sel" : "" }, `,0${i}`.replace(",", t(",", ".")))))), h("tbody", {}, [0, 1, 2, 3, 4].map((j) => { const r = Math.round((from + j / 10) * 10) / 10; return h("tr", { class: r === row ? "sel" : "" }, h("th", {}, fix(r, 1)), Array.from({ length: 10 }, (_, i) => h("td", { class: r === row && i === col ? "hit" : "" }, fix(Phi(r + i / 100), 4)))); }))); }
      const cols = k === "f" ? [0.05, 0.01] : [0.1, 0.05, 0.025, 0.01, 0.005], near = [...new Set([a.value - 2, a.value - 1, a.value, a.value + 1, a.value + 2].filter((v) => v >= 1))]; return h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}, k === "f" ? "ν₁" : "ν"), cols.map((c) => h("th", {}, `α = ${fmt(c, 2)}`)))), h("tbody", {}, near.map((v) => h("tr", { class: v === a.value ? "sel" : "" }, h("th", {}, v), cols.map((c) => h("td", {}, fix(D.quantile(DIST[k][1](v, b.value), 1 - c), 3)))))));
    };
    show(out, stats([Number.isFinite(x) && [`P(${k === "z" ? "Z" : k === "t" ? "T" : "X"} ≤ ${fmt(x, 4)})`, pr(d.cdf(x)), t(`sağında ${pr(1 - d.cdf(x))}`, `to its right ${pr(1 - d.cdf(x))}`), true], q > 0 && q < 1 && [t(`sağında ${fmt(q, 3)} bırakan değer`, `value with ${fmt(q, 3)} to its right`), fix(D.quantile(d, 1 - q), 3), { z: "z_α", t: "t_α", chi2: "χ²_α", f: "F_α" }[k].replace("_", " "), true]]), h("div", { class: "scroll-x" }, printed()), h("p", { class: "small muted" }, k === "z" ? t("Kitaptaki tablo: satır z'nin ilk ondalığı, sütun ikinci ondalığı; hücre solda kalan alan. Negatif z için 1'den çıkarın.", "The printed table: the row has the first decimal of z, the column the second; the cell is the area to the left. For a negative z subtract from 1.") : t("Kitaptaki tablo: hücre, sağında α kadar alan bırakan değer.", "The printed table: a cell is the value with the area α to its right.")));
  };
  const which = select({ label: t("Tablo", "Table"), options: Object.entries(DIST).map(([k, v]) => [k, v[0]]), value: host.dataset.table ?? "z", onChange: () => { X.value = { z: t("1,96", "1.96"), t: "2", chi2: "9", f: "3" }[which.value]; paint(); } }), a = slider({ label: t("serbestlik ν (F'de ν₁)", "degrees of freedom ν (ν₁ for F)"), min: 1, max: 60, step: 1, value: Number(host.dataset.df ?? 9), format: String, onInput: paint }), b = slider({ label: "ν₂", min: 1, max: 60, step: 1, value: 10, format: String, onInput: paint }), X = field({ label: t("değer", "value"), number: true, value: 1.96, width: 6, onInput: paint }), Q = field({ label: t("sağdaki alan α", "area to the right α"), number: true, value: 0.05, width: 6, onInput: paint });
  tool(host, { title: host.dataset.title ?? t("Tabloyu iki yönde okuyun", "Read the table both ways"), sub: t("Değerden alana ya da alandan değere.", "From a value to an area, or from an area to a value."), controls: [which.el, a.el, b.el, X.el, Q.el], body: [out] }); paint();
}
