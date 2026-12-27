// Energy tools: mixing temperatures, Hess's law, ΔG against temperature.
import { h, t, fmt, fix, tool, slider, select, button, stats, chart, chem, show } from "../lib/ui.js";
import { mixTemperature, gibbs as gibbsOf } from "../lib/chem.js";

const METALS = { Al: [0.897, "Alüminyum", "Aluminium"], Fe: [0.449, "Demir", "Iron"], Cu: [0.385, "Bakır", "Copper"], Pb: [0.129, "Kurşun", "Lead"], Au: [0.129, "Altın", "Gold"] };
/** Hot metal into cool water. */
export function mixing(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const c = METALS[metal.value][0], M = { m: mm.value, c, T: Tm.value }, W = { m: mw.value, c: 4.184, T: 22 }, Tf = mixTemperature([M, W]), q = W.m * W.c * (Tf - W.T);
    const row = (label, T0, color) => { const X = (v) => 70 + v * 4.6; return [h("svg:text", { x: 62, y: 0, "text-anchor": "end" }, label), h("svg:line", { x1: X(T0), x2: X(Tf), y1: -4, y2: -4, stroke: color, "stroke-width": 6, "stroke-linecap": "round" }), h("svg:circle", { cx: X(T0), cy: -4, r: 8, fill: color, class: "ch-dot" })]; };
    show(out, h("svg:svg", { viewBox: "0 0 560 130", class: "tool-svg", role: "img", "aria-label": t("Metal soğur, su ısınır, ortak sıcaklıkta buluşurlar", "The metal cools, the water warms, they meet at one temperature") }, h("svg:g", { transform: "translate(0 34)" }, row(t("metal", "metal"), M.T, "var(--s2)")), h("svg:g", { transform: "translate(0 74)" }, row(t("su", "water"), W.T, "var(--s1)")),
      h("svg:line", { x1: 70 + Tf * 4.6, x2: 70 + Tf * 4.6, y1: 12, y2: 92, class: "ch-guide" }), h("svg:text", { x: 70 + Tf * 4.6, y: 118, "text-anchor": "middle", style: { fontWeight: 650 } }, `${fix(Tf, 1)} °C`)),
    h("p", { class: "say" }, `q(${t("su", "water")}) = ${fmt(W.m)} × ${fix(4.184, 3)} × (${fix(Tf, 1)} − 22) = `, h("b", {}, `+${fmt(q)} J`)), h("p", { class: "say" }, `q(${t("metal", "metal")}) = ${fmt(M.m)} × ${fix(c, 3)} × (${fix(Tf, 1)} − ${fmt(M.T)}) = `, h("b", {}, `−${fmt(q)} J`)),
    stats([[t("Suyun ısınması", "Warming of the water"), `${fix(Tf - W.T, 1)} °C`], [t("Metalin soğuması", "Cooling of the metal"), `${fix(M.T - Tf, 1)} °C`], ["q + q", "0", t("ısı kaybolmaz", "no heat is lost"), true]]));
  };
  const metal = select({ label: t("Metal", "Metal"), options: Object.entries(METALS).map(([k, [, tr, en]]) => [k, `${t(tr, en)} (${k})`]), value: "Pb", onChange: paint }), mm = slider({ label: t("Metalin kütlesi", "Mass of metal"), min: 10, max: 300, step: 5, value: 150, format: (v) => `${v} g`, onInput: paint }), Tm = slider({ label: t("Metalin ilk sıcaklığı", "Initial temperature"), min: 40, max: 100, step: 1, value: 100, format: (v) => `${v} °C`, onInput: paint }), mw = slider({ label: t("Suyun kütlesi", "Mass of water"), min: 10, max: 300, step: 5, value: 50, format: (v) => `${v} g`, onInput: paint });
  tool(host, { title: t("Kızgın metal, soğuk su", "Hot metal, cool water"), sub: t("Eşit kütle seçin: son sıcaklık neden ortada değil?", "Choose equal masses: why is the final temperature not in the middle?"), controls: [metal.el, mm.el, Tm.el, mw.el], body: [out] });
  paint();
}

export const HESS = [
  { target: ["C + H2O -> CO + H2", 131.3], steps: [["C + O2 -> CO2", -393.5], ["CO + 0.5O2 -> CO2", -283.0], ["H2 + 0.5O2 -> H2O", -241.8]], answer: [1, -1, -1] },
  { target: ["C2H4 + H2 -> C2H6", -137.0], steps: [["C2H4 + 3O2 -> 2CO2 + 2H2O", -1410.9], ["C2H6 + 3.5O2 -> 2CO2 + 3H2O", -1559.7], ["H2 + 0.5O2 -> H2O", -285.8]], answer: [1, -1, 1] },
  { target: ["2C + 2H2O -> CH4 + CO2", 15.3], steps: [["C + H2O -> CO + H2", 131.3], ["CO + H2O -> CO2 + H2", -41.2], ["CH4 + H2O -> CO + 3H2", 206.1]], answer: [2, 1, -1] },
];
const side = (s) => s.split(" + ").map((x) => { const m = x.match(/^([\d.]*)(.+)$/); return [m[2], Number(m[1] || 1)]; });
const halves = (n) => (n === 0.5 ? "½" : n % 1 ? `${Math.floor(n)}½` : n === 1 ? "" : String(n));
/** What is left when equations [text, factor] are added: [formula, amount], reactants negative. */
export function hessNet(rows) {
  const sum = new Map();
  for (const [eq, n] of rows) eq.split(" -> ").forEach((part, i) => { for (const [f, c] of side(part)) sum.set(f, (sum.get(f) ?? 0) + (i ? c : -c) * n); });
  return [...sum].filter(([, v]) => Math.abs(v) > 1e-9);
}
/** Reverse and multiply the given equations until they add up to the target. */
export function hess(host) {
  const out = h("div", { class: "tool-body" });
  let k = [1, 1, 1];
  const write = (eq, n = 1) => { let [l, r] = eq.split(" -> ").map(side); if (n < 0) [l, r] = [r, l]; const part = (a) => a.map(([f, c], i) => [i ? " + " : "", halves(c * Math.abs(n)), chem(f)]); return [part(l), " → ", part(r)]; };
  const paint = () => {
    const { target, steps } = HESS[Number(pick.value)], total = hessNet(steps.map(([e], i) => [e, k[i]])), want = hessNet([[target[0], 1]]), dH = steps.reduce((s, [, H], i) => s + H * k[i], 0), left = total.filter(([, v]) => v < 0), right = total.filter(([, v]) => v > 0);
    const same = total.length === want.length && want.every(([f, v]) => Math.abs((total.find(([g]) => g === f)?.[1] ?? 0) - v) < 1e-9);
    const row = ([eq, H], i) => h("div", { class: "eqn" }, h("span", { class: "coef" }, h("button", { type: "button", "aria-label": t("Çarpanı azalt", "Lower the factor"), onclick: () => { k[i] = Math.max(-3, k[i] - 1); paint(); } }, "−"), h("b", { style: { minWidth: "2.2em" } }, `× ${String(k[i]).replace("-", "−")}`), h("button", { type: "button", "aria-label": t("Çarpanı artır", "Raise the factor"), onclick: () => { k[i] = Math.min(3, k[i] + 1); paint(); } }, "+")), h("span", { class: "small" }, k[i] ? write(eq, k[i]) : h("s", { class: "muted" }, write(eq)), "  "), h("b", { class: "small" }, `${H * k[i] > 0 ? "+" : ""}${fix(H * k[i], 1)} kJ`));
    show(out, h("p", { class: "say" }, t("Hedef: ", "Target: "), h("b", {}, write(target[0]))), steps.map(row), h("p", { class: "say", style: { borderTop: "2px solid var(--axis)", paddingTop: "10px" } }, t("Toplam: ", "Sum: "), total.length ? [left.map(([f, v], i) => [i ? " + " : "", halves(-v), chem(f)]), " → ", right.map(([f, v], i) => [i ? " + " : "", halves(v), chem(f)])] : t("her şey sadeleşti", "everything cancelled"), " · ", h("b", {}, `ΔH = ${dH > 0 ? "+" : ""}${fix(dH, 1)} kJ`)),
      h("p", { class: `say${same ? " ok" : ""}` }, same ? t("✓ Hedef tepkime. Aynı işlemleri ΔH'lara da uyguladınız.", "✓ This is the target. You did the same operations on the ΔH values.") : t("Eksi çarpan denklemi ters çevirir ve ΔH'ın işaretini değiştirir. Hedefte olmayan maddeler sadeleşmeli.", "A negative factor reverses the equation and flips the sign of ΔH. Substances that are not in the target must cancel.")));
  };
  const pick = select({ label: t("Soru", "Problem"), options: HESS.map((x, i) => [String(i), x.target[0].replace("->", "→").replace(/(?<=[A-Z)])\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d])]), value: "0", onChange: () => { k = [1, 1, 1]; paint(); } });
  tool(host, { title: t("Hess bulmacası", "Hess puzzle"), sub: t("Verilen denklemleri çevirip çarparak hedefe ulaşın.", "Reverse and multiply the given equations to reach the target."), controls: [pick.el, button(t("Çözümü göster", "Show the answer"), () => { k = [...HESS[Number(pick.value)].answer]; paint(); }, "small")], body: [out] });
  paint();
}
/** ΔG = ΔH − TΔS as a line: where does it cross zero? */
export function gibbs(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const H = dH.value, S = dS.value, T = temp.value, G = gibbsOf(H, S, T), cross = S ? (H * 1000) / S : NaN, has = cross > 0 && cross < 1500;
    const kind = H < 0 && S >= 0 ? t("Her sıcaklıkta istemli.", "Spontaneous at every temperature.") : H >= 0 && S <= 0 ? t("Hiçbir sıcaklıkta istemli değil.", "Not spontaneous at any temperature.") : H < 0 ? t(`Düşük sıcaklıkta istemli: T < ${fmt(cross)} K.`, `Spontaneous at low temperature: T < ${fmt(cross)} K.`) : t(`Yüksek sıcaklıkta istemli: T > ${fmt(cross)} K.`, `Spontaneous at high temperature: T > ${fmt(cross)} K.`);
    const below = G < 0, r = H < 0 && S >= 0 ? [{ x0: 0, x1: 1500, label: "ΔG < 0" }] : H >= 0 && S <= 0 ? [] : H < 0 ? [{ x0: 0, x1: cross, label: "ΔG < 0" }] : [{ x0: cross, x1: 1500, label: "ΔG < 0" }];
    show(out, chart({ x: { label: "T (K)", min: 0, max: 1500 }, y: { label: t("Enerji (kJ/mol)", "Energy (kJ/mol)"), min: -350, max: 350 }, series: [{ name: "ΔG = ΔH − TΔS", color: "var(--accent)", points: [[0, H], [1500, gibbsOf(H, S, 1500)]] }, { name: "ΔH", color: "var(--s2)", dash: true, points: [[0, H], [1500, H]] }], marks: [{ x: T, y: G, label: `${fix(G, 0)} kJ` }, has && { x: cross, y: 0, color: "var(--s8)", label: `${fmt(cross)} K` }].filter(Boolean), regions: r }),
      h("p", { class: `say ${below ? "ok" : ""}` }, `${kind} ${t(`${fmt(T)} K'de ΔG = ${fix(G, 1)} kJ/mol.`, `At ${fmt(T)} K, ΔG = ${fix(G, 1)} kJ/mol.`)}`));
  };
  const s = (label, min, max, value, unit, step = 1) => slider({ label, min, max, step, value, format: (v) => `${fix(v, 0)} ${unit}`, onInput: paint }), dH = s("ΔH", -200, 200, 90, "kJ/mol"), dS = s("ΔS", -300, 300, 200, "J/(mol·K)"), temp = s("T", 10, 1500, 298, "K");
  tool(host, { title: t("Sıcaklık işareti nasıl değiştirir?", "How temperature changes the sign"), sub: t("ΔH ve ΔS'nin dört işaret bileşimini deneyin.", "Try the four sign combinations of ΔH and ΔS."), controls: [dH.el, dS.el, temp.el], body: [out] });
  paint();
}
