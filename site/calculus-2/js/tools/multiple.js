// Tools for multiple integrals: boxes under a surface, regions and the order of integration, polar cells, solids, the three systems of coordinates.
import { h, t, tool, slider, select, choice, field, show } from "../../../shared/js/ui.js";
import { compile, parse, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { iterated } from "../lib/fields.js";
import { brick, sheet, space } from "../lib/space.js";
import { REGIONS } from "../regions.js";

const at = (s) => { try { return compile(parse(String(s), ""), "")(); } catch { return NaN; } }, PI = Math.PI, line = (s) => m(s, "p");
const cells = (a, b, k) => Array.from({ length: k }, (_, i) => [a + ((b - a) * i) / k, a + ((b - a) * (i + 1)) / k]);
/** 1/24, 8π/3 ≈ 8.3776, 0.86466 */
const long = (x) => { for (let d = 13; d <= 420; d++) { const p = Math.round(x * d); if (p && Math.abs(p) < 2000 && Math.abs(p / d - x) < 1e-11 * Math.max(1, Math.abs(x))) return `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${d}}`; } return null; };
const valueTex = (x) => { const a = long(x) && /\./.test(exactly(x)) ? long(x) : exactly(x), q = /\./.test(exactly(x / PI)) ? long(x / PI) ?? "." : exactly(x / PI); return !/\./.test(a) ? a : /^-?(\d+|\\frac\{\d+\}\{\d+\})$/.test(q) ? `${q === "1" ? "" : q}\\pi \\approx ${n(x, 4)}` : n(x, 5); };

/** Bricks under a surface over a rectangle */
export function bricks(host) {
  const d = host.dataset, F = formula({ label: "f(x, y) =", name: "f(x, y)", vars: "xy", value: d.f ?? "4-x^2/2-y^2/2", onRead: () => paint(), examples: (d.examples ?? "4-x^2/2-y^2/2;1+x y;6-x-2y;x^2+y;2+sin(3x)").split(";") }), ends = [["a", "0"], ["b", "2"], ["c", "0"], ["d", "2"]].map(([k, v]) => field({ label: `${k} =`, value: d[k] ?? v, width: 4, onInput: () => paint() })), N = slider({ label: t("bölme sayısı", "divisions"), min: 1, max: 14, step: 1, value: 4, format: (q) => `${q} × ${q}`, onInput: () => paint() }), say = h("div", { class: "big-f" });
  let items = [], box = [[0, 1], [0, 1], [0, 1]]; const view = space({ box: () => box, make: () => items, height: 370, yaw: -0.65, pitch: 0.45 });
  const paint = () => {
    const [a, b, c, e] = ends.map((q) => at(q.value)); if (!F.now || !(a < b) || !(c < e)) return; const f = F.now.f, k = N.value; let S = 0, lo = 0, hi = 0; items = [];
    for (const [p, q] of cells(a, b, k)) for (const [r, s] of cells(c, e, k)) { const z = f((p + q) / 2, (r + s) / 2); if (!Number.isFinite(z)) continue; S += z * (q - p) * (s - r); lo = Math.min(lo, z); hi = Math.max(hi, z); items.push(...brick([p, q], [r, s], [Math.min(0, z), Math.max(0, z)], { color: z >= 0 ? "var(--s3)" : "var(--s8)" })); }
    const top = sheet(f, [a, b], [c, e], { n: 14, alpha: 0.3 }).map((q) => ({ ...q, bias: -500 })); for (const q of top) for (const p of q.face) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); } items.push(...top); box = [[a, b], [c, e], [lo, hi]]; view.paint();
    const I = iterated((x, y) => f(x, y), [[() => a, () => b], [() => c, () => e]]), body = F.now.ast.k === "+" ? `\\left(${tex(F.now.ast)}\\right)` : tex(F.now.ast);
    show(say, line(`\\(${t(`\\text{${k * k} kutunun hacmi}`, `\\text{volume of ${k * k} boxes}`)} = ${n(S, 4)}\\)`), line(`\\(\\int_{${exactly(a)}}^{${exactly(b)}}\\int_{${exactly(c)}}^{${exactly(e)}} ${body}\\,dy\\,dx = \\int_{${exactly(c)}}^{${exactly(e)}}\\int_{${exactly(a)}}^{${exactly(b)}} ${body}\\,dx\\,dy = ${valueTex(I)}\\)`));
  };
  tool(host, { title: t("Yüzeyin altına kutular", "Boxes under a surface"), sub: t("Her kutunun yüksekliği, tabanının ortasındaki f değeridir. Eksenin altındaki kutular eksi sayılır.", "The height of each box is the value of f above the middle of its base. Boxes below the floor count as negative."), controls: [F.el, ...ends.map((q) => q.el), N.el], body: [view.el, say] });
  paint();
}

/** One region, two ways to describe it */
export function region(host) {
  const names = (host.dataset.only ?? Object.keys(REGIONS).join(";")).split(";"), P = select({ label: t("Bölge", "Region"), options: names.map((k) => [k, t(...REGIONS[k].name)]), value: host.dataset.case ?? names[0], onChange: () => { F.value = REGIONS[P.value].f; paint(); } }), W = choice({ label: t("İlk alınan integral", "First integral"), options: [["y", t("dy: dikey şerit", "dy: vertical strip")], ["x", t("dx: yatay şerit", "dx: horizontal strip")]], value: host.dataset.first ?? "y", onChange: () => paint() }), S = slider({ label: t("şeridi kaydırın", "slide the strip"), min: 0.02, max: 0.98, step: 0.01, value: 0.4, format: () => "", onInput: () => paint() }), F = formula({ label: "f(x, y) =", name: "f", vars: "xy", value: REGIONS[P.value].f, onRead: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const R = REGIONS[P.value], dy = W.value === "y", parts = dy ? R.dydx : R.dxdy, fn = (s, v) => compile(parse(s, v), v), a = at(parts[0][0]), b = at(parts.at(-1)[1]), u = a + (b - a) * S.value, now = parts.find((q) => u <= at(q[1]) + 1e-12), v = dy ? "x" : "y", lo = fn(now[2], v)(u), hi = fn(now[3], v)(u);
    const edge = R.dydx.flatMap(([p, q, g]) => { const [s, w] = [at(p), at(q)]; return Array.from({ length: 61 }, (_, i) => { const x = s + ((w - s) * i) / 60; return [x, fn(g, "x")(x)]; }); }), roof = R.dydx.flatMap(([p, q, , g]) => { const [s, w] = [at(p), at(q)]; return Array.from({ length: 61 }, (_, i) => { const x = s + ((w - s) * i) / 60; return [x, fn(g, "x")(x)]; }); }), all = [...edge, ...roof.toReversed()].map((q) => q.map((z) => (Number.isFinite(z) ? z : 0))), X = all.map((q) => q[0]), Y = all.map((q) => q[1]), w = (Math.max(...X) - Math.min(...X)) * 0.22, e = (Math.max(...Y) - Math.min(...Y)) * 0.2;
    show(pic, plane({ view: [Math.min(0, ...X) - w, Math.max(...X) + w, Math.min(0, ...Y) - e, Math.max(...Y) + e], height: 350, width: 470, read: false, items: [{ path: all, close: true, fill: "var(--s1)", color: "var(--s1)" }, dy ? { seg: [u, lo, u, hi], color: "var(--s2)", arrow: true } : { seg: [lo, u, hi, u], color: "var(--s2)", arrow: true }, { at: dy ? [u, lo] : [lo, u], color: "var(--s2)", label: dy ? "" : "", open: true }, { at: dy ? [u, hi] : [hi, u], color: "var(--s2)" }, { seg: dy ? [a, 0, b, 0] : [0, a, 0, b], color: "var(--s3)" }] }));
    if (!F.now) return; const T = (s, q) => tex(parse(s, q)), f = F.now.f, body = F.now.ast.k === "+" ? `\\left(${tex(F.now.ast)}\\right)` : tex(F.now.ast), one = (q, k) => { const o = k ? "x" : "y"; return `\\int_{${T(q[0], "")}}^{${T(q[1], "")}}\\int_{${T(q[2], o)}}^{${T(q[3], o)}} ${body}\\,${k ? "dy\\,dx" : "dx\\,dy"}`; }, sum = (l, k) => l.map((q) => one(q, k)).join(" + "), val = (l, k) => l.reduce((s, q) => s + iterated((p, r) => (k ? f(p, r) : f(r, p)), [[() => at(q[0]), () => at(q[1])], [fn(q[2], k ? "x" : "y"), fn(q[3], k ? "x" : "y")]], 5), 0), I = val(parts, dy);
    show(say, line(t(`${dy ? "Dikey" : "Yatay"} şerit \\(${dy ? "y" : "x"} = ${T(now[2], v)}\\) üzerinde girer, \\(${dy ? "y" : "x"} = ${T(now[3], v)}\\) üzerinde çıkar.`, `The ${dy ? "vertical" : "horizontal"} strip enters at \\(${dy ? "y" : "x"} = ${T(now[2], v)}\\) and leaves at \\(${dy ? "y" : "x"} = ${T(now[3], v)}\\).`)), line(`\\(${sum(parts, dy)} = ${valueTex(I)}\\)`), h("p", { class: "small muted" }, t("Öteki sırayla:", "In the other order:")), line(`\\(${sum(dy ? R.dxdy : R.dydx, !dy)}\\)`), R.note ? line(t(...R.note)) : null);
  };
  tool(host, { title: t("Bir bölge, iki tarif", "One region, two descriptions"), sub: t("Şeridin girdiği ve çıktığı eğriler içteki sınırlar, kaydığı aralık (yeşil) dıştaki sınırlardır.", "The curves where the strip enters and leaves are the inner limits; the stretch it slides over (green) gives the outer ones."), controls: [P.el, W.el, S.el, F.el], body: [pic, say] });
  paint();
}

/** Polar cells: why the r is there */
export function polarCells(host) {
  const d = host.dataset, F = formula({ label: "f(r, θ) =", name: "f", vars: "rθ", value: d.f ?? "1", onRead: () => paint(), examples: (d.examples ?? "1;4-r^2;r cos(theta);e^(-r^2);r^2").split(";") }), R = ["a", "b"].map((k, i) => field({ label: i ? t("r sonu", "r to") : t("r başı", "r from"), value: d[k] ?? ["0", "2"][i], width: 4, onInput: () => paint() })), G = ["c", "d"].map((k, i) => field({ label: i ? t("θ sonu", "θ to") : t("θ başı", "θ from"), value: d[k] ?? ["0", "pi/2"][i], width: 5, onInput: () => paint() })), N = slider({ label: t("bölme sayısı", "divisions"), min: 1, max: 12, step: 1, value: 4, format: (q) => `${q} × ${q}`, onInput: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const [a, b] = R.map((q) => at(q.value)), [c, e] = G.map((q) => at(q.value)); if (!F.now || !(a < b) || !(c < e) || a < 0) return; const f = F.now.f, k = N.value, P = (r, g) => [r * Math.cos(g), r * Math.sin(g)], arc = (r, u, w, rev) => { const l = Array.from({ length: 13 }, (_, i) => P(r, u + ((w - u) * i) / 12)); return rev ? l.toReversed() : l; }; let S = 0; const it = [], rs = cells(a, b, k), gs = cells(c, e, k);
    rs.forEach(([p, q], i) => gs.forEach(([u, w], j) => { const r = (p + q) / 2; S += f(r, (u + w) / 2) * r * (q - p) * (w - u); const hot = i === k - 1 && j === 0; it.push({ path: [...arc(p, u, w), ...arc(q, u, w, true)], close: true, fill: hot ? "var(--s2)" : "var(--s1)", color: hot ? "var(--s2)" : "var(--s1)", thin: true }); }));
    show(pic, plane({ view: [Math.min(0, ...arc(b, c, e).map((q) => q[0])) - b * 0.15, Math.max(0, ...arc(b, c, e).map((q) => q[0])) + b * 0.2, Math.min(0, ...arc(b, c, e).map((q) => q[1])) - b * 0.15, Math.max(0, ...arc(b, c, e).map((q) => q[1])) + b * 0.15], height: 350, width: 460, equal: true, read: false, items: it }));
    const [p, q] = rs.at(-1), dg = (e - c) / k, r = (p + q) / 2, I = iterated((x, y) => f(x, y) * x, [[() => a, () => b], [() => c, () => e]], 6), s = tex(F.now.ast);
    show(say, line(t(`Turuncu hücre: \\(\\Delta r = ${n(q - p, 3)}\\), yay \\(r\\,\\Delta\\theta = ${n(r, 3)} \\cdot ${n(dg, 3)} = ${n(r * dg, 3)}\\), alan \\(r\\,\\Delta r\\,\\Delta\\theta = ${n(r * dg * (q - p), 4)}\\).`, `The orange cell: \\(\\Delta r = ${n(q - p, 3)}\\), arc \\(r\\,\\Delta\\theta = ${n(r, 3)} \\cdot ${n(dg, 3)} = ${n(r * dg, 3)}\\), area \\(r\\,\\Delta r\\,\\Delta\\theta = ${n(r * dg * (q - p), 4)}\\).`)), line(`\\(${t("\\text{toplam}", "\\text{sum}")} = ${n(S, 4)}, \\qquad \\int_{${valueTex(c).split(" \\approx")[0]}}^{${valueTex(e).split(" \\approx")[0]}}\\int_{${exactly(a)}}^{${exactly(b)}} ${s === "1" ? "" : F.now.ast.k === "+" ? `\\left(${s}\\right)` : s}\\, r\\,dr\\,d\\theta = ${valueTex(I)}\\)`));
  };
  tool(host, { title: t("Kutupsal hücreler", "Polar cells"), sub: t("Aynı Δr ve Δθ ile dıştaki hücre içtekinden büyüktür: alanı r ile orantılı.", "With the same Δr and Δθ an outer cell is larger than an inner one: its area is proportional to r."), controls: [F.el, ...R.map((q) => q.el), ...G.map((q) => q.el), N.el], body: [pic, say] });
  paint();
}

const sys = {
  box: { name: ["kartezyen (x, y, z)", "Cartesian (x, y, z)"], c: [["x", 0, 2, 1], ["y", 0, 2, 1], ["z", 0, 2, 1]], d: [0.5, 0.5, 0.5], p: (x, y, z) => [x, y, z], vol: () => 1, tex: "dV = dx\\,dy\\,dz", say: (x, y, z) => `(x, y, z) = (${n(x, 2)}${t(";\\, ", ", ")}${n(y, 2)}${t(";\\, ", ", ")}${n(z, 2)})` },
  cyl: { name: ["silindirik (r, θ, z)", "cylindrical (r, θ, z)"], c: [["r", 0, 2, 1.2], ["θ", 0, 2 * PI, 0.7], ["z", 0, 2, 0.8]], d: [0.45, PI / 6, 0.5], p: (r, g, z) => [r * Math.cos(g), r * Math.sin(g), z], vol: (r) => r, tex: "dV = r\\,dz\\,dr\\,d\\theta", say: (r, g, z) => `x = r\\cos\\theta = ${n(r * Math.cos(g), 2)}, \\quad y = r\\sin\\theta = ${n(r * Math.sin(g), 2)}, \\quad z = ${n(z, 2)}` },
  sph: { name: ["küresel (ρ, φ, θ)", "spherical (ρ, φ, θ)"], c: [["ρ", 0, 2.2, 1.5], ["φ", 0, PI, 0.9], ["θ", 0, 2 * PI, 0.7]], d: [0.45, PI / 9, PI / 6], p: (p, f, g) => [p * Math.sin(f) * Math.cos(g), p * Math.sin(f) * Math.sin(g), p * Math.cos(f)], vol: (p, f) => p * p * Math.sin(f), tex: "dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta", say: (p, f, g) => `x = \\rho\\sin\\varphi\\cos\\theta = ${n(p * Math.sin(f) * Math.cos(g), 2)}, \\quad y = \\rho\\sin\\varphi\\sin\\theta = ${n(p * Math.sin(f) * Math.sin(g), 2)}, \\quad z = \\rho\\cos\\varphi = ${n(p * Math.cos(f), 2)}` },
};
/** The small brick of each system of coordinates */
export function coords(host) {
  let k = host.dataset.kind ?? "cyl", v = sys[k].c.map((q) => q[3]); const pick = choice({ label: t("Koordinatlar", "Coordinates"), options: Object.entries(sys).map(([q, o]) => [q, t(...o.name)]), value: k, onChange: (q) => { k = q; v = sys[k].c.map((o) => o[3]); build(); paint(); } }), dials = h("div", { class: "fig-controls" }), say = h("div", { class: "big-f" });
  const build = () => show(dials, sys[k].c.map(([name, a, b], i) => slider({ label: name, min: a, max: b, step: name === "θ" || name === "φ" ? PI / 36 : 0.05, value: v[i], format: (q) => (name === "θ" || name === "φ" ? `${nt((q * 180) / PI, 0)}°` : nt(q, 2)), onInput: (q) => { v[i] = q; paint(); } }).el));
  const view = space({ box: () => (k === "sph" ? [[-2.2, 2.2], [-2.2, 2.2], [-2.2, 2.2]] : k === "cyl" ? [[-2.2, 2.2], [-2.2, 2.2], [0, 2.5]] : [[0, 2.5], [0, 2.5], [0, 2.5]]), equal: true, height: 390, yaw: -0.8, pitch: 0.42, make: () => {
    const S = sys[k], d = S.d, out = [], g = (f, a, b, m1 = 8) => Array.from({ length: m1 + 1 }, (_, i) => f(a + ((b - a) * i) / m1)), P = S.p, [a, b, c] = v, [A, B, C] = v.map((q, i) => q + d[i]), M = 6;
    const wall = (f, look) => { for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) out.push({ face: [f(i / M, j / M), f((i + 1) / M, j / M), f((i + 1) / M, (j + 1) / M), f(i / M, (j + 1) / M)], edge: false, ...look }); }, mix = (p, q, u) => p + (q - p) * u;
    for (const s of [a, A]) wall((u, w) => P(s, mix(b, B, u), mix(c, C, w)), { color: "var(--s2)" }); for (const s of [b, B]) wall((u, w) => P(mix(a, A, u), s, mix(c, C, w)), { color: "var(--s3)" }); for (const s of [c, C]) wall((u, w) => P(mix(a, A, u), mix(b, B, w), s), { color: "var(--s4)" });
    const q = P(a, b, c), O = [0, 0, 0], foot = [q[0], q[1], 0], ln = (path, color, dash) => out.push({ path, color, dash, width: 2, over: true });
    const low = k === "sph" ? -2.2 : 0; out.push({ path: [[0, 0, low], [0, 0, 2.4]], color: "var(--axis)", width: 1.4 }, { path: [[0, 0, 0], [2.3, 0, 0]], color: "var(--axis)", width: 1.4 }, { path: [[0, 0, 0], [0, 2.3, 0]], color: "var(--axis)", width: 1.4 });
    if (k !== "box") { ln([O, foot], "var(--s2)"); ln(g((u) => [0.6 * Math.cos(u), 0.6 * Math.sin(u), 0], 0, k === "cyl" ? b : c, 24), "var(--s3)"); } ln([foot, q], "var(--text-2)", true); if (k === "sph") { ln([O, q], "var(--s1)"); ln(g((u) => P(0.7, u, c), 0, b, 20), "var(--s4)"); }
    if (k !== "box") out.push({ path: g((u) => (k === "cyl" ? P(a, u, 0) : P(a, PI / 2, u)), 0, 2 * PI, 48), color: "var(--border-strong)", width: 1.3 });
    if (k === "sph") out.push({ path: g((u) => P(a, u, c), 0, PI, 32), color: "var(--border-strong)", width: 1.3 });
    out.push({ dot: q }); return out;
  } });
  const paint = () => { const S = sys[k]; view.paint(); show(say, line(`\\(${S.say(...v)}\\)`), line(`\\(${S.tex}\\)${k === "box" ? "" : t(`; bu noktada çarpan \\(${n(S.vol(...v), 3)}\\)`, `; at this point the factor is \\(${n(S.vol(...v), 3)}\\)`)}`)); };
  build(); tool(host, { title: t("Üç koordinat sistemi, üç tuğla", "Three systems, three bricks"), sub: t("Tuğlanın kenarları koordinatları azıcık artırınca çıkar. Merkezden uzaklaştıkça büyür: hacim çarpanı buradan gelir.", "The edges of the brick come from raising each coordinate a little. Away from the centre it grows: this is where the factor comes from."), controls: [pick.el], body: [dials, view.el, say] });
  paint();
}

const SOLID = {
  tetra: { name: ["düzlemin altındaki dörtyüzlü", "tetrahedron under a plane"], box: [[0, 3], [0, 2], [0, 6]], x: [0, 3], y: [() => 0, (x) => 2 - (2 * x) / 3], z: [() => 0, (x, y) => 6 - 2 * x - 3 * y], t: ["0", "3", "0", "2-2x/3", "0", "6-2x-3y"], say: ["2x + 3y + z = 6 düzleminin altında, birinci sekizde birlikte.", "Under the plane 2x + 3y + z = 6, in the first octant."] },
  wedge: { name: ["y = x² ile kesilen kama", "a wedge cut by y = x²"], box: [[-1, 1], [0, 1], [0, 1]], x: [-1, 1], y: [(x) => x * x, () => 1], z: [() => 0, (x, y) => 1 - y], t: ["-1", "1", "x^2", "1", "0", "1-y"], say: ["Taban y = x² ile y = 1 arasında, tavan z = 1 − y.", "The floor lies between y = x² and y = 1, the ceiling is z = 1 − y."] },
  bowl: { name: ["iki paraboloit arasında", "between two paraboloids"], box: [[-1.42, 1.42], [-1.42, 1.42], [0, 4]], x: [-Math.SQRT2, Math.SQRT2], y: [(x) => -Math.sqrt(Math.max(0, 2 - x * x)), (x) => Math.sqrt(Math.max(0, 2 - x * x))], z: [(x, y) => x * x + y * y, (x, y) => 4 - x * x - y * y], t: ["-sqrt(2)", "sqrt(2)", "-sqrt(2-x^2)", "sqrt(2-x^2)", "x^2+y^2", "4-x^2-y^2"], say: ["z = x² + y² ile z = 4 − x² − y² arasında; gölge, x² + y² ≤ 2 dairesi. Silindirik koordinatta çok daha kısa.", "Between z = x² + y² and z = 4 − x² − y²; the shadow is the disc x² + y² ≤ 2. Much shorter in cylindrical coordinates."] },
  prism: { name: ["eğik tavanlı prizma", "a prism with a slanting roof"], box: [[0, 2], [0, 2], [0, 4]], x: [0, 2], y: [() => 0, (x) => x], z: [() => 0, (x, y) => 4 - x - y / 2], t: ["0", "2", "0", "x", "0", "4-x-y/2"], say: ["Taban, y = x'in altındaki üçgen.", "The floor is the triangle under y = x."] },
};
/** A solid, its shadow and a column from floor to ceiling */
export function columns(host) {
  const P = select({ label: t("Cisim", "Solid"), options: Object.entries(SOLID).map(([k, q]) => [k, t(...q.name)]), value: host.dataset.case ?? "tetra", onChange: () => paint() }), U = slider({ label: "x", min: 0.03, max: 0.97, step: 0.01, value: 0.35, format: (q) => { const [a, b] = SOLID[P.value].x; return nt(a + (b - a) * q, 2); }, onInput: () => paint() }), W = slider({ label: "y", min: 0.03, max: 0.97, step: 0.01, value: 0.4, format: (q) => { const S = SOLID[P.value], x = S.x[0] + (S.x[1] - S.x[0]) * U.value; return nt(S.y[0](x) + (S.y[1](x) - S.y[0](x)) * q, 2); }, onInput: () => paint() }), say = h("div", { class: "big-f" });
  const view = space({ box: () => SOLID[P.value].box, height: 380, yaw: -0.65, pitch: 0.42, make: () => {
    const S = SOLID[P.value], out = [], N = 18, z0 = S.box[2][0], X = cells(...S.x, N), sheetOf = (f, look) => { for (const [p, q] of X) for (let j = 0; j < N; j++) { const c = (x, k) => { const [a, b] = [S.y[0](x), S.y[1](x)], y = a + ((b - a) * k) / N; return [x, y, f(x, y)]; }; out.push({ face: [c(p, j), c(q, j), c(q, j + 1), c(p, j + 1)], edge: false, ...look }); } };
    sheetOf(() => z0, { color: "var(--s4)", alpha: 0.5 }); sheetOf(S.z[0], { color: "var(--s2)", alpha: 0.45 }); sheetOf(S.z[1], { color: "var(--s1)", alpha: 0.45 });
    for (const e of [0, 1]) for (const [p, q] of X) { const [a, b] = [S.y[e](p), S.y[e](q)]; if (S.z[1](p, a) - S.z[0](p, a) > 1e-6 || S.z[1](q, b) - S.z[0](q, b) > 1e-6) out.push({ face: [[p, a, S.z[0](p, a)], [q, b, S.z[0](q, b)], [q, b, S.z[1](q, b)], [p, a, S.z[1](p, a)]], color: "var(--s1)", alpha: 0.25, edge: false }); }
    const x = S.x[0] + (S.x[1] - S.x[0]) * U.value, [a, b] = [S.y[0](x), S.y[1](x)], y = a + (b - a) * W.value, d = (S.box[0][1] - S.box[0][0]) * 0.03, e = (S.box[1][1] - S.box[1][0]) * 0.03; out.push(...brick([x - d, x + d], [y - e, y + e], [S.z[0](x, y), S.z[1](x, y)], { color: "var(--s3)", bias: -0.3 }), { path: [[x, a, z0], [x, b, z0]], color: "var(--s8)", width: 3, over: true }); return out;
  } });
  const paint = () => {
    U.value = Number(U.value); W.value = Number(W.value); view.paint(); const S = SOLID[P.value], T = (i, q) => tex(parse(S.t[i], q)), x = S.x[0] + (S.x[1] - S.x[0]) * U.value, y = S.y[0](x) + (S.y[1](x) - S.y[0](x)) * W.value, I = iterated((p, q) => S.z[1](p, q) - S.z[0](p, q), [[() => S.x[0], () => S.x[1]], [(p) => S.y[0](p), (p) => S.y[1](p)]], 8);
    show(say, h("p", {}, t(...S.say)), line(t(`Yeşil sütun \\(z = ${T(4, "xy")}\\) tabanından \\(z = ${T(5, "xy")}\\) tavanına çıkar; bu noktada boyu \\(${n(S.z[1](x, y) - S.z[0](x, y), 2)}\\).`, `The green column rises from the floor \\(z = ${T(4, "xy")}\\) to the ceiling \\(z = ${T(5, "xy")}\\); here it is \\(${n(S.z[1](x, y) - S.z[0](x, y), 2)}\\) high.`)), line(`\\(V = \\int_{${T(0, "")}}^{${T(1, "")}}\\int_{${T(2, "x")}}^{${T(3, "x")}}\\int_{${T(4, "xy")}}^{${T(5, "xy")}} dz\\,dy\\,dx = ${valueTex(I)}\\)`));
  };
  tool(host, { title: t("Gölge ve sütun", "Shadow and column"), sub: t("Önce sütun (dz), sonra kırmızı çizgi boyunca sütunlar (dy), sonra çizgiyi kaydırmak (dx).", "First the column (dz), then columns along the red line (dy), then the line is moved (dx)."), controls: [P.el, U.el, W.el], body: [view.el, say] });
  paint();
}

/** Any iterated integral, worked out numerically: for checking one's own set-up */
export function calculator(host) {
  const d = host.dataset, KINDS = { xy: ["dy dx", "xy", ["x", "y"]], yx: ["dx dy", "yx", ["y", "x"]], rt: ["dr dθ", "θr", ["θ", "r"]], xyz: ["dz dy dx", "xyz", ["x", "y", "z"]], cyl: ["dz dr dθ", "θrz", ["θ", "r", "z"]], sph: ["dρ dφ dθ", "θφρ", ["θ", "φ", "ρ"]] };
  let k = d.kind ?? "xy"; const pick = select({ label: t("Sıra (içten dışa)", "Order (inside out)"), options: Object.entries(KINDS).map(([q, v]) => [q, v[0]]), value: k, onChange: (q) => { k = q; build(START[k]); } }), START = { xy: ["x y", "0", "1", "x^2", "x"], yx: ["x y", "0", "1", "y", "sqrt(y)"], rt: ["r", "0", "2pi", "0", "2"], xyz: ["1", "0", "1", "0", "1-x", "0", "1-x-y"], cyl: ["r", "0", "2pi", "0", "2", "r^2", "4"], sph: ["rho^2 sin(phi)", "0", "2pi", "0", "pi/2", "0", "1"] };
  const form = h("div", { class: "fig-controls" }), say = h("div", { class: "big-f" }); let F, L = [];
  const build = (v) => { const vars = KINDS[k][2]; F = formula({ label: t("integralin içi", "integrand"), name: "", vars: KINDS[k][1], value: v[0], onRead: () => paint() }); L = vars.flatMap((x, i) => [0, 1].map((e) => field({ label: e ? `… ${x} …` : x, value: v[1 + 2 * i + e], width: 8, onInput: () => paint() }))); L.forEach((q, i) => { q.el.querySelector(".ctl-label").textContent = `${vars[i >> 1]} ${i % 2 ? t("sonu", "to") : t("başı", "from")}`; }); show(form, F.el, L.map((q) => q.el)); paint(); };
  const paint = () => {
    if (!F.now) return; const vars = KINDS[k][1]; let asts; try { asts = L.map((q, i) => parse(q.value, vars.slice(0, i >> 1))); } catch { show(say, h("p", { class: "say no" }, t("Sınırlardan biri okunamadı. İçteki sınırlar yalnız daha dıştaki değişkenleri içerebilir.", "One of the limits cannot be read. Inner limits may only contain variables further out."))); return; }
    const f = asts.map((a, i) => compile(a, vars.slice(0, i >> 1))), lim = vars.split("").map((_, i) => [f[2 * i], f[2 * i + 1]]), I = iterated(F.now.f, lim, vars.length > 2 ? 3 : 6), T = asts.map(tex), names = { θ: "\\theta", φ: "\\varphi", ρ: "\\rho" }, body = F.now.ast.k === "+" ? `\\left(${tex(F.now.ast)}\\right)` : tex(F.now.ast), out = [...vars].map((x) => `d${names[x] ?? x}`).toReversed().join("\\,");
    show(say, line(`\\(${lim.map((_, i) => `\\int_{${T[2 * i]}}^{${T[2 * i + 1]}}`).join("")} ${body}\\,${out} = ${Number.isFinite(I) ? valueTex(I) : "?"}\\)`), Number.isFinite(I) ? null : h("p", { class: "say no" }, t("İçerideki fonksiyon bölgenin bir kısmında tanımsız.", "The integrand has no value on part of the region.")));
  };
  tool(host, { title: t("Katlı integral denetleyicisi", "A checker for multiple integrals"), sub: t("Kurduğunuz integrali yazın, sayısal değerini görün. Kutupsal ve küreselde hacim çarpanını siz yazarsınız.", "Type the integral you set up and see its numerical value. In polar and spherical coordinates you type the extra factor yourself."), controls: [pick.el], body: [form, say] });
  build([...(d.f ? [d.f, ...d.limits.split(";")] : START[k])]);
}
