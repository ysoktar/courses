// Tools for reactions: balancing, limiting reagent, dilution, precipitation.
import { h, t, fmt, fix, tool, select, slider, field, button, stats, chem, plain, show } from "../lib/ui.js";
import { parseEquation, parseFormula, balance, limiting as limitingOf, molarMass } from "../lib/chem.js";

const EQUATIONS = ["C3H8 + O2 -> CO2 + H2O", "Fe2O3 + CO -> Fe + CO2", "N2 + H2 -> NH3", "Al + HCl -> AlCl3 + H2", "NH3 + O2 -> NO + H2O", "C2H6 + O2 -> CO2 + H2O", "Ca3(PO4)2 + H2SO4 -> CaSO4 + H3PO4"];
/** Set the coefficients by hand; the atom table shows what is still unequal. */
export function balancer(host) {
  const line = h("div", { class: "eqn" }), table = h("div", {}), message = h("p", { class: "say", "aria-live": "polite" });
  let eq, coef;
  const load = (text) => {
    try { eq = parseEquation(text); const answer = balance(eq); if (!answer) throw new Error(text); eq.answer = answer; } catch {
      show(message, t("Bu denklem denkleştirilemiyor. Şöyle yazın: Fe + O2 -> Fe2O3", "This equation cannot be balanced. Write it like: Fe + O2 -> Fe2O3")); message.className = "say no"; return;
    }
    coef = eq.answer.map(() => 1);
    paint();
  };
  const paint = () => {
    const all = [...eq.left, ...eq.right], L = eq.left.length;
    const term = (f, i) => [i > 0 && h("span", { class: "op" }, i === L ? "→" : "+"), h("span", { class: "coef" },
      h("button", { type: "button", "aria-label": t(`${f} katsayısını azalt`, `Lower the coefficient of ${f}`), onclick: () => { coef[i] = Math.max(1, coef[i] - 1); paint(); } }, "−"), h("b", {}, String(coef[i])),
      h("button", { type: "button", "aria-label": t(`${f} katsayısını artır`, `Raise the coefficient of ${f}`), onclick: () => { coef[i] = Math.min(30, coef[i] + 1); paint(); } }, "+"), chem(f))];
    show(line, all.map(term));
    const sp = all.map(parseFormula), keys = [...new Set(sp.flatMap((s) => [...s.atoms.keys()]))], count = (k, from, to) => sp.slice(from, to).reduce((s, x, i) => s + coef[from + i] * (x.atoms.get(k) ?? 0), 0);
    const rows = keys.map((k) => [k, count(k, 0, L), count(k, L, all.length)]), equal = rows.every(([, a, b]) => a === b), least = coef.every((c, i) => c === eq.answer[i]);
    show(table, h("div", { class: "table-scroll" }, h("table", { class: "data" }, h("thead", {}, h("tr", {}, [t("Atom", "Atom"), t("Solda", "Left"), t("Sağda", "Right"), ""].map((x) => h("th", {}, x)))), h("tbody", {}, rows.map(([k, a, b]) => h("tr", {}, h("td", {}, k), h("td", {}, String(a)), h("td", {}, String(b)), h("td", {}, a === b ? "✓" : a < b ? t(`solda ${b - a} eksik`, `${b - a} short on the left`) : t(`sağda ${a - b} eksik`, `${a - b} short on the right`))))))));
    message.className = `say${equal ? " ok" : ""}`;
    message.textContent = equal ? (least ? t("✓ Denk. Atomlar korundu.", "✓ Balanced. Atoms are conserved.") : t("Denk, ama katsayılar daha küçük tam sayılara indirilebilir.", "Balanced, but the coefficients can be divided down.")) : t("Önce en az formülde geçen elementi eşitleyin; tek başına duran elementi (O₂ gibi) en sona bırakın.", "Start with the element that appears in the fewest formulas; leave a free element (like O₂) for last.");
  };
  const pick = select({ label: t("Denklem", "Equation"), options: EQUATIONS.map((e) => [e, plain(e).replace("->", "→")]), value: EQUATIONS[0], onChange: load }), own = field({ label: t("ya da kendinizinki", "or your own"), value: "", width: 17, onInput: (v) => { if (/(->|→|=)\s*\S/.test(v)) load(v); } });
  tool(host, { title: t("Denklem denkleştirme", "Balancing an equation"), sub: t("Yalnızca katsayıları değiştirin; formüllerin alt sayılarına dokunulmaz.", "Change only the coefficients; the subscripts are never touched."), controls: [pick.el, own.el, button(t("Çözümü göster", "Show the answer"), () => { coef = [...eq.answer]; paint(); }, "small")], body: [line, table, message] });
  load(EQUATIONS[0]);
}

const RX = [
  { r: [["N2", 1], ["H2", 3]], p: ["NH3", 2] }, { r: [["Mg", 3], ["N2", 1]], p: ["Mg3N2", 1] }, { r: [["CH4", 1], ["O2", 2]], p: ["CO2", 1] }, { r: [["Fe2O3", 1], ["CO", 3]], p: ["Fe", 2] }, { r: [["NH3", 2], ["CO2", 1]], p: ["CO(NH2)2", 1] },
];
const bar = (label, value, max, color, text) => h("div", { class: "bar" }, h("span", {}, label), h("div", { class: "bar-track" }, h("div", { class: "bar-fill", style: { width: `${Math.max(0, Math.min(100, (100 * value) / max))}%`, "--c": color } }), h("span", { class: "bar-text" }, text)));
/** Two reactants, one runs out: before and after. */
export function limiting(host) {
  const out = h("div", { class: "tool-body" });
  const name = ({ r, p }) => `${r.map(([f, c]) => (c > 1 ? c : "") + plain(f)).join(" + ")} → ${(p[1] > 1 ? p[1] : "") + plain(p[0])}`;
  let sliders = [];
  const box = h("div", { class: "fig-controls", style: { borderBottom: "0", padding: "0", margin: "0" } });
  const paint = () => {
    const { r, p } = RX[Number(pick.value)], mass = sliders.map((s) => s.value), n = r.map(([f], i) => mass[i] / molarMass(f)), res = limitingOf(r.map(([, c], i) => ({ coef: c, moles: n[i] }))), product = res.extent * p[1], max = Math.max(...n, product, 1e-9);
    const tie = Math.abs(n[0] / r[0][1] - n[1] / r[1][1]) < 1e-3 * res.extent, lim = r[res.index][0], other = 1 - res.index;
    show(out, h("div", { class: "tool-row" }, h("div", { class: "bars" }, h("b", {}, t("Başta (mol)", "Before (mol)")), r.map(([f], i) => bar(chem(f), n[i], max, `var(--s${i + 1})`, fmt(n[i], 3)))),
      h("div", { class: "bars" }, h("b", {}, t("Sonda (mol)", "After (mol)")), r.map(([f], i) => bar(chem(f), res.left[i], max, `var(--s${i + 1})`, res.left[i] < 1e-9 * max ? "0" : fmt(res.left[i], 3))), bar(chem(p[0]), product, max, "var(--s3)", fmt(product, 3)))),
    h("p", { class: "say" }, t("Mol / katsayı: ", "Moles / coefficient: "), r.map(([f, c], i) => [i ? " · " : "", chem(f), ` ${fmt(n[i], 3)} / ${c} = `, h("b", {}, fmt(n[i] / c, 3))])),
    h("p", { class: "say" }, tie ? t("İki değer eşit: tepkenler tam birbirine yetiyor, artan yok.", "The two values are equal: the reactants match exactly and nothing is left.") : [t("Küçük olan sınırlar: ", "The smaller one limits: "), h("b", {}, chem(lim)), t(" biter, ", " runs out, "), chem(r[other][0]), t(` ${fmt(res.left[other] * molarMass(r[other][0]), 3)} g artar.`, ` ${fmt(res.left[other] * molarMass(r[other][0]), 3)} g is left.`)]),
    stats([[t("Kuramsal verim", "Theoretical yield"), `${fmt(product * molarMass(p[0]), 4)} g`, plain(p[0]), true]]));
  };
  const load = () => {
    const { r } = RX[Number(pick.value)];
    sliders = r.map(([f, c], i) => slider({ label: `${plain(f)} (g)`, min: 0.5, max: Math.ceil((c * molarMass(f) * 4) / 10) * 10, step: 0.5, value: Math.round(c * molarMass(f) * (i ? 1 : 1.6)), format: (v) => `${fix(v, 1)} g`, onInput: paint }));
    box.replaceChildren(...sliders.map((s) => s.el));
    paint();
  };
  const pick = select({ label: t("Tepkime", "Reaction"), options: RX.map((x, i) => [String(i), name(x)]), value: "0", onChange: load });
  tool(host, { title: t("Hangi tepken önce biter?", "Which reactant runs out first?"), sub: t("Gramları değiştirin. Kütlesi az olan her zaman sınırlayıcı değildir.", "Change the grams. The one with less mass is not always the limiting one."), controls: [pick.el, box], body: [out] });
  load();
}

/** M1V1 = M2V2 with two flasks. */
export function dilution(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const M1 = m1.value, V1 = v1.value, V2 = Math.max(v2.value, V1), M2 = (M1 * V1) / V2, n = (M1 * V1) / 1000;
    const flask = (x, V, M, label) => { const fill = 150 * (V / 1000); return [h("svg:rect", { x, y: 20, width: 90, height: 150, rx: 8, class: "fl" }), h("svg:rect", { x: x + 1, y: 170 - fill, width: 88, height: fill, fill: "var(--s1)", "fill-opacity": Math.min(0.95, 0.06 + 0.3 * M) }), h("svg:text", { x: x + 45, y: 192, "text-anchor": "middle" }, label)]; };
    show(out, h("div", { class: "tool-row" }, h("svg:svg", { viewBox: "0 0 320 200", class: "tool-svg", role: "img", "aria-label": t("Seyreltmeden önce ve sonra", "Before and after dilution") }, flask(30, V1, M1, `${fmt(V1)} mL`), h("svg:path", { d: "M140 95h34m-9-7l10 7-10 7", class: "ln" }), flask(200, V2, M2, `${fmt(V2)} mL`)),
      h("div", {}, h("p", { class: "bigline" }, `M₂ = ${fmt(M1)} × ${fmt(V1)} / ${fmt(V2)} = `, h("b", {}, `${fmt(M2)} M`)), stats([[t("Çözünen (iki kapta da)", "Solute (in both)"), `${fmt(n)} mol`, null, true], [t("Eklenen su", "Water added"), `${fmt(V2 - V1)} mL`]]))));
  };
  const m1 = slider({ label: t("Derişik çözelti", "Stock solution"), min: 0.1, max: 3, step: 0.1, value: 2, format: (v) => `${fix(v, 1)} M`, onInput: paint }), v1 = slider({ label: t("Alınan hacim", "Volume taken"), min: 10, max: 500, step: 10, value: 100, format: (v) => `${v} mL`, onInput: paint }), v2 = slider({ label: t("Son hacim", "Final volume"), min: 50, max: 1000, step: 10, value: 500, format: (v) => `${v} mL`, onInput: paint });
  tool(host, { title: t("Seyreltme: mol sayısı değişmez", "Dilution: the moles stay the same"), controls: [m1.el, v1.el, v2.el], body: [out] });
  paint();
}

const CATIONS = { "Na^+": 1, "K^+": 1, "NH4^+": 1, "Ag^+": 1, "Pb^2+": 2, "Ba^2+": 2, "Ca^2+": 2, "Mg^2+": 2, "Cu^2+": 2, "Fe^3+": 3, "Al^3+": 3 };
const ANIONS = { "NO3^-": 1, "CH3COO^-": 1, "Cl^-": 1, "I^-": 1, "SO4^2-": 2, "OH^-": 1, "CO3^2-": 2, "PO4^3-": 3, "S^2-": 2 };
/** The course's solubility rules: [soluble?, reason] */
export function solubility(cation, anion) {
  if (["Na^+", "K^+", "NH4^+"].includes(cation)) return [true, t("1A metallerinin ve NH₄⁺'nın bütün tuzları çözünür.", "All salts of group 1A metals and NH₄⁺ dissolve.")];
  if (["NO3^-", "CH3COO^-"].includes(anion)) return [true, t("Nitratlar ve asetatlar çözünür.", "Nitrates and acetates dissolve.")];
  if (["Cl^-", "I^-"].includes(anion)) return ["Ag^+", "Pb^2+"].includes(cation) ? [false, t("Ag⁺, Pb²⁺ ve Hg₂²⁺ halojenürleri çözünmez.", "Halides of Ag⁺, Pb²⁺ and Hg₂²⁺ do not dissolve.")] : [true, t("Klorür, bromür ve iyodürler çözünür; Ag⁺, Pb²⁺, Hg₂²⁺ dışında.", "Chlorides, bromides and iodides dissolve, except with Ag⁺, Pb²⁺, Hg₂²⁺.")];
  if (anion === "SO4^2-") return ["Pb^2+", "Ba^2+", "Ca^2+", "Ag^+"].includes(cation) ? [false, t("Sülfatlar çözünür; Ba²⁺, Sr²⁺, Pb²⁺ (ve az çözünen Ca²⁺, Ag⁺) dışında.", "Sulfates dissolve, except with Ba²⁺, Sr²⁺, Pb²⁺ (and the slightly soluble Ca²⁺, Ag⁺).")] : [true, t("Sülfatların çoğu çözünür.", "Most sulfates dissolve.")];
  if (["Ba^2+", "Ca^2+"].includes(cation) && ["OH^-", "S^2-"].includes(anion)) return cation === "Ba^2+" || anion === "S^2-" ? [true, t("2A hidroksit ve sülfürlerinin ağır olanları çözünür.", "The heavier group 2A hydroxides and sulfides dissolve.")] : [false, t("Ca(OH)₂ az çözünür.", "Ca(OH)₂ is only slightly soluble.")];
  return [false, t("Hidroksit, karbonat, fosfat ve sülfürler çözünmez; 1A ve NH₄⁺ dışında.", "Hydroxides, carbonates, phosphates and sulfides do not dissolve, except with 1A and NH₄⁺.")];
}
export function precipitate(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), g = (a, b) => (b ? g(b, a % b) : a), names = (o) => Object.keys(o).map((k) => [k, chem(k).textContent.replace(/(\d)?([+−])$/, (_, d, s) => `${d ? "²³"[d - 2] : ""}${s === "+" ? "⁺" : "⁻"}`)]);
  const paint = () => {
    const c = cat.value, a = an.value, zc = CATIONS[c], za = ANIONS[a], k = g(zc, za), nc = za / k, na = zc / k, part = (ion, n) => { const f = ion.split("^")[0], poly = /\d|[A-Z].*[A-Z]/.test(f); return n > 1 ? (poly ? `(${f})${n}` : f + n) : f; }, salt = part(c, nc) + part(a, na), [ok, why] = solubility(c, a);
    if (c === "Ag^+" && a === "OH^-") { show(out, h("p", { class: "say no" }, t("Çökelir: AgOH kararsızdır, hemen kahverengi Ag₂O'ya döner.", "It precipitates: AgOH is unstable and turns at once into brown Ag₂O."))); return; }
    if (a === "S^2-" && (c === "Al^3+" || c === "Fe^3+" || c === "Mg^2+")) { show(out, h("p", { class: "say no" }, t("Bu sülfür suda bozunur ya da indirgenir; kural burada basit bir çökelek vermez.", "This sulfide reacts with water or is reduced; the rule gives no simple precipitate here."))); return; }
    if (a === "CO3^2-" && (c === "Al^3+" || c === "Fe^3+")) { show(out, h("p", { class: "say no" }, t("Bir çökelek oluşur ama karbonat değil: suda hidroksite dönüşür.", "A precipitate forms, but not the carbonate: in water it turns into the hydroxide."))); return; }
    show(out, h("div", { class: "tool-row" }, h("svg:svg", { viewBox: "0 0 260 190", class: "tool-svg", role: "img", "aria-label": ok ? t("Berrak çözelti", "Clear solution") : t("Dipte çökelek", "Precipitate at the bottom") }, h("svg:rect", { x: 61, y: 60, width: 138, height: 110, class: "fl water" }), h("svg:path", { d: "M60 20v140q0 12 12 12h116q12 0 12-12V20", class: "ln" }),
      ok ? Array.from({ length: 12 }, (_, i) => h("svg:circle", { cx: 78 + ((i * 47) % 108), cy: 74 + ((i * 31) % 86), r: i % 2 ? 7 : 9, fill: i % 2 ? "var(--anion)" : "var(--cation)" })) : Array.from({ length: 36 }, (_, i) => h("svg:rect", { x: 72 + (i % 12) * 9.7, y: 159 - Math.floor(i / 12) * 9.7, width: 9, height: 9, fill: (i + Math.floor(i / 12)) % 2 ? "var(--anion)" : "var(--cation)" }))),
    h("div", { class: "tool-body" }, h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? t("Çökelme yok: iyonlar çözeltide ayrı ayrı kalır.", "No precipitate: the ions stay apart in solution.") : t("Çökelek oluşur.", "A precipitate forms.")), h("p", { class: "say" }, why),
      !ok && h("p", { class: "bigline" }, nc > 1 ? nc : "", chem(c), " + ", na > 1 ? na : "", chem(a), " → ", h("b", {}, chem(salt)), t("(k)", "(s)")))));
  };
  const cat = select({ label: t("Katyon", "Cation"), options: names(CATIONS), value: "Pb^2+", onChange: paint }), an = select({ label: t("Anyon", "Anion"), options: names(ANIONS), value: "I^-", onChange: paint });
  tool(host, { title: t("Çöker mi?", "Will it precipitate?"), sub: t("İki iyon seçin. Önce kendiniz tahmin edin.", "Pick two ions. Make your own guess first."), controls: [cat.el, an.el], body: [out] });
  paint();
}
