// Light and electrons: the hydrogen spectrum, the photoelectric effect, orbital diagrams, periodic trends.
import { h, t, fmt, fix, tool, choice, slider, select, stats, chart, show } from "../lib/ui.js";
import { transition, levelEnergy, CONST } from "../lib/chem.js";
import { ELEMENTS, configuration, ionConfiguration, shorthand, orbitals as boxesOf, isException } from "../lib/elements.js";

/** The colour of visible light of a wavelength; grey outside 380–750 nm. */
export function wavelengthColor(nm) {
  if (nm < 380 || nm > 750) return "var(--axis)";
  const stops = [[380, 270, 45], [440, 245, 55], [490, 190, 45], [520, 130, 40], [565, 75, 45], [590, 48, 50], [625, 15, 50], [750, 0, 38]], i = Math.max(1, stops.findIndex((s) => s[0] >= nm)), [a, b] = [stops[i - 1], stops[i]], f = (nm - a[0]) / (b[0] - a[0]);
  return `hsl(${a[1] + f * (b[1] - a[1])} 95% ${a[2] + f * (b[2] - a[2])}%)`;
}
const SERIES = { 1: ["Lyman", "morötesi", "ultraviolet"], 2: ["Balmer", "görünür", "visible"], 3: ["Paschen", "kızılötesi", "infrared"], 4: ["Brackett", "kızılötesi", "infrared"], 5: ["Pfund", "kızılötesi", "infrared"] };
/** Jump between two levels of hydrogen. */
export function spectrum(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const a = from.value, b = to.value;
    if (a === b) { show(out, h("p", { class: "say" }, t("Aynı düzey: geçiş yok, foton yok.", "Same level: no jump, no photon."))); return; }
    const { dE, nm } = transition(a, b), color = wavelengthColor(nm), low = Math.min(a, b), Y = (n) => 24 + (-levelEnergy(n) / CONST.RH) ** 0.55 * 230, W = 600;
    const kind = nm < 380 ? t("morötesi", "ultraviolet") : nm > 750 ? t("kızılötesi", "infrared") : t("görünür", "visible");
    const lines = [3, 4, 5, 6, 7].map((n) => transition(n, 2).nm), X = (v) => 40 + ((v - 380) / 370) * (W - 80);
    show(out, h("svg:svg", { class: "tool-svg", viewBox: `0 0 ${W} 290`, role: "img", "aria-label": t(`n = ${a} düzeyinden n = ${b} düzeyine geçiş`, `Jump from n = ${a} to n = ${b}`) },
      [1, 2, 3, 4, 5, 6, 7].map((n) => [h("svg:line", { x1: 90, x2: W - 120, y1: Y(n), y2: Y(n), class: n === a || n === b ? "ln acc" : "ln thin" }), (n < 5 || n === a || n === b) && h("svg:text", { x: 80, y: Y(n) + 4, "text-anchor": "end" }, `n = ${n}`), n < 4 && h("svg:text", { x: W - 112, y: Y(n) + 4, class: "mut" }, `${fmt(levelEnergy(n))} J`)]),
      h("svg:line", { x1: 330, x2: 330, y1: Y(a), y2: Y(b) + (dE < 0 ? -9 : 9), stroke: color, "stroke-width": 4 }), h("svg:path", { d: dE < 0 ? `M330 ${Y(b)}l-8-12h16z` : `M330 ${Y(b)}l-8 12h16z`, fill: color })),
    h("svg:svg", { class: "tool-svg", viewBox: `0 0 ${W} 66`, role: "img", "aria-label": t("Görünür çizgiler", "Visible lines") }, h("svg:rect", { x: 40, y: 6, width: W - 80, height: 34, fill: "#111" }), lines.map((v) => h("svg:line", { x1: X(v), x2: X(v), y1: 6, y2: 40, stroke: wavelengthColor(v), "stroke-width": low === 2 && Math.abs(v - nm) < 1 ? 6 : 2, opacity: low === 2 && Math.abs(v - nm) < 1 ? 1 : 0.55 })), [400, 500, 600, 700].map((v) => h("svg:text", { x: X(v), y: 58, "text-anchor": "middle", class: "mut" }, `${v} nm`))),
    h("p", { class: "say" }, dE < 0 ? t("Elektron aşağı iner: enerji foton olarak yayılır (ΔE < 0).", "The electron drops: energy leaves as a photon (ΔE < 0).") : t("Elektron yukarı çıkar: foton soğurulur (ΔE > 0).", "The electron climbs: a photon is absorbed (ΔE > 0).")),
    stats([["ΔE", `${fmt(dE, 4)} J`], [t("Dalga boyu", "Wavelength"), `${fmt(nm, 4)} nm`, kind, true], [t("Frekans", "Frequency"), `${fmt(CONST.c / (nm * 1e-9), 4)} Hz`], [t("Seri", "Series"), SERIES[low]?.[0] ?? "–", SERIES[low] && t(SERIES[low][1], SERIES[low][2])]]));
  };
  const lv = (label, value) => slider({ label, min: 1, max: 7, step: 1, value, format: (v) => `n = ${v}`, onInput: paint }), from = lv(t("Başlangıç düzeyi", "Starting level"), 3), to = lv(t("Son düzey", "Final level"), 2);
  tool(host, { title: t("Hidrojen atomunda bir sıçrama", "A jump in the hydrogen atom"), sub: t("n = 2'ye inen geçişler görünür çizgileri verir. Hangileri?", "Jumps down to n = 2 give the visible lines. Which ones?"), controls: [from.el, to.el], body: [out] });
  paint();
}

const METALS = { Cs: 2.14, K: 2.3, Na: 2.36, Zn: 4.3, Cu: 4.65, Pt: 5.65 };
/** Light on a metal: colour decides whether, brightness decides how many. */
export function photoelectric(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const W = METALS[metal.value], nm = wave.value, E = 1239.84 / nm, K = E - W, n = K > 0 ? Math.round(light.value / 12) : 0, color = wavelengthColor(nm);
    show(out, h("div", { class: "tool-row" }, h("svg:svg", { viewBox: "0 0 320 200", class: "tool-svg", role: "img", "aria-label": K > 0 ? t("Metalden elektron kopuyor", "Electrons leave the metal") : t("Elektron kopmuyor", "No electrons leave") }, h("svg:rect", { x: 40, y: 150, width: 240, height: 30, class: "fl" }), h("svg:text", { x: 160, y: 170, "text-anchor": "middle" }, metal.value),
      Array.from({ length: Math.ceil(light.value / 12) }, (_, i) => h("svg:path", { d: `M${30 + i * 13} ${20 + (i % 2) * 8}q10 4 10 14t10 14t10 14t10 14t10 14t10 14`, fill: "none", stroke: color, "stroke-width": 2 })),
      Array.from({ length: n }, (_, i) => { const x = 180 + i * 13, up = 20 + Math.min(95, 38 * Math.sqrt(K)); return [h("svg:line", { x1: x, y1: 148, x2: x + 14, y2: 148 - up, class: "ln thin" }), h("svg:circle", { cx: x + 14, cy: 148 - up, r: 5, class: "b1" })]; })),
    chart({ x: { label: t("Fotonun enerjisi (eV)", "Photon energy (eV)"), min: 0, max: 8 }, y: { label: t("Kinetik enerji (eV)", "Kinetic energy (eV)"), min: 0, max: 6 }, series: [{ name: metal.value, color: "var(--accent)", points: [[0, 0], [W, 0], [8, 8 - W]] }], marks: [{ x: E, y: Math.max(0, K), label: `${fix(E, 2)} eV` }], guides: [{ x: W, label: t("eşik", "threshold") }], height: 280, narrow: true })),
    h("p", { class: `say ${K > 0 ? "ok" : "no"}` }, K > 0 ? t(`Elektron kopar. Kinetik enerji = ${fix(E, 2)} − ${fix(W, 2)} = ${fix(K, 2)} eV. Işığı şiddetlendirmek elektron sayısını artırır, enerjilerini artırmaz.`, `Electrons leave. Kinetic energy = ${fix(E, 2)} − ${fix(W, 2)} = ${fix(K, 2)} eV. Brighter light gives more electrons, not faster ones.`) : t(`Foton enerjisi (${fix(E, 2)} eV) eşiğin (${fix(W, 2)} eV) altında: ışık ne kadar şiddetli olursa olsun elektron kopmaz.`, `The photon energy (${fix(E, 2)} eV) is below the threshold (${fix(W, 2)} eV): no electron leaves, however bright the light.`)));
  };
  const metal = choice({ label: t("Metal", "Metal"), options: Object.keys(METALS).map((k) => [k, k]), value: "Na", onChange: paint }), wave = slider({ label: t("Dalga boyu", "Wavelength"), min: 160, max: 750, step: 5, value: 600, format: (v) => `${v} nm`, onInput: paint }), light = slider({ label: t("Işık şiddeti", "Brightness"), min: 12, max: 96, step: 12, value: 60, format: (v) => `${Math.round(v / 0.96)} %`, onInput: paint });
  tool(host, { title: t("Fotoelektrik olay", "The photoelectric effect"), sub: t("Önce şiddeti artırın, sonra dalga boyunu kısaltın. Hangisi elektron koparıyor?", "First raise the brightness, then shorten the wavelength. Which one frees electrons?"), controls: [metal.el, wave.el, light.el], body: [out] });
  paint();
}

/** Orbital diagram of an element or its ion. */
export function orbitalBoxes(list) {
  return h("div", { class: "orb-row" }, list.map(([s, n]) => h("div", { class: "orb" }, h("div", { class: "orb-boxes" }, boxesOf(s[1], n).map((k) => h("span", { class: k === 1 ? "one" : null }, k === 2 ? "↑↓" : k === 1 ? "↑" : ""))), h("span", {}, s, h("sup", {}, String(n))))));
}
export const configText = (list) => { const { core, rest } = shorthand(list); return [core && `[${core}] `, rest.map(([s, n], i) => [i ? " " : "", s, h("sup", {}, String(n))])]; };
export function orbitals(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const z = Number(el.value), e = ELEMENTS[z - 1], q = Math.min(Number(charge.value), z - 1), list = q ? ionConfiguration(z, q) : configuration(z), single = list.reduce((s, [k, n]) => s + boxesOf(k[1], n).filter((x) => x === 1).length, 0), shells = Math.max(...list.map(([s]) => Number(s[0])));
    const sign = q > 0 ? `${q > 1 ? "²³"[q - 2] : ""}⁺` : q < 0 ? `${q < -1 ? "²³"[-q - 2] : ""}⁻` : "";
    show(out, h("p", { class: "bigline" }, h("b", {}, `${e.symbol}${sign}`), `  (Z = ${z}, ${z - q} e⁻): `, configText(list)), orbitalBoxes(list),
      stats([[t("Eşleşmemiş elektron", "Unpaired electrons"), String(single), single ? t("paramanyetik", "paramagnetic") : t("diyamanyetik", "diamagnetic"), true], [t("En dış kabuk", "Outermost shell"), `n = ${shells}`, t(`${list.filter(([s]) => Number(s[0]) === shells).reduce((s, [, n]) => s + n, 0)} elektron`, `${list.filter(([s]) => Number(s[0]) === shells).reduce((s, [, n]) => s + n, 0)} electrons`)]]),
      !q && isException(z) && h("p", { class: "say" }, t("Doldurma sırasından sapan bir element: yarı dolu ya da tam dolu d (f) alt kabuğu ek kararlılık sağlar.", "This element departs from the filling order: a half-filled or full d (f) subshell adds stability.")),
      q > 0 && e.block === "d" && h("p", { class: "say" }, t("Geçiş metali iyonlaşırken önce 4s (en büyük n) elektronları gider, 3d değil.", "When a transition metal ionizes, the 4s (highest n) electrons leave first, not the 3d.")));
  };
  const el = select({ label: t("Element", "Element"), options: ELEMENTS.slice(0, 57).concat(ELEMENTS.slice(71, 86)).map((e) => [String(e.z), `${e.z} ${e.symbol} ${t(e.tr, e.en)}`]), value: "26", onChange: paint }), charge = choice({ label: t("Yük", "Charge"), options: [[-2, "2−"], [-1, "1−"], [0, "0"], [1, "1+"], [2, "2+"], [3, "3+"]], value: 0, onChange: paint });
  tool(host, { title: t("Orbital şeması", "Orbital diagram"), sub: t("Aynı enerjili kutulara elektronlar önce birer birer, aynı yönde yerleşir (Hund).", "Electrons enter boxes of equal energy one by one with parallel spins first (Hund)."), controls: [el.el, charge.el], body: [out] });
  paint();
}

// covalent radii (pm) and first ionization energies (kJ/mol), Z = 1–38
const RADII = [31, 28, 128, 96, 84, 76, 71, 66, 57, 58, 166, 141, 121, 111, 107, 105, 102, 106, 203, 176, 170, 160, 153, 139, 139, 132, 126, 124, 132, 122, 122, 120, 119, 120, 120, 116, 220, 195];
const IONIZE = [1312, 2372, 520, 900, 801, 1087, 1402, 1314, 1681, 2081, 496, 738, 578, 787, 1012, 1000, 1251, 1521, 419, 590, 633, 659, 651, 653, 717, 762, 760, 737, 745, 906, 579, 762, 947, 941, 1140, 1351, 403, 550];
/** A property against atomic number: periods show as a repeating pattern. */
export function trends(host) {
  const out = h("div", { class: "tool-body" });
  const SETS = { radius: [RADII, t("Atom yarıçapı (pm)", "Atomic radius (pm)"), t("Soldan sağa küçülür (etkin yük artar), aşağı inince büyür (yeni kabuk).", "Shrinks from left to right (effective charge grows) and grows down a group (a new shell).")], ion: [IONIZE, t("1. iyonlaşma enerjisi (kJ/mol)", "1st ionization energy (kJ/mol)"), t("Soldan sağa artar. İki küçük düşüşe bakın: Be → B (2p'ye geçiş) ve N → O (ilk eşleşmiş 2p elektronu).", "Rises from left to right. Look at the two small dips: Be → B (first 2p electron) and N → O (first paired 2p electron).")], chi: [ELEMENTS.slice(0, 38).map((e) => e.chi), t("Elektronegatiflik (Pauling)", "Electronegativity (Pauling)"), t("Soldan sağa artar, aşağı inince azalır. Soygazların çoğuna değer verilmez.", "Rises from left to right and falls down a group. Most noble gases have no value.")] };
  const paint = () => {
    const [data, label, text] = SETS[prop.value], W = 660, H = 290, top = Math.max(...data) * 1.12, X = (z) => 52 + (z - 1) * 16, Y = (v) => H - 34 - (v / top) * (H - 60), name = h("p", { class: "say" }, text);
    const pts = data.map((v, i) => [i + 1, v]).filter(([, v]) => v != null), step = prop.value === "chi" ? 1 : prop.value === "ion" ? 500 : 50;
    show(out, h("svg:svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", role: "img", "aria-label": label }, Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => [h("svg:line", { x1: 46, x2: W - 10, y1: Y(i * step), y2: Y(i * step), class: "ch-grid" }), h("svg:text", { x: 40, y: Y(i * step) + 4, "text-anchor": "end", class: "mut" }, String(i * step))]),
      h("svg:path", { d: `M${pts.map(([z, v]) => `${X(z)} ${Y(v)}`).join("L")}`, class: "ln thin" }),
      pts.map(([z, v]) => { const e = ELEMENTS[z - 1], edge = [1, 2, 18, 17].includes(e.group); const g = h("svg:g", {}, h("svg:circle", { cx: X(z), cy: Y(v), r: 12, fill: "transparent" }), h("svg:circle", { cx: X(z), cy: Y(v), r: 5, class: "ch-dot", fill: e.group === 1 ? "var(--s2)" : e.group === 18 || (prop.value === "chi" && e.group === 17) ? "var(--s1)" : "var(--accent)" }), (e.group === 1 || e.group === 18 || (prop.value !== "radius" && edge && e.group === 17 && z < 20)) && h("svg:text", { x: X(z), y: Y(v) - 10, "text-anchor": "middle" }, e.symbol)); g.addEventListener("pointerenter", () => { name.textContent = `${e.symbol} (${t(e.tr, e.en)}): ${fmt(v, 4)}`; }); g.addEventListener("pointerleave", () => { name.textContent = text; }); return g; }),
      [1, 10, 20, 30, 38].map((z) => h("svg:text", { x: X(z), y: H - 14, "text-anchor": "middle", class: "mut" }, `Z = ${z}`))), name);
  };
  const prop = choice({ label: t("Özellik", "Property"), options: [["radius", t("Yarıçap", "Radius")], ["ion", t("İyonlaşma enerjisi", "Ionization energy")], ["chi", t("Elektronegatiflik", "Electronegativity")]], value: "radius", onChange: paint });
  tool(host, { title: t("Periyodik özellikler", "Periodic trends"), sub: t("Noktaların üzerine gelin. Desen her periyotta yinelenir.", "Hover over the dots. The pattern repeats in every period."), controls: [prop.el], body: [out] });
  paint();
}
