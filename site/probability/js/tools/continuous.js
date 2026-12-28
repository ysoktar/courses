// Two continuous variables, functions of a variable, sums, and how two variables move together.
import { h, t, fix, tool, slider, select, choice, stats, show, chart, sample } from "../../../shared/js/ui.js";
import { integral } from "../../../shared/js/stats/num.js";
import * as D from "../../../shared/js/stats/dist.js";
import { PLANES, CUTS } from "../lib/planes.js";
import { GS, XS, imageDensity, parts } from "../lib/derived.js";
import { bars, fmt, pr, s, shape } from "../../../shared/js/stats/plot.js";

/** P of a cut, by adding up slices. */
export const massOf = (pl, cut, c) => integral((x) => { const [a, b] = cut.keep(x, c)(...pl.y(x)); return b > a ? integral((y) => pl.f(x, y), a, b, 2) : 0; }, ...pl.x, 400);
export const marginal = (pl, x) => (x < pl.x[0] || x > pl.x[1] ? 0 : integral((y) => pl.f(x, y), ...pl.y(x), 4));
/** A joint density seen from above. data-plane, data-cut, data-c */
export function plane(host) {
  const names = (host.dataset.planes ?? Object.keys(PLANES).join()).split(","), out = h("div", { class: "tool-body" });
  const paint = () => {
    const pl = PLANES[which.value], cut = CUTS[event.value], c = C.value, x0 = X.value, S = 300, lo = pl.x[0], w = pl.x[1] - lo, at = (x, y) => [18 + ((x - lo) / w) * (S - 36), S - 18 - ((y - lo) / w) * (S - 36)], n = 40, d = (S - 36) / n;
    const most = Math.max(...Array.from({ length: 400 }, (_, i) => { const x = lo + ((i % 20) + 0.5) / 20 * w, y = lo + (Math.floor(i / 20) + 0.5) / 20 * w, [a, b] = pl.y(x); return y >= a && y <= b ? pl.f(x, y) : 0; }));
    const cells = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = lo + ((i + 0.5) / n) * w, y = lo + ((j + 0.5) / n) * w, [a, b] = pl.y(x); if (y < a || y > b) continue; const [p, q] = cut.keep(x, c)(a, b), [X0, Y0] = at(x, y); cells.push(s("rect", { x: X0 - d / 2, y: Y0 - d / 2, width: d + 0.3, height: d + 0.3, class: y >= p && y <= q && q > p ? "hot" : "cool", "fill-opacity": (0.12 + (0.75 * pl.f(x, y)) / most).toFixed(2) })); }
    const [a, b] = pl.y(x0), fx = marginal(pl, x0), [u0, v0] = at(x0, a), [, v1] = at(x0, b), mass = massOf(pl, cut, c), top = Math.max(...sample((x) => marginal(pl, x), ...pl.x, 60).map((q) => q[1])) * 1.15;
    show(out, h("div", { class: "tool-row" }, s("svg", { viewBox: `0 0 ${S} ${S}`, class: "tool-svg plane", role: "img", "aria-label": pl.text }, cells, s("line", { x1: 18, x2: S - 10, y1: at(0, Math.max(lo, 0))[1], y2: at(0, Math.max(lo, 0))[1], class: "ln thin" }), s("line", { x1: at(Math.max(lo, 0), 0)[0], x2: at(Math.max(lo, 0), 0)[0], y1: 8, y2: S - 18, class: "ln thin" }), s("text", { x: S - 14, y: S - 4, class: "mut" }, "x"), s("text", { x: 4, y: 16, class: "mut" }, "y"), s("line", { x1: u0, x2: u0, y1: v0, y2: v1, class: "ln slice" })),
      h("div", {}, chart({ narrow: true, height: 200, x: { label: "x", min: lo, max: pl.x[1] }, y: { label: "f(x)", min: 0, max: top }, series: [{ name: t("X'in marjinali", "marginal of X"), color: "var(--s1)", points: sample((x) => marginal(pl, x), ...pl.x, 120) }], marks: [{ x: x0, y: fx, color: "var(--s8)" }] }),
        fx > 1e-9 && b > a ? chart({ narrow: true, height: 200, x: { label: "y", min: lo, max: pl.x[1] }, y: { label: "f(y | x)", min: 0, max: Math.max(...sample((y) => pl.f(x0, y) / fx, a, b, 30).map((q) => q[1])) * 1.2 }, series: [{ name: "f", color: "var(--s8)", area: true, points: [[a, 0], ...sample((y) => pl.f(x0, y) / fx, a, b, 60), [b, 0]] }] }) : h("p", { class: "small muted" }, t("Bu dilimin yoğunluğu 0.", "This slice has density 0.")))),
      stats([[`P(${t(...cut.name).replace("c", fix(c, 2))})`, pr(mass), t("turuncu bölgenin üstündeki hacim", "the volume above the orange part"), true], [t(`f(x = ${fix(x0, 2)})`, `f(x = ${fix(x0, 2)})`), fmt(fx, 3), t("dilimin alanı", "the area of the slice")], [`E[Y | X = ${fix(x0, 2)}]`, fx > 1e-9 ? fmt(integral((y) => (y * pl.f(x0, y)) / fx, a, b), 3) : "–"]]), h("p", { class: "small muted" }, pl.text));
  };
  const setup = () => { const pl = PLANES[which.value], r = CUTS[event.value].c; const mk = slider({ label: "c", min: r[0], max: r[1], step: 0.01, value: Number(host.dataset.c ?? r[2]), format: (v) => fix(v, 2), onInput: paint }); C.el.replaceWith(mk.el); C = mk; const x = slider({ label: t("dilim x", "slice x"), min: pl.x[0], max: pl.x[1], step: 0.01, value: pl.x[0] + 0.6 * (pl.x[1] - pl.x[0]), format: (v) => fix(v, 2), onInput: paint }); X.el.replaceWith(x.el); X = x; delete host.dataset.c; paint(); };
  const which = select({ label: t("Yoğunluk", "Density"), options: names.map((k) => [k, t(...PLANES[k].name)]), value: names[0], onChange: setup }), event = select({ label: t("Olay", "Event"), options: Object.entries(CUTS).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.cut ?? "below", onChange: setup });
  let C = { el: h("span", {}) }, X = { el: h("span", {}) };
  tool(host, { title: host.dataset.title ?? t("Birleşik yoğunluğa yukarıdan bakış", "A joint density from above"), sub: t("Koyu yer daha yoğun. Olayı ve kırmızı dilimi kaydırın.", "Darker means denser. Move the event and the red slice."), controls: [which.el, event.el, C.el, X.el], body: [out] });
  setup();
}

/** Y = g(X). data-x, data-g: names in lib/derived.js */
export function derived(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const X = XS[dx.value], g = GS[dg.value], d = X.d;
    if (!g.ok(d)) { show(out, h("p", { class: "say no" }, t(...g.need))); return; }
    const im = imageDensity(d, g), y = im.lo + pos.value * (im.hi - im.lo), set = parts(d, g, y), Fy = set.reduce((q, [a, b]) => q + d.cdf(b) - d.cdf(a), 0), [x0, x1] = [Math.max(d.view[0], d.lo), Math.min(d.view[1], d.hi)], rnd = D.source(11), ys = Array.from({ length: 6000 }, () => g.f(d.draw(rnd)));
    show(out, h("div", { class: "tool-row" }, chart({ narrow: true, height: 230, x: { label: "x", min: x0, max: x1 }, y: { label: "y = g(x)", min: im.lo, max: im.hi }, regions: set.map(([a, b]) => ({ x0: a, x1: b, label: "" })), guides: [{ y, label: `y = ${fmt(y, 3)}` }], series: [{ name: "g", color: "var(--s1)", points: sample(g.f, x0 + 1e-4 * (x1 - x0), x1 - 1e-4 * (x1 - x0), 300) }] }), shape(ys, [im.lo, im.hi], im.f, { x: "y", n: 32, guide: { x: y, label: "" }, narrow: true })),
      stats([[`F_Y(y) = P(g(X) ≤ y)`.replace("_Y", "ʏ"), pr(Fy), t("boyalı x'lerin olasılığı", "the probability of the shaded x"), true], ["f(y)", fmt(im.f(y), 3), t("F'nin eğimi", "the slope of F")]]), h("p", { class: "small muted" }, `${t(...X.name)}; ${t(...g.name)}. ${t(...(g.rule?.[dx.value] ?? ["", ""]))}`));
  };
  const dx = select({ label: "X", options: Object.entries(XS).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.x ?? "unit", onChange: paint }), dg = select({ label: "Y = g(X)", options: Object.entries(GS).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.g ?? "square", onChange: paint }), pos = slider({ label: "y", min: 0.01, max: 0.99, step: 0.01, value: 0.35, format: () => "", onInput: paint });
  tool(host, { title: host.dataset.title ?? t("X'ten Y = g(X)'e", "From X to Y = g(X)"), sub: t("y'yi kaydırın: g(x) ≤ y olan x'ler boyanır; olasılıkları F'yi verir.", "Move y: the x with g(x) ≤ y are shaded, and their probability gives F."), controls: [dx.el, dg.el, pos.el], body: [out] });
  paint();
}

const THROWS = { die: [["zar", "a die"], [1, 2, 3, 4, 5, 6], [1, 1, 1, 1, 1, 1]], coin: [["0 ya da 1", "0 or 1"], [0, 1], [1, 1]], skew: [["1, 2, 3 (½, ⅓, ⅙)", "1, 2, 3 (½, ⅓, ⅙)"], [1, 2, 3], [3, 2, 1]], tetra: [["dört yüzlü zar", "four-sided die"], [1, 2, 3, 4], [1, 1, 1, 1]] };
const CURVES = { unit: [["U(0, 1)", "U(0, 1)"], D.uniform(0, 1)], wide: [["U(0, 2)", "U(0, 2)"], D.uniform(0, 2)], ramp: [["f = 2x, 0–1", "f = 2x, 0–1"], D.pieces([[0, 1, (x) => 2 * x]])], exp: [["Exp(1)", "Exp(1)"], D.exponential(1)] };
export const convolved = (f, g, z) => { const lo = Math.max(f.lo, z - Math.min(g.hi, 1e9)), hi = Math.min(f.hi, z - g.lo); return hi > lo ? integral((x) => f.p(x) * g.p(z - x), lo, hi, 24) : 0; };
/** The distribution of X + Y: turn one over, slide it, add the products. data-mode: discrete or continuous */
export function convolve(host) {
  const cont = host.dataset.mode === "continuous", out = h("div", { class: "tool-body" }), src = cont ? CURVES : THROWS;
  const paint = () => {
    const A = src[a.value], B = src[b.value];
    if (!cont) {
      const [, xs, p] = A, [, ys, q] = B, sp = p.reduce((m, n) => m + n), sq = q.reduce((m, n) => m + n), lo = xs[0] + ys[0], hi = xs.at(-1) + ys.at(-1), z = lo + Math.round(pos.value * (hi - lo)), pz = (v) => xs.reduce((m, x, i) => m + (p[i] / sp) * ((q[ys.indexOf(v - x)] ?? 0) / sq), 0);
      const terms = xs.flatMap((x, i) => (ys.includes(z - x) ? [`${p[i]}/${sp} · ${q[ys.indexOf(z - x)]}/${sq}`] : [])), from = Math.min(xs[0], z - ys.at(-1)), to = Math.max(xs.at(-1), z - ys[0]), range = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      show(out, h("div", { class: "scroll-x" }, h("table", { class: "simple nums conv" }, h("tbody", {}, h("tr", {}, h("th", {}, "x"), range.map((x) => h("td", {}, x))), h("tr", {}, h("th", {}, "p(x)"), range.map((x) => h("td", { class: xs.includes(x) ? "a" : "" }, xs.includes(x) ? `${p[xs.indexOf(x)]}/${sp}` : ""))), h("tr", {}, h("th", {}, `q(${z} − x)`), range.map((x) => h("td", { class: ys.includes(z - x) ? "b" : "" }, ys.includes(z - x) ? `${q[ys.indexOf(z - x)]}/${sq}` : "")))))), bars({ items: Array.from({ length: hi - lo + 1 }, (_, i) => ({ x: lo + i, p: pz(lo + i), on: lo + i === z })), x: "z", height: 210 }), stats([[`P(Z = ${z})`, pr(pz(z)), terms.join(" + "), true]]));
      return;
    }
    const f = A[1], g = B[1], top = Math.min(f.hi, 5) + Math.min(g.hi, 5), z = pos.value * top, lo = -1, view = [lo, top], cap = 2.2, pts = sample((v) => convolved(f, g, v), 0, top, 90), prod = (x) => f.p(x) * g.p(z - x);
    show(out, chart({ x: { label: "x", min: view[0], max: view[1] }, y: { label: t("yoğunluk", "density"), min: 0, max: cap }, height: 220, series: [{ name: t("çarpım", "product"), color: "var(--s2)", area: true, points: sample(prod, ...view, 400) }, { name: "f(x)", color: "var(--s1)", points: sample(f.p, ...view, 400) }, { name: "g(z − x)", color: "var(--s8)", dash: true, points: sample((x) => g.p(z - x), ...view, 400) }] }),
      chart({ x: { label: "z", min: view[0], max: view[1] }, y: { label: "f_Z(z)".replace("_Z", ""), min: 0, max: Math.max(...pts.map((q) => q[1])) * 1.15 }, height: 200, series: [{ name: "Z = X + Y", color: "var(--s1)", points: [[lo, 0], ...pts] }], marks: [{ x: z, y: convolved(f, g, z), color: "var(--s8)" }] }), stats([[`f(z = ${fix(z, 2)})`, fmt(convolved(f, g, z), 3), t("çarpımın altındaki alan", "the area under the product"), true]]));
  };
  const opt = Object.entries(src).map(([k, v]) => [k, t(...v[0])]), a = select({ label: "X", options: opt, value: host.dataset.a ?? opt[0][0], onChange: paint }), b = select({ label: "Y", options: opt, value: host.dataset.b ?? opt[0][0], onChange: paint }), pos = slider({ label: "z", min: 0, max: 1, step: 0.01, value: 0.4, format: () => "", onInput: paint });
  tool(host, { title: t("Ters çevir, kaydır, çarp, topla", "Flip, slide, multiply, add"), sub: t("X ve Y bağımsız. z'yi kaydırın: hangi (x, z − x) çiftleri katkı veriyor?", "X and Y are independent. Slide z: which pairs (x, z − x) contribute?"), controls: [a.el, b.el, pos.el], body: [out] });
  paint();
}

/** A cloud of points; its covariance and correlation. */
export function cloud(host) {
  const out = h("div", { class: "tool-body" }), KINDS = {
    line: [t("doğrusal", "linear"), (r, u, v) => [u, r * u + Math.sqrt(Math.max(0, 1 - r * r)) * v]], bend: [t("Y = X² gibi", "like Y = X²"), (r, u, v) => [u, (u * u - 1) * 0.9 + 0.25 * v]], ring: [t("halka", "a ring"), (r, u, v) => { const m = Math.hypot(u, v) || 1; return [(1.7 * u) / m + 0.1 * u, (1.7 * v) / m + 0.1 * v]; }], stairs: [t("artan ama eğri", "rising but bent"), (r, u, v) => [u, Math.exp(u) - 1.6 + 0.15 * v]] };
  const paint = () => {
    const rnd = D.source(77), z = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), pts = Array.from({ length: 260 }, () => { const u = z(), v = z(); return KINDS[kind.value][1](R.value, u, v); }), n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, cov = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / n, sx = Math.sqrt(pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0) / n), sy = Math.sqrt(pts.reduce((a, p) => a + (p[1] - my) ** 2, 0) / n), k = scale.value;
    R.el.hidden = kind.value !== "line"; const X = (v) => 170 + v * 45, Y = (v) => 150 - v * 42;
    show(out, h("div", { class: "tool-row" }, s("svg", { viewBox: "0 0 340 300", class: "tool-svg", role: "img", "aria-label": t("nokta bulutu", "a cloud of points") }, s("line", { x1: X(mx), x2: X(mx), y1: 5, y2: 295, class: "ln thin dash" }), s("line", { x1: 5, x2: 335, y1: Y(my), y2: Y(my), class: "ln thin dash" }), pts.map(([a, b]) => s("circle", { cx: X(a), cy: Y(b), r: 3, class: (a - mx) * (b - my) > 0 ? "b1" : "b2", "fill-opacity": 0.75 }))),
      stats([["Cov(X, Y)", fmt(cov * k, 3), t("mavi noktalar artırır, turuncular azaltır", "blue points raise it, orange ones lower it")], [t("korelasyon ρ", "correlation ρ"), fix(cov / sx / sy, 3), "Cov / (σx·σy)", true], ["σx, σy", `${fmt(sx * k, 3)}, ${fmt(sy, 3)}`]])));
  };
  const kind = choice({ label: t("Biçim", "Shape"), options: Object.entries(KINDS).map(([k, v]) => [k, v[0]]), value: host.dataset.shape ?? "line", onChange: paint }), R = slider({ label: "ρ", min: -1, max: 1, step: 0.05, value: 0.7, format: (v) => fix(v, 2), onInput: paint }), scale = choice({ label: t("X'in birimi", "Unit of X"), options: [[1, "m"], [100, "cm"]], value: 1, onChange: paint });
  tool(host, { title: t("Kovaryans ve korelasyon", "Covariance and correlation"), sub: t("Birimi değiştirin: hangisi değişiyor, hangisi aynı kalıyor?", "Change the unit: which one changes and which one stays?"), controls: [kind.el, R.el, scale.el], body: [out] });
  paint();
}
