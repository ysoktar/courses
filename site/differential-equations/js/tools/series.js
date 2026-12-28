// Tools for series solutions: coefficients by recurrence, the kinds of points, Fourier sums.
import { h, t, tool, slider, field, select, show } from "../../../shared/js/ui.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { coefficients, point, series } from "../lib/recur.js";
import { follow, roots } from "../lib/ode.js";
import { chip, grid, range } from "../lib/draw.js";

const fracTex = (q) => { const s = q.n < 0n ? "-" : "", a = q.n < 0n ? -q.n : q.n; return q.d === 1n ? `${s}${a}` : `${s}\\frac{${a}}{${q.d}}`; };
/** a_0 + a_1x + … with exact fractions */
export const seriesTex = (a, most = 7) => { const out = []; for (let i = 0; i < a.length && out.length < most; i++) { if (a[i].n === 0n) continue; const f = fracTex(a[i]), x = i === 0 ? "" : i === 1 ? "x" : `x^{${i}}`, s = x && /^-?1$/.test(f) ? f.replace("1", "") : f; out.push(`${out.length && !s.startsWith("-") ? "+" : ""}${s}${x}`); } return `${out.join("") || "0"}${a.slice(out.length).some((q) => q.n !== 0n) ? "+\\cdots" : ""}`; };
const three = (host, go, d) => { const F = (label, value) => formula({ label, name: label[0], value, width: 9, onRead: go }); return [F("P(x) =", d.p ?? "1"), F("Q(x) =", d.q ?? "-x"), F("R(x) =", d.r ?? "-1")]; };
/** P y'' + Q y' + R y = 0 around 0 */
export function recur(host) {
  const d = host.dataset, [P, Q, R] = three(host, () => paint(), d), A = field({ label: "a₀", value: Number(d.a0 ?? 1), number: true, width: 3, onInput: () => paint() }), B = field({ label: "a₁", value: Number(d.a1 ?? 0), number: true, width: 3, onInput: () => paint() }), N = slider({ label: t("en yüksek kuvvet", "highest power"), min: 1, max: 20, step: 1, value: Number(d.n ?? 6), format: String, onInput: () => paint() }), out = h("div", {}), sets = (d.examples ?? "1|-x|-1;1|0|-x;1|0|1;1-x^2|-2x|6;1+x^2|-x|-3").split(";").map((s) => s.split("|"));
  const paint = () => {
    if (![P, Q, R].every((q) => q.now) || !Number.isFinite(A.value) || !Number.isFinite(B.value)) return; const c = [P, Q, R].map((q) => coefficients(q.now.ast)); if (c.some((q) => !q)) { show(out, h("p", { class: "say no" }, t("P, Q, R en çok 6. dereceden, katsayıları kesirli polinomlar olmalı.", "P, Q, R must be polynomials of degree 6 at most, with fractions as coefficients."))); return; }
    if (c[0][0].n === 0n) { show(out, h("p", { class: "say no" }, t("P(0) = 0: x = 0 adi nokta değil. Frobenius gerekir.", "P(0) = 0: x = 0 is not an ordinary point. Frobenius is needed."))); return; }
    const all = series(...c, Math.round(A.value * 100) / 100, Math.round(B.value * 100) / 100, 20), k = N.value, v = all.map((q) => Number(q.n) / Number(q.d)), poly = (x) => { let s = 0; for (let i = k; i >= 0; i--) s = s * x + v[i]; return s; }, f = [P, Q, R].map((q) => q.now.f), go = (T) => follow((x, [y, z]) => [z, -(f[1](x) * z + f[2](x) * y) / f[0](x)], 0, [v[0], v[1]], T, 600, 60).map((q) => [q[0], q[1]]), sol = [...go(-3).reverse(), ...go(3)], ys = sol.map((q) => Math.max(-6, Math.min(6, q[1]))), pr = roots(c[0].map((q) => Number(q.n) / Number(q.d)).reverse()), rad = Math.min(...pr.map((r) => Math.hypot(r.re, r.im)));
    show(out, m(`\\(y = ${seriesTex(all.slice(0, k + 1))}\\)`, "div", "big-f"), h("p", { class: "say" }, pr.length ? m(t(`P'nin en yakın kökü \\(${exactly(rad)}\\) uzakta: seri en az \\(|x| < ${exactly(rad)}\\) için yakınsar.`, `The nearest root of P is \\(${exactly(rad)}\\) away: the series converges at least for \\(|x| < ${exactly(rad)}\\).`)) : t("P'nin kökü yok: seri her x için yakınsar.", "P has no roots: the series converges for every x.")),
      plane({ view: [-3, 3, ...range(ys, 2)], height: 320, read: false, label: t("Çözüm ve kısmi toplam", "Solution and partial sum"), items: [{ path: sol, color: "var(--s1)", name: t("çözüm", "solution") }, { f: poly, color: "var(--s2)", dash: true, name: t(`${k}. dereceye kadar toplam`, `sum up to degree ${k}`) }] }));
  };
  tool(host, { title: t("Katsayı makinesi", "Coefficient machine"), sub: t("P y″ + Q y′ + R y = 0, merkez x = 0. a₀ = y(0) ve a₁ = y′(0) serbesttir; ötekileri yineleme verir.", "P y″ + Q y′ + R y = 0 around x = 0. a₀ = y(0) and a₁ = y′(0) are free; the recurrence gives the others."), controls: [P.el, Q.el, R.el, A.el, B.el, N.el], body: [h("div", { class: "fm-ex" }, sets.map((s) => chip(s.join("  |  "), () => { [P, Q, R].forEach((q, i) => { q.value = s[i]; }); paint(); }))), out] });
  paint();
}
/** Ordinary, regular singular, irregular singular; the indicial equation */
export function points(host) {
  const d = host.dataset, [P, Q, R] = three(host, () => paint(), { p: "2x", q: "1+x", r: "1", ...d }), out = h("div", {}), sets = (d.examples ?? "2x|1+x|1;x^2|3x|1;x^2|x|x^2-1/4;1-x^2|-2x|6;x^3|1|x;x^2 (x-2)|3(x-2)|x").split(";").map((s) => s.split("|"));
  const paint = () => {
    if (![P, Q, R].every((q) => q.now)) return; const c = coefficients(P.now.ast); if (!c || coefficients(Q.now.ast) === null || coefficients(R.now.ast) === null) { show(out, h("p", { class: "say no" }, t("P, Q, R polinom olmalı.", "P, Q, R must be polynomials."))); return; }
    const list = roots(c.map((q) => Number(q.n) / Number(q.d)).reverse()).filter((r) => r.im === 0).map((r) => r.re), KIND = { ordinary: t("adi nokta", "ordinary point"), regular: t("düzgün tekil nokta", "regular singular point"), irregular: t("düzgün olmayan tekil nokta", "irregular singular point") };
    const rows = [...new Set([0, ...list])].sort((a, b) => a - b).map((x) => { const p = point(P.now.ast, Q.now.ast, R.now.ast, x); if (!p) return [m(`\\(${exactly(x)}\\)`), t("elle inceleyin", "check by hand"), "", ""]; if (p.kind !== "regular") return [m(`\\(${exactly(x)}\\)`), KIND[p.kind], "", ""]; const a = Number(p.p0.n) / Number(p.p0.d), b = Number(p.q0.n) / Number(p.q0.d), r = roots([1, a - 1, b]), lin = p.p0.n === 0n ? "" : `${a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : exactly(Math.abs(a))}r`, con = p.q0.n === 0n ? "" : `${b < 0 ? "-" : "+"}${exactly(Math.abs(b))}`; return [m(`\\(${exactly(x)}\\)`), KIND.regular, m(`\\(r(r-1)${lin}${con} = 0\\)`), m(`\\(${r.map((q) => (q.im ? `${q.re === 0 ? "" : exactly(q.re)}\\pm ${exactly(q.im)}i` : exactly(q.re))).reverse().join(t(";\\; ", ",\\; "))}\\)`)]; });
    show(out, grid(["x₀", t("türü", "kind"), t("indis denklemi", "indicial equation"), t("kökler", "roots")], rows));
  };
  tool(host, { title: t("Nokta sınıflandırıcı", "Kinds of points"), sub: t("P y″ + Q y′ + R y = 0. x = 0 ile P'nin gerçel kökleri incelenir.", "P y″ + Q y′ + R y = 0. It looks at x = 0 and at the real roots of P."), controls: [P.el, Q.el, R.el], body: [h("div", { class: "fm-ex" }, sets.map((s) => chip(s.join("  |  "), () => { [P, Q, R].forEach((q, i) => { q.value = s[i]; }); paint(); }))), out] });
  paint();
}

const odd = (k) => (k % 2 ? 1 : 0), alt = (k) => (k % 2 ? 1 : -1);
/** name, f on one period (−π, π], a0/2, a_n, b_n */
export const WAVES = {
  square: { name: ["kare dalga", "square wave"], f: (x) => (x > 0 ? 1 : x < 0 && x > -Math.PI ? -1 : 0), a0: 0, a: () => 0, b: (k) => (4 * odd(k)) / (k * Math.PI), tex: "\\frac4\\pi\\left(\\sin x+\\frac{\\sin3x}3+\\frac{\\sin5x}5+\\cdots\\right)" },
  saw: { name: ["testere: f(x) = x", "sawtooth: f(x) = x"], f: (x) => (Math.abs(x) >= Math.PI ? 0 : x), a0: 0, a: () => 0, b: (k) => (2 * alt(k)) / k, tex: "2\\left(\\sin x-\\frac{\\sin2x}2+\\frac{\\sin3x}3-\\cdots\\right)" },
  tent: { name: ["çadır: f(x) = |x|", "tent: f(x) = |x|"], f: (x) => Math.abs(x), a0: Math.PI / 2, a: (k) => (-4 * odd(k)) / (Math.PI * k * k), b: () => 0, tex: "\\frac\\pi2-\\frac4\\pi\\left(\\cos x+\\frac{\\cos3x}9+\\frac{\\cos5x}{25}+\\cdots\\right)" },
  parabola: { name: ["f(x) = x²", "f(x) = x²"], f: (x) => x * x, a0: Math.PI ** 2 / 3, a: (k) => (-4 * alt(k)) / (k * k), b: () => 0, tex: "\\frac{\\pi^2}3-4\\left(\\cos x-\\frac{\\cos2x}4+\\frac{\\cos3x}9-\\cdots\\right)" },
  half: { name: ["yarım: 0 ve x", "half: 0 and x"], f: (x) => (x <= -Math.PI || x >= Math.PI ? Math.PI / 2 : x > 0 ? x : 0), a0: Math.PI / 4, a: (k) => (-2 * odd(k)) / (Math.PI * k * k), b: (k) => alt(k) / k, tex: "\\frac\\pi4-\\frac2\\pi\\left(\\cos x+\\frac{\\cos3x}9+\\cdots\\right)+\\left(\\sin x-\\frac{\\sin2x}2+\\cdots\\right)" },
};
export function fourier(host) {
  const W = select({ label: t("fonksiyon", "function"), options: Object.entries(WAVES).map(([k, w]) => [k, t(...w.name)]), value: host.dataset.wave ?? "square", onChange: () => paint() }), N = slider({ label: t("terim sayısı N", "number of terms N"), min: 0, max: 40, step: 1, value: Number(host.dataset.n ?? 3), format: String, onInput: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const w = WAVES[W.value], k = N.value, PI = Math.PI, S = (x) => { let s = w.a0; for (let i = 1; i <= k; i++) s += w.a(i) * Math.cos(i * x) + w.b(i) * Math.sin(i * x); return s; }, ys = Array.from({ length: 200 }, (_, i) => w.f(-PI + (2 * PI * (i + 0.5)) / 200));
    const pts = Array.from({ length: 1201 }, (_, i) => { const x = -2.2 * PI + (4.4 * PI * i) / 1200; return [x, S(x)]; }), line = [-2, 0, 2].map((c) => ({ path: Array.from({ length: 101 }, (_, i) => { const x = -PI + 1e-6 + ((2 * PI - 2e-6) * i) / 100; return [x + c * PI, w.f(x)]; }), color: "var(--s2)", thin: true, name: c ? null : "f" }));
    show(pic, plane({ view: [-2.2 * PI, 2.2 * PI, Math.min(...ys, 0) - 0.6, Math.max(...ys) + 0.6], height: 330, pi: true, read: false, items: [...line, { path: pts, color: "var(--s1)", name: `S${[...String(k)].map((q) => "₀₁₂₃₄₅₆₇₈₉"[q]).join("")}` }] }));
    const jump = W.value === "square" || W.value === "saw" || W.value === "half"; show(say, m(`\\(f(x) \\sim ${w.tex}\\)`, "p"), h("p", { class: "say" }, jump ? t("Sıçramada seri iki yanın ortalamasına gider; yanındaki taşma N büyüse de kaybolmaz (Gibbs).", "At a jump the series goes to the mean of the two sides; the overshoot beside it does not vanish as N grows (Gibbs).") : t("Sıçrama yok: katsayılar 1/n² gibi küçülür, birkaç terim yeter.", "No jump: the coefficients fall like 1/n², a few terms are enough.")));
  };
  tool(host, { title: t("Sinüslerden bir dalga kurmak", "Building a wave from sines"), sub: t("Terimleri birer birer ekleyin.", "Add the terms one by one."), controls: [W.el, N.el], body: [pic, say] });
  paint();
}
