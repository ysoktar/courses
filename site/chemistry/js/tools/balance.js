// Equilibrium and rate: a reaction that settles and answers disturbances, ICE tables, reaction orders, Arrhenius.
import { h, t, fmt, fix, tool, slider, select, choice, field, button, stats, chart, sample, chem, plain, show } from "../lib/ui.js";
import { solveEquilibrium, reactionQuotient, concentration, halfLife, arrhenius as rate, activationEnergy } from "../lib/chem.js";

/** N2O4 ⇌ 2 NO2 followed in time; the reader disturbs it. */
export function equilibrium(host) {
  const out = h("div", { class: "tool-body" });
  // forward step rate kf[N2O4], reverse kr[NO2]²; K = kf/kr; ΔH > 0, so K grows with temperature
  const Kof = (T) => 0.36 * Math.exp((-57200 / 8.314) * (1 / T - 1 / 373));
  let a = 0.1, b = 0, time = 0, T = 373, log = [], notes = [];
  const run = (span) => { const K = Kof(T), kr = 1.1, kf = K * kr, dt = 0.01; for (let s = 0; s < span; s += dt) { const r = kf * a - kr * b * b; a -= r * dt; b += 2 * r * dt; time += dt; if (Math.round(time / dt) % 6 === 0) log.push([time, a, b]); } };
  const start = () => { a = 0.1; b = 0; time = 0; T = 373; log = [[0, a, b]]; notes = []; run(12); paint(t("Yalnız N₂O₄ ile başladık. Derişimler bir süre sonra değişmez oldu: denge.", "We started with N₂O₄ alone. After a while the concentrations stop changing: equilibrium.")); };
  const hit = (label, change, text) => { notes.push({ x: time, label }); change(); log.push([time, a, b]); const Q = (b * b) / a, K = Kof(T); run(12); paint([h("b", {}, `Q = ${fmt(Q)} ${Q < K ? "<" : ">"} K = ${fmt(K)}. `), text]); };
  const paint = (text) => {
    const max = Math.max(...log.map(([, x, y]) => Math.max(x, y))) * 1.1, from = Math.max(0, time - 48);
    show(out, chart({ x: { label: t("Zaman", "Time"), min: from, max: time }, y: { label: t("Derişim (M)", "Concentration (M)"), min: 0, max }, series: [{ name: "N₂O₄", color: "var(--s1)", points: log.map(([x, v]) => [x, v]) }, { name: "NO₂", color: "var(--s2)", points: log.map(([x, , v]) => [x, v]) }], guides: notes.filter((n) => n.x > from) }),
      h("p", { class: "say", "aria-live": "polite" }, text), stats([["[N₂O₄]", `${fmt(a)} M`], ["[NO₂]", `${fmt(b)} M`], ["K", fmt(Kof(T)), `${T} K`], ["Q", fmt((b * b) / a), t("K'ye dönmüş", "back at K"), true]]));
  };
  const act = (label, f) => button(label, f, "small");
  tool(host, { title: t("N₂O₄ ⇌ 2 NO₂ dengesini bozun", "Disturb the equilibrium N₂O₄ ⇌ 2 NO₂"), sub: t("Her etkiden önce Q'nun K'den büyük mü küçük mü olacağını söyleyin.", "Before each click, say whether Q will be above or below K."), controls: [h("div", { class: "btn-row" },
    act(t("NO₂ ekle", "Add NO₂"), () => hit("+NO₂", () => { b += 0.08; }, t("Eklenen NO₂'nin bir kısmı N₂O₄'e döner. K aynı.", "Part of the added NO₂ turns into N₂O₄. K is the same."))), act(t("N₂O₄ ekle", "Add N₂O₄"), () => hit("+N₂O₄", () => { a += 0.08; }, t("Tepkime ürünlere ilerler. K aynı.", "The reaction goes toward products. K is the same."))),
    act(t("Hacmi yarıla", "Halve the volume"), () => hit("V/2", () => { a *= 2; b *= 2; }, t("Derişimler iki katına çıktı; denge gaz molü az olan yana, N₂O₄'e kayar.", "Both concentrations doubled; the equilibrium shifts to the side with fewer gas moles, N₂O₄."))), act(t("Hacmi iki katla", "Double the volume"), () => hit("2V", () => { a /= 2; b /= 2; }, t("Denge gaz molü çok olan yana, NO₂'ye kayar.", "The equilibrium shifts to the side with more gas moles, NO₂."))),
    act(t("+15 K", "+15 K"), () => hit("+15 K", () => { T += 15; }, t("Endotermik tepkimede K büyür: tek etki budur ki K'yi değiştirir.", "In an endothermic reaction K grows: temperature is the only change that alters K."))), act(t("−15 K", "−15 K"), () => hit("−15 K", () => { T -= 15; }, t("K küçülür, denge tepkenlere kayar.", "K gets smaller and the equilibrium shifts to the reactants."))), act(t("Baştan", "Restart"), start))], body: [out] });
  start();
}

const ICE = {
  "H2 + I2 ⇌ 2HI": [[["H2", -1, 0.1], ["I2", -1, 0.1], ["HI", 2, 0]], 50.5], "N2O4 ⇌ 2NO2": [[["N2O4", -1, 0.1], ["NO2", 2, 0]], 4.6e-3], "PCl5 ⇌ PCl3 + Cl2": [[["PCl5", -1, 0.5], ["PCl3", 1, 0], ["Cl2", 1, 0]], 0.0211],
  "CO + H2O ⇌ CO2 + H2": [[["CO", -1, 0.2], ["H2O", -1, 0.3], ["CO2", 1, 0], ["H2", 1, 0]], 1.56], "2SO2 + O2 ⇌ 2SO3": [[["SO2", -2, 0.2], ["O2", -1, 0.15], ["SO3", 2, 0]], 280],
};
/** Initial, change, equilibrium. */
export function ice(host) {
  const out = h("div", { class: "tool-body" }), inputs = h("div", { class: "btn-row" });
  let fields = [], K;
  const paint = () => {
    const species = ICE[pick.value][0], start = fields.map((f) => f.value), k = K.value;
    if (!start.every((x) => x >= 0) || !(k > 0)) { show(out, h("p", { class: "say no" }, t("Derişimler sıfır ya da artı, K artı olmalı.", "Concentrations must be zero or positive, K positive."))); return; }
    const list = species.map(([, nu], i) => ({ nu, start: start[i] })), blocked = list.some((s) => s.nu < 0 && !s.start) && list.some((s) => s.nu > 0 && !s.start);
    if (blocked) { show(out, h("p", { class: "say no" }, t("Her iki yanda da eksik madde var: tepkime hiçbir yöne gidemez.", "A substance is missing on both sides: the reaction cannot go either way."))); return; }
    const { x, amounts } = solveEquilibrium(list, k), Q = reactionQuotient(list, start), cell = (s) => h("td", {}, s), nux = (nu) => `${nu > 0 ? "+" : "−"}${Math.abs(nu) > 1 ? Math.abs(nu) : ""}x`;
    show(out, h("div", { class: "table-scroll" }, h("table", { class: "data" }, h("thead", {}, h("tr", {}, h("th", {}, "M"), species.map(([f]) => h("th", {}, chem(f))))), h("tbody", {}, h("tr", {}, h("td", {}, t("Başlangıç", "Initial")), start.map((v) => cell(fmt(v)))), h("tr", {}, h("td", {}, t("Değişim", "Change")), list.map((s) => cell(nux(s.nu)))), h("tr", { class: "hl" }, h("td", {}, t("Denge", "Equilibrium")), amounts.map((v) => cell(fmt(v))))))),
      h("p", { class: "say" }, `Q = ${fmt(Q)} ${Q < k ? "<" : Q > k ? ">" : "="} K → `, x > 0 ? t("ürünlere ilerler", "goes toward products") : x < 0 ? t("tepkenlere ilerler (x eksi)", "goes toward reactants (x is negative)") : t("zaten dengede", "already at equilibrium"), ` · x = `, h("b", {}, `${fmt(x)} M`)),
      h("p", { class: "small muted" }, t("Denetim: denge değerleri K ifadesine konunca ", "Check: the equilibrium values put into K give "), fmt(reactionQuotient(list, amounts)), "."));
  };
  const load = () => { const [species, k] = ICE[pick.value]; fields = species.map(([f, , c]) => field({ label: `[${plain(f)}]₀`, value: c, number: true, width: 5, onInput: paint })); K = field({ label: "K", value: k, number: true, width: 6, onInput: paint }); inputs.replaceChildren(...fields.map((f) => f.el), K.el); paint(); };
  const pick = select({ label: t("Tepkime", "Reaction"), options: Object.keys(ICE).map((k) => [k, k.replace(/(?<=[A-Za-z])\d/g, (d) => "₀₁₂₃₄₅₆"[d])]), value: "H2 + I2 ⇌ 2HI", onChange: load });
  tool(host, { title: t("Denge tablosu çözücü", "ICE table solver"), sub: t("Kendi sorunuzu çözdükten sonra sonucu burada denetleyin.", "Solve your problem yourself, then check the result here."), controls: [pick.el, inputs], body: [out] });
  load();
}

/** Orders 0, 1, 2: the curve, and the plot that is straight. */
export function orders(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const o = order.value, c0 = c.value, k = kk.value, th = halfLife(o, c0, k), end = Math.min(o === 0 ? c0 / k : 1e9, 100), f = (x) => concentration(o, c0, k, x), pts = sample(f, 0, 100, 200), tr = [(v) => v, Math.log, (v) => 1 / v][o], line = sample((x) => tr(f(x)), 0, o === 0 ? end : 100, 60).filter(([, v]) => Number.isFinite(v)), ys = line.map((p) => p[1]), lo = Math.min(...ys, 0), hi = Math.max(...ys, o === 1 ? 0 : 0.1);
    const halves = []; let at = 0, now = c0; for (let i = 0; i < 4; i++) { at += halfLife(o, now, k); now /= 2; if (at <= 100) halves.push({ x: at, y: now, label: i < 3 ? `t½ (${i + 1})` : "" }); }
    const next = halfLife(o, c0 / 2, k), name = ["[A]", "ln[A]", "1/[A]"][o];
    show(out, h("div", { class: "tool-row" }, chart({ x: { label: t("t (dk)", "t (min)"), min: 0, max: 100 }, y: { label: "[A] (M)", min: 0, max: 1.05 }, series: [{ name: "[A]", color: "var(--accent)", points: pts }], marks: halves, height: 300, narrow: true }), chart({ x: { label: t("t (dk)", "t (min)"), min: 0, max: 100 }, y: { label: t(`${name} (doğru)`, `${name} (straight)`), min: o === 1 ? lo * 1.05 : 0, max: o === 1 ? 0.2 : hi * 1.05 }, series: [{ name, color: "var(--s2)", points: line }], height: 300, narrow: true })),
      stats([[t("1. yarı ömür", "1st half-life"), `${fmt(th)} ${t("dk", "min")}`, null, true], [t("2. yarı ömür", "2nd half-life"), `${fmt(next)} ${t("dk", "min")}`, o === 0 ? t("kısalır", "shorter") : o === 1 ? t("aynı", "the same") : t("iki katı", "twice as long")], [t("k'nin birimi", "Unit of k"), ["M·", "", "M⁻¹·"][o] + t("dk⁻¹", "min⁻¹")]]),
      h("p", { class: "say" }, [t("Sıfırıncı derece: derişim doğrusal azalır, hız [A]'ya bağlı değildir.", "Zero order: the concentration falls in a straight line, the rate does not depend on [A]."), t("Birinci derece: her yarı ömürde kalanın yarısı gider; t½ derişime bağlı değildir.", "First order: in each half-life half of what is left goes; t½ does not depend on concentration."), t("İkinci derece: derişim azaldıkça tepkime çok yavaşlar, t½ uzar.", "Second order: as the concentration falls the reaction slows a lot and t½ grows.")][o]));
  };
  const order = choice({ label: t("Derece", "Order"), options: [[0, "0"], [1, "1"], [2, "2"]], value: 1, onChange: paint }), c = slider({ label: "[A]₀", min: 0.2, max: 1, step: 0.05, value: 1, format: (v) => `${fix(v, 2)} M`, onInput: paint }), kk = slider({ label: "k", min: 0.005, max: 0.1, step: 0.001, value: 0.04, format: (v) => fix(v, 3), onInput: paint });
  tool(host, { title: t("Dereceyi yarı ömürden tanıyın", "Tell the order from the half-lives"), controls: [order.el, c.el, kk.el], body: [out] });
  paint();
}

export function arrhenius(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const E = Ea.value, T = temp.value, k1 = rate(1e13, E, T), k2 = rate(1e13, E, T + 10), cat = catal.value === "yes" ? E - 20 : null, X = (f) => 40 + f * 480, top = (e) => 150 - e * 1.05, curve = (e, cls) => h("svg:path", { d: `M${X(0)} 150 C ${X(0.25)} 150, ${X(0.33)} ${top(e)}, ${X(0.45)} ${top(e)} S ${X(0.7)} 190, ${X(1)} 190`, class: cls });
    show(out, h("svg:svg", { viewBox: "0 0 560 216", class: "tool-svg", role: "img", "aria-label": t("Tepkime boyunca enerji", "Energy along the reaction") }, curve(E, "ln acc"), cat && curve(cat, "ln cold dash"), h("svg:text", { x: 44, y: 142 }, t("tepkenler", "reactants")), h("svg:text", { x: 516, y: 182, "text-anchor": "end" }, t("ürünler", "products")), h("svg:line", { x1: 256, x2: 256, y1: 150, y2: top(E), class: "ln thin" }), h("svg:text", { x: 256, y: top(E) - 9, "text-anchor": "middle" }, `Ea = ${E} kJ/mol`)),
      stats([[t(`k, ${T} K`, `k at ${T} K`), `${fmt(k1)} s⁻¹`], [t(`k, ${T + 10} K`, `k at ${T + 10} K`), `${fmt(k2)} s⁻¹`], [t("10 K ısınca hızlanma", "Speed-up for 10 K"), `× ${fmt(k2 / k1)}`, null, true], cat && [t("Katalizörün hızlandırması", "Speed-up by the catalyst"), `× ${fmt(rate(1e13, cat, T) / k1)}`]]),
      h("p", { class: "small muted" }, t(`Geri hesap: ln(k₂/k₁) = ${fix(Math.log(k2 / k1), 3)} → Ea = ${fmt(activationEnergy(k1, T, k2, T + 10))} kJ/mol. A = 10¹³ s⁻¹ alındı.`, `Working back: ln(k₂/k₁) = ${fix(Math.log(k2 / k1), 3)} → Ea = ${fmt(activationEnergy(k1, T, k2, T + 10))} kJ/mol. A was taken as 10¹³ s⁻¹.`)));
  };
  const Ea = slider({ label: "Ea", min: 30, max: 120, step: 1, value: 53, format: (v) => `${v} kJ/mol`, onInput: paint }), temp = slider({ label: "T", min: 270, max: 600, step: 1, value: 298, format: (v) => `${v} K`, onInput: paint }), catal = choice({ label: t("Katalizör", "Catalyst"), options: [["no", t("yok", "none")], ["yes", t("var (Ea − 20)", "yes (Ea − 20)")]], value: "no", onChange: paint });
  tool(host, { title: t("Enerji engeli ve hız", "The energy barrier and the rate"), sub: t("“10 °C'de iki kat” kuralı hangi Ea için doğru?", "For which Ea is “twice as fast every 10 °C” true?"), controls: [Ea.el, temp.el, catal.el], body: [out] });
  paint();
}
