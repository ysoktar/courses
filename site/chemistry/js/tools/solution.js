// Liquids and solutions: phase diagrams, vapour pressure, colligative properties, Raoult.
import { h, t, fmt, fix, tool, choice, slider, stats, chart, sample, show } from "../lib/ui.js";
import { vaporPressure, boilingShift, freezingShift, osmotic } from "../lib/chem.js";

const PH = {
  water: { name: ["Su", "Water"], T: [-60, 420], P: [-4, 3], tp: [0.01, 0.00604], cp: [374, 217.7], hv: 41.5, hs: 51, slope: -7500, note: ["Katı–sıvı çizgisi sola yatık: buz sudan hafiftir, basınç buzu eritir.", "The solid–liquid line leans left: ice is less dense than water, so pressure melts it."] },
  co2: { name: ["CO₂", "CO₂"], T: [-120, 60], P: [-2, 3], tp: [-56.6, 5.11], cp: [31, 72.8], hv: 16, hs: 26, slope: 4800, note: ["Üçlü nokta 5,1 atm'de: 1 atm'de sıvı CO₂ olmaz, kuru buz süblimleşir.", "The triple point is at 5.1 atm: at 1 atm there is no liquid CO₂, and dry ice sublimes."] },
};
const lineP = (d, T, H) => vaporPressure(d.tp[1], d.tp[0] + 273.15, H, T + 273.15);
/** The phase at T (°C) and P (atm). */
export function phaseAt(id, T, P) {
  const d = PH[id], [Tt, Pt] = d.tp, [Tc, Pc] = d.cp;
  if (T > Tc) return P > Pc ? "super" : "gas";
  if (T < Tt && P < lineP(d, T, d.hs)) return "gas";
  if (T >= Tt && P < lineP(d, T, d.hv)) return "gas";
  return P > Pt && T > Tt + (P - Pt) / (d.slope / 60) ? "liquid" : T >= Tt && P >= Pt && d.slope < 0 ? "liquid" : "solid";
}
export function phases(host) {
  const out = h("div", { class: "tool-body" }), NAME = { solid: t("katı", "solid"), liquid: t("sıvı", "liquid"), gas: t("gaz", "gas"), super: t("süperkritik akışkan", "supercritical fluid") };
  let T = 25, L = 0;
  const box = h("div", { class: "btn-row" });
  let ts, ps;
  const paint = () => {
    const id = sub.value, d = PH[id], W = 600, H = 360, X = (v) => 60 + ((v - d.T[0]) / (d.T[1] - d.T[0])) * (W - 80), Y = (l) => H - 44 - ((l - d.P[0]) / (d.P[1] - d.P[0])) * (H - 64), lg = Math.log10, clamp = (l) => Math.max(d.P[0], Math.min(d.P[1], l));
    T = ts.value; L = ps.value;
    const path = (pts) => `M${pts.map(([a, b]) => `${X(a).toFixed(1)} ${Y(clamp(b)).toFixed(1)}`).join("L")}`, now = phaseAt(id, T, 10 ** L), first = Math.max(d.T[0], -120), subl = sample((v) => lg(lineP(d, v, d.hs)), first, d.tp[0], 50).filter(([, l]) => l >= d.P[0]), evap = sample((v) => lg(lineP(d, v, d.hv)), d.tp[0], d.cp[0], 80);
    evap[evap.length - 1][1] = lg(d.cp[1]);
    const melt = [[...[d.tp[0], lg(d.tp[1])]], ...[0, 1, 2, 2.5, 3].filter((l) => l > lg(d.tp[1])).map((l) => [d.tp[0] + (10 ** l - d.tp[1]) / (d.slope / 60), l])];
    const svg = h("svg:svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", style: { touchAction: "none", cursor: "crosshair" }, role: "img", "aria-label": t("Faz diyagramı", "Phase diagram") },
      h("svg:rect", { x: 60, y: 20, width: W - 80, height: H - 64, class: "fl" }), [-4, -3, -2, -1, 0, 1, 2, 3].filter((l) => l >= d.P[0]).map((l) => [h("svg:line", { x1: 60, x2: W - 20, y1: Y(l), y2: Y(l), class: "ch-grid" }), h("svg:text", { x: 54, y: Y(l) + 4, "text-anchor": "end", class: "mut" }, l < -2 ? `10${l === -3 ? "⁻³" : "⁻⁴"}` : t(String(10 ** l).replace(".", ","), String(10 ** l)))]),
      (id === "water" ? [0, 100, 200, 300, 400] : [-100, -50, 0, 50]).map((v) => h("svg:text", { x: X(v), y: H - 26, "text-anchor": "middle", class: "mut" }, String(v).replace("-", "−"))), h("svg:text", { x: W / 2, y: H - 6, "text-anchor": "middle", class: "mut" }, "T (°C)"), h("svg:text", { x: 14, y: H / 2, class: "mut", "text-anchor": "middle", transform: `rotate(-90 14 ${H / 2})` }, t("P (atm, logaritmik)", "P (atm, log scale)")),
      [subl, evap, melt].map((p) => h("svg:path", { d: path(p), class: "ln acc" })), h("svg:line", { x1: 60, x2: W - 20, y1: Y(0), y2: Y(0), class: "ch-guide" }), h("svg:text", { x: W - 26, y: Y(0) - 6, "text-anchor": "end", class: "mut" }, "1 atm"),
      (id === "water" ? [["solid", -38, 1.4], ["liquid", 110, 2.2], ["gas", 250, -1.8]] : [["solid", -98, 1.7], ["liquid", -20, 2.3], ["gas", 10, -0.6]]).map(([k, a, b]) => h("svg:text", { x: X(a), y: Y(b), "text-anchor": "middle", style: { fontSize: "16px", fontWeight: 650 } }, NAME[k])),
      [[d.tp, t("üçlü nokta", "triple point"), 1], [d.cp, t("kritik nokta", "critical point"), -1]].map(([[a, p], label, s]) => [h("svg:circle", { cx: X(a), cy: Y(lg(p)), r: 5, class: "b8" }), h("svg:text", { x: X(a) + 9 * s, y: Y(lg(p)) + (s > 0 ? 18 : -9), "text-anchor": s > 0 ? "start" : "end" }, label)]), h("svg:circle", { cx: X(T), cy: Y(L), r: 9, fill: "var(--s4)", class: "ch-dot" }));
    const move = (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H; ts.value = Math.round(Math.max(d.T[0], Math.min(d.T[1], d.T[0] + ((x - 60) / (W - 80)) * (d.T[1] - d.T[0])))); ps.value = Math.max(d.P[0], Math.min(d.P[1], d.P[0] + ((H - 44 - y) / (H - 64)) * (d.P[1] - d.P[0]))); paint(); };
    svg.addEventListener("pointerdown", move);
    show(out, svg, h("p", { class: "say", "aria-live": "polite" }, `${fmt(T)} °C, ${fmt(10 ** L, 2)} atm: `, h("b", {}, NAME[now]), "."), h("p", { class: "small muted" }, t(...d.note)));
  };
  const load = () => { const d = PH[sub.value]; ts = slider({ label: "T", min: d.T[0], max: d.T[1], step: 1, value: 25, format: (v) => `${fix(v, 0)} °C`, onInput: paint }); ps = slider({ label: "P", min: d.P[0], max: d.P[1], step: 0.02, value: 0, format: (v) => `${fmt(10 ** v, 2)} atm`, onInput: paint }); box.replaceChildren(ts.el, ps.el); paint(); };
  const sub = choice({ label: t("Madde", "Substance"), options: Object.entries(PH).map(([k, d]) => [k, t(...d.name)]), value: "water", onChange: load });
  tool(host, { title: t("Faz diyagramında gezin", "Walk through a phase diagram"), sub: t("Diyagrama dokunun ya da sürgüleri kullanın. 1 atm çizgisi üzerinde ısıtın: hangi geçişler olur?", "Tap the diagram or use the sliders. Heat along the 1 atm line: which changes happen?"), controls: [sub.el, box], body: [out] });
  load();
}

const LIQ = { ether: [["dietil eter", "diethyl ether"], 34.6, 27.1], ethanol: [["etanol", "ethanol"], 78.4, 39.3], water: [["su", "water"], 100, 40.7] };
/** Vapour pressure curves; boiling where the curve meets the outside pressure. */
export function vapor(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const P = out_.value, rows = Object.entries(LIQ).map(([, [name, Tb, H]], i) => ({ name: t(...name), color: `var(--s${i + 1})`, Tb, H, boil: 1 / (1 / (Tb + 273.15) - (8.314 * Math.log(P / 760)) / (H * 1000)) - 273.15 }));
    show(out, chart({ x: { label: t("Sıcaklık (°C)", "Temperature (°C)"), min: 0, max: 120 }, y: { label: t("Buhar basıncı (mmHg)", "Vapour pressure (mmHg)"), min: 0, max: 1000 }, series: rows.map((r) => ({ name: r.name, color: r.color, points: sample((T) => vaporPressure(760, r.Tb + 273.15, r.H, T + 273.15), 0, 120).filter(([, p]) => p < 1300) })), guides: [{ y: P, label: "" }], marks: rows.map((r) => ({ x: r.boil, y: P, color: r.color, label: `${fix(r.boil, 0)} °C` })) }),
      h("p", { class: "say" }, P < 740 ? t("Dış basınç düşünce sıvı daha düşük sıcaklıkta kaynar: dağda su 100 °C'ye ulaşmadan kaynar.", "At lower outside pressure a liquid boils at a lower temperature: on a mountain water boils before it reaches 100 °C.") : P > 780 ? t("Düdüklü tencerede basınç artar, su 100 °C'nin üstünde kaynar.", "In a pressure cooker the pressure is higher and water boils above 100 °C.") : t("760 mmHg'de okunan sıcaklıklar normal kaynama noktalarıdır.", "The temperatures at 760 mmHg are the normal boiling points.")));
  };
  const out_ = slider({ label: t("Dış basınç", "Outside pressure"), min: 200, max: 950, step: 10, value: 760, format: (v) => `${v} mmHg`, onInput: paint });
  tool(host, { title: t("Kaynama: buhar basıncı dış basınca eşitlenince", "Boiling: when vapour pressure equals outside pressure"), controls: [out_.el], body: [out] });
  paint();
}

const SOLVENTS = { water: [["su", "water"], 0, 1.86, 100, 0.512], benzene: [["benzen", "benzene"], 5.5, 5.12, 80.1, 2.53] }, SOLUTES = { sugar: [["şeker", "sugar"], 1, 180.16], NaCl: [["NaCl", "NaCl"], 2, 58.44], CaCl2: [["CaCl₂", "CaCl₂"], 3, 110.98] };
export function colligative(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const [name, Tf, Kf, Tb, Kb] = SOLVENTS[solvent.value], [sn, i, M] = SOLUTES[solute.value], m = molal.value, bad = solvent.value === "benzene" && i > 1;
    if (bad) { show(out, h("p", { class: "say no" }, t("İyonik tuzlar benzende çözünmez; şeker de çok az çözünür. Benzen için apolar bir çözünen düşünün (i = 1).", "Ionic salts do not dissolve in benzene. Think of a non-polar solute there (i = 1)."))); return; }
    const df = freezingShift(Kf, m, i), db = boilingShift(Kb, m, i), W = 600, lo = Tf - 14, hi = Tb + 10, X = (v) => 20 + ((v - lo) / (hi - lo)) * (W - 40);
    show(out, h("svg:svg", { viewBox: `0 0 ${W} 120`, class: "tool-svg", role: "img", "aria-label": t("Sıvı aralığı genişler", "The liquid range widens") }, [[34, Tf, Tb, t(`saf ${name[0]}`, `pure ${name[1]}`), "var(--grid)"], [78, Tf + df, Tb + db, t("çözelti", "solution"), "var(--accent)"]].map(([y, a, b, l, c]) => [h("svg:line", { x1: X(a), x2: X(b), y1: y, y2: y, stroke: c, "stroke-width": 16, "stroke-linecap": "round" }), h("svg:text", { x: X((a + b) / 2), y: y + 5, "text-anchor": "middle", class: y > 50 ? "on" : null }, l), h("svg:text", { x: X(a), y: y + 26, "text-anchor": "middle" }, `${fix(a, 2)} °C`), h("svg:text", { x: X(b), y: y + 26, "text-anchor": "end" }, `${fix(b, 2)} °C`)])),
      stats([[t("Tanecik molalitesi, i·m", "Particle molality, i·m"), `${fmt(i * m)} m`, `i = ${i}`, true], [t("Donma noktası değişimi", "Change in freezing point"), `${fix(df, 2)} °C`], [t("Kaynama noktası değişimi", "Change in boiling point"), `+${fix(db, 2)} °C`], solvent.value === "water" && [t("Osmotik basınç, 25 °C (m ≈ M)", "Osmotic pressure, 25 °C (m ≈ M)"), `${fmt(osmotic(m, 298, i))} atm`]]),
      h("p", { class: "small muted" }, t(`1 kg ${name[0]} içine ${fmt(m * M)} g ${sn[0]}. İyon çiftleri yüzünden gerçek i derişik çözeltide biraz daha küçüktür.`, `${fmt(m * M)} g of ${sn[1]} in 1 kg of ${name[1]}. Because of ion pairs the real i is a little smaller in concentrated solutions.`)));
  };
  const solvent = choice({ label: t("Çözücü", "Solvent"), options: Object.entries(SOLVENTS).map(([k, x]) => [k, t(...x[0])]), value: "water", onChange: paint }), solute = choice({ label: t("Çözünen", "Solute"), options: Object.entries(SOLUTES).map(([k, x]) => [k, t(...x[0])]), value: "NaCl", onChange: paint }), molal = slider({ label: t("Molalite", "Molality"), min: 0, max: 2, step: 0.05, value: 1, format: (v) => `${fix(v, 2)} m`, onInput: paint });
  tool(host, { title: t("Tuz neden yolu buzdan korur?", "Why does salt keep roads free of ice?"), sub: t("Aynı molalitede şeker, NaCl ve CaCl₂'yi karşılaştırın.", "Compare sugar, NaCl and CaCl₂ at the same molality."), controls: [solvent.el, solute.el, molal.el], body: [out] });
  paint();
}

/** Two volatile liquids: total pressure and vapour composition, ideal or not. */
export function raoult(host) {
  const out = h("div", { class: "tool-body" }), P1 = 95.1, P2 = 28.4;
  const paint = () => {
    const x = mole.value, w = Number(dev.value), p1 = (q) => q * P1 * Math.exp(w * (1 - q) ** 2), p2 = (q) => (1 - q) * P2 * Math.exp(w * q ** 2), tot = p1(x) + p2(x), names = [t("benzen", "benzene"), t("toluen", "toluene")];
    show(out, chart({ x: { label: t("Sıvıda 1. bileşenin mol kesri", "Mole fraction of component 1 in the liquid"), min: 0, max: 1 }, y: { label: "P (mmHg)", min: 0, max: 130 }, series: [{ name: t("toplam", "total"), color: "var(--accent)", points: sample((q) => p1(q) + p2(q), 0, 1) }, { name: w ? "P₁" : names[0], color: "var(--s1)", points: sample(p1, 0, 1) }, { name: w ? "P₂" : names[1], color: "var(--s2)", points: sample(p2, 0, 1) }, ...(w ? [{ name: t("ideal toplam", "ideal total"), color: "var(--grid)", dash: true, points: [[0, P2], [1, P1]] }] : [])], marks: [{ x, y: tot }] }),
      stats([["P₁", `${fmt(p1(x))} mmHg`], ["P₂", `${fmt(p2(x))} mmHg`], [t("Toplam", "Total"), `${fmt(tot)} mmHg`], [t("Buharda y₁", "y₁ in the vapour"), fix(p1(x) / tot, 2), t(`sıvıda ${fix(x, 2)}`, `${fix(x, 2)} in the liquid`), true]]),
      h("p", { class: "say" }, w === 0 ? t("İdeal: buhar, uçucu olan bileşence sıvıdan zengindir. Ayrımsal damıtma buna dayanır.", "Ideal: the vapour is richer in the more volatile component than the liquid. Fractional distillation rests on this.") : w > 0 ? t("Pozitif sapma: farklı moleküller birbirini az çeker, kaçmaları kolaylaşır (etanol–su).", "Positive deviation: unlike molecules attract each other less, so they escape more easily (ethanol–water).") : t("Negatif sapma: farklı moleküller birbirini daha çok çeker (kloroform–aseton).", "Negative deviation: unlike molecules attract each other more (chloroform–acetone).")));
  };
  const mole = slider({ label: "x₁", min: 0, max: 1, step: 0.01, value: 0.5, format: (v) => fix(v, 2), onInput: paint }), dev = choice({ label: t("Çözelti", "Solution"), options: [["0", "ideal"], ["0.9", t("pozitif sapma", "positive deviation")], ["-0.9", t("negatif sapma", "negative deviation")]], value: "0", onChange: paint });
  tool(host, { title: t("Raoult yasası", "Raoult's law"), controls: [mole.el, dev.el], body: [out] });
  paint();
}
