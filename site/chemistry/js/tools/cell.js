// Cells: galvanic, electrolysis, and radioactive decay.
import { h, t, fmt, fix, tool, slider, select, stats, chart, sample, show } from "../lib/ui.js";
import { nernst, cellGibbs, deposited, remaining } from "../lib/chem.js";

/** Metal, ion, electrons, E° (V), molar mass */
export const HALF = { Mg: ["Mg²⁺", 2, -2.356], Al: ["Al³⁺", 3, -1.676], Zn: ["Zn²⁺", 2, -0.763], Fe: ["Fe²⁺", 2, -0.44], Ni: ["Ni²⁺", 2, -0.257], Sn: ["Sn²⁺", 2, -0.137], Pb: ["Pb²⁺", 2, -0.125], Cu: ["Cu²⁺", 2, 0.34], Ag: ["Ag⁺", 1, 0.8] };
const g = (a, b) => (b ? g(b, a % b) : a);
/** Everything about a cell of two metals: which is the anode, n, Q, E. */
export function buildCell(m1, c1, m2, c2) {
  let cat = [m1, c1], an = [m2, c2];
  const E = ([m, c]) => nernst(HALF[m][2], HALF[m][1], 1 / c);
  if (E(cat) < E(an)) [cat, an] = [an, cat];
  const nc = HALF[cat[0]][1], na = HALF[an[0]][1], n = (nc * na) / g(nc, na), E0 = HALF[cat[0]][2] - HALF[an[0]][2], Q = an[1] ** (n / na) / cat[1] ** (n / nc);
  return { cat, an, n, E0, Q, E: nernst(E0, n, Q), kc: n / nc, ka: n / na };
}
export function galvanic(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    if (a.value === b.value && Math.abs(ca.value - cb.value) < 1e-9) { show(out, h("p", { class: "say" }, t("İki yarı hücre aynı: gerilim sıfır. Metali ya da derişimi değiştirin.", "The two half-cells are the same: zero voltage. Change the metal or a concentration."))); return; }
    const { cat, an, n, E0, Q, E, kc, ka } = buildCell(a.value, 10 ** ca.value, b.value, 10 ** cb.value), ic = HALF[cat[0]][0], ia = HALF[an[0]][0], k = (x) => (x > 1 ? x : ""), M = (c) => `${fmt(c, 2)} M`;
    show(out, h("svg:svg", { viewBox: "0 -8 600 298", class: "tool-svg", role: "img", "aria-label": t(`${an[0]} anot, ${cat[0]} katot`, `${an[0]} is the anode, ${cat[0]} the cathode`) },
      [[70, an, ia, t("ANOT (−)", "ANODE (−)"), t("yükseltgenme", "oxidation"), "var(--s2)"], [370, cat, ic, t("KATOT (+)", "CATHODE (+)"), t("indirgenme", "reduction"), "var(--s1)"]].map(([x, [m, c], ion, label, what, color]) => [h("svg:rect", { x: x + 1, y: 150, width: 158, height: 104, class: "fl water" }), h("svg:path", { d: `M${x} 120v126q0 10 10 10h140q10 0 10-10V120`, class: "ln" }), h("svg:rect", { x: x + 66, y: 88, width: 28, height: 140, rx: 3, fill: color }), h("svg:text", { x: x + 80, y: 180, "text-anchor": "middle", class: "on" }, m), h("svg:text", { x: x + 80, y: 247, "text-anchor": "middle" }, `${ion}, ${M(c)}`), h("svg:text", { x: x + 80, y: 274, "text-anchor": "middle", style: { fontWeight: 650 } }, label), h("svg:text", { x: x + 80, y: 288, "text-anchor": "middle", class: "mut" }, what)]),
      h("svg:path", { d: "M190 200V118q0-10 10-10h200q10 0 10 10v82", fill: "none", stroke: "var(--axis)", "stroke-width": 20, "stroke-linejoin": "round" }), h("svg:text", { x: 300, y: 113, "text-anchor": "middle" }, t("tuz köprüsü: anyonlar ←   → katyonlar", "salt bridge: anions ←   → cations")),
      h("svg:path", { d: "M150 88V30h110M340 30h110v58", class: "ln" }), h("svg:circle", { cx: 300, cy: 34, r: 38, class: "fl acc" }), h("svg:text", { x: 300, y: 41, "text-anchor": "middle", style: { fontSize: "19px", fontWeight: 700 } }, `${fix(E, 2)} V`), h("svg:text", { x: 200, y: 22, "text-anchor": "middle" }, "e⁻ →"), h("svg:text", { x: 400, y: 22, "text-anchor": "middle" }, "e⁻ →")),
    h("ul", { class: "steps-out" }, h("li", {}, t("Anot: ", "Anode: "), `${an[0]} → ${ia} + ${HALF[an[0]][1]} e⁻`), h("li", {}, t("Katot: ", "Cathode: "), `${ic} + ${HALF[cat[0]][1]} e⁻ → ${cat[0]}`), h("li", {}, t("Toplam: ", "Overall: "), h("b", {}, `${k(ka)}${an[0]} + ${k(kc)}${ic} → ${k(ka)}${ia} + ${k(kc)}${cat[0]}`), ` (n = ${n})`), h("li", {}, t("Gösterim: ", "Notation: "), h("b", {}, `${an[0]}(${t("k", "s")}) | ${ia}(${M(an[1])}) || ${ic}(${M(cat[1])}) | ${cat[0]}(${t("k", "s")})`))),
    stats([["E°", `${fix(E0, 3)} V`, t("E°(katot) − E°(anot)", "E°(cathode) − E°(anode)")], ["Q", fmt(Q)], [t("E (Nernst)", "E (Nernst)"), `${fix(E, 3)} V`, null, true], ["ΔG", `${fmt(cellGibbs(n, E))} kJ`]]));
  };
  const opts = Object.keys(HALF).map((k) => [k, `${k} / ${HALF[k][0]}  (${fix(HALF[k][2], 2)} V)`]), con = (l) => slider({ label: l, min: -4, max: 0.3, step: 0.1, value: 0, format: (v) => `${fmt(10 ** v, 2)} M`, onInput: paint });
  const a = select({ label: t("1. yarı hücre", "Half-cell 1"), options: opts, value: "Cu", onChange: paint }), ca = con(t("1. derişim", "Concentration 1")), b = select({ label: t("2. yarı hücre", "Half-cell 2"), options: opts, value: "Zn", onChange: paint }), cb = con(t("2. derişim", "Concentration 2"));
  tool(host, { title: t("Pil kurun", "Build a cell"), sub: t("Aynı metali iki yana koyup yalnız derişimi değiştirin: derişim pili.", "Put the same metal on both sides and change only the concentration: a concentration cell."), controls: [a.el, ca.el, b.el, cb.el], body: [out] });
  paint();
}

const PLATE = { "Ag⁺": [1, 107.87, "Ag"], "Cu²⁺": [2, 63.546, "Cu"], "Al³⁺": [3, 26.982, "Al"], "Au³⁺": [3, 196.97, "Au"], "Na⁺": [1, 22.99, "Na"] };
export function electrolysis(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const [n, M, m] = PLATE[ion.value], I = amp.value, s = time.value * 60, q = I * s, e = q / 96485;
    show(out, h("ol", { class: "steps-out" }, h("li", {}, `q = I·t = ${fmt(I)} A × ${fmt(s)} s = ${fmt(q)} C`), h("li", {}, `n(e⁻) = q / F = ${fmt(q)} / 96485 = ${fmt(e)} mol`), h("li", {}, `${ion.value} + ${n} e⁻ → ${m}: n(${m}) = ${fmt(e)} / ${n} = ${fmt(e / n)} mol`)), stats([[t(`Toplanan ${m}`, `${m} deposited`), `${fmt(deposited(I, s, M, n))} g`, null, true]]), (m === "Al" || m === "Na") && h("p", { class: "small muted" }, t("Bu metal sulu çözeltiden değil, erimiş tuzdan elde edilir: suda önce su indirgenir.", "This metal is made from a molten salt, not from water: in water, water would be reduced first.")));
  };
  const ion = select({ label: t("İyon", "Ion"), options: Object.keys(PLATE).map((k) => [k, k]), value: "Cu²⁺", onChange: paint }), amp = slider({ label: t("Akım", "Current"), min: 0.5, max: 20, step: 0.5, value: 5, format: (v) => `${fix(v, 1)} A`, onInput: paint }), time = slider({ label: t("Süre", "Time"), min: 1, max: 180, step: 1, value: 30, format: (v) => `${v} ${t("dk", "min")}`, onInput: paint });
  tool(host, { title: t("Faraday: akımdan grama", "Faraday: from current to grams"), controls: [ion.el, amp.el, time.el], body: [out] });
  paint();
}

const NUC = { "¹⁴C": [5730, ["yıl", "years"]], "³²P": [14.3, ["gün", "days"]], "¹³¹I": [8.02, ["gün", "days"]], "²³⁸U": [4.47, ["milyar yıl", "billion years"]], "⁹⁹ᵐTc": [6.01, ["saat", "hours"]] };
/** A grid of nuclei: each decays at a moment nobody can predict, together they follow the curve. */
export function decay(host) {
  const out = h("div", { class: "tool-body" }), fate = Array.from({ length: 400 }, (_, k) => -Math.log2((k + 0.5) / 400)); // exact share, in a fixed shuffled order
  for (let k = 399, seed = 7; k > 0; k--) { seed = (seed * 48271) % 2147483647; const m = seed % (k + 1); [fate[k], fate[m]] = [fate[m], fate[k]]; }
  const paint = () => {
    const [half, unit] = NUC[nuc.value], n = time.value, left = remaining(n, 1), alive = fate.filter((f) => f > n).length, u = t(...unit);
    show(out, h("div", { class: "tool-row" }, h("svg:svg", { viewBox: "0 0 244 244", class: "tool-svg", style: { maxWidth: "280px" }, role: "img", "aria-label": t(`400 çekirdekten ${alive} tanesi kaldı`, `${alive} of 400 nuclei are left`) }, fate.map((f, i) => h("svg:circle", { cx: 8 + (i % 20) * 12, cy: 8 + Math.floor(i / 20) * 12, r: 4.6, class: f > n ? "b7" : "bg", opacity: f > n ? 1 : 0.4 }))),
      chart({ x: { label: t("Geçen yarı ömür", "Half-lives passed"), min: 0, max: 6 }, y: { label: t("Kalan %", "% left"), min: 0, max: 100 }, series: [{ name: nuc.value, color: "var(--accent)", points: sample((x) => 100 * remaining(x, 1), 0, 6) }], marks: [{ x: n, y: 100 * left, label: `${fmt(100 * left)} %` }], height: 300, narrow: true })),
    stats([[t("Geçen süre", "Time passed"), `${fmt(n * half)} ${u}`], [t("Kalan", "Left"), `${fmt(100 * left)} %`, t(`½ üzeri ${fix(n, 1)}`, `½ to the power ${fix(n, 1)}`), true], ["k = 0,693 / t½".replace(",", t(",", ".")), `${fmt(Math.LN2 / half)} / ${u}`]]));
  };
  const nuc = select({ label: t("Çekirdek", "Nucleus"), options: Object.entries(NUC).map(([k, [x, u]]) => [k, `${k}, t½ = ${fmt(x)} ${t(...u)}`]), value: "¹⁴C", onChange: paint }), time = slider({ label: t("Zaman", "Time"), min: 0, max: 6, step: 0.1, value: 1, format: (v) => `${fix(v, 1)} t½`, onInput: paint });
  tool(host, { title: t("Yarı ömür", "Half-life"), sub: t("Hangi çekirdeğin bozunacağı bilinemez, kaçının bozunacağı bilinir.", "No one can say which nucleus will decay, only how many."), controls: [nuc.el, time.el], body: [out] });
  paint();
}
