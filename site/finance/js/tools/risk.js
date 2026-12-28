// Risk: states of the economy, two assets together, many assets together, and the line of the market.
import { h, t, tool, slider, field, choice, button, stats, chart, sample, show } from "../../../shared/js/ui.js";
import { calmest, capm, crowd, moments, pair } from "../lib/risk.js";
import { num, pct, table } from "../lib/text.js";
import { SHARES } from "../sets.js";

const P100 = (v) => pct(v / 100);
export function states(host) {
  const NAMES = [t("durgunluk", "recession"), t("normal", "normal"), t("canlanma", "boom")], list = [[25, -12], [50, 14], [25, 30]], out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const ps = list.reduce((s, [p]) => s + p, 0); if (Math.abs(ps - 100) > 1e-6 || list.some(([p]) => p < 0)) { show(out, h("p", { class: "say no" }, t(`Olasılıklar toplamı %100 olmalı; şimdi ${P100(ps)}.`, `The probabilities must add up to 100%; now ${P100(ps)}.`))); return; }
    const S = list.map(([p, r]) => ({ p: p / 100, r: r / 100 })), m = moments(S);
    show(out, table([t("Durum", "State"), "p", "R", "p × R", "R − E(R)", "p × (R − E(R))²"], [...S.map((s, i) => [NAMES[i], pct(s.p), pct(s.r), pct(s.p * s.r), pct(s.r - m.mean), num(s.p * (s.r - m.mean) ** 2, 5)]), { cells: [t("Toplam", "Total"), "%100".replace("%100", pct(1)), "", pct(m.mean), "", num(m.sd ** 2, 5)], cls: "sum" }]), stats([[t("Beklenen getiri", "Expected return"), pct(m.mean), "", true], [t("Varyans", "Variance"), num(m.sd ** 2, 5)], [t("Standart sapma", "Standard deviation"), pct(m.sd)]]));
  };
  const set = (i, k) => (v) => { list[i][k] = v; if (Number.isFinite(v)) paint(); };
  tool(host, { title: t("Beklenen getiri ve risk", "Expected return and risk"), sub: t("Olasılıkları ve getirileri yüzde olarak değiştirin. Beklenen getiriyi aynı bırakıp riski büyütebilir misiniz?", "Change probabilities and returns, in per cent. Can you make the risk larger and keep the expected return?"), body: [h("div", { class: "st3" }, list.map(([p, r], i) => h("div", {}, h("p", { class: "small" }, h("b", {}, NAMES[i])), field({ label: t("olasılık %", "probability %"), value: p, number: true, width: 5, onInput: set(i, 0) }).el, field({ label: t("getiri %", "return %"), value: r, number: true, width: 5, onInput: set(i, 1) }).el))), out] });
  paint();
}

export function mix(host) {
  const A = { mean: 0.12, sd: 0.16 }, B = { mean: 0.2, sd: 0.3 }, out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const w = weight.value / 100, rho = corr.value, p = pair(w, A, B, rho), line = (r) => Array.from({ length: 61 }, (_, i) => pair(1 - i / 60, A, B, r)).map((q) => [q.sd * 100, q.mean * 100]), low = calmest(A, B, rho), m = pair(low, A, B, rho), avg = w * A.sd + (1 - w) * B.sd;
    show(out, curve(line(rho), line(1), p, m), stats([[t("Beklenen getiri", "Expected return"), pct(p.mean), t("ağırlıklı ortalama", "weighted average")], [t("Portföyün riski", "Risk of the portfolio"), pct(p.sd), "", true], [t("Risklerin ortalaması", "Average of the risks"), pct(avg)], [t("En düşük riskli karışım", "Mix with least risk"), t(`A ${pct(low, 0)}`, `A ${pct(low, 0)}`), `σ = ${pct(m.sd)}`]]), h("p", { class: "say" }, avg - p.sd < 0.0005 ? t("Çeşitlendirme kazancı yok: iki varlık tam birlikte hareket ediyor ya da elinizde tek varlık var.", "No gain from diversification: the two move exactly together, or you hold only one.") : t(`Getiriden vazgeçmeden ${num((avg - p.sd) * 100, 1)} puan risk yok oldu.`, `${num((avg - p.sd) * 100, 1)} points of risk disappeared without giving up any return.`)));
  };
  // risk → return is not a function (the curve bends back), so it is drawn directly
  const curve = (pts, straight, p, m) => { const X = (v) => 46 + (v / 34) * 570, Y = (v) => 250 - ((v - 10) / 12) * 220, d = (q) => `M${q.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("L")}`, s = (n, a, ...c) => h(`svg:${n}`, a, ...c); return h("div", { class: "chart" }, s("svg", { viewBox: "0 0 640 300", class: "chart-svg", role: "img", "aria-label": t("Risk ve getiri düzleminde karışımlar", "Mixes in the plane of risk and return") }, [10, 12, 14, 16, 18, 20, 22].map((v) => [s("line", { x1: 46, x2: 616, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: 40, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, v)]), [0, 5, 10, 15, 20, 25, 30].map((v) => s("text", { x: X(v), y: 268, class: "ch-tick", "text-anchor": "middle" }, v)), s("line", { x1: 46, x2: 616, y1: 250, y2: 250, class: "ch-axis" }), s("text", { x: 331, y: 292, class: "ch-label", "text-anchor": "middle" }, t("risk: standart sapma (%)", "risk: standard deviation (%)")), s("text", { x: 50, y: 20, class: "ch-label" }, t("beklenen getiri (%)", "expected return (%)")), s("path", { d: d(straight), class: "ln dash" }), s("path", { d: d(pts), class: "ln cold" }), [[A.sd * 100, A.mean * 100, "A"], [B.sd * 100, B.mean * 100, "B"]].map(([x, y, n]) => [s("circle", { cx: X(x), cy: Y(y), r: 5, fill: "var(--s1)" }), s("text", { x: X(x) + 10, y: Y(y) + 5, class: "strong" }, n)]), s("circle", { cx: X(m.sd * 100), cy: Y(m.mean * 100), r: 6, fill: "none", stroke: "var(--text-2)", "stroke-width": 2 }), s("circle", { cx: X(p.sd * 100), cy: Y(p.mean * 100), r: 7, fill: "var(--accent)", class: "ch-dot" }))); };
  const weight = slider({ label: t("A'nın ağırlığı", "Weight of A"), min: 0, max: 100, step: 1, value: 50, format: P100, onInput: paint }), corr = slider({ label: t("Korelasyon", "Correlation"), min: -1, max: 1, step: 0.05, value: 0.2, format: (v) => num(v, 2), onInput: paint });
  tool(host, { title: t("İki varlık, bir portföy", "Two assets, one portfolio"), sub: t("A: getiri %12, risk %16. B: getiri %20, risk %30. Kesikli çizgi korelasyon 1 olsaydı.", "A: return 12%, risk 16%. B: return 20%, risk 30%. The dashed line is a correlation of 1."), controls: [weight.el, corr.el], body: [out], note: t("Dolu nokta seçtiğiniz karışım, boş halka en düşük riskli karışım.", "The full dot is your mix, the ring the one with least risk.") });
  paint();
}

export function crowdRisk(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => { const sd = 40, rho = corr.value, k = count.value, f = (n) => crowd(n, sd, rho), floor = sd * Math.sqrt(rho); show(out, chart({ x: { label: t("portföydeki hisse sayısı", "number of shares in the portfolio"), min: 1, max: 60, format: (v) => num(v, 0) }, y: { label: t("risk (%)", "risk (%)"), min: 0, max: 44, format: (v) => num(v, 1) }, guides: rho > 0 ? [{ y: floor, label: t("sistematik risk", "systematic risk") }] : [], series: [{ name: t("portföyün riski", "risk of the portfolio"), color: "var(--s1)", points: sample(f, 1, 60) }], marks: [{ x: k, y: f(k), color: "var(--accent)" }] }), stats([[t(`${k} hisseyle risk`, `Risk with ${k} shares`), P100(num1(f(k))), "", true], [t("Kaldırılamayan risk", "Risk that stays"), P100(num1(floor))], [t("Kaldırılabilenin yok edilen payı", "Diversifiable part removed"), rho < 1 ? pct((sd - f(k)) / (sd - floor), 0) : "–"]])); };
  const num1 = (v) => Math.round(v * 10) / 10, count = slider({ label: t("Hisse sayısı", "Number of shares"), min: 1, max: 60, step: 1, value: 10, format: String, onInput: paint }), corr = slider({ label: t("Hisseler arası korelasyon", "Correlation between shares"), min: 0, max: 1, step: 0.05, value: 0.25, format: (v) => num(v, 2), onInput: paint });
  tool(host, { title: t("Kaç hisse yeter?", "How many shares are enough?"), sub: t("Her hissenin tek başına riski %40, ağırlıklar eşit. Risk hangi tabanın altına inmiyor?", "Each share alone has a risk of 40%, with equal weights. Which floor does the risk not go below?"), controls: [count.el, corr.el], body: [out] });
  paint();
}

export function sml(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }); let on = 0;
  const paint = () => {
    const f = rf.value / 100, m = prem.value / 100, line = (b) => capm(f, m, b) * 100, top = Math.max(line(2.2), 42) * 1.05, x = SHARES[on], need = capm(f, m, x.beta), gap = x.expect - need, kind = Math.abs(gap) < 0.002 ? 0 : Math.sign(gap);
    show(out, chart({ x: { label: "beta", min: 0, max: 2.2, format: (v) => num(v, 1) }, y: { label: t("beklenen getiri (%)", "expected return (%)"), min: 0, max: top, format: (v) => num(v, 0) }, series: [{ name: "SML", color: "var(--s1)", points: sample(line, 0, 2.2, 2) }], marks: [...SHARES.map((s, i) => ({ x: s.beta, y: s.expect * 100, label: s.name, color: i === on ? "var(--accent)" : "var(--s2)" })), { x: 1, y: line(1), label: t("piyasa", "market"), color: "var(--s1)" }] }),
      h("p", { class: `say${kind ? "" : " ok"}` }, h("b", {}, `${x.name}: `), t(`gereken getiri ${pct(f)} + ${num(x.beta, 1)} × ${pct(m)} = ${pct(need)}, beklenen ${pct(x.expect)}. `, `required ${pct(f)} + ${num(x.beta, 1)} × ${pct(m)} = ${pct(need)}, expected ${pct(x.expect)}. `), kind > 0 ? t("Doğrunun yukarısında: ucuz. Alınınca fiyatı yükselir, beklenen getirisi doğruya iner.", "Above the line: cheap. Buying raises its price and brings the expected return down to the line.") : kind < 0 ? t("Doğrunun altında: pahalı. Satılınca fiyatı düşer, beklenen getirisi doğruya çıkar.", "Below the line: dear. Selling lowers its price and lifts the expected return to the line.") : t("Tam doğruya oturuyor: adil fiyatlı.", "On the line: fairly priced.")),
      h("p", { class: "small muted" }, t("Risk birimi başına ödül: ", "Reward per unit of risk: "), num((x.expect - f) / x.beta * 100, 1), t(` puan; piyasada ${num(m * 100, 1)}.`, ` points; ${num(m * 100, 1)} for the market.`)));
  };
  const rf = slider({ label: t("Risksiz oran", "Risk-free rate"), min: 0, max: 20, step: 0.5, value: 8, format: P100, onInput: paint }), prem = slider({ label: t("Piyasa risk primi", "Market risk premium"), min: 1, max: 14, step: 0.5, value: 10, format: P100, onInput: paint }), which = choice({ label: t("Hisse", "Share"), options: SHARES.map((s, i) => [i, s.name]), value: 0, onChange: (v) => { on = v; paint(); } });
  tool(host, { title: t("Menkul kıymet piyasa doğrusu", "The security market line"), sub: t("Bir hisse seçin; doğruya göre yeri ne söylüyor?", "Choose a share; what does its place against the line say?"), controls: [rf.el, prem.el, which.el], body: [out] });
  paint();
}

export function weights(host) {
  const w = SHARES.map((_, i) => (i < 2 ? 50 : 0)), out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => { const all = w.reduce((a, b) => a + b, 0); show(out, all ? stats([[t("Portföyün betası", "Beta of the portfolio"), num(SHARES.reduce((s, x, i) => s + (w[i] / all) * x.beta, 0), 2), "", true], [t("Beklenen getiri", "Expected return"), pct(SHARES.reduce((s, x, i) => s + (w[i] / all) * x.expect, 0))], [t("Ağırlıklar", "Weights"), SHARES.map((x, i) => (w[i] ? `${x.name} ${pct(w[i] / all, 0)}` : "")).filter(Boolean).join(" · ")]]) : h("p", { class: "say" }, t("En az bir hisse seçin.", "Choose at least one share."))); };
  const rows = SHARES.map((x, i) => slider({ label: `${x.name} (β ${num(x.beta, 1)})`, min: 0, max: 100, step: 10, value: w[i], format: (v) => String(v), onInput: (v) => { w[i] = v; paint(); } }));
  tool(host, { title: t("Portföyün betası", "The beta of a portfolio"), sub: t("Paraları paylaştırın: beta ve getiri ağırlıklı ortalamadır, standart sapma değildir.", "Share out the money: beta and return are weighted averages, the standard deviation is not."), body: [h("div", { class: "tool-row" }, rows.map((r) => r.el)), out, h("div", { class: "acts" }, button(t("Hepsini sıfırla", "Clear"), () => { rows.forEach((r, i) => { r.value = 0; w[i] = 0; }); paint(); }, "small"))] });
  paint();
}
