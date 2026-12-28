// Tools for linear equations of second and higher order: roots and solutions, the trial form, the Wronskian, a mass on a spring.
import { h, t, tool, slider, field, show, stats } from "../../../shared/js/ui.js";
import { compile, diff, mul, same, sub, tex, ZERO } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { charPoly, follow, general, lhs, power, rootText, roots, trial } from "../lib/ode.js";
import { chip, numbers, range, runner } from "../lib/draw.js";

/** The roots in the complex plane */
const rootPlane = (list, height = 300) => {
  const w = Math.max(2.4, ...list.map((r) => Math.max(Math.abs(r.re), Math.abs(r.im)) * 1.25)), dot = (re, im, times) => ({ at: [re, im], color: times > 1 ? "var(--s2)" : "var(--s1)", label: times > 1 ? `×${times}` : null });
  return plane({ view: [-w, w, -w, w], height, width: 340, equal: true, xName: t("gerçel", "real"), yName: "i", read: false, label: t("Kökler karmaşık düzlemde", "The roots in the complex plane"), items: [{ band: [-1e3, 0], color: "var(--s3)" }, ...list.flatMap((r) => (r.im ? [dot(r.re, r.im, r.times), dot(r.re, -r.im, r.times)] : [dot(r.re, 0, r.times)]))] });
};
/** a y'' + b y' + c y = 0 with sliders */
export function charRoots(host) {
  const d = host.dataset, S = (label, min, max, value) => slider({ label, min, max, step: 0.5, value, format: (q) => nt(q, 1), onInput: () => paint() }), [b0, c0] = numbers(d.c ?? "2;5"), B = S("b", -4, 6, b0), C = S("c", -4, 10, c0), Y0 = S("y(0)", -3, 3, Number(d.y0 ?? 1)), Y1 = S("y′(0)", -4, 4, Number(d.y1 ?? 0)), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const c = [1, B.value, C.value], list = roots(c), T = 8, path = follow((_, [y, v]) => [v, -c[1] * v - c[2] * y], 0, [Y0.value, Y1.value], T, 600, 400).map((q) => [q[0], q[1]]), ys = path.map((q) => Math.max(-12, Math.min(12, q[1]))), D = c[1] ** 2 - 4 * c[2];
    show(pic, h("div", { class: "pair" }, rootPlane(list), plane({ view: [-0.3, T, ...range(ys, 2)], height: 300, width: 420, xName: "x", yName: "y", read: false, label: t("Çözüm", "The solution"), items: [{ path, color: "var(--s1)" }, { at: [0, Y0.value] }] })));
    show(say, m(`\\(${lhs(c)} = 0 \\;\\Rightarrow\\; ${charPoly(c)} = 0, \\qquad \\Delta = ${n(D, 2)}\\)`, "p"), m(`\\(r = ${list.map(rootText).join(t(";\\; ", ",\\; "))} \\qquad y = ${general(list)}\\)`, "p"),
      h("p", { class: "say" }, D > 1e-9 ? t("İki ayrı gerçel kök: iki üstel.", "Two different real roots: two exponentials.") : D < -1e-9 ? t("Karmaşık kökler: salınım. Gerçel kısım zarfı, sanal kısım hızı verir.", "Complex roots: oscillation. The real part gives the envelope, the imaginary part the speed.") : t("Çakışık kök: ikinci çözüme bir x çarpanı gelir.", "A double root: the second solution gets a factor x."), " ", list.every((r) => r.re < -1e-9) ? t("Bütün kökler solda: her çözüm söner.", "All roots on the left: every solution dies out.") : list.some((r) => r.re > 1e-9) ? t("Sağda kök var: çözümlerin çoğu büyür.", "There is a root on the right: most solutions grow.") : ""));
  };
  tool(host, { title: t("Kökler ve çözüm", "Roots and solution"), sub: "y″ + b y′ + c y = 0", controls: [B.el, C.el, Y0.el, Y1.el], body: [pic, say] });
  paint();
}

/** Any order: the coefficients are typed */
export function polyRoots(host) {
  const d = host.dataset, out = h("div", {}), read = (s) => String(s).replace(/−/g, "-").trim().split(/[\s;]+/).map((q) => Number(q.replace(",", "."))), go = () => paint(), F = field({ label: t("Katsayılar (en yüksek türevden)", "Coefficients (highest derivative first)"), value: d.c ?? "1 -4 5 -2", width: 16, onInput: go });
  const paint = () => {
    const c = read(F.value); if (c.length < 2 || c.length > 8 || c.some((q) => !Number.isFinite(q)) || c[0] === 0) { show(out, h("p", { class: "say no" }, t("Aralarında boşluk bırakarak 2–8 sayı yazın; ilki 0 olmasın.", "Type 2 to 8 numbers with spaces between them; the first must not be 0."))); return; }
    const list = roots(c); show(out, h("div", { class: "pair" }, rootPlane(list, 280), h("div", { class: "big-f" }, m(`\\(${lhs(c)} = 0\\)`, "p"), m(`\\(${charPoly(c)} = 0\\)`, "p"), h("p", {}, t("Kökler: ", "Roots: "), m(`\\(${list.map(rootText).join(t(";\\; ", ",\\; "))}\\)`)))), m(`\\(y = ${general(list)}\\)`, "p", "big-f"));
  };
  tool(host, { title: t("n. mertebe: köklerden çözüme", "Order n: from roots to the solution"), sub: t("Katlı kökler ×2, ×3 diye işaretlenir; n kök, n sabit.", "Repeated roots are marked ×2, ×3; n roots, n constants."), controls: [F.el], body: [h("div", { class: "fm-ex" }, (d.examples ?? "1 -4 5 -2;1 0 2 0 1;1 0 0 1;1 -1 0 0 0;1 0 0 0 -16").split(";").map((s) => chip(s, () => { F.value = s; paint(); }))), out] });
  paint();
}

/** The form of a particular solution, step by step */
export function trialForm(host) {
  const d = host.dataset, [b0, c0] = numbers(d.c ?? "-4;4"), [a0, w0, g0] = numbers(d.g ?? "2;0;1"), S = (label, min, max, value, step = 1) => slider({ label, min, max, step, value, format: (q) => nt(q, 1), onInput: () => paint() }), B = S("b", -6, 6, b0), C = S("c", -6, 10, c0), A = S("α", -3, 3, a0), W = S("β", 0, 4, w0), G = S(t("polinomun derecesi", "degree of the polynomial"), 0, 3, g0), out = h("div", { class: "big-f" });
  const paint = () => {
    const c = [1, B.value, C.value], list = roots(c), f = { alpha: A.value, beta: W.value, degree: G.value }, { s, text } = trial(list, f), pw = f.degree === 0 ? "" : f.degree === 1 ? "x" : `x^{${f.degree}}`, k = (v) => (v === 1 ? "" : v === -1 ? "-" : n(v, 1)), rhs = `${pw}${f.alpha ? `e^{${k(f.alpha)}x}` : ""}${f.beta ? `\\cos ${k(f.beta)}x` : ""}` || "1", key = `${f.alpha || !f.beta ? n(f.alpha, 1) : ""}${f.beta ? `${f.alpha ? "+" : ""}${k(f.beta)}i` : ""}`;
    show(out, m(`\\(${lhs(c)} = ${rhs}\\)`, "p"), h("ol", {}, h("li", {}, m(t(`Homogen denklemin kökleri: \\(${list.map(rootText).join(";\\; ")}\\)`, `Roots of the homogeneous equation: \\(${list.map(rootText).join(",\\; ")}\\)`))), h("li", {}, m(t(`Sağ yanın anahtar sayısı \\(\\alpha+i\\beta = ${key}\\).`, `The key number of the right side is \\(\\alpha+i\\beta = ${key}\\).`))), h("li", {}, m(s ? t(`Bu sayı ${s === 1 ? "bir kök" : "çift kat kök"}: \\(${s === 1 ? "x" : `x^${s}`}\\) ile çarpın.`, `It is ${s === 1 ? "a root" : "a double root"}: multiply by \\(${s === 1 ? "x" : `x^${s}`}\\).`) : t("Kök değil: çarpmaya gerek yok.", "It is not a root: no extra factor.")))), m(`\\(y_p = ${text}\\)`, "p"));
  };
  tool(host, { title: t("Özel çözümün biçimi", "The form of a particular solution"), sub: t("Sağ yan: polinom · e^{αx} · cos βx. b ve c'yi öyle seçin ki çakışma olsun.", "Right side: polynomial · e^{αx} · cos βx. Choose b and c so that there is an overlap.").replaceAll("e^{αx}", "eᵅˣ"), controls: [B.el, C.el, A.el, W.el, G.el], body: [out] });
  paint();
}

/** k·xᵖ·e^{qx} when W is that simple, as text; else null */
const simple = (f) => {
  const at = [0.41, 0.77, 1.13, 1.69, 2.21];
  for (let q = -6; q <= 6; q += 0.5) for (let p = -2; p <= 5; p++) { const k = at.map((x) => f(x) / (x ** p * Math.exp(q * x))); if (k.every((v) => Number.isFinite(v) && Math.abs(v - k[0]) < 1e-7 * Math.max(1, Math.abs(k[0])))) return `${Math.abs(Math.abs(k[0]) - 1) < 1e-9 && (p || q) ? (k[0] < 0 ? "-" : "") : exactly(k[0])}${p === 0 ? "" : p === 1 ? "x" : `x^{${p}}`}${power(q)}`; }
  return null;
};
/** W(y1, y2) of two typed functions */
export function wronski(host) {
  const d = host.dataset, F = (label, value) => formula({ label, name: label.slice(0, 2), value, onRead: () => paint() }), A = F("y₁ =", d.a ?? "e^x"), B = F("y₂ =", d.b ?? "e^(2x)"), out = h("div", {}), rows = (d.examples ?? "e^x|e^(2x);cos(x)|sin(x);x|x^2;sin(2x)|sin(x)cos(x);e^x|x e^x").split(";").map((s) => s.split("|"));
  const paint = () => {
    if (!A.now || !B.now) return; const [a, b] = [A.now.ast, B.now.ast], da = diff(a), db = diff(b), W = sub(mul(a, db), mul(b, da)), zero = same(W, ZERO), f = compile(W, "x"), neat = zero ? "0" : simple(f) ?? tex(W), zs = zero ? [] : [-3, -2, -1, 0, 1, 2, 3].filter((v) => Math.abs(f(v)) < 1e-9), view = [-3, 3, -4, 4];
    show(out, m(`\\(W = \\begin{vmatrix} ${tex(a)} & ${tex(b)} \\\\ ${tex(da)} & ${tex(db)} \\end{vmatrix} = ${neat}\\)`, "p", "big-f"), h("p", { class: `say ${zero ? "no" : "ok"}` }, zero ? t("W her yerde 0. Aynı lineer denklemin çözümleriyseler biri ötekinin katıdır.", "W is 0 everywhere. If they solve the same linear equation, one is a multiple of the other.") : zs.length ? t(`W sıfır değil ama x = ${zs.map((v) => nt(v, 0)).join("; ")} noktasında sıfır: fonksiyonlar bağımsız; denklemin y″'nün önündeki katsayısı orada bozulur.`, `W is not the zero function but it is zero at x = ${zs.map((v) => nt(v, 0)).join(", ")}: the functions are independent; an equation they solve breaks down there.`) : t("W ≠ 0: lineer bağımsız, birlikte bir temel çözüm takımı.", "W ≠ 0: linearly independent, together a fundamental set.")),
      plane({ view, height: 260, label: "Wronskian", items: [{ f: A.now.f, color: "var(--s1)", name: "y₁" }, { f: B.now.f, color: "var(--s2)", name: "y₂" }, { f, color: "var(--s3)", dash: true, name: "W" }] }));
  };
  tool(host, { title: t("Wronskian hesaplayıcı", "Wronskian calculator"), sub: t("İki fonksiyon yazın.", "Type two functions."), controls: [A.el, B.el], body: [h("div", { class: "fm-ex" }, rows.map(([p, q]) => chip(`${p}  |  ${q}`, () => { A.value = p; B.value = q; paint(); }))), out] });
  paint();
}

/** m u'' + γ u' + k u = F cos ωt: a mass that moves, its curve, and the answer of the spring to each ω */
export function spring(host) {
  const d = host.dataset, forced = "forced" in d, S = (label, min, max, step, value, on = () => paint()) => slider({ label, min, max, step, value: Number(value), format: (q) => nt(q, 2), onInput: on }), M = S("m", 0.5, 4, 0.5, d.m ?? 1), G = S(t("sürtünme γ", "damping γ"), 0, 6, 0.1, d.g ?? 0.4), K = S("k", 1, 16, 0.5, d.k ?? 4), U = S("u(0)", -2, 2, 0.5, d.u ?? (forced ? 0 : 1)), F = S(t("kuvvet F", "force F"), 0, 3, 0.25, d.f ?? 1), W = S("ω", 0.2, 6, 0.05, d.w ?? 1.8);
  let now = 0; const T = Number(d.t ?? (forced ? 30 : 12)), pic = h("div", {}), body = h("div", {}), say = h("div", { class: "big-f" }), info = h("div", {}); let path = [];
  const at = () => { const i = Math.min(path.length - 1, Math.round((now / T) * 1500)); return path[i]; };
  const move = () => { const top = Math.max(1, ...path.map((q) => Math.abs(q[1]))), [tt, u] = at(), x = 330 + (u / top) * 120, s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), coils = 11, left = 30, w = (x - 36 - left) / coils; show(body, s("svg", { viewBox: "0 0 640 104", class: "spring-svg", role: "img", "aria-label": t("Yaya bağlı kütle", "A mass on a spring") }, s("path", { d: "M30 10V92H620", fill: "none", stroke: "var(--text-2)", "stroke-width": 3 }), s("path", { d: `M${left} 60${Array.from({ length: coils }, (_, i) => `L${left + (i + 0.25) * w} 46L${left + (i + 0.75) * w} 74`).join("")}L${x - 36} 60`, fill: "none", stroke: "var(--s1)", "stroke-width": 2.5, "stroke-linejoin": "round" }), s("rect", { x: x - 36, y: 32, width: 72, height: 56, rx: 7, fill: "var(--accent)" }), s("text", { x, y: 65, "text-anchor": "middle", style: { fill: "var(--accent-ink)", font: "600 15px var(--font)" } }, "m"), s("path", { d: "M330 96v6", stroke: "var(--text)", "stroke-width": 2 }), forced ? s("path", { d: arrow(x, F.value * Math.cos(W.value * tt)), fill: "none", stroke: "var(--s2)", "stroke-width": 4, "stroke-linecap": "round" }) : null)); curves(top); };
  const arrow = (x, f) => { const L = f * 26, e = x + Math.sign(L) * 40 + L, q = Math.sign(L) * 8; return Math.abs(L) < 3 ? "" : `M${x + Math.sign(L) * 40} 22H${e}M${e - q} 15L${e} 22L${e - q} 29`; };
  const curves = (top) => { const [tt, u] = at(), [mm, g, k] = [M.value, G.value, K.value], amp = (w) => F.value / Math.hypot(k - mm * w * w, g * w), high = Math.min(8, Math.max(1, ...Array.from({ length: 80 }, (_, i) => amp(0.1 + (i * 6) / 80))) * 1.1); const one = plane({ view: [-T * 0.02, T, -top * 1.1, top * 1.1], height: 280, xName: "t", yName: "u", read: false, items: [{ path: path.map((q) => [q[0], q[1]]), color: "var(--s1)" }, { at: [tt, u] }] }); show(pic, forced ? h("div", { class: "pair" }, one, plane({ view: [-0.15, 6.2, -high * 0.05, high], height: 280, xName: "ω", yName: t("genlik", "amplitude"), items: [{ f: amp, from: 0.05, color: "var(--s2)" }, { at: [W.value, Math.min(high, amp(W.value))] }, { line: [Math.sqrt(k / mm), 0, Infinity], color: "var(--s3)", dash: true, name: t("doğal frekans ω₀ = √(k/m)", "natural frequency ω₀ = √(k/m)") }] })) : one); };
  const paint = () => {
    const [mm, g, k, f, w] = [M.value, G.value, K.value, forced ? F.value : 0, W.value], w0 = Math.sqrt(k / mm), crit = 2 * Math.sqrt(k * mm); path = follow((s, [u, v]) => [v, (f * Math.cos(w * s) - g * v - k * u) / mm], 0, [U.value, 0], T, 1500, 1e6);
    show(say, m(`\\(${mm === 1 ? "" : n(mm, 1)}u''${g ? `+${n(g, 1) === "1" ? "" : n(g, 1)}u'` : ""}+${k === 1 ? "" : n(k, 1)}u = ${forced && f ? `${f === 1 ? "" : n(f, 2)}\\cos ${n(w, 2)}t` : "0"}\\)`));
    const D = g * g - 4 * mm * k, kindOf = g === 0 ? t("sönümsüz", "undamped") : Math.abs(D) < 1e-6 ? t("kritik sönüm", "critically damped") : D < 0 ? t("az sönümlü", "underdamped") : t("aşırı sönümlü", "overdamped");
    show(info, stats([["ω₀", nt(w0, 3)], [t("sönüm", "damping"), kindOf, `γ² − 4mk = ${nt(D, 2)}`, !forced], [t("kritik γ", "critical γ"), nt(crit, 2)], forced ? [t("durağan genlik", "steady amplitude"), g === 0 && Math.abs(w - w0) < 1e-3 ? "∞" : nt(f / Math.hypot(k - mm * w * w, g * w), 3), "", true] : null])); move();
  };
  tool(host, { title: forced ? t("Dış kuvvet ve rezonans", "Forcing and resonance") : t("Yay, kütle ve sönüm", "Spring, mass and damping"), sub: forced ? t("ω'yı √(k/m)'ye yaklaştırın, sonra γ'yı küçültün.", "Bring ω close to √(k/m), then make γ small.") : t("γ'yı 0'dan başlayıp büyütün: titreşim ne zaman kaybolur?", "Raise γ from 0: when does the oscillation disappear?"), controls: [M.el, G.el, K.el, U.el, forced && F.el, forced && W.el, runner((q) => { now = q; move(); }, () => [0, T, now], forced ? 14 : 9)].filter(Boolean), body: [say, body, pic, info] });
  paint();
}

