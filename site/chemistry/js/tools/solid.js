// Cubic unit cells that can be turned by dragging.
import { h, t, fmt, fix, tool, select, slider, stats, show } from "../lib/ui.js";
import { cubicCell } from "../lib/chem.js";

const corners = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z]))), faces = [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]];
const mids = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [[0.5, a, b], [a, 0.5, b], [a, b, 0.5]])), tetra = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]];
const A = (list) => list.map((p) => [...p, 0]), B = (list) => list.map((p) => [...p, 1]);
export const CELL_ATOMS = {
  sc: A(corners), bcc: A([...corners, [0.5, 0.5, 0.5]]), fcc: A([...corners, ...faces]),
  nacl: [...B([...corners, ...faces]), ...A([...mids, [0.5, 0.5, 0.5]])], cscl: [...B(corners), ...A([[0.5, 0.5, 0.5]])], zns: [...B([...corners, ...faces]), ...A(tetra)],
};
const share = (p) => p.slice(0, 3).reduce((s, v) => s * (v === 0 || v === 1 ? 0.5 : 1), 1);
/** Atoms that belong to one cell, per kind: a corner counts 1/8, an edge 1/4, a face 1/2. */
export const countAtoms = (cell) => [0, 1].map((k) => CELL_ATOMS[cell].filter((p) => p[3] === k).reduce((s, p) => s + share(p), 0));
const SAMPLE = { sc: ["Po", 168, 209], bcc: ["Fe", 124, 55.845], fcc: ["Cu", 128, 63.546] };
const METALS = { bcc: [["Fe", 124, 55.845], ["Na", 186, 22.99], ["K", 227, 39.098], ["W", 137, 183.84], ["V", 131, 50.942]], fcc: [["Cu", 128, 63.546], ["Al", 143.1, 26.982], ["Ag", 144, 107.87], ["Ni", 124.5, 58.693], ["Au", 144, 196.97]], sc: [["Po", 168, 209]] };

export function unitcell(host) {
  const svg = h("svg:svg", { viewBox: "-190 -180 380 360", class: "tool-svg", style: { touchAction: "none", cursor: "grab", maxWidth: "430px", margin: "0 auto" }, role: "img", tabindex: "0", "aria-label": t("Döndürülebilen birim hücre. Ok tuşlarıyla da döner.", "A unit cell you can turn, also with the arrow keys.") }), info = h("div", { class: "tool-body" }), metalBox = h("div", { class: "btn-row" });
  let yaw = 0.6, pitch = 0.42, metal;
  const draw = () => {
    const S = 170, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), P = ([x, y, z]) => { const a = x - 0.5, b = y - 0.5, c = z - 0.5, u = a * cy + c * sy, w = -a * sy + c * cy; return [u * S, (b * cp - w * sp) * S, b * sp + w * cp]; };
    const type = cell.value, full = size.value, ionic = type.length > 3, r0 = { sc: 0.5, bcc: Math.sqrt(3) / 4, fcc: Math.sqrt(2) / 4, nacl: 0.16, cscl: 0.33, zns: 0.15 }[type], r1 = { nacl: 0.33, cscl: 0.45, zns: 0.32 }[type] ?? r0, scale = 0.25 + 0.75 * full;
    const items = CELL_ATOMS[type].map((p) => { const [x, y, z] = P(p); return { z, el: h("svg:circle", { cx: x, cy: y, r: (p[3] ? r1 : r0) * S * scale * (1 + z * 0.12), fill: p[3] ? "var(--anion)" : ionic ? "var(--cation)" : share(p) === 1 ? "var(--s2)" : share(p) === 0.5 ? "var(--s3)" : "var(--accent)", "fill-opacity": full > 0.8 ? 0.82 : 0.95, stroke: "var(--surface)", "stroke-width": 1.5 }) }; });
    for (const a of corners) for (const b of corners) if (a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) === 1 && a.join() < b.join()) { const [x1, y1, z1] = P(a), [x2, y2, z2] = P(b); items.push({ z: (z1 + z2) / 2 - 0.01, el: h("svg:line", { x1, y1, x2, y2, class: "ln", opacity: 0.7 }) }); }
    svg.replaceChildren(...items.sort((a, b) => a.z - b.z).map((x) => x.el));
  };
  const paint = () => {
    const type = cell.value;
    if (type.length > 3) {
      const [cat, an] = countAtoms(type), T = { nacl: ["6 : 6", t("Cl⁻ yüzey merkezli kübik; Na⁺ bütün sekizyüzlü boşluklarda.", "Cl⁻ is face-centred cubic; Na⁺ is in all the octahedral holes.")], cscl: ["8 : 8", t("Cl⁻ köşelerde, Cs⁺ küpün ortasında. Aynı tür iyon olmadığı için iç merkezli kübik değildir.", "Cl⁻ at the corners, Cs⁺ in the middle. The two ions differ, so it is not body-centred cubic.")], zns: ["4 : 4", t("S²⁻ yüzey merkezli kübik; Zn²⁺ dörtyüzlü boşlukların yarısında.", "S²⁻ is face-centred cubic; Zn²⁺ is in half of the tetrahedral holes.")] }[type];
      show(info, stats([[t("Hücredeki katyon", "Cations per cell"), String(cat)], [t("Hücredeki anyon", "Anions per cell"), String(an)], [t("Koordinasyon", "Coordination"), T[0], null, true]]), h("p", { class: "say" }, T[1]));
    } else {
      const [sym, r, M] = METALS[type].find(([s]) => s === metal.value) ?? SAMPLE[type], c = cubicCell(type, r, M), sum = { sc: "8 × ⅛ = 1", bcc: "8 × ⅛ + 1 = 2", fcc: "8 × ⅛ + 6 × ½ = 4" }[type], edge = { sc: "a = 2r", bcc: "a√3 = 4r", fcc: "a√2 = 4r" }[type];
      show(info, stats([[t("Hücredeki atom", "Atoms per cell"), String(c.atoms), sum, true], [t("Koordinasyon sayısı", "Coordination number"), String(c.cn)], [t("Dolu hacim", "Filled volume"), `${fix(100 * c.filled, 0)} %`]]),
        h("p", { class: "say" }, `${sym}: r = ${fmt(r)} pm, ${edge} → a = ${fmt(c.edge, 4)} pm; d = ${c.atoms} × ${fix(M, 2)} / (6${t(",", ".")}022 × 10²³ × a³) = `, h("b", {}, `${fmt(c.density)} g/cm³`)));
    }
    draw();
  };
  const load = () => { const type = cell.value; metal = type.length > 3 ? null : select({ label: t("Metal", "Metal"), options: METALS[type].map(([s]) => [s, s]), value: METALS[type][0][0], onChange: paint }); metalBox.replaceChildren(...(metal ? [metal.el] : [])); paint(); };
  const cell = select({ label: t("Yapı", "Structure"), options: [["sc", t("basit kübik", "simple cubic")], ["bcc", t("iç merkezli kübik", "body-centred cubic")], ["fcc", t("yüzey merkezli kübik", "face-centred cubic")], ["nacl", t("NaCl yapısı", "NaCl structure")], ["cscl", t("CsCl yapısı", "CsCl structure")], ["zns", t("ZnS (çinko blend)", "ZnS (zinc blende)")]], value: "fcc", onChange: load }), size = slider({ label: t("Atom boyu", "Atom size"), min: 0, max: 1, step: 0.05, value: 0.35, format: (v) => (v > 0.97 ? t("birbirine değiyor", "touching") : `${Math.round(100 * v)} %`), onInput: draw });
  let from = null;
  svg.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener("pointermove", (e) => { if (!from) return; yaw += (e.clientX - from[0]) * 0.01; pitch = Math.max(-1.4, Math.min(1.4, pitch + (e.clientY - from[1]) * 0.01)); from = [e.clientX, e.clientY]; draw(); });
  for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => { from = null; });
  svg.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (!d) return; e.preventDefault(); yaw += d[0]; pitch = Math.max(-1.4, Math.min(1.4, pitch + d[1])); draw(); });
  tool(host, { title: t("Birim hücreyi çevirin", "Turn the unit cell"), sub: t("Sürükleyin. Mor köşe (⅛), yeşil yüzey (½), turuncu iç atomdur (1).", "Drag it. Violet is a corner (⅛), green a face (½), orange an inner atom (1)."), controls: [cell.el, metalBox, size.el], body: [h("div", { class: "tool-row" }, svg, info)] });
  load();
}
