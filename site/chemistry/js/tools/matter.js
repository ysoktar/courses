// Tools of the first lessons: significant figures, unit conversion, isotopes, molar mass, empirical formulas.
import { h, t, fmt, fix, tool, field, choice, select, slider, stats, chem, show, parseNum, sup } from "../lib/ui.js";
import { sigfigs, roundSig, parseFormula, molarMass, percentages, empirical, combustion, CONST } from "../lib/chem.js";
import { elementOf } from "../lib/elements.js";

/** Which digits of a number count, and why. */
export function sigfig(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const why = (s, r) => {
    const m = s.trim().replace(",", "."), notes = [];
    if (/^-?0*\.?0*[1-9]/.test(m) && /^-?0/.test(m)) notes.push(t("Baştaki sıfırlar yalnızca virgülün yerini gösterir, sayılmaz.", "Leading zeros only place the decimal point; they do not count."));
    if (/[1-9]\.?0+\.?0*[1-9]/.test(m)) notes.push(t("Aradaki sıfırlar her zaman sayılır.", "Zeros between other digits always count."));
    if (/\.\d*0$/.test(m.replace(/[ex×*].*$/i, "")) && r.count) notes.push(t("Virgüllü sayının sonundaki sıfır ölçülmüştür, sayılır.", "A final zero after the decimal point was measured; it counts."));
    if (r.ambiguous) notes.push(t("Virgülsüz sayının sonundaki sıfırlar belirsizdir; burada sayılmadı. Kuşkuyu gidermek için bilimsel gösterim kullanın.", "Final zeros of a number without a decimal point are ambiguous; they are not counted here. Use scientific notation to be clear."));
    if (!notes.length) notes.push(t("Sıfır olmayan her rakam sayılır.", "Every non-zero digit counts."));
    return notes;
  };
  const paint = () => {
    const r = sigfigs(input.value), n = Number(keep.value), v = parseNum(input.value);
    if (!r || !r.count) { show(out, h("p", { class: "say" }, t("Bir sayı yazın: 0,00340 · 1500 · 6,02e23", "Type a number: 0.00340 · 1500 · 6.02e23"))); return; }
    show(out, h("div", { class: "digits" }, r.marks.map(([c, on]) => h("span", { class: on == null ? null : on ? "yes" : "no" }, c === "." && document.documentElement.lang === "tr" ? "," : c))),
      stats([[t("Anlamlı rakam sayısı", "Significant figures"), String(r.count), null, true], [t(`${n} anlamlı rakama yuvarlanmış`, `Rounded to ${n}`), fmt(roundSig(v, n), n)]]), h("ul", { class: "steps-out" }, why(input.value, r).map((x) => h("li", {}, x))));
  };
  const input = field({ label: t("Sayı", "Number"), value: t("0,00340", "0.00340"), onInput: paint }), keep = select({ label: t("Şuna yuvarla", "Round to"), options: [1, 2, 3, 4].map((n) => [String(n), String(n)]), value: "2", onChange: paint });
  tool(host, { title: t("Hangi rakamlar sayılır?", "Which digits count?"), sub: t("Bir sayı yazın; boyalı rakamlar anlamlıdır.", "Type a number; the shaded digits are significant."), controls: [input.el, keep.el], body: [out] });
  paint();
}

const UNITS = {
  length: { tr: "Uzunluk", en: "Length", units: { km: 1e3, m: 1, cm: 1e-2, mm: 1e-3, "µm": 1e-6, nm: 1e-9, "Å": 1e-10, pm: 1e-12 } },
  mass: { tr: "Kütle", en: "Mass", units: { kg: 1, g: 1e-3, mg: 1e-6, "µg": 1e-9, u: 1.6605e-27 } },
  volume: { tr: "Hacim", en: "Volume", units: { "m³": 1, L: 1e-3, "dm³": 1e-3, mL: 1e-6, "cm³": 1e-6 } },
  pressure: { tr: "Basınç", en: "Pressure", units: { atm: 101325, bar: 1e5, kPa: 1e3, Pa: 1, mmHg: 101325 / 760, Torr: 101325 / 760 } },
  energy: { tr: "Enerji", en: "Energy", units: { kJ: 1e3, J: 1, kcal: 4184, cal: 4.184, eV: 1.602e-19, "L·atm": 101.325 } },
};
/** Unit conversion written as a chain of factors. */
export function convert(host) {
  const out = h("div", { class: "tool-body" }), units = h("div", { class: "btn-row" });
  let from, to;
  const paint = () => {
    const u = UNITS[kind.value].units, v = value.value, a = u[from.value], b = u[to.value], f = a / b;
    if (Number.isNaN(v)) { show(out, h("p", { class: "say no" }, t("Bir sayı yazın.", "Type a number."))); return; }
    show(out, h("p", { class: "bigline" }, `${fmt(v, 4)} ${from.value} × `, h("b", {}, f >= 1 ? `(${fmt(f, 4)} ${to.value} / 1 ${from.value})` : `(1 ${to.value} / ${fmt(1 / f, 4)} ${from.value})`), " = ", h("b", {}, `${fmt(v * f, 4)} ${to.value}`)),
      h("p", { class: "small muted" }, t("Parantezin içi 1'e eşittir: pay ve payda aynı büyüklüğün iki yazılışıdır. Eski birim paydada kaldığı için sadeleşir.", "The bracket equals 1: top and bottom are the same quantity written two ways. The old unit is on the other side, so it cancels.")));
  };
  const setKind = () => { const names = Object.keys(UNITS[kind.value].units).map((x) => [x, x]); from = select({ label: t("Bundan", "From"), options: names, value: names[0][0], onChange: paint }); to = select({ label: t("Buna", "To"), options: names, value: names[2][0], onChange: paint }); units.replaceChildren(from.el, to.el); paint(); };
  const kind = select({ label: t("Büyüklük", "Quantity"), options: Object.entries(UNITS).map(([k, x]) => [k, t(x.tr, x.en)]), value: "length", onChange: setKind }), value = field({ label: t("Değer", "Value"), value: 2.5, number: true, onInput: paint });
  tool(host, { title: t("Birim çevirici", "Unit converter"), sub: t("Sonucu değil, çevirme çarpanını okuyun.", "Read the conversion factor, not only the result."), controls: [kind.el, value.el, units], body: [out] });
  setKind();
}

const ISOTOPES = { Cl: [[35, 34.9689], [37, 36.9659]], Cu: [[63, 62.9296], [65, 64.9278]], B: [[10, 10.0129], [11, 11.0093]], Br: [[79, 78.9183], [81, 80.9163]] };
/** Average atomic mass as a balance point between two isotopes. */
export function isotope(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const s = el.value, [[a, ma], [b, mb]] = ISOTOPES[s], p = share.value / 100, avg = p * ma + (1 - p) * mb, real = elementOf(s).mass, W = 600, X = (m) => 60 + ((m - ma) / (mb - ma)) * (W - 120), ok = Math.abs(avg - real) < 0.02;
    const ball = (m, q, label, cls) => [h("svg:circle", { cx: X(m), cy: 62, r: 8 + 26 * Math.sqrt(q), class: cls }), h("svg:text", { x: X(m), y: 118, "text-anchor": "middle" }, label)];
    show(out, h("svg:svg", { class: "tool-svg", viewBox: `0 0 ${W} 178`, role: "img", "aria-label": t("İki izotop ve ağırlıklı ortalamaları", "Two isotopes and their weighted average") },
      h("svg:line", { x1: 30, x2: W - 30, y1: 100, y2: 100, class: "ln" }), ball(ma, p, `${sup(a)}${s} · ${fix(100 * p, 1)} %`, "b1"), ball(mb, 1 - p, `${sup(b)}${s} · ${fix(100 - 100 * p, 1)} %`, "b2"),
      h("svg:path", { d: `M${X(avg)} 102l-11 20h22z`, class: "fl acc" }), h("svg:text", { x: Math.max(110, Math.min(W - 110, X(avg))), y: 146, "text-anchor": "middle" }, `${t("ortalama", "average")} ${fix(avg, 3)} u`)),
    h("p", { class: "say" }, `${fix(p, 3)} × ${fix(ma, 4)} + ${fix(1 - p, 3)} × ${fix(mb, 4)} = `, h("b", {}, `${fix(avg, 3)} u`)),
    h("p", { class: `say${ok ? " ok" : ""}` }, ok ? t(`✓ Tablodaki değere (${fix(real, 3)} u) ulaştınız. Doğadaki bolluk budur.`, `✓ You reached the table value (${fix(real, 3)} u). This is the natural abundance.`) : t(`Hedef: periyodik tablodaki ${fix(real, 3)} u. Bolluğu değiştirerek bulun.`, `Goal: ${fix(real, 3)} u, the value in the periodic table. Find it by changing the abundance.`)));
  };
  const el = choice({ label: t("Element", "Element"), options: Object.keys(ISOTOPES).map((k) => [k, k]), value: "Cl", onChange: paint });
  const share = slider({ label: t("Hafif izotopun bolluğu", "Abundance of the light isotope"), min: 0, max: 100, step: 0.1, value: 50, format: (v) => `${fix(v, 1)} %`, onInput: paint });
  tool(host, { title: t("Ortalama atom kütlesi bir denge noktasıdır", "Average atomic mass is a balance point"), sub: t("Bolluğu değiştirin; ortalama, bol olan izotopa doğru kayar.", "Change the abundance; the average moves toward the more common isotope."), controls: [el.el, share.el], body: [out] });
  paint();
}

/** Molar mass of any formula, its composition, and grams ↔ moles ↔ particles. */
export function molarmass(host) {
  const table = h("div", {}), amounts = h("div", { class: "tool-body" });
  let M = 0;
  const paint = () => {
    try {
      const f = parseFormula(input.value);
      M = molarMass(f.atoms);
      input.input.removeAttribute("aria-invalid");
      const pct = new Map(percentages(input.value));
      show(table, h("p", { class: "bigline" }, chem(input.value.trim()), " = ", h("b", {}, `${fix(M, 2)} g/mol`)),
        h("div", { class: "table-scroll" }, h("table", { class: "data" }, h("thead", {}, h("tr", {}, [t("Element", "Element"), t("Atom", "Atoms"), t("Atom kütlesi", "Atomic mass"), t("Toplam", "Total"), t("Kütlece %", "Mass %")].map((x) => h("th", {}, x)))),
          h("tbody", {}, [...f.atoms].map(([k, n]) => h("tr", {}, [`${k} (${t(elementOf(k).tr, elementOf(k).en)})`, String(n), fix(elementOf(k).mass, 3), fix(n * elementOf(k).mass, 2), fix(pct.get(k), 1)].map((c) => h("td", {}, c))))))));
      paintAmount();
    } catch (e) {
      input.input.setAttribute("aria-invalid", "true");
      show(table, h("p", { class: "say no" }, t(`Formül anlaşılmadı: “${e.message}”. Büyük harflere dikkat: CO karbonmonoksit, Co kobalt.`, `The formula was not understood: “${e.message}”. Mind the capitals: CO is carbon monoxide, Co is cobalt.`)));
      show(amounts);
    }
  };
  const paintAmount = () => {
    const v = amount.value;
    if (Number.isNaN(v) || !M) { show(amounts); return; }
    const n = unit.value === "g" ? v / M : unit.value === "mol" ? v : v / CONST.NA;
    show(amounts, stats([[t("Kütle", "Mass"), `${fmt(n * M, 4)} g`, null, unit.value === "g"], [t("Mol sayısı", "Moles"), `${fmt(n, 4)} mol`, null, unit.value === "mol"], [t("Tanecik sayısı", "Particles"), fmt(n * CONST.NA, 4), null, unit.value === "N"]]));
  };
  const input = field({ label: t("Formül", "Formula"), value: "Ca(NO3)2", width: 12, onInput: paint }), amount = field({ label: t("Miktar", "Amount"), value: 25, number: true, width: 7, onInput: paintAmount });
  const unit = choice({ label: t("Birimi", "Unit"), options: [["g", "g"], ["mol", "mol"], ["N", t("tanecik", "particles")]], value: "g", onChange: paintAmount });
  tool(host, { title: t("Mol kütlesi ve yüzde bileşim", "Molar mass and percent composition"), sub: t("Parantez ve kristal suyu da yazılabilir: Al2(SO4)3 · CuSO4*5H2O", "Brackets and water of crystallization work too: Al2(SO4)3 · CuSO4*5H2O"), controls: [input.el, amount.el, unit.el], body: [table, amounts] });
  paint();
}

/** From masses or percentages, or from combustion data, to the empirical and molecular formula. */
export function empiricalTool(host) {
  const out = h("div", { class: "tool-body" }), inputs = h("div", { class: "btn-row" });
  let fields = [];
  const step = (rows, extra = []) => {
    const e = empirical(rows);
    if (!e.formula) { show(out, h("p", { class: "say no" }, t("Bu sayılar küçük tam sayı oranı vermiyor. Girdileri denetleyin.", "These numbers do not give a small whole-number ratio. Check the input."))); return; }
    const text = e.formula.map(([k, n]) => k + (n > 1 ? n : "")).join(""), m = molarMass(text), given = molar.value, times = given > 0 ? given / m : NaN, whole = Math.round(times);
    show(out, h("ol", { class: "steps-out" }, extra.map((x) => h("li", {}, x)),
      h("li", {}, t("Mol sayıları: ", "Moles: "), rows.map(([k, n]) => `${k} ${fmt(n, 4)}`).join(" · ")),
      h("li", {}, t("En küçüğe bölün: ", "Divide by the smallest: "), e.ratios.map(([k, r]) => `${k} ${fix(r, 2)}`).join(" · ")),
      e.factor > 1 && h("li", {}, t(`Tam sayı yapmak için ${e.factor} ile çarpın.`, `Multiply by ${e.factor} to make them whole.`)),
      h("li", {}, t("Basit formül: ", "Empirical formula: "), h("b", {}, chem(text)), ` (${fix(m, 2)} g/mol)`),
      given > 0 && h("li", {}, `${fmt(given, 4)} / ${fix(m, 2)} = ${fix(times, 2)} → `, whole >= 1 && Math.abs(times - whole) < 0.08 * whole ? [t("Molekül formülü: ", "Molecular formula: "), h("b", {}, chem(e.formula.map(([k, n]) => k + (n * whole > 1 ? n * whole : "")).join("")))] : t("tam sayı değil; mol kütlesini denetleyin.", "not a whole number; check the molar mass."))));
  };
  const paint = () => {
    const v = fields.map((f) => f.value);
    if (mode.value === "burn") {
      const [m, a, b] = v;
      if (![m, a, b].every((x) => x > 0)) { show(out, h("p", { class: "say" }, t("Üç kütleyi de yazın.", "Enter all three masses."))); return; }
      const rows = combustion(m, a, b), C = rows[0][1] * 12.011, H = rows[1][1] * 1.008;
      if (C + H > m * 1.02) { show(out, h("p", { class: "say no" }, t("C ve H'nin kütlesi örnekten fazla çıktı: bu ölçüm olanaksız.", "C and H weigh more than the sample: this measurement is impossible."))); return; }
      step(rows, [t(`C: ${fmt(a, 4)} g CO₂ / 44,01 = ${fmt(rows[0][1], 4)} mol → ${fmt(C, 4)} g`, `C: ${fmt(a, 4)} g CO₂ / 44.01 = ${fmt(rows[0][1], 4)} mol → ${fmt(C, 4)} g`), t(`H: 2 × ${fmt(b, 4)} g H₂O / 18,02 = ${fmt(rows[1][1], 4)} mol → ${fmt(H, 4)} g`, `H: 2 × ${fmt(b, 4)} g H₂O / 18.02 = ${fmt(rows[1][1], 4)} mol → ${fmt(H, 4)} g`),
        rows[2] ? t(`O farktan: ${fmt(m, 4)} − ${fmt(C, 4)} − ${fmt(H, 4)} = ${fmt(m - C - H, 3)} g`, `O by difference: ${fmt(m, 4)} − ${fmt(C, 4)} − ${fmt(H, 4)} = ${fmt(m - C - H, 3)} g`) : t("Fark sıfır: bileşikte oksijen yok.", "The difference is zero: no oxygen in the compound.")]);
    } else {
      const rows = [];
      for (const f of fields[0].value.split(/[;\n]|,\s/)) { const m = f.trim().match(/^([A-Z][a-z]?)\s*[:=]?\s*([\d.,]+)\s*%?$/); if (m && elementOf(m[1])) rows.push([m[1], parseNum(m[2]) / elementOf(m[1]).mass]); }
      if (rows.length < 2) { show(out, h("p", { class: "say" }, t("Örneğin: C 40,0; H 6,71; O 53,3", "For example: C 40.0; H 6.71; O 53.3"))); return; }
      step(rows);
    }
  };
  const setMode = () => {
    fields = mode.value === "burn" ? [[t("Örnek (g)", "Sample (g)"), 0.1], ["CO₂ (g)", 0.191], ["H₂O (g)", 0.1172]].map(([label, value]) => field({ label, value, number: true, width: 6, onInput: paint })) : [field({ label: t("Yüzdeler ya da gramlar", "Percentages or grams"), value: t("C 49,5; H 5,19; N 28,8; O 16,5", "C 49.5; H 5.19; N 28.8; O 16.5"), width: 19, onInput: paint })];
    inputs.replaceChildren(...fields.map((f) => f.el));
    molar.value = mode.value === "burn" ? "" : t("194,2", "194.2");
    paint();
  };
  const mode = choice({ label: t("Veri", "Data"), options: [["pct", t("Yüzde bileşim", "Percent composition")], ["burn", t("Yakma analizi", "Combustion analysis")]], value: "pct", onChange: setMode });
  const molar = field({ label: t("Mol kütlesi (varsa)", "Molar mass (if known)"), number: true, width: 7, onInput: paint });
  tool(host, { title: t("Formül bulucu", "Formula finder"), sub: t("Kendi sorunuzun sayılarını girin, adımları karşılaştırın.", "Enter the numbers of your own problem and compare the steps."), controls: [mode.el, inputs, molar.el], body: [out] });
  setMode();
}
export { empiricalTool as empirical };
