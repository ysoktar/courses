// Two variables on paper: the region with its iso-line, a segment inside or outside a set, and what happens when one number of the model moves.
import { h, t, tool, slider, choice, select, stats, chart, fmt, button } from "../../../shared/js/ui.js";
import { F } from "../../../shared/js/stats/num.js";
import { cmp } from "../../../shared/js/lp/model.js";
import { corners, recession, window2 } from "../../../shared/js/lp/region.js";
import { sensitivity, solve } from "../../../shared/js/lp/simplex.js";
import { dec, editor, modelBox, plane, point, s, show, STATUS, LEGEND } from "../../../shared/js/lp/pictures.js";
import { parse } from "../../../shared/js/lp/model.js";

const twoBest = (m, r) => { if (r.status !== "optimal") return []; const P = corners(m).filter((p) => p.z.eq(r.z)); return P.length ? P.map((p) => p.x) : [r.x]; };
/** data-lp: the model, " ; " between lines; data-dots: corners|all; data-title */
export function region(host) {
  const out = h("div"), info = h("div"), iso = h("div", { class: "fig-controls" });
  let m, r, range;
  const draw = () => {
    const z = range ? range.value : undefined;
    show(out, plane(m, { z, best: twoBest(m, r), dots: host.dataset.dots ?? "corners", view: window2(m) }));
  };
  const load = (M) => {
    m = M; r = solve(m); const C = corners(m), free = recession(m).length > 0, zs = C.map((c) => c.z.value), best = r.status === "optimal" ? r.z.value : null, lo = Math.min(0, ...zs), hi = Math.max(0, ...zs), pad = (hi - lo || 10) * 0.25;
    range = slider({ label: t("Eş değer doğrusu: z =", "Iso-line: z ="), min: lo - pad, max: hi + pad, value: best === null ? (lo + hi) / 2 : lo + (hi - lo) * 0.45, format: (v) => fmt(v, 3), onInput: draw });
    show(iso, range.el, button(t("En iyiye götür", "Move to the optimum"), () => { if (best !== null) { range.value = best; draw(); } }, "small"));
    show(info, stats([[t("durum", "status"), STATUS[r.status], r.many ? t("birden çok en iyi nokta", "several optimal points") : free ? t("bölge sınırsız", "the region is unbounded") : undefined], r.status === "optimal" && ["z*", dec(r.z), `${m.names.join(", ")} = ${twoBest(m, r).map(point).join(" – ")}`, true]]),
      C.length > 0 && h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, [t("köşe", "corner"), "z"].map((x) => h("th", {}, x)))), h("tbody", {}, C.map((c) => h("tr", { class: r.status === "optimal" && c.z.eq(r.z) ? "best" : null }, h("th", {}, point(c.x)), h("td", {}, dec(c.z))))))));
    draw();
  };
  const ed = editor({ value: host.dataset.lp, onChange: load, n: 2 });
  tool(host, { title: host.dataset.title ?? t("Bölgeyi çizin, doğruyu kaydırın", "Draw the region, slide the line"), sub: t("Modeli değiştirebilirsiniz; bölge, köşeler ve en iyi nokta yeniden hesaplanır.", "Change the model: region, corners and optimum are worked out again."), controls: [ed.el], body: [iso, h("div", { class: "side" }, out, info)], note: LEGEND });
  load(ed.read());
}
const SETS = {
  polygon: [["çokgen", "a polygon"], (x, y) => x + y <= 9 && y <= 6 && x <= 7 && x >= 1 && y >= 1, (X, Y) => s("polygon", { class: "pl-region", points: [[1, 1], [7, 1], [7, 2], [3, 6], [1, 6]].map(([a, b]) => `${X(a)},${Y(b)}`).join(" ") })],
  disc: [["daire", "a disc"], (x, y) => (x - 5) ** 2 + (y - 4) ** 2 <= 9.0001, (X, Y) => s("ellipse", { class: "pl-region", cx: X(5), cy: Y(4), rx: X(3) - X(0), ry: Y(0) - Y(3) })],
  ell: [["L biçimi", "an L shape"], (x, y) => (x >= 1 && x <= 3.5 && y >= 1 && y <= 7) || (x >= 1 && x <= 8 && y >= 1 && y <= 3), (X, Y) => s("polygon", { class: "pl-region", points: [[1, 1], [8, 1], [8, 3], [3.5, 3], [3.5, 7], [1, 7]].map(([a, b]) => `${X(a)},${Y(b)}`).join(" ") })],
  whole: [["yalnız tam sayılar", "whole numbers only"], (x, y) => Math.abs(x - Math.round(x)) < 0.04 && Math.abs(y - Math.round(y)) < 0.04 && x + y <= 9.1, (X, Y) => Array.from({ length: 49 }, (_, k) => [1 + (k % 7), 1 + Math.floor(k / 7)]).filter(([a, b]) => a + b <= 9).map(([a, b]) => s("circle", { cx: X(a), cy: Y(b), r: 4, fill: "var(--s1)" }))],
};
/** Two points of a set and the segment between them. */
export function segment(host) {
  const out = h("div"), START = { polygon: [[2, 5], [6, 2]], disc: [[3, 5.5], [7, 3]], ell: [[2, 6], [7, 2]], whole: [[1, 6], [4, 1]] }; let P = START.polygon.map((p) => [...p]);
  const W = 440, H = 320, X = (v) => 30 + (v / 9) * (W - 45), Y = (v) => H - 25 - (v / 8) * (H - 40);
  const paint = () => {
    const [, inside, draw] = SETS[set.value], l = lam.value, at = [0, 1].map((k) => l * P[0][k] + (1 - l) * P[1][k]), ok = inside(...at), ends = P.every((p) => inside(...p));
    const cells = Array.from({ length: 80 }, (_, i) => { const mix = (u) => [0, 1].map((k) => u * P[0][k] + (1 - u) * P[1][k]), a = mix(i / 80), b = mix((i + 1) / 80), mid = mix((i + 0.5) / 80); return s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), "stroke-width": 3, stroke: inside(...mid) ? "var(--good)" : "var(--s8)" }); });
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg pl-svg pick", role: "img", "aria-label": t("Küme ve doğru parçası", "The set and the segment"), onpointerdown: (e) => { const b = svg.getBoundingClientRect(), x = ((((e.clientX - b.left) / b.width) * W - 30) / (W - 45)) * 9, y = ((H - 25 - ((e.clientY - b.top) / b.height) * H) / (H - 40)) * 8, k = Math.hypot(P[0][0] - x, P[0][1] - y) <= Math.hypot(P[1][0] - x, P[1][1] - y) ? 0 : 1; P[k] = set.value === "whole" ? [Math.round(x), Math.round(y)] : [x, y]; paint(); } }, draw(X, Y), cells, P.map((p, i) => [s("circle", { cx: X(p[0]), cy: Y(p[1]), r: 6, class: "pl-dot now" }), s("text", { x: X(p[0]) + 9, y: Y(p[1]) - 8, class: "ch-label" }, i ? "y" : "x")]), s("circle", { cx: X(at[0]), cy: Y(at[1]), r: 6, class: `pl-dot ${ok ? "best" : ""}` }));
    show(out, svg, h("p", { class: `say ${!ends ? "" : ok ? "ok" : "no"}` }, !ends ? t("Önce iki ucu da kümenin içine koyun.", "First put both ends inside the set.") : ok ? t(`λ = ${fmt(l, 2)}: ara nokta kümenin içinde.`, `λ = ${fmt(l, 2)}: the point between is inside.`) : t(`λ = ${fmt(l, 2)}: uçlar içeride ama ara nokta dışarıda. Küme dışbükey değil.`, `λ = ${fmt(l, 2)}: the ends are inside but the point between is not. The set is not convex.`)));
  };
  const set = select({ label: t("Küme", "Set"), options: Object.entries(SETS).map(([k, v]) => [k, t(...v[0])]), value: "polygon", onChange: (v) => { P = START[v].map((p) => [...p]); paint(); } }), lam = slider({ label: "λx + (1 − λ)y, λ =", min: 0, max: 1, step: 0.01, value: 0.5, format: (v) => fmt(v, 2), onInput: paint });
  tool(host, { title: t("Uçlar içerideyse arası da içeride mi?", "If the ends are inside, is everything between?"), sub: t("Kümeyi seçin; uçları taşımak için grafiğe dokunun.", "Choose a set; tap the picture to move the ends."), controls: [set.el, lam.el], body: [out] }); paint();
}
/** One number of a two-variable model moves. data-lp; data-what: c1, c2, b1, b2, …; data-from, data-to */
export function shift(host) {
  const base = parse(host.dataset.lp), out = h("div"), names = [...base.c.map((_, j) => [`c${j + 1}`, t(`${base.names[j]} katsayısı (kâr)`, `coefficient of ${base.names[j]}`)]), ...base.rows.map((_, i) => [`b${i + 1}`, t(`${i + 1}. kısıtın sağ tarafı`, `right side of constraint ${i + 1}`)])], r0 = solve(base), S = sensitivity(base, r0);
  let bar;
  const spot = (w) => [w[0] === "c", Number(w.slice(1)) - 1], put = (w, v) => { const [c, k] = spot(w); return c ? { ...base, c: base.c.map((x, j) => (j === k ? F(v) : x)) } : { ...base, rows: base.rows.map((x, i) => (i === k ? { ...x, b: F(v) } : x)) }; };
  const paint = () => {
    const w = what.value, v = bar.value, [isC, k] = spot(w), m = put(w, String(v)), r = solve(m), R = isC ? S.cost[k] : S.rhs[k], inside = (!R.lo || cmp(F(String(v)), R.lo) >= 0) && (!R.hi || cmp(F(String(v)), R.hi) <= 0);
    const [a, b] = span(w), pts = Array.from({ length: 81 }, (_, i) => { const u = a + ((b - a) * i) / 80, q = solve(put(w, u.toFixed(3))); return q.status === "optimal" ? [u, q.z.value] : null; }).filter(Boolean), zs = pts.map((p) => p[1]), lo = Math.min(...zs), hi = Math.max(...zs), pad = (hi - lo || 1) * 0.12;
    const limits = `${R.lo ? dec(R.lo) : "−∞"} … ${R.hi ? dec(R.hi) : "∞"}`;
    show(out, h("div", { class: "side" }, plane(m, { best: twoBest(m, r), z: r.z?.value, view: window2(put(w, String(span(w)[1]))) }), h("div", {}, chart({ x: { label: names.find((n) => n[0] === w)[1], min: a, max: b }, y: { label: "z*", min: lo - pad, max: hi + pad }, series: [{ name: "z*", color: "var(--s1)", points: pts }], marks: r.z ? [{ x: v, y: r.z.value }] : [], regions: [{ x0: R.lo?.value ?? a, x1: R.hi?.value ?? b, label: t("aynı taban", "same basis") }], height: 250, narrow: true }),
      stats([["z*", r.z ? dec(r.z) : "–", r.x ? `${base.names.join(", ")} = ${point(r.x)}` : STATUS[r.status], true], [isC ? t("köşe değişmez", "same corner") : t("gölge fiyat geçerli", "shadow price valid"), limits, isC ? t("bu katsayı aralığında", "for this coefficient") : t(`her birim z'yi ${dec(S.y[k])} değiştirir`, `each unit changes z by ${dec(S.y[k])}`)]]))),
      h("p", { class: "say" }, inside ? (isC ? t("Eğim değişse de en iyi köşe aynı; yalnız z değişiyor.", "The slope changes but the best corner stays; only z changes.") : t("Köşe kayıyor ama aynı iki doğrunun kesişimi: z düzgün, hep aynı eğimle değişiyor.", "The corner moves but it is the crossing of the same two lines: z changes at a constant rate.")) : isC ? t("Aralığın dışında: eş kâr doğrusu artık başka bir köşede kalıyor.", "Outside the range: the iso-line now leaves at another corner.") : t("Aralığın dışında: başka kısıtlar bağlıyor, gölge fiyat artık başka.", "Outside the range: other constraints bind and the shadow price is different.")));
  };
  const span = (w) => { const [isC, k] = spot(w), v = (isC ? base.c[k] : base.rows[k].b).value; return host.dataset.what === w && host.dataset.to ? [Number(host.dataset.from), Number(host.dataset.to)] : [0, 2 * Math.abs(v) || 10]; };
  const holder = h("div", { class: "fig-controls" }), load = () => { const w = what.value, [a, b] = span(w), [isC, k] = spot(w); bar = slider({ label: names.find((n) => n[0] === w)[1], min: a, max: b, step: (b - a) / 80, value: (isC ? base.c[k] : base.rows[k].b).value, format: (v) => fmt(v, 3), onInput: paint }); show(holder, bar.el); paint(); };
  const what = choice({ label: t("Ne değişsin?", "What moves?"), options: names.map(([k]) => [k, k.replace(/\d/, (d) => "₀₁₂₃₄₅₆₇₈₉"[d])]), value: host.dataset.what ?? "c1", onChange: load });
  tool(host, { title: t("Bir sayıyı oynatın", "Move one number"), sub: t("Solda bölge, sağda en iyi değer. Gölgeli aralıkta taban değişmez.", "The region on the left, the optimal value on the right. Inside the shaded range the basis stays."), controls: [what.el], body: [modelBox(base), holder, out] }); load();
}
