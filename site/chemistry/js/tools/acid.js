// pH tools: any single acid, base or buffer; titration curves with indicators; solubility product.
import { h, t, fmt, fix, tool, slider, select, field, stats, chart, show } from "../lib/ui.js";
import { solvePH, titrationPH, CONST } from "../lib/chem.js";

const phColor = (pH) => { const stops = [[0, 0], [4, 30], [6, 55], [7, 120], [9, 190], [11, 235], [14, 280]], p = Math.max(0, Math.min(14, pH)), i = Math.max(1, stops.findIndex((s) => s[0] >= p)), [a, b] = [stops[i - 1], stops[i]]; return `hsl(${a[1] + ((p - a[0]) / (b[0] - a[0] || 1)) * (b[1] - a[1])} 70% 52%)`; };
const EVERYDAY = [[1.5, "mide", "stomach"], [2.4, "limon", "lemon"], [3.5, "portakal suyu", "orange juice"], [5, "kahve", "coffee"], [6.6, "süt", "milk"], [7.4, "kan", "blood"], [8.1, "deniz", "sea"], [10.5, "sabun", "soap"], [12.5, "çamaşır suyu", "bleach"]];
const WEAK = { HF: 6.6e-4, HNO2: 7.2e-4, HCOOH: 1.8e-4, C6H5COOH: 6.3e-5, CH3COOH: 1.8e-5, HOCl: 2.9e-8, HCN: 6.2e-10 }, BASES = { CH3NH2: 4.2e-4, NH3: 1.8e-5, C5H5N: 1.5e-9 };
/** pH of one solution, with the approximation next to the exact value. */
export function phsolver(host) {
  const out = h("div", { class: "tool-body" }), box = h("div", { class: "btn-row" });
  let f1, f2, K;
  const paint = () => {
    const kind = pick.value, c = f1.value, k = K?.value, c2 = f2?.value;
    if (!(c > 0) || (K && !(k > 0)) || (f2 && !(c2 > 0))) { show(out, h("p", { class: "say no" }, t("Bütün değerler artı olmalı.", "All values must be positive."))); return; }
    let pH, steps = [], pct = null;
    if (kind === "sa" || kind === "sb") {
      pH = solvePH(kind === "sa" ? -c : c);
      steps = kind === "sa" ? [`[H₃O⁺] = ${fmt(c)} M`, `pH = −log(${fmt(c)}) = ${fix(-Math.log10(c), 2)}`] : [`[OH⁻] = ${fmt(c)} M`, `pOH = ${fix(-Math.log10(c), 2)}`, `pH = 14 − pOH = ${fix(14 + Math.log10(c), 2)}`];
      if (c < 1e-6) steps.push(t("Bu kadar seyreltikte suyun kendi iyonları da sayılır; gerçek değer aşağıdadır.", "This dilute, water's own ions count too; the true value is below."));
    } else if (kind === "wa" || kind === "wb") {
      const acid = kind === "wa", x = Math.sqrt(k * c);
      pH = solvePH(acid ? 0 : c, [{ Ka: acid ? k : CONST.Kw / k, c }]);
      const real = acid ? 10 ** -pH : CONST.Kw / 10 ** -pH;
      pct = (100 * real) / c;
      steps = [`${acid ? "Ka" : "Kb"} = x² / (${fmt(c)} − x) ≈ x² / ${fmt(c)}`, `x = √(${fmt(k)} × ${fmt(c)}) = ${fmt(x)} M = ${acid ? "[H₃O⁺]" : "[OH⁻]"}`, `${acid ? "pH" : "pOH"} = ${fix(-Math.log10(x), 2)}${acid ? "" : `, pH = ${fix(14 + Math.log10(x), 2)}`}`, (100 * x) / c <= 5 ? t(`x, c'nin %${fmt((100 * x) / c, 2)}'i: %5'in altında, yaklaşım geçerli.`, `x is ${fmt((100 * x) / c, 2)} % of c: below 5 %, the approximation holds.`) : t(`x, c'nin %${fmt((100 * x) / c, 2)}'i: %5'i aşıyor, ikinci derece denklem çözülmeli. Kesin değer aşağıda.`, `x is ${fmt((100 * x) / c, 2)} % of c: above 5 %, solve the quadratic. The exact value is below.`)];
    } else {
      pH = solvePH(c2, [{ Ka: k, c: c + c2 }]);
      steps = [`pKa = −log(${fmt(k)}) = ${fix(-Math.log10(k), 2)}`, `pH = pKa + log([${t("baz", "base")}]/[${t("asit", "acid")}]) = ${fix(-Math.log10(k), 2)} + log(${fmt(c2)}/${fmt(c)}) = ${fix(-Math.log10(k) + Math.log10(c2 / c), 2)}`];
    }
    const X = (p) => 20 + p * 40;
    show(out, h("ol", { class: "steps-out" }, steps.map((s) => h("li", {}, s))), stats([[t("pH (kesin)", "pH (exact)"), fix(pH, 2), pH < 6.995 ? t("asidik", "acidic") : pH > 7.005 ? t("bazik", "basic") : t("nötr", "neutral"), true], ["[H₃O⁺]", `${fmt(10 ** -pH)} M`], ["[OH⁻]", `${fmt(CONST.Kw / 10 ** -pH)} M`], pct != null && [t("İyonlaşma", "Ionization"), `${fmt(pct)} %`]]),
      h("svg:svg", { viewBox: "0 0 600 96", class: "tool-svg", role: "img", "aria-label": `pH ${fix(pH, 2)}` }, Array.from({ length: 56 }, (_, i) => h("svg:rect", { x: 20 + i * 10, y: 34, width: 10.5, height: 18, fill: phColor(i / 4 + 0.125) })), [0, 7, 14].map((p) => h("svg:text", { x: X(p), y: 28, "text-anchor": "middle", class: "mut" }, String(p))),
        EVERYDAY.map(([p, tr, en], i) => h("svg:text", { x: X(p), y: i % 2 ? 90 : 72, "text-anchor": "middle", class: "mut" }, t(tr, en))), h("svg:path", { d: `M${X(Math.max(0, Math.min(14, pH)))} 34l-9-15h18z`, fill: "var(--text)" })));
  };
  const load = () => {
    const kind = pick.value, num = (label, value, width = 6) => field({ label, value, number: true, width, onInput: paint });
    f1 = num(kind === "buf" ? t("[asit] (M)", "[acid] (M)") : t("Derişim (M)", "Concentration (M)"), 0.1); f2 = kind === "buf" ? num(t("[eşlenik baz] (M)", "[conjugate base] (M)"), 0.2) : null; K = null;
    const extra = [];
    if (kind[0] === "w" || kind === "buf") { const list = kind === "wb" ? BASES : WEAK, first = kind === "wb" ? "NH3" : "CH3COOH"; K = num(kind === "wb" ? "Kb" : "Ka", t(String(list[first]).replace(".", ","), String(list[first])), 7); extra.push(select({ label: t("Madde", "Substance"), options: Object.keys(list).map((x) => [x, x.replace(/\d/g, (d) => "₀₁₂₃₄₅₆"[d])]), value: first, onChange: (x) => { K.value = t(String(list[x]).replace(".", ","), String(list[x])); paint(); } }).el, K.el); }
    box.replaceChildren(...extra, f1.el, ...(f2 ? [f2.el] : []));
    paint();
  };
  const pick = select({ label: t("Çözelti", "Solution"), options: [["sa", t("kuvvetli asit", "strong acid")], ["sb", t("kuvvetli baz", "strong base")], ["wa", t("zayıf asit", "weak acid")], ["wb", t("zayıf baz", "weak base")], ["buf", t("tampon", "buffer")]], value: "wa", onChange: load });
  tool(host, { title: t("pH hesaplayıcı", "pH calculator"), sub: t("Yaklaşık yolu adım adım yazar, kesin sonuçla karşılaştırır.", "Writes out the approximate route and compares it with the exact result."), controls: [pick.el, box], body: [out] });
  load();
}

const IND = { mo: [3.1, 4.4, "metil oranj", "methyl orange", "#d9402b", "#e8b400"], mr: [4.4, 6.2, "metil kırmızısı", "methyl red", "#d9402b", "#e8c21a"], btb: [6.0, 7.6, "bromtimol mavisi", "bromothymol blue", "#e8c21a", "#2a6fd6"], pp: [8.2, 10.0, "fenolftalein", "phenolphthalein", "transparent", "#d6409f"] };
export function titration(host) {
  const out = h("div", { class: "tool-body" });
  const TYPES = { ss: { pKa: null, base: false }, ws: { pKa: 4.74, base: false }, sb: { pKa: null, base: true }, wb: { pKa: 9.26, base: true } };
  const paint = () => {
    const ty = { ca: 0.1, Va: 25, ct: 0.1, ...TYPES[type.value] }, V = vol.value, pts = [];
    for (let v = 0; v <= 50; v += Math.abs(v - 25) < 0.5 ? 0.01 : Math.abs(v - 25) < 3 ? 0.1 : 0.4) pts.push([v, titrationPH(ty, v)]);
    const pH = titrationPH(ty, V), eq = titrationPH(ty, 25), half = titrationPH(ty, 12.5), [lo, hi, tr, en, c1, c2] = IND[ind.value], f = Math.max(0, Math.min(1, (pH - lo) / (hi - lo))), before = titrationPH(ty, 24.9), after = titrationPH(ty, 25.1), good = ty.base ? before > lo && after < hi : before < hi && after > lo, weak = ty.pKa != null;
    const where = V === 0 ? (weak ? t("Yalnız zayıf asit/baz: x²/c = K.", "Only the weak acid/base: x²/c = K.") : t("Yalnız kuvvetli asit/baz.", "Only the strong acid/base.")) : V < 24.95 ? (weak ? t("Tampon bölgesi: Henderson–Hasselbalch.", "Buffer region: Henderson–Hasselbalch.") : t("Artan kuvvetli asit/bazın molü ÷ toplam hacim.", "Moles of excess strong acid/base ÷ total volume.")) : V <= 25.05 ? (weak ? t("Eşdeğerlik: yalnız eşlenik tür var, hidrolizi pH'ı belirler.", "Equivalence: only the conjugate is left, and its hydrolysis sets the pH.") : t("Eşdeğerlik: nötr tuz, pH = 7.", "Equivalence: a neutral salt, pH = 7.")) : t("Titrantın fazlası belirler: artan mol ÷ toplam hacim.", "The excess titrant decides: moles left ÷ total volume.");
    show(out, h("div", { class: "tool-row", style: { gridTemplateColumns: "minmax(0, 3fr) minmax(90px, 1fr)" } }, chart({ x: { label: t("Eklenen titrant (mL)", "Titrant added (mL)"), min: 0, max: 50 }, y: { label: "pH", min: 0, max: 14 }, series: [{ name: "pH", color: "var(--accent)", points: pts }], guides: [{ y: lo, label: "" }, { y: hi, label: t(tr, en) }], marks: [{ x: V, y: pH, label: `pH ${fix(pH, 2)}` }, { x: 25, y: eq, color: "var(--s8)", label: V > 22 && V < 34 ? "" : t(`eşdeğerlik ${fix(eq, 2)}`, `equivalence ${fix(eq, 2)}`) }], height: 340, narrow: innerWidth < 700 }),
      h("svg:svg", { viewBox: "0 0 120 170", class: "tool-svg", role: "img", "aria-label": t("Erlendeki renk", "Colour in the flask") }, h("svg:path", { d: "M42 34h36M48 36v40L16 148q-5 14 10 14h68q15 0 10-14L72 76V36", class: "ln" }), h("svg:path", { d: "M34 110L18 148q-4 12 8 12h68q12 0 8-12L86 110z", class: "fl water" }), h("svg:path", { d: "M34 110L18 148q-4 12 8 12h68q12 0 8-12L86 110z", fill: `color-mix(in srgb, ${c2} ${Math.round(100 * f)}%, ${c1})`, "fill-opacity": 0.75 }))),
    h("p", { class: "say" }, h("b", {}, `${fmt(V)} mL: `), where), weak && h("p", { class: "say" }, t(`Yarı eşdeğerlikte (12,5 mL) pH = pKa = ${fix(half, 2)}.`, `At half-equivalence (12.5 mL) pH = pKa = ${fix(half, 2)}.`)),
    h("p", { class: `say ${good ? "ok" : "no"}` }, good ? t(`✓ ${tr} uygundur: dönüm aralığı dik bölgeyle kesişiyor.`, `✓ ${en} is suitable: its range lies on the steep part.`) : t(`✗ ${tr} uygun değil: eşdeğerlikten uzakta renk değiştirir.`, `✗ ${en} is not suitable: it changes colour far from equivalence.`)));
  };
  const type = select({ label: t("Titrasyon (0,1 M, 25 mL)", "Titration (0.1 M, 25 mL)"), options: [["ss", t("HCl + NaOH", "HCl + NaOH")], ["ws", "CH₃COOH + NaOH"], ["sb", "NaOH + HCl"], ["wb", "NH₃ + HCl"]], value: "ws", onChange: paint }), vol = slider({ label: t("Eklenen titrant", "Titrant added"), min: 0, max: 50, step: 0.1, value: 10, format: (v) => `${fix(v, 1)} mL`, onInput: paint }), ind = select({ label: t("İndikatör", "Indicator"), options: Object.entries(IND).map(([k, x]) => [k, `${t(x[2], x[3])} (${fix(x[0], 1)}–${fix(x[1], 1)})`]), value: "pp", onChange: paint });
  tool(host, { title: t("Titrasyon", "Titration"), sub: t("Sürgüyü yavaşça 25 mL'ye getirin. Eğrinin dört bölgesini ayırt edin.", "Move the slider slowly to 25 mL. Tell the four regions of the curve apart."), controls: [type.el, vol.el, ind.el], body: [out] });
  paint();
}

const SALTS = { AgCl: [1.8e-10, 1, 1, "Ag⁺", "Cl⁻"], BaSO4: [1.1e-10, 1, 1, "Ba²⁺", "SO₄²⁻"], CaF2: [5.3e-9, 1, 2, "Ca²⁺", "F⁻"], PbI2: [7.1e-9, 1, 2, "Pb²⁺", "I⁻"], "Mg(OH)2": [1.8e-11, 1, 2, "Mg²⁺", "OH⁻"], Ag2CrO4: [1.1e-12, 2, 1, "Ag⁺", "CrO₄²⁻"] };
/** Molar solubility, and what a common ion does to it. */
export function ksp(host) {
  const out = h("div", { class: "tool-body" });
  const solve = (K, a, b, extra) => { let lo = 0, hi = 1; for (let i = 0; i < 200; i++) { const s = (lo + hi) / 2; if ((a * s) ** a * (b * s + extra) ** b < K) lo = s; else hi = s; } return (lo + hi) / 2; };
  const paint = () => {
    const [K, a, b, cat, an] = SALTS[salt.value], extra = common.value ? 10 ** common.value : 0, c = common.value <= -5.9 ? 0 : extra, s0 = solve(K, a, b, 0), s = solve(K, a, b, c);
    const n = (k) => (k > 1 ? String(k) : ""), p = (k) => (k > 1 ? "²" : "");
    show(out, h("p", { class: "say" }, `Kçç = [${cat}]${p(a)}[${an}]${p(b)} = (${n(a)}s)${p(a)}(${c ? `${fmt(c, 2)} + ` : ""}${n(b)}s)${p(b)} = ${fmt(K, 2)}`.replace("Kçç", t("Kçç", "Ksp"))),
      stats([[t("Saf suda s", "s in pure water"), `${fmt(s0)} M`], [t("Bu çözeltide s", "s in this solution"), `${fmt(s)} M`, null, true], [t("Azalma", "Decrease"), `${fmt(s0 / s)} ×`]]),
      h("p", { class: "say" }, c ? t(`Ortak iyon ${an} dengeyi katıya kaydırır, tuz daha az çözünür.`, `The common ion ${an} shifts the equilibrium to the solid, so less salt dissolves.`) : t("Ortak iyon yok. Sürgüyle ekleyin.", "No common ion. Add some with the slider.")));
  };
  const salt = select({ label: t("Tuz", "Salt"), options: Object.keys(SALTS).map((k) => [k, k.replace(/\d/g, (d) => "₀₁₂₃₄"[d])]), value: "PbI2", onChange: paint }), common = slider({ label: t("Eklenen ortak anyon", "Common anion added"), min: -6, max: 0, step: 0.1, value: -6, format: (v) => (v <= -5.9 ? t("yok", "none") : `${fmt(10 ** v, 2)} M`), onInput: paint });
  tool(host, { title: t("Çözünürlük ve ortak iyon", "Solubility and the common ion"), sub: t("Kçç küçük olan tuz her zaman daha az çözünen midir? AgCl ile Ag₂CrO₄'ü karşılaştırın.", "Is the salt with the smaller Ksp always less soluble? Compare AgCl and Ag₂CrO₄."), controls: [salt.el, common.el], body: [out] });
  paint();
}
