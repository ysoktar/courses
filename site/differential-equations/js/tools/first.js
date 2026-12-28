// Tools for first-order equations: direction field, solution checker, a tank with brine, the phase line, exactness.
import { h, t, tool, slider, button, field as entry, show, stats } from "../../../shared/js/ui.js";
import { compile, diff, div, has, isNum, num, same, sub, swap, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly, zeros } from "../../../shared/js/calc/study.js";
import { curve, equation, euler, solves, trail } from "../lib/ode.js";
import { HUES, big, chip, grid, numbers, range, runner, strokes } from "../lib/draw.js";

/** A direction field into which solution curves are dropped; with data-euler also Euler's broken line */
export function field(host) {
  const d = host.dataset, x = d.var ?? "x", view = numbers(d.view ?? "-4;4;-3;3"), pic = h("div", {}), say = h("div", { class: "say-row" }), walk = "euler" in d;
  let pts = (d.points ?? "0,1").split(";").filter(Boolean).map((q) => q.split(",").map(Number)); const first = pts;
  const fm = formula({ label: `y′ =`, name: "y'", vars: `${x}y`, value: d.f ?? "x-y", onRead: () => { paint(); }, examples: (d.examples ?? "x-y;y;-x/y;y(1-y);sin(x)-y").split(";") });
  const H = slider({ label: t("adım h", "step h"), min: 0.05, max: 1, step: 0.05, value: Number(d.euler || 0.5), format: (q) => nt(q, 2), onInput: () => paint() });
  const drop = (a, b) => { pts = walk ? [[Math.round(a * 10) / 10, Math.round(b * 10) / 10]] : [...pts, [a, b]].slice(-8); paint(); };
  const paint = () => {
    if (!fm.now) return; const f = fm.now.f, curves = pts.map((p) => curve(f, p, view)), items = [strokes(f, view), ...curves.map((c, i) => ({ path: c, color: HUES[i % 8], name: walk ? t("çözüm eğrisi", "solution curve") : null }))]; let table = null;
    if (walk) { const [a, b] = pts[0], c = curves[0], steps = Math.min(200, Math.floor((view[1] - a) / H.value + 1e-9)), e = euler(f, a, b, H.value, steps), exact = (v) => { const i = c.findIndex((q) => q[0] >= v - 1e-9); if (i < 0) return NaN; if (i === 0 || c[i][0] === v) return c[i][1]; const [p, q] = [c[i - 1], c[i]]; return p[1] + ((q[1] - p[1]) * (v - p[0])) / (q[0] - p[0]); }; items.push({ path: e.length > 1 ? e : [e[0], e[0]], color: "var(--s2)", name: t("Euler", "Euler") }, ...(e.length < 60 ? e.map((q) => ({ at: q, color: "var(--s2)" })) : [])); const rows = e.filter((_, i) => i % Math.max(1, Math.ceil(e.length / 6)) === 0 || i === e.length - 1).slice(0, 8); table = grid([x, ...rows.map((q) => nt(q[0], 2))], [[t("Euler", "Euler"), ...rows.map((q) => big(q[1], 3))], [t("çözüm", "solution"), ...rows.map((q) => big(exact(q[0]), 3))]]); }
    show(pic, plane({ view, height: 380, xName: x, yName: "y", read: false, legend: walk, onPick: drop, label: t("Yön alanı", "Direction field"), items: [...items, ...pts.map((p, i) => ({ at: p, color: HUES[i % 8] }))] }));
    const q = pts.at(-1); show(say, q ? m(`\\((${n(q[0], 2)}${t(";\\, ", ", ")}${n(q[1], 2)})\\) ${t("noktasında eğim", "has the slope")} \\(${n(f(...q), 3)}\\).`, "p") : h("p", { class: "muted" }, t("Alana dokunun: oradan geçen çözüm çizilir.", "Touch the field: the solution through that point is drawn.")), table);
  };
  tool(host, { title: d.title ?? (walk ? t("Euler yöntemi: eğimi izleyen kırık çizgi", "Euler's method: a broken line that follows the slope") : t("Yön alanı", "Direction field")), sub: walk ? t("Alana dokunup başlangıcı seçin, h'yi küçültün.", "Touch the field to choose the start, then make h smaller.") : t("Alana dokunun; eğri her noktada çizgiciğe teğet geçer.", "Touch the field; at every point the curve touches the little stroke."), controls: [fm.el, walk && H.el].filter(Boolean), body: [pic, say, h("div", { class: "acts" }, walk ? null : button(t("Son eğriyi sil", "Remove the last curve"), () => { pts = pts.slice(0, -1); paint(); }), button(t("Baştan", "Start again"), () => { pts = first; paint(); }))] });
  paint();
}

/** Does a typed function solve a typed equation? Both sides are worked out */
export function checker(host) {
  const d = host.dataset, x = d.var ?? "x", out = h("div", {}), eq = entry({ label: t("Denklem", "Equation"), value: d.eq ?? "y'' + y = 0", width: 20, onInput: () => paint() });
  const C = slider({ label: "c", min: -3, max: 3, step: 0.5, value: 1, format: (q) => nt(q, 1), onInput: () => paint() });
  const fm = formula({ label: `y(${x}) =`, name: "y", vars: `${x}c`, value: d.y ?? "sin(x)", onRead: () => paint(), examples: (d.examples ?? "").split(";").filter(Boolean) });
  const paint = () => {
    if (!fm.now) return; C.el.hidden = !has(fm.now.ast, "c"); const y = swap(fm.now.ast, "c", num(Math.round(C.value * 2), 2)); let e;
    try { e = equation(eq.value, x); } catch { show(out, h("p", { class: "say no" }, t("Denklem okunamadı. Örnek: y'' + 4y = sin(x)", "The equation could not be read. Example: y'' + 4y = sin(x)"))); return; }
    const { slopes, left, right } = e.put(y), ok = solves(eq.value, y, x), at = [0.5, 1, 1.5, 2, 3].filter((v) => Number.isFinite(left(v)));
    show(out, h("div", { class: "big-f" }, slopes.slice(1, e.order + 1).map((s, i) => m(`\\(y${"'".repeat(i + 1)} = ${tex(s)}\\)`, "p"))), grid([x, ...at.map((v) => nt(v, 1))], [[t("sol yan", "left side"), ...at.map((v) => big(left(v)))], [t("sağ yan", "right side"), ...at.map((v) => big(right(v)))]]),
      h("p", { class: `say ${ok ? "ok" : "no"}`, role: "status" }, ok ? t("✓ İki yan her yerde eşit: bu bir çözümdür.", "✓ Both sides agree everywhere: this is a solution.") : ok === null ? t("Bu fonksiyonun denenen noktalarda değeri yok.", "This function has no value at the points that were tried.") : t("✗ İki yan farklı: bu bir çözüm değil.", "✗ The sides differ: this is not a solution.")));
  };
  tool(host, { title: t("Çözüm denetleyicisi", "Solution checker"), sub: t("Türev için kesme işareti: y', y''. Yanıtınızı yazın, araç denkleme koysun.", "Use apostrophes for derivatives: y', y''. Type your answer; the tool puts it into the equation."), controls: [eq.el, fm.el, C.el], body: [out] });
  paint();
}

/** A tank: brine in, mixture out */
export function tank(host) {
  const d = host.dataset, S = (label, min, max, step, value, unit) => slider({ label, min, max, step, value: Number(value), format: (q) => `${nt(q, 2)} ${unit}`, onInput: () => paint() });
  const V = S(t("depo", "tank"), 100, 1000, 50, d.v ?? 400, "L"), Q = S(t("başta tuz", "salt at first"), 0, 100, 5, d.q ?? 10, "kg"), A = S(t("giren", "flow in"), 1, 20, 1, d.in ?? 8, t("L/dk", "L/min")), K = S(t("girenin tuzu", "salt in it"), 0, 0.5, 0.05, d.k ?? 0.2, "kg/L"), B = S(t("çıkan", "flow out"), 1, 20, 1, d.out ?? 8, t("L/dk", "L/min"));
  let now = 0; const pic = h("div", {}), say = h("div", { class: "big-f" }), info = h("div", {});
  const paint = () => {
    const [v0, q0, a, k, b] = [V.value, Q.value, A.value, K.value, B.value], vol = (s) => v0 + (a - b) * s, end = a < b ? v0 / (b - a) : a === b ? (5 * v0) / b : (4 * v0) / b, T = Math.max(1, Math.ceil(end));
    // with r = a − b: Q = k·V + (q0 − k v0)(v0/V)^{b/r}; for r = 0 an exponential
    const q = (s) => (a === b ? k * v0 + (q0 - k * v0) * Math.exp((-b * s) / v0) : vol(s) <= 0 ? 0 : k * vol(s) + (q0 - k * v0) * (v0 / vol(s)) ** (b / (a - b))); now = Math.min(now, T);
    const top = Math.max(1, ...Array.from({ length: 60 }, (_, i) => q((T * i) / 59))) * 1.15, full = Math.max(v0, vol(T)), level = (150 * vol(now)) / full, strong = Math.min(1, q(now) / Math.max(vol(now), 1e-9) / 0.5), s = (tag, at, ...c) => h(`svg:${tag}`, at, ...c);
    show(pic, h("div", { class: "tank-row" }, s("svg", { viewBox: "0 0 200 210", class: "tank", role: "img", "aria-label": t("Depo", "The tank") }, s("rect", { x: 40, y: 190 - level, width: 120, height: level, fill: "var(--s1)", "fill-opacity": (0.12 + 0.6 * strong).toFixed(2) }), s("path", { d: "M40 34V190H160V34", fill: "none", stroke: "var(--text)", "stroke-width": 3 }), s("path", { d: "M8 24H62V40M192 178H164", fill: "none", stroke: "var(--s2)", "stroke-width": 5 }), s("text", { x: 70, y: 22, class: "ch-note" }, `${nt(a * k, 2)} ${t("kg/dk girer", "kg/min in")}`), s("text", { x: 100, y: 120, class: "ch-note strong", "text-anchor": "middle" }, `${nt(q(now), 1)} kg`), s("text", { x: 100, y: 206, class: "ch-note", "text-anchor": "middle" }, `${nt((b * q(now)) / Math.max(vol(now), 1e-9), 2)} ${t("kg/dk çıkar", "kg/min out")}`)),
      plane({ view: [-T * 0.04, T * 1.03, -top * 0.05, top], height: 300, xName: "t", yName: "Q", items: [...(a === b ? [{ line: [0, k * v0, 0], color: "var(--s3)", dash: true, name: t("denge", "equilibrium") }] : []), { f: q, from: 0, to: a < b ? T : Infinity, color: "var(--s1)", name: t("tuz Q(t), kg", "salt Q(t), kg") }, { at: [now, q(now)] }] })));
    show(say, m(`\\(Q' = ${n(a * k, 2)}-\\dfrac{${b}\\,Q}{${a === b ? n(v0, 0) : `${n(v0, 0)}${a > b ? "+" : "-"}${Math.abs(a - b) === 1 ? "" : Math.abs(a - b)}t`}}, \\qquad Q(0) = ${n(q0, 0)}\\)`));
    show(info, stats([["t", `${nt(now, 1)} ${t("dk", "min")}`], [t("tuz", "salt"), `${nt(q(now), 2)} kg`, "", true], [t("derişim", "concentration"), `${nt(q(now) / Math.max(vol(now), 1e-9), 3)} kg/L`], [t("hacim", "volume"), `${nt(vol(now), 0)} L`]])); box.end = T;
  };
  const box = { end: 100 };
  tool(host, { title: t("Tuzlu su deposu", "A tank of brine"), sub: t("Değişim hızı = giren − çıkan. Önce uzun vadeyi tahmin edin, sonra oynatın.", "Rate of change = in − out. Guess the long run first, then press play."), controls: [V.el, Q.el, A.el, K.el, B.el, runner((q) => { now = q; paint(); }, () => [0, box.end, now])], body: [pic, say, info] });
  paint();
}

/** y' = f(y): zeros, signs, and what the solutions do */
export function phaseline(host) {
  const d = host.dataset, [lo, hi, T] = numbers(d.view ?? "-1;4;5"), pic = h("div", {}), say = h("div", {});
  const fm = formula({ label: "f(y) =", name: "f(y)", vars: "y", value: d.f ?? "y(1-y/3)", onRead: () => paint(), examples: (d.examples ?? "y(1-y/3);-y(1-y)(1-y/3);y^2;4-y^2;sin(y)").split(";") });
  const paint = () => {
    const f = fm.now.f, z = zeros(f, lo, hi).filter((v) => v > lo - 1e-9 && v < hi + 1e-9), e = (hi - lo) / 400, sg = (v) => Math.sign(f(v)), type = (v) => (sg(v - e) > 0 && sg(v + e) < 0 ? "stable" : sg(v - e) < 0 && sg(v + e) > 0 ? "unstable" : "half"), hue = { stable: "var(--s3)", unstable: "var(--s8)", half: "var(--s4)" }, cuts = [lo, ...z, hi];
    const word = { stable: t("asimptotik kararlı", "asymptotically stable"), unstable: t("kararsız", "unstable"), half: t("yarı kararlı", "semistable") }, starts = cuts.slice(1).flatMap((b, i) => { const a = cuts[i]; return b - a < 0.05 ? [] : [a + (b - a) * 0.15, a + (b - a) * 0.5, a + (b - a) * 0.85]; }), g = (_, y) => f(y), view = [-T * 0.03, T, lo, hi];
    const ys = Array.from({ length: 200 }, (_, i) => f(lo + ((hi - lo) * i) / 199)).filter(Number.isFinite), [bottom, top] = range(ys, 1);
    show(pic, h("div", { class: "pair" }, plane({ view: [lo, hi, bottom, top], height: 330, width: 420, xName: "y", yName: "y′", label: t("f(y) ve faz doğrusu", "f(y) and the phase line"), items: [{ f, color: "var(--s1)" }, { nodes: (X, Y, s) => cuts.slice(1).map((b, i) => { const a = cuts[i], c = (a + b) / 2, k = sg(c); return b - a < 0.05 || !k ? null : s("path", { d: `M${X(c) - 7 * k} ${Y(0) - 8}L${X(c) + 7 * k} ${Y(0)}L${X(c) - 7 * k} ${Y(0) + 8}Z`, fill: "var(--s2)" }); }) }, ...z.map((v) => ({ at: [v, 0], color: hue[type(v)], open: type(v) === "unstable" }))] }),
      plane({ view, height: 330, width: 420, xName: "t", yName: "y", read: false, label: t("Çözüm eğrileri", "Solution curves"), items: [...z.map((v) => ({ line: [0, v, 0], color: hue[type(v)], dash: type(v) !== "stable" })), ...starts.map((y) => ({ path: curve(g, [0, y], view).filter((q) => q[0] >= 0), color: "var(--s1)", thin: true }))] })));
    show(say, z.length ? h("ul", { class: "tight" }, z.map((v) => h("li", {}, m(`\\(y = ${exactly(v)}\\): ${word[type(v)]}`)))) : h("p", {}, t("Bu aralıkta denge noktası yok.", "There is no equilibrium in this window.")));
  };
  tool(host, { title: t("Faz doğrusu", "Phase line"), sub: t("f(y) > 0 ise y büyür, f(y) < 0 ise küçülür. Okları izleyin.", "Where f(y) > 0, y grows; where f(y) < 0, it falls. Follow the arrows."), controls: [fm.el], body: [pic, say] });
  paint();
}

/** M dx + N dy = 0: the two derivatives, a factor of one variable, and the level curves */
export function exactness(host) {
  const d = host.dataset, view = numbers(d.view ?? "-3;3;-2.4;2.4"), pic = h("div", {}), say = h("div", { class: "big-f" }), F = (label, value) => formula({ label, name: label[0], vars: "xy", value, onRead: () => paint() });
  const Mf = F("M(x, y) =", d.m ?? "2x y+1"), Nf = F("N(x, y) =", d.n ?? "x^2+2y"), rows = (d.examples ?? "2x y+1|x^2+2y;y|-x;3x y+y^2|x^2+x y;y|2x+y").split(";").map((s) => s.split("|"));
  /** The quotient with one letter, when the other has no influence on it */
  const only = (q, keep, drop) => { const f = compile(q, "xy"), at = (k, o) => (keep === "x" ? f(k, o) : f(o, k)); let seen = 0; for (const k of [0.37, 0.83, 1.29, 1.71]) for (const o of [0.61, 1.37, 2.13]) { const [p, r] = [at(k, 0.93), at(k, o)]; if (!Number.isFinite(p) || !Number.isFinite(r)) continue; seen++; if (Math.abs(p - r) > 1e-7 * Math.max(1, Math.abs(p))) return null; } return seen < 6 ? null : has(q, drop) ? swap(q, drop, num(93, 100)) : q; };
  /** The quotient and its factor in short form when it is c, c/x or cx */
  const factor = (q, x) => {
    const f = compile(q, x), k = [0.37, 0.83, 1.29, 1.71].map((z) => [z, f(z)]).filter((p) => Number.isFinite(p[1])), near = (p, r) => Math.abs(p - r) < 1e-7 * Math.max(1, Math.abs(r)), all = (g) => k.length > 2 && k.every((p) => near(g(p), g(k[0]))) && near(g(k[0]), Math.round(g(k[0]))) && Math.round(g(k[0]));
    const c = all((p) => p[1]), d = all((p) => p[0] * p[1]), e = all((p) => p[1] / p[0]), one = (z) => (z === 1 ? "" : z === -1 ? "-" : z);
    return c ? [c, `e^{${one(c)}${x}}`] : d ? [`${d < 0 ? "-" : ""}\\dfrac{${Math.abs(d)}}{${x}}`, d === 1 ? x : d < 0 ? `\\dfrac{1}{${x}${d === -1 ? "" : `^{${-d}}`}}` : `${x}^{${d}}`] : e ? [`${one(e)}${x}`, `e^{${e % 2 ? `${e}${x}^2/2` : `${one(e / 2)}${x}^2`}}`] : [tex(q), `e^{\\int ${tex(q)}\\,d${x}}`];
  };
  const paint = () => {
    if (!Mf.now || !Nf.now) return; const [M, N] = [Mf.now.ast, Nf.now.ast], a = diff(M, "y"), b = diff(N, "x"), ok = same(a, b, "xy"), gap = sub(a, b), px = ok ? null : only(div(gap, N), "x", "y"), py = ok || px ? null : isNum(M, 0) ? null : only(div(sub(b, a), M), "y", "x"), f = (x, y) => -Mf.now.f(x, y) / Nf.now.f(x, y);
    show(pic, plane({ view, height: 320, read: false, label: t("Çözüm eğrileri", "Solution curves"), items: [strokes(f, view, 19), ...[[0.5, 0.5], [1, 1.2], [-1, 1], [-1, -1], [1.2, -1], [2, 0.6], [-2, 0.4]].map((p, i) => ({ path: trail((x, y) => [Nf.now.f(x, y), -Mf.now.f(x, y)], p, view), color: HUES[i % 8] })).filter((q) => q.path.length > 2)] }));
    show(say, m(`\\(\\dfrac{\\partial M}{\\partial y} = ${tex(a)}, \\qquad \\dfrac{\\partial N}{\\partial x} = ${tex(b)}\\)`, "p"), ok ? h("p", { class: "say ok" }, t("✓ Eşit: denklem tam.", "✓ Equal: the equation is exact.")) : h("p", { class: "say no" }, t("✗ Farklı: denklem tam değil.", "✗ Different: the equation is not exact.")),
      px ? m(`\\(\\dfrac{M_y-N_x}{N} = ${factor(px, "x")[0]}\\): ${t("yalnız x'e bağlı", "depends on x alone")}. \\(\\mu(x) = ${factor(px, "x")[1]}\\)`, "p") : py ? m(`\\(\\dfrac{N_x-M_y}{M} = ${factor(py, "y")[0]}\\): ${t("yalnız y'ye bağlı", "depends on y alone")}. \\(\\mu(y) = ${factor(py, "y")[1]}\\)`, "p") : ok ? null : h("p", {}, t("İki oran da tek değişkene inmiyor: x'e ya da y'ye bağlı bir çarpan yok.", "Neither quotient comes down to one variable: there is no factor of x alone or of y alone.")));
  };
  tool(host, { title: t("Tam mı, değil mi?", "Exact or not?"), sub: t("M dx + N dy = 0 biçiminde yazın. Araç türevleri karşılaştırır, gerekirse çarpan arar.", "Write it as M dx + N dy = 0. The tool compares the derivatives and looks for a factor if it has to."), controls: [Mf.el, Nf.el], body: [h("div", { class: "fm-ex" }, rows.map(([p, q]) => chip(`${p}  |  ${q}`, () => { Mf.value = p; Nf.value = q; paint(); }))), say, pic] });
  paint();
}
