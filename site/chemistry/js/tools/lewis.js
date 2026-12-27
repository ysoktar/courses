// Lewis structures step by step, and the polarity of a bond.
import { h, t, fmt, fix, tool, select, button, stats, plain, sup, show } from "../lib/ui.js";
import { elementOf } from "../lib/elements.js";

const U = -90, D = 90, L = 180, R = 0;
/** atoms: [symbol, x, y, directions of lone pairs]; bonds: [i, j, order]. Positions in units of one bond. */
export const MOLECULES = {
  "H2O": { atoms: [["O", 0, 0, [U - 35, U + 35]], ["H", -0.8, 0.6, []], ["H", 0.8, 0.6, []]], bonds: [[0, 1, 1], [0, 2, 1]] },
  "NH3": { atoms: [["N", 0, 0, [U]], ["H", -1, 0, []], ["H", 1, 0, []], ["H", 0, 1, []]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  "CO2": { atoms: [["C", 0, 0, []], ["O", -1, 0, [L - 40, L + 40]], ["O", 1, 0, [-40, 40]]], bonds: [[0, 1, 2], [0, 2, 2]] },
  "HCN": { atoms: [["C", 0, 0, []], ["H", -1, 0, []], ["N", 1, 0, [R]]], bonds: [[0, 1, 1], [0, 2, 3]] },
  "CN^-": { atoms: [["C", -0.5, 0, [L]], ["N", 0.5, 0, [R]]], bonds: [[0, 1, 3]] },
  "PCl3": { atoms: [["P", 0, 0, [U]], ["Cl", -1, 0, [U, L, D]], ["Cl", 1, 0, [U, R, D]], ["Cl", 0, 1, [L, D, R]]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  "COCl2": { atoms: [["C", 0, 0, []], ["O", 0, -1, [U - 45, U + 45]], ["Cl", -0.9, 0.55, [U, L, D]], ["Cl", 0.9, 0.55, [U, R, D]]], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]] },
  "CH2O": { atoms: [["C", 0, 0, []], ["O", 0, -1, [U - 45, U + 45]], ["H", -0.9, 0.55, []], ["H", 0.9, 0.55, []]], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]] },
  "H2O2": { atoms: [["O", -0.5, 0, [U, D]], ["O", 0.5, 0, [U, D]], ["H", -1.5, 0, []], ["H", 1.5, 0, []]], bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]] },
  "NH4^+": { atoms: [["N", 0, 0, []], ["H", -1, 0, []], ["H", 1, 0, []], ["H", 0, 1, []], ["H", 0, -1, []]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  "H3O^+": { atoms: [["O", 0, 0, [U]], ["H", -1, 0, []], ["H", 1, 0, []], ["H", 0, 1, []]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  "CO3^2-": { atoms: [["C", 0, 0, []], ["O", 0, -1, [U - 45, U + 45]], ["O", -0.9, 0.55, [U, L, D]], ["O", 0.9, 0.55, [U, R, D]]], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], resonance: 3 },
  "O3": { atoms: [["O", 0, 0, [U]], ["O", -0.9, 0.5, [L - 20, D + 20]], ["O", 0.9, 0.5, [U + 30, R, D]]], bonds: [[0, 1, 2], [0, 2, 1]], resonance: 2 },
  "SF6": { atoms: [["S", 0, 0, []], ["F", 0, -1.1, [U, L, R]], ["F", 0, 1.1, [D, L, R]], ["F", -1.1, -0.5, [U, L, D]], ["F", -1.1, 0.5, [U, L, D]], ["F", 1.1, -0.5, [U, R, D]], ["F", 1.1, 0.5, [U, R, D]]], bonds: [1, 2, 3, 4, 5, 6].map((i) => [0, i, 1]), expanded: true },
  "SeCl4": { atoms: [["Se", 0, 0, [U + 45]], ["Cl", 0, -1, [L, U, R]], ["Cl", 0, 1, [L, D, R]], ["Cl", -1, 0, [U, L, D]], ["Cl", 1, 0, [U, R, D]]], bonds: [1, 2, 3, 4].map((i) => [0, i, 1]), expanded: true },
};
const valence = (s) => { const g = elementOf(s).group; return g > 12 ? g - 10 : g; };
const chargeOf = (name) => { const m = name.match(/\^(\d*)([+-])$/); return m ? Number(m[1] || 1) * (m[2] === "+" ? 1 : -1) : 0; };
/** The electron count of a structure: needed, available, shared, and every atom's formal charge. */
export function countElectrons(name) {
  const { atoms, bonds } = MOLECULES[name], order = (i) => bonds.reduce((s, [a, b, n]) => s + (a === i || b === i ? n : 0), 0);
  const G = atoms.reduce((s, [x]) => s + (x === "H" ? 2 : 8), 0), V = atoms.reduce((s, [x]) => s + valence(x), 0) - chargeOf(name);
  return { G, V, P: G - V, used: bonds.reduce((s, [, , n]) => s + 2 * n, 0) + atoms.reduce((s, [, , , l]) => s + 2 * l.length, 0), around: atoms.map(([, , , l], i) => 2 * l.length + 2 * order(i)), formal: atoms.map(([x, , , l], i) => valence(x) - 2 * l.length - order(i)) };
}

function drawing(name, step) {
  const { atoms, bonds } = MOLECULES[name], q = chargeOf(name), S = 74, xs = atoms.map((a) => a[1] * S), ys = atoms.map((a) => a[2] * S), pad = 48, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, H = Math.max(...ys) - y0 + pad, { formal } = countElectrons(name);
  const out = [];
  bonds.forEach(([a, b, order]) => {
    const n = step >= 4 ? order : step >= 1 ? 1 : 0, dx = xs[b] - xs[a], dy = ys[b] - ys[a], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * 6.5; out.push(h("svg:line", { x1: xs[a] + ux * 16 - uy * off, y1: ys[a] + uy * 16 + ux * off, x2: xs[b] - ux * 16 - uy * off, y2: ys[b] - uy * 16 + ux * off, class: k ? "ln acc" : "ln", "stroke-width": 2.4 })); }
  });
  atoms.forEach(([s, , , lone], i) => {
    out.push(h("svg:text", { x: xs[i], y: ys[i] + 7, "text-anchor": "middle", style: { fontSize: "20px", fontWeight: 650 } }, s));
    if (step >= 5) for (const a of lone) { const r = (a * Math.PI) / 180, cx = xs[i] + Math.cos(r) * 19, cy = ys[i] + Math.sin(r) * 17; for (const k of [-4.5, 4.5]) out.push(h("svg:circle", { cx: cx - Math.sin(r) * k, cy: cy + Math.cos(r) * k, r: 2.6, class: "b1" })); }
    if (step >= 6 && formal[i]) out.push(h("svg:text", { x: xs[i] + 15, y: ys[i] - 13, style: { fontSize: "13px", fontWeight: 700, fill: "var(--s8)" } }, `${Math.abs(formal[i]) > 1 ? Math.abs(formal[i]) : ""}${formal[i] > 0 ? "+" : "−"}`));
  });
  if (q) out.push(h("svg:path", { d: `M${x0 + 12} ${y0 + 6}h-8v${H - 12}h8M${x0 + w - 12} ${y0 + 6}h8v${H - 12}h-8`, class: "ln" }), h("svg:text", { x: x0 + w + 2, y: y0 + 12, style: { fontSize: "15px", fontWeight: 650 } }, `${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}`));
  return h("svg:svg", { viewBox: `${x0 - 6} ${y0 - 4} ${w + 30} ${H + 8}`, class: "tool-svg", style: { maxWidth: `${Math.min(420, w * 1.6)}px`, margin: "0 auto" }, role: "img", "aria-label": t(`${name} Lewis yapısı`, `Lewis structure of ${name}`) }, out);
}

export function lewis(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  let step = 0;
  const paint = () => {
    const name = pick.value, m = MOLECULES[name], { G, V, P, used, around, formal } = countElectrons(name), hs = m.atoms.filter(([s]) => s === "H").length, others = m.atoms.length - hs, q = chargeOf(name), multi = m.bonds.reduce((s, [, , n]) => s + n, 0) - m.bonds.length;
    const center = m.atoms[0][0], left = V - 2 * m.bonds.reduce((s, [, , n]) => s + n, 0);
    const text = [
      t(`İskelet: ${m.atoms.length === 2 || name === "H2O2" ? "atomları yan yana yazın." : `${center} merkezde; H ve halojenler her zaman uçta.`}`, `Skeleton: ${m.atoms.length === 2 || name === "H2O2" ? "write the atoms side by side." : `${center} in the centre; H and halogens are always at the ends.`}`),
      t("Komşu atomlar arasına birer tekli bağ çizin.", "Draw one single bond between neighbouring atoms."),
      [t("Gereken elektron: ", "Electrons needed: "), `G = ${others} × 8${hs ? ` + ${hs} × 2` : ""} = `, h("b", {}, String(G)), " · ", t("Değerlik elektronları: ", "Valence electrons: "), `V = ${m.atoms.map(([s]) => valence(s)).join(" + ")}${q ? (q > 0 ? ` − ${q}` : ` + ${-q}`) : ""} = `, h("b", {}, String(V))],
      m.expanded ? t(`G − V = ${P} yalnızca ${P / 2} bağ verir; ama ${m.atoms.length - 1} atom bağlı. Merkez 3. periyotta ya da altında: oktedini genişletir, her uç atoma bir tekli bağ kalır.`, `G − V = ${P} would give only ${P / 2} bonds, but ${m.atoms.length - 1} atoms are attached. The centre is in period 3 or below: it expands its octet, with one single bond to each outer atom.`) : [t("Ortaklaşılan elektron: ", "Shared electrons: "), `P = G − V = ${P} → `, h("b", {}, t(`${P / 2} bağ`, `${P / 2} bonds`)), multi ? t(`. İskelette ${m.bonds.length} var, ${multi} bağ daha gerekir: çoklu bağ.`, `. The skeleton has ${m.bonds.length}, so ${multi} more are needed: a multiple bond.`) : t(". İskelettekilerle aynı: hepsi tekli.", ". The same as in the skeleton: all single.")],
      t(`Bağları yerleştirin. Geriye V − P = ${left} elektron, yani ${left / 2} ortaklanmamış çift kalır.`, `Place the bonds. V − P = ${left} electrons, that is ${left / 2} lone pairs, remain.`).replace("V − P", m.expanded ? t("V − bağ e⁻", "V − bonding e⁻") : "V − P"),
      t("Kalan çiftlerle önce uçtaki atomların oktedini, sonra merkezi tamamlayın.", "Use the remaining pairs to complete the octets of the outer atoms first, then the centre."),
      [t("Biçimsel yük = değerlik − (yalnız e⁻ + bağ sayısı): ", "Formal charge = valence − (lone e⁻ + number of bonds): "), m.atoms.map(([s], i) => `${s} ${formal[i] > 0 ? "+" : ""}${String(formal[i]).replace("-", "−")}`).join(", "), t(`. Toplam ${String(q).replace("-", "−")}: türün yükü.`, `. Total ${String(q).replace("-", "−")}: the charge of the species.`), m.resonance && t(` Çift bağ ${m.resonance} yere de konabilir: ${m.resonance} rezonans yapısı.`, ` The double bond can go in ${m.resonance} places: ${m.resonance} resonance structures.`), m.expanded && t(` Merkezin çevresinde ${around[0]} elektron var.`, ` There are ${around[0]} electrons around the centre.`)],
    ];
    show(out, drawing(name, step), h("ol", { class: "steps-out" }, text.slice(0, step + 1).map((x, i) => h("li", { style: { fontWeight: i === step ? 600 : 400 } }, x))),
      step === 6 && h("p", { class: "say ok" }, t(`✓ Denetim: çizimde ${used} elektron var, V = ${V}.`, `✓ Check: the drawing has ${used} electrons, V = ${V}.`)));
    back.disabled = step === 0; next.disabled = step === 6;
  };
  const pick = select({ label: t("Tür", "Species"), options: Object.keys(MOLECULES).map((k) => [k, plain(k.split("^")[0]) + sup(k.split("^")[1] ?? "")]), value: "CO2", onChange: () => { step = 0; paint(); } }), go = (d) => { step = Math.max(0, Math.min(6, step + d)); paint(); };
  const back = button(t("← Geri", "← Back"), () => go(-1)), next = button(t("Sonraki adım →", "Next step →"), () => go(1), "primary");
  tool(host, { title: t("Lewis yapısını adım adım kurun", "Build a Lewis structure step by step"), sub: t("Her adımdan önce kâğıtta kendiniz deneyin.", "Try each step on paper before you click."), controls: [pick.el, h("div", { class: "btn-row" }, back, next)], body: [out] });
  paint();
}

/** Electronegativity difference between two atoms. */
export function polarity(host) {
  const out = h("div", { class: "tool-body" }), options = "H Li Na K Mg Ca Al C N O F P S Cl Br I".split(" ").map((s) => [s, `${s} (${fix(elementOf(s).chi, 2)})`]);
  const paint = () => {
    const A = elementOf(a.value), B = elementOf(b.value), d = Math.abs(A.chi - B.chi), ionic = 100 * (1 - Math.exp(-0.25 * d * d)), neg = A.chi > B.chi ? A : B, kind = d < 0.4 ? t("apolar kovalent", "non-polar covalent") : d < 1.7 ? t("polar kovalent", "polar covalent") : t("çoğunlukla iyonik", "mostly ionic");
    const shift = d ? (A.chi > B.chi ? -1 : 1) * Math.min(55, d * 20) : 0, sign = (e) => (d < 0.4 ? "" : e === neg ? "δ−" : "δ+");
    show(out, h("svg:svg", { viewBox: "0 0 420 150", class: "tool-svg", style: { maxWidth: "460px" }, role: "img", "aria-label": kind }, h("svg:ellipse", { cx: 210 + shift, cy: 72, rx: 130 - Math.abs(shift) * 0.7, ry: 52, fill: "var(--water)" }), h("svg:line", { x1: 150, x2: 270, y1: 72, y2: 72, class: "ln" }),
      [[A, 140], [B, 280]].map(([e, x]) => [h("svg:circle", { cx: x, cy: 72, r: 22, class: "fl" }), h("svg:text", { x, y: 78, "text-anchor": "middle", style: { fontSize: "17px", fontWeight: 650 } }, e.symbol), h("svg:text", { x, y: 142, "text-anchor": "middle" }, sign(e))])),
      stats([["ΔEN", fix(d, 2), kind, true], [t("İyonik karakter (yaklaşık)", "Ionic character (approx.)"), `${fmt(ionic, 2)} %`]]), h("p", { class: "small muted" }, t("0,4 ve 1,7 sınırları kesin çizgi değil, alışkanlıktır: HF (1,78) molekülseldir, bileşiğin özelliklerine de bakın.", "The limits 0.4 and 1.7 are customs, not sharp lines: HF (1.78) is molecular; look at the properties of the compound too.")));
  };
  const a = select({ label: t("1. atom", "Atom 1"), options, value: "H", onChange: paint }), b = select({ label: t("2. atom", "Atom 2"), options, value: "Cl", onChange: paint });
  tool(host, { title: t("Bağ elektronları kime yakın?", "Who holds the bonding electrons?"), controls: [a.el, b.el], body: [out] });
  paint();
}
