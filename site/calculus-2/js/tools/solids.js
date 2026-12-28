// Tools for volumes, lengths and surfaces: slices, discs, washers, tubes, bands, chords.
import { h, t, tool, slider, select, choice, field, show } from "../../../shared/js/ui.js";
import { ONE, add, compile, diff, num, parse, pow, sub, tex, v } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { integral } from "../../../shared/js/stats/num.js";
import { space } from "../lib/space.js";

const cells = (a, b, k) => Array.from({ length: k }, (_, i) => [a + ((b - a) * i) / k, a + ((b - a) * (i + 1)) / k]);
const range = (f, a, b) => { const l = Array.from({ length: 81 }, (_, i) => f(a + ((b - a) * i) / 80)).filter(Number.isFinite); return [Math.min(...l), Math.max(...l)]; };
const limits = (host, a, b, paint) => [field({ label: "a =", value: host.dataset.a ?? String(a), width: 5, onInput: paint }), field({ label: "b =", value: host.dataset.b ?? String(b), width: 5, onInput: paint })];
/** A limit may be typed as pi/2 or sqrt(2) */
const at = (s) => { try { return compile(parse(String(s), ""), "")(); } catch { return NaN; } };
const swatch = (c, s) => h("span", {}, h("i", { class: "sw", style: { background: c } }), s);
/** 2, 2/3 or 2.0944 = 2π/3 */
const piValue = (x) => { const q = exactly(x / Math.PI); return /^-?(\d+|\\frac\{\d+\}\{\d+\})$/.test(q) && x ? `${q === "1" ? "" : q}\\pi \\approx ${n(x, 4)}` : n(x, 4); };

const SHAPES = {
  square: { name: ["kare", "square"], area: (s) => s * s, tex: (s) => `${s}^2`, cut: (s) => [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].map(([u, w]) => [u * s, w * s]) },
  semi: { name: ["yarım daire", "semicircle"], area: (s) => (Math.PI * s * s) / 8, tex: (s) => `\\frac{\\pi}{8}${s}^2`, cut: (s) => Array.from({ length: 17 }, (_, i) => [(-Math.cos((Math.PI * i) / 16) * s) / 2, (Math.sin((Math.PI * i) / 16) * s) / 2]) },
  equi: { name: ["eşkenar üçgen", "equilateral triangle"], area: (s) => (Math.sqrt(3) / 4) * s * s, tex: (s) => `\\frac{\\sqrt3}{4}${s}^2`, cut: (s) => [[-s / 2, 0], [s / 2, 0], [0, (Math.sqrt(3) / 2) * s]] },
  right: { name: ["dik kenarı tabanda olan ikizkenar dik üçgen", "isosceles right triangle, a leg on the base"], area: (s) => (s * s) / 2, tex: (s) => `\\frac12${s}^2`, cut: (s) => [[-s / 2, 0], [s / 2, 0], [-s / 2, s]] },
};
/** Slices of a known shape on a base between two curves */
export function slab(host) {
  const table = h("div", { class: "big-f" });
  const F = formula({ label: swatch("var(--s1)", t("üst kenar", "upper edge")), value: host.dataset.f ?? "sqrt(4-x^2)", name: "y", onRead: () => paint() }), G = formula({ label: swatch("var(--s2)", t("alt kenar", "lower edge")), value: host.dataset.g ?? "-sqrt(4-x^2)", name: "y", onRead: () => paint() }), [A, B] = limits(host, -2, 2, () => paint());
  const S = select({ label: t("Kesit", "Slice"), options: Object.entries(SHAPES).map(([k, q]) => [k, t(...q.name)]), value: host.dataset.shape ?? "square", onChange: () => paint() }), N = slider({ label: t("dilim sayısı", "slices"), min: 2, max: 30, step: 1, value: 8, format: String, onInput: () => paint() });
  let faces = [], box = [[-1, 1], [-1, 1], [0, 1]]; const view = space({ box: () => box, make: () => faces, equal: true, height: 350, yaw: -0.5, pitch: 0.5 });
  const paint = () => {
    const a = at(A.value), b = at(B.value); if (!F.now || !G.now || !(a < b)) return; const f = F.now.f, g = G.now.f, shape = SHAPES[S.value], k = N.value, w = (x) => { const q = f(x) - g(x); return Number.isFinite(q) ? q : 0; };
    let sum = 0; faces = [];
    for (const [p, q] of cells(a, b, k)) {
      const x = (p + q) / 2, s = Math.abs(w(x)), mid = (f(x) + g(x)) / 2, c = shape.cut(s); sum += shape.area(s) * (q - p); if (!(s > 1e-9)) continue;
      const front = c.map(([u, z]) => [p, mid + u, z]), back = c.map(([u, z]) => [q, mid + u, z]);
      faces.push({ face: front, color: "var(--s3)" }, { face: back, color: "var(--s3)" }, ...c.map((_, i) => { const j = (i + 1) % c.length; return { face: [front[i], front[j], back[j], back[i]], color: "var(--s3)", edge: c.length > 5 ? false : undefined }; }));
    }
    const edge = (fn, color) => ({ path: Array.from({ length: 61 }, (_, i) => { const x = a + ((b - a) * i) / 60, y = fn(x); return [x, Number.isFinite(y) ? y : 0, 0]; }), color, width: 3 }); faces.push(edge(f, "var(--s1)"), edge(g, "var(--s2)"));
    const ys = [...range(f, a, b), ...range(g, a, b)], tall = Math.max(...Array.from({ length: 60 }, (_, i) => shape.cut(Math.abs(w(a + ((b - a) * i) / 59))).reduce((z, q) => Math.max(z, q[1]), 0))); box = [[a, b], [Math.min(...ys), Math.max(...ys)], [0, tall || 1]]; view.paint();
    const V = integral((x) => shape.area(Math.abs(w(x))), a, b, 60), s = tex(sub(F.now.ast, G.now.ast));
    show(table, m(`\\(${t("\\text{taban uzunluğu}", "\\text{length of the base}")}\\; s = ${s}, \\qquad A(x) = ${shape.tex(`\\left(${s}\\right)`)}\\)`, "p"), m(`\\(${t("\\text{dilimlerin toplamı}", "\\text{sum of the slices}")} = ${n(sum, 4)}, \\qquad V = \\int_{${exactly(a)}}^{${exactly(b)}} A(x)\\,dx = ${S.value === "semi" ? piValue(V) : exactly(V, 4)}\\)`, "p"));
  };
  tool(host, { title: t("Tabanı belli, kesiti belli cisim", "A solid with a known base and known slices"), sub: t("Kesit, x eksenine dik durur. Dilim sayısını artırın, cismi döndürün; toplam integrale yaklaşır.", "Each slice stands perpendicular to the x axis. Use more slices and turn the solid; the sum approaches the integral."), controls: [F.el, G.el, A.el, B.el, S.el, N.el], body: [view.el, table] });
  paint();
}

/** A region turned about a line: discs, washers, tubes, or only its surface */
export function revolve(host) {
  const d = host.dataset, surface = d.method === "surface", flat = h("div", {}), say = h("div", { class: "big-f" });
  const F = formula({ label: swatch("var(--s1)", "f(x) ="), value: d.f ?? "2-x^2/8", onRead: () => paint(), examples: d.examples?.split(";") ?? [] }), G = surface ? null : formula({ label: swatch("var(--s2)", "g(x) ="), name: "g(x)", value: d.g ?? "0", onRead: () => paint() }), [A, B] = limits(host, 0, 4, () => paint());
  const ax = (d.axis ?? "y=0").split("="), axis = choice({ label: t("Dönme ekseni", "Axis"), options: [["y", "y ="], ["x", "x ="]], value: ax[0], onChange: () => paint() }), K = field({ label: "", value: ax[1], number: true, width: 4, onInput: () => paint() }); K.input.setAttribute("aria-label", t("eksenin yeri", "place of the axis"));
  const N = slider({ label: surface ? t("şerit sayısı", "bands") : t("dilim sayısı", "slices"), min: 1, max: 40, step: 1, value: Number(d.n ?? 8), format: String, onInput: () => paint() }), part = slider({ label: t("ne kadarı dönsün?", "how far is it turned?"), min: 60, max: 360, step: 10, value: 360, format: (q) => `${q}°`, onInput: () => paint() });
  let items = [], box = [[0, 1], [0, 1], [0, 1]]; const view = space({ box: () => box, make: () => items, equal: true, height: 330, width: 400, yaw: -0.45, pitch: 0.3, axes: false });
  const paint = () => {
    const a = at(A.value), b = at(B.value), k = K.value; if (!F.now || (G && !G.now) || !(a < b) || !Number.isFinite(k)) return;
    const f = F.now.f, g = G?.now.f ?? (() => 0), across = axis.value === "y", N0 = N.value, turn = part.value, cellsOf = cells(a, b, N0), ok = (y) => (Number.isFinite(y) ? y : 0);
    // the solid is drawn with its axis along x (axis y = k) or upright (axis x = k)
    const [lo, hi] = [Math.min(...range(f, a, b), ...(G ? range(g, a, b) : [k])), Math.max(...range(f, a, b), ...(G ? range(g, a, b) : [k]))], cross = across ? k > lo + 1e-6 && k < hi - 1e-6 && G : k > a + 1e-6 && k < b - 1e-6;
    const R = across ? Math.max(Math.abs(hi - k), Math.abs(lo - k)) : Math.max(Math.abs(a - k), Math.abs(b - k)), pad = Math.max((b - a) * 0.18, 0.3), py = Math.max((hi - lo) * 0.15, 0.25);
    const strip = cellsOf[Math.floor(N0 * 0.6)] ?? cellsOf[0], sx = (strip[0] + strip[1]) / 2;
    show(flat, plane({ view: [Math.min(a, across ? a : k, 0) - pad, Math.max(b, across ? b : k) + pad, Math.min(lo, across ? k : 0, 0) - py, Math.max(hi, across ? k : 0) + py], height: 330, width: 420, items: [...(G ? [{ area: f, g, from: a, to: b, color: "var(--s3)" }, { box: [strip[0], g(sx), strip[1], f(sx)], color: "var(--s4)", soft: 0.6 }] : cellsOf.map(([p, q]) => ({ seg: [p, ok(f(p)), q, ok(f(q))], color: "var(--s4)" }))), { f, color: "var(--s1)", from: G ? undefined : a, to: G ? undefined : b }, ...(G ? [{ f: g, color: "var(--s2)" }] : []), { line: across ? [0, k, 0] : [k, 0, Infinity], color: "var(--s8)", dash: true }, { text: t("eksen", "axis"), ...(across ? { x: a + (b - a) * 0.12, y: k } : { x: k, y: Math.max(hi, 0) + py * 0.6 }), dy: -6 }] }));
    // a piece between two radii, from place p to place q of the axis; only `turn` degrees of it
    items = []; const steps = Math.max(6, Math.round((34 * turn) / 360)), open = turn < 360;
    const point = (u, r, w) => (across ? [u, r * Math.sin(w), r * Math.cos(w)] : [r * Math.cos(w), r * Math.sin(w), u]), arc = (p, r0, q, r1, color) => { for (let i = 0; i < steps; i++) { const w = ((turn * Math.PI) / 180) * (i / steps), z = ((turn * Math.PI) / 180) * ((i + 1) / steps); items.push({ face: [point(p, r0, w), point(q, r1, w), point(q, r1, z), point(p, r0, z)], color, edge: false }); } };
    const tube = (p, q, r0, r1, color = "var(--s1)") => { arc(p, r1, q, r1, color); if (r0 > 1e-6) arc(p, r0, q, r0, "var(--s2)"); arc(p, r0, p, r1, color); arc(q, r0, q, r1, color); if (open) for (const w of [0, (turn * Math.PI) / 180]) items.push({ face: [point(p, r0, w), point(p, r1, w), point(q, r1, w), point(q, r0, w)], color: "var(--s4)" }); };
    let sum = 0; const y = (x) => [ok(f(x)), ok(g(x))];
    for (const [p, q] of cellsOf) {
      const x = (p + q) / 2, [u, w] = y(x);
      if (surface) { const r0 = Math.abs(across ? ok(f(p)) - k : p - k), r1 = Math.abs(across ? ok(f(q)) - k : q - k), l = Math.hypot(q - p, ok(f(q)) - ok(f(p))); sum += Math.PI * (r0 + r1) * l; if (across) arc(p, r0, q, r1, "var(--s1)"); else arc(ok(f(p)), r0, ok(f(q)), r1, "var(--s1)"); } else if (across) { const r = [Math.abs(u - k), Math.abs(w - k)].sort((s, z) => s - z); if (r[1] > 1e-6) { tube(p, q, r[0], r[1]); sum += Math.PI * (r[1] ** 2 - r[0] ** 2) * (q - p); } } else { const r = [Math.abs(p - k), Math.abs(q - k)].sort((s, z) => s - z); if (Math.abs(u - w) > 1e-6) { tube(Math.min(u, w), Math.max(u, w), r[0], r[1]); sum += 2 * Math.PI * Math.abs(x - k) * Math.abs(u - w) * (q - p); } }
    }
    box = across ? [[a, b], [-R, R], [-R, R]] : [[-R, R], [-R, R], [lo, hi]]; items.push({ path: across ? [[a - pad, 0, 0], [b + pad, 0, 0]] : [[0, 0, lo - py], [0, 0, hi + py]], color: "var(--s8)", dash: true, width: 2 }); view.paint();
    const X = v("x"), fa = F.now.ast, ga = G?.now.ast, rad = (q) => tex(sub(q, num(String(k)))), sq = (s) => (/^(\\sqrt\{.*\}|[a-z0-9])$/.test(s) ? `${/^\\/.test(s) ? `\\left(${s}\\right)` : s}^2` : `\\left(${s}\\right)^2`), wr = (s) => (/[+-]/.test(s.slice(1)) || s.startsWith("-") ? `\\left(${s}\\right)` : s);
    let line, V, how;
    if (surface) { const e = diff(fa), fp = compile(e), r = across ? rad(fa) : tex(sub(X, num(String(k)))); V = integral((x) => 2 * Math.PI * Math.abs((across ? f(x) : x) - k) * Math.hypot(1, fp(x)), a, b, 200); how = t("Şeritlerin toplamı", "Sum of the bands"); line = `S = \\int_{${exactly(a)}}^{${exactly(b)}} 2\\pi\\,${wr(r)}\\sqrt{1+\\left(${tex(e)}\\right)^2}\\,dx`; } else if (across) { V = integral((x) => Math.PI * Math.abs((ok(f(x)) - k) ** 2 - (ok(g(x)) - k) ** 2), a, b, 60); const x = (a + b) / 2, big = Math.abs(f(x) - k) >= Math.abs(g(x) - k) ? [fa, ga] : [ga, fa], r = rad(big[1]); how = r === "0" ? t("Disk yöntemi", "Discs") : t("Halka yöntemi", "Washers"); line = `V = \\pi\\int_{${exactly(a)}}^{${exactly(b)}} ${r === "0" ? sq(rad(big[0])) : `\\left[${sq(rad(big[0]))} - ${sq(r)}\\right]`}dx`; } else { V = integral((x) => 2 * Math.PI * Math.abs(x - k) * Math.abs(ok(f(x)) - ok(g(x))), a, b, 60); const x = (a + b) / 2, up = f(x) >= g(x) ? sub(fa, ga) : sub(ga, fa), r = k >= b ? sub(num(String(k)), X) : sub(X, num(String(k))); how = t("Kabuk yöntemi", "Shells"); line = `V = \\int_{${exactly(a)}}^{${exactly(b)}} 2\\pi\\,${wr(tex(r))}\\,${wr(tex(up))}\\,dx`; }
    show(say, cross ? h("p", { class: "say no" }, t("Eksen bölgenin içinden geçiyor: iki yandaki parçalar üst üste biner. Ekseni kenara alın.", "The axis runs through the region: the two sides would overlap. Move the axis to the edge.")) : [h("p", { class: "small muted" }, how), m(`\\(${line} = ${piValue(V)}\\)`, "p"), m(`\\(${t(`\\text{${N0} parçanın toplamı}`, `\\text{sum of ${N0} pieces}`)} = ${n(sum, 4)}\\)`, "p")]);
  };
  tool(host, { title: surface ? t("Dönen eğrinin yüzeyi", "The surface of a turning curve") : t("Döndürme atölyesi", "The turning workshop"), sub: surface ? t("Eğri küçük kirişlere bölünür; her kiriş dönünce bir şerit boyar.", "The curve is cut into short chords; each chord paints a band as it turns.") : t("Dilimler dx kalınlığında ve dik. Yatay eksende disk ya da halka, dikey eksende boru olurlar.", "The strips are upright and dx wide. About a horizontal axis they become discs or washers, about a vertical one tubes."), controls: [F.el, G?.el, A.el, B.el, h("div", { class: "ax-pair" }, axis.el, K.el), N.el, part.el].filter(Boolean), body: [h("div", { class: "pair" }, flat, view.el), say] });
  paint();
}

/** Chords along a curve */
export function arclen(host) {
  const pic = h("div", {}), table = h("div", { class: "scroll-x" }), say = h("div", { class: "big-f" }), F = formula({ label: "f(x) =", value: host.dataset.f ?? "x^2", onRead: () => paint(), examples: (host.dataset.examples ?? "x^2;x^(3/2);x^3/6+1/(2x);cosh(x);ln(x);sin(x)").split(";") }), [A, B] = limits(host, 0, 2, () => paint());
  const N = slider({ label: t("kiriş sayısı", "chords"), min: 1, max: 24, step: 1, value: 3, format: String, onInput: () => paint() });
  const len = (f, a, b, k) => cells(a, b, k).reduce((s, [p, q]) => s + Math.hypot(q - p, f(q) - f(p)), 0);
  const paint = () => {
    const a = at(A.value), b = at(B.value); if (!F.now || !(a < b)) return; const f = F.now.f, fp = diff(F.now.ast), g = compile(fp), [lo, hi] = range(f, a, b), w = (b - a) * 0.2, u = Math.max(0.4, (hi - lo) * 0.15), L = integral((x) => Math.hypot(1, g(x)), a, b, 300), under = tex(add(ONE, pow(fp, num(2))));
    if (!Number.isFinite(L) || !Number.isFinite(f(a) + f(b))) { show(say, h("p", { class: "say no" }, t("f ya da f′ bu aralığın bir yerinde tanımsız.", "f or f′ has no value somewhere on this interval."))); return; }
    const c = cells(a, b, N.value); show(pic, plane({ view: [a - w, b + w, Math.min(0, lo) - u, hi + u], height: 320, items: [{ f, color: "var(--s1)" }, ...c.map(([p, q]) => ({ seg: [p, f(p), q, f(q)], color: "var(--s2)" })), ...[a, ...c.map((q) => q[1])].map((x) => ({ at: [x, f(x)], color: "var(--s2)" }))] }));
    show(say, m(`\\(f'(x) = ${tex(fp)}, \\qquad L = \\int_{${exactly(a)}}^{${exactly(b)}} \\sqrt{${under}}\\,dx = ${exactly(L, 5)}\\)`, "p"), m(`\\(${t(`\\text{${N.value} kirişin toplamı}`, `\\text{sum of ${N.value} chords}`)} = ${n(len(f, a, b, N.value), 5)}\\)`, "p"));
    const list = [1, 2, 4, 10, 100]; show(table, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, h("th", {}, t("kiriş", "chords")), list.map((q) => h("th", {}, String(q))))), h("tbody", {}, h("tr", {}, h("td", {}, t("uzunluk", "length")), list.map((q) => h("td", {}, nt(len(f, a, b, q), 5)))))));
  };
  tool(host, { title: t("Kirişlerle uzunluk", "Length by chords"), sub: t("Kirişler hep eğriden kısadır; sayıları arttıkça toplam, eğrinin uzunluğuna alttan yaklaşır.", "Chords are always shorter than the curve; with more of them the sum comes up to the length from below."), controls: [F.el, A.el, B.el, N.el], body: [pic, say, table] });
  paint();
}
