// Tools for the Laplace transform: the integral as an area, switches, the sliding product.
import { h, t, tool, slider, show, select } from "../../../shared/js/ui.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { compile, parse, tex } from "../../../shared/js/calc/expr.js";
import { integral } from "../../../shared/js/stats/num.js";
import { follow } from "../lib/ode.js";
import { numbers, range, runner } from "../lib/draw.js";

/** The functions of the table with their transforms and the s from which the integral exists */
export const PAIRS = [["1", "1/s", 0], ["t", "1/s^2", 0], ["t^2", "2/s^3", 0], ["e^t", "1/(s-1)", 1], ["e^(-2t)", "1/(s+2)", -2], ["sin(t)", "1/(s^2+1)", 0], ["cos(2t)", "s/(s^2+4)", 0], ["t e^(-t)", "1/(s+1)^2", -1]];
/** f(t), f(t)e^{−st} and the area under it */
export function damp(host) {
  const pick = select({ label: "f(t)", options: PAIRS.map(([f]) => [f, f]), value: host.dataset.f ?? "1", onChange: () => paint() }), S = slider({ label: "s", min: 0.1, max: 4, step: 0.1, value: Number(host.dataset.s ?? 1), format: (q) => nt(q, 1), onInput: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const [f, F, from] = PAIRS.find((q) => q[0] === pick.value), g = compile(parse(f, "t"), "t"), G = parse(F, "s"), s = S.value, ok = s > from + 1e-9, k = (x) => g(x) * Math.exp(-s * x), T = 6, top = Math.min(3, Math.max(...Array.from({ length: 61 }, (_, i) => Math.max(g(i / 10), k(i / 10)))) * 1.2);
    show(pic, plane({ view: [-0.2, T, f.includes("sin") || f.includes("cos") ? -1.3 : -0.12 * top, top], height: 320, xName: "t", yName: "", items: [{ area: k, from: 0, to: T, color: "var(--s1)", sign: "var(--s8)" }, { f: g, from: 0, color: "var(--s2)", dash: true, name: "f(t)" }, { f: k, from: 0, color: "var(--s1)", name: t("f(t) · e⁻ˢᵗ", "f(t) · e⁻ˢᵗ") }] }));
    show(say, m(`\\(F(s) = ${tex(G)}, \\qquad s > ${from}\\)`, "p"), h("p", { class: `say ${ok ? "ok" : "no"}`, role: "status" }, ok ? t(`s = ${nt(s, 1)} için bütün alan (0'dan ∞'a): ${nt(compile(G, "s")(s), 4)}`, `For s = ${nt(s, 1)} the whole area (from 0 to ∞): ${nt(compile(G, "s")(s), 4)}`) : t(`s = ${nt(s, 1)}: e⁻ˢᵗ yeterince hızlı sönmüyor, integral ıraksak.`, `s = ${nt(s, 1)}: e⁻ˢᵗ does not die fast enough, the integral diverges.`)));
  };
  tool(host, { title: t("Laplace dönüşümü bir alandır", "The Laplace transform is an area"), sub: t("s büyüdükçe e⁻ˢᵗ, f'yi daha çabuk söndürür. F(s) kalan alandır.", "The larger s, the faster e⁻ˢᵗ puts f out. F(s) is the area that is left."), controls: [pick.el, S.el], body: [pic, say] });
  paint();
}

/** A force that switches on at c and off at d, and the answer of an equation to it */
export function switches(host) {
  const d = host.dataset, [c0, e0, w0] = numbers(d.c ?? "1;3;4"), S = (label, min, max, step, value) => slider({ label, min, max, step, value, format: (q) => nt(q, 2), onInput: () => paint() }), C = S(t("açılış c", "switch on at c"), 0, 5, 0.25, c0), E = S(t("kapanış d", "switch off at d"), 0, 8, 0.25, e0), W = S("k", 1, 9, 0.5, w0), g = formula({ label: "g(t) =", name: "g", vars: "t", value: d.g ?? "1", onRead: () => paint(), examples: ["1", "t", "sin(t)", "e^(-t)"] }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    if (!g.now) return; const a = C.value, b = E.value, f = (x) => (x >= a && x < b ? g.now.f(x) : 0), path = follow((x, [y, v]) => [v, f(x) - W.value * y], 0, [0, 0], 12, 1200, 1e5).map((q) => [q[0], q[1]]), cut = [];
    if (b > a) cut.push({ f: g.now.f, from: a, to: b - 1e-9, color: "var(--s2)", name: t("kuvvet f(t)", "force f(t)") }, { at: [a, g.now.f(a)], color: "var(--s2)" }, { at: [b, g.now.f(b)], color: "var(--s2)", open: true });
    const ys = [...path.map((q) => q[1]), ...Array.from({ length: 50 }, (_, i) => f(a + ((b - a) * i) / 50))].map((y) => Math.max(-20, Math.min(20, y)));
    show(pic, plane({ view: [-0.3, 12, ...range(ys, 1)], height: 330, xName: "t", yName: "", read: false, items: [{ seg: [0, 0, a, 0], color: "var(--s2)" }, ...cut, { seg: [b > a ? b : 0, 0, 12, 0], color: "var(--s2)" }, { path, color: "var(--s1)", name: t("yanıt y(t)", "response y(t)") }] }));
    const G = tex(g.now.ast), w = /[+-]/.test(G.replace(/\{[^}]*\}/g, "")) ? `\\left(${G}\\right)` : G === "1" ? "" : G, u = (q) => (q === 0 ? "1" : `u_{${n(q, 2)}}(t)`); show(say, b > a ? m(`\\(f(t) = ${w ? `${w}\\,` : ""}${w ? "[" : ""}${u(a)}-u_{${n(b, 2)}}(t)${w ? "]" : ""}, \\qquad y''+${n(W.value, 1) === "1" ? "" : n(W.value, 1)}y = f(t),\\; y(0)=y'(0)=0\\)`) : h("p", {}, t("Kapanış, açılıştan sonra olmalı.", "It must switch off after it has switched on.")));
  };
  tool(host, { title: t("Aç, kapa ve izle", "Switch on, switch off, watch"), sub: t("Kuvvet yalnız c ile d arasında etki eder; yanıt kapanıştan sonra da sürer.", "The force acts only between c and d; the response goes on after it is switched off."), controls: [g.el, C.el, E.el, W.el], body: [say, pic] });
  paint();
}

/** (f * g)(t) as the area under f(τ)g(t − τ) */
export function convolve(host) {
  const d = host.dataset, F = formula({ label: "f(t) =", name: "f", vars: "t", value: d.f ?? "1", onRead: () => paint(), examples: ["1", "t", "e^(-t)", "sin(t)"] }), G = formula({ label: "g(t) =", name: "g", vars: "t", value: d.g ?? "e^(-t)", onRead: () => paint(), examples: ["1", "e^(-t)", "sin(t)", "t"] }), T = slider({ label: "t", min: 0, max: 6, step: 0.05, value: Number(d.t ?? 2), format: (q) => nt(q, 2), onInput: () => paint() }), pic = h("div", {}), say = h("p", { class: "say", role: "status" });
  const paint = () => {
    if (!F.now || !G.now) return; const f = F.now.f, g = G.now.f, s = T.value, k = (x) => f(x) * g(s - x), c = (x) => (x <= 0 ? 0 : integral((q) => f(q) * g(x - q), 0, x, 40)), pts = Array.from({ length: 61 }, (_, i) => [i / 10, c(i / 10)]), ys = Array.from({ length: 40 }, (_, i) => (s * i) / 39).flatMap((x) => [f(x), g(s - x), k(x)]);
    show(pic, h("div", { class: "pair" }, plane({ view: [-0.4, 6.2, ...range(ys, 1.2)], height: 300, width: 420, xName: "τ", yName: "", items: [{ area: k, from: 0, to: s, color: "var(--s3)", sign: "var(--s8)" }, { f, from: 0, color: "var(--s1)", name: "f(τ)" }, { f: (x) => g(s - x), from: 0, to: s, color: "var(--s2)", name: "g(t − τ)" }, { f: k, from: 0, to: s, color: "var(--s3)", name: t("çarpım", "product") }] }), plane({ view: [-0.3, 6.2, ...range(pts.map((q) => q[1]), 1)], height: 300, width: 420, xName: "t", yName: "f∗g", read: false, items: [{ path: pts, color: "var(--s3)" }, { at: [s, c(s)] }] })));
    say.textContent = t(`(f∗g)(${nt(s, 2)}) = taralı alan = ${nt(c(s), 4)}`, `(f∗g)(${nt(s, 2)}) = shaded area = ${nt(c(s), 4)}`);
  };
  tool(host, { title: t("Kayan çarpım", "The sliding product"), sub: t("g ters çevrilir ve t kadar kaydırılır; f ile çarpımının altındaki alan konvolüsyondur.", "g is turned round and moved by t; the area under its product with f is the convolution."), controls: [F.el, G.el, T.el, runner((q) => { T.value = q; paint(); }, () => [0, 6, T.value])], body: [pic, say] });
  paint();
}
