// Tail bounds, the law of large numbers and the central limit theorem.
import { h, t, fix, tool, slider, select, choice, field, button, stats, show, chart } from "../../../shared/js/ui.js";
import * as D from "../../../shared/js/stats/dist.js";
import { Phi } from "../../../shared/js/stats/num.js";
import { BASES, BOUNDED, bounds, momentsOf, sumOf } from "../lib/limits.js";
import { bars, fmt, pr } from "../../../shared/js/stats/plot.js";

/** Markov, Chebyshev and Chernoff against the truth. */
export function tails(host) {
  const out = h("div", { class: "tool-body" }); let a;
  const paint = () => {
    const B = BOUNDED[which.value], v = a.value, r = bounds(B.d, v, B.lnM, B.sMax), rows = [[t("kesin", "exact"), r.exact], ["Markov", r.markov], ["Chebyshev", r.chebyshev], ["Chernoff", r.chernoff], ...(B.hoeffding ? [["Hoeffding", B.hoeffding(v)]] : [])];
    show(out, h("p", {}, `P(X ≥ ${fmt(v, 3)}),  E[X] = ${fmt(B.d.mean, 3)},  Var(X) = ${fmt(B.d.var, 3)}`), h("div", { class: "bars" }, rows.map(([n, p], i) => h("div", { class: "bar" }, h("span", {}, n), h("div", { class: "bar-track" }, h("div", { class: "bar-fill", style: { width: `${100 * Math.min(1, p ?? 0)}%`, "--c": i ? "var(--s1)" : "var(--s2)" } }), h("span", { class: "bar-text" }, p == null ? t("bir şey söylemez", "says nothing") : p >= 1 ? "≤ 1" : `${i ? "≤ " : ""}${pr(p)}`))))));
  };
  const load = () => { const [lo, hi, step, value] = BOUNDED[which.value].range, x = slider({ label: "a", min: lo, max: hi, step, value, format: (v) => fmt(v, 3), onInput: paint }); if (a) a.el.replaceWith(x.el); a = x; };
  const which = select({ label: "X", options: Object.entries(BOUNDED).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.x ?? "binomial", onChange: () => { load(); paint(); } }); load();
  tool(host, { title: t("Sınırlar gerçeğe ne kadar yakın?", "How close are the bounds?"), sub: t("a'yı büyütün: hangi sınır hızla küçülüyor?", "Make a larger: which bound shrinks fast?"), controls: [which.el, a.el], body: [out] });
  paint();
}

/** Paths of the sample mean, with the band μ ± ε. */
export function averages(host) {
  const out = h("div", { class: "tool-body" }), P = 200, SRC = { bern: [t("Bern(p = 0,4)", "Bern(p = 0.4)"), D.bernoulli(0.4)], die: [t("zar", "a die"), D.die(1, 6)], exp: ["Exp(1)", D.exponential(1)] };
  let seed = 3, paths, n;
  const draw = () => { const d = SRC[src.value][1], r = D.source(seed); n = 2 ** N.value; paths = Array.from({ length: P }, (_, k) => { let s = 0; const pts = []; for (let i = 1; i <= n; i++) { s += d.draw(r); if (k < 12 && (i <= 40 || i % Math.ceil(n / 150) === 0 || i === n)) pts.push([i, s / i]); } return { end: s / n, pts }; }); };
  const paint = () => {
    const d = SRC[src.value][1], e = E.value * Math.sqrt(d.var), outside = paths.filter((p) => Math.abs(p.end - d.mean) >= e).length, sd = Math.sqrt(d.var);
    show(out, chart({ x: { label: "n", min: 1, max: n }, y: { label: t("örneklem ortalaması", "sample mean"), min: Math.max(0, d.mean - 1.6 * sd), max: d.mean + 1.6 * sd }, height: 280, guides: [{ y: d.mean + e, label: "μ ± ε" }, { y: d.mean, label: "" }, { y: d.mean - e, label: "" }], series: paths.slice(0, 12).map((p, i) => ({ name: String(i + 1), color: "var(--s1)", points: p.pts })) }), stats([[t(`n = ${n}'de bandın dışında kalan`, `outside the band at n = ${n}`), `${outside} / ${P}`, `= ${fix(outside / P, 3)}`, true], [t("Chebyshev sınırı", "Chebyshev's bound"), fix(Math.min(1, d.var / (n * e * e)), 3), "σ²/(nε²)"], [t("normal yaklaşımı", "normal approximation"), pr(2 * (1 - Phi((e * Math.sqrt(n)) / sd)))]]));
    out.querySelector(".ch-legend")?.remove(); out.classList.add("many"); out.querySelector(".ch-tip")?.classList.add("off");
  };
  const src = choice({ label: "X", options: Object.entries(SRC).map(([k, v]) => [k, v[0]]), value: "bern", onChange: () => { draw(); paint(); } }), N = slider({ label: "n", min: 3, max: 11, step: 1, value: 7, format: (v) => String(2 ** v), onInput: () => { draw(); paint(); } }), E = slider({ label: t("ε (σ cinsinden)", "ε (in units of σ)"), min: 0.05, max: 1, step: 0.05, value: 0.2, format: (v) => fix(v, 2), onInput: paint });
  draw(); tool(host, { title: t("Ortalama yerine oturuyor", "The mean settles"), sub: t("200 deney; ilk 12'sinin yolu çizilir.", "200 experiments; the paths of the first 12 are drawn."), controls: [src.el, N.el, E.el, button(t("Yeniden", "Again"), () => { seed++; draw(); paint(); }, "small")], body: [out] }); paint();
}

/** The exact distribution of a sum with the normal curve, and a probability three ways. */
export function clt(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const b = BASES[base.value], n = N.value, { mean, var: v } = momentsOf(b.p), p = sumOf(b.p, n), m = n * mean, sd = Math.sqrt(n * v), lo = n < 4 ? 0 : Math.max(0, Math.floor(m - 4 * sd)), hi = n < 4 ? p.length - 1 : Math.min(p.length - 1, Math.ceil(m + 4 * sd)), k = K.value, q = Number.isFinite(k) ? k : Math.round(m), items = []; let exact = 0;
    for (let i = 0; i < p.length; i++) { if (i <= q) exact += p[i]; if (i >= lo && i <= hi) items.push({ x: i, p: p[i], on: i <= q }); }
    show(out, bars({ items, x: "s", y: "P(S = s)", height: 270, curve: (x) => Math.exp(-((x - m) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)) }), stats([[t(`kesin P(S ≤ ${q})`, `exact P(S ≤ ${q})`), pr(exact), t("boyalı sütunlar", "the coloured bars"), true], [t("normal yaklaşımı", "normal approximation"), pr(Phi((q - m) / sd)), `Φ((${q} − ${fmt(m, 4)})/${fmt(sd, 3)})`], [t("yarım birim düzeltmeyle", "with the half-unit correction"), pr(Phi((q + 0.5 - m) / sd)), `Φ((${q + 0.5} − ${fmt(m, 4)})/${fmt(sd, 3)})`.replace(/\.5 −/, t(",5 −", ".5 −"))], ["E[S], σ(S)", `${fmt(m, 4)}, ${fmt(sd, 3)}`, "nμ, σ√n"]]));
  };
  const reset = () => { const { mean } = momentsOf(BASES[base.value].p); K.value = String(Math.round(N.value * mean)); paint(); };
  const base = select({ label: t("tek terim", "one term"), options: Object.entries(BASES).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.base ?? "ends", onChange: () => reset() }), N = slider({ label: "n", min: 1, max: 60, step: 1, value: Number(host.dataset.n ?? 1), format: String, onInput: () => reset() }), K = field({ label: "s", number: true, width: 5, value: 1, onInput: paint });
  tool(host, { title: t("n terimin toplamı", "The sum of n terms"), sub: t("n'yi 1'den başlayıp büyütün; eğri, aynı ortalama ve varyanslı normaldir.", "Start with n = 1 and grow; the curve is the normal with the same mean and variance."), controls: [base.el, N.el, K.el], body: [out] });
  reset();
}
