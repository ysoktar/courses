// Linear systems in the plane: trajectories, eigenvectors, and the map of trace and determinant.
import { h, t, tool, slider, button, field, show } from "../../../shared/js/ui.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { follow } from "../lib/ode.js";
import { eigen, kind } from "../lib/planar.js";
import { HUES, arrows, chip, numbers } from "../lib/draw.js";

const NAMES = { saddle: ["eyer noktası", "saddle point"], node: ["düğüm", "node"], spiral: ["sarmal", "spiral"], centre: ["merkez", "centre"], star: ["yıldız düğüm", "star node"], improper: ["bozuk düğüm", "improper node"], line: ["bir doğru dolusu denge noktası", "a whole line of equilibria"] };
const STABLE = { attracting: ["asimptotik kararlı", "asymptotically stable"], unstable: ["kararsız", "unstable"], stable: ["kararlı", "stable"] };
const col = ([a, b]) => `\\begin{pmatrix} ${exactly(a)} \\\\ ${exactly(b)} \\end{pmatrix}`;
/** x' = Ax: the matrix is typed, a touch starts a trajectory */
export function phase(host) {
  const d = host.dataset, R = 4, pic = h("div", {}), say = h("div", { class: "big-f" }), first = numbers(d.a ?? "1;1;4;1"); let pts = [];
  const cells = first.map((v, i) => field({ label: `a${"₁₁ ₁₂ ₂₁ ₂₂".split(" ")[i]}`, value: v, number: true, width: 3, onInput: () => { fresh(); paint(); } }));
  const A = () => { const v = cells.map((c) => c.value); return v.every(Number.isFinite) ? [[v[0], v[1]], [v[2], v[3]]] : null; };
  const fresh = () => { pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [1.6 * Math.cos((i * Math.PI) / 4 + 0.35), 1.6 * Math.sin((i * Math.PI) / 4 + 0.35)]); };
  const paint = () => {
    const a = A(); if (!a) return; const [[p, q], [r, s]] = a, e = eigen(a), k = kind(a), f = (x, y) => [p * x + q * y, r * x + s * y], size = Math.max(0.4, Math.hypot(p, q, r, s)), run = (z, dir) => follow((_, [x, y]) => f(x, y), 0, z, (dir * 14) / size, 900, R * 2.2).map((o) => [o[1], o[2]]);
    const lines = (e.vectors ?? []).filter(() => e.kind !== "double" || !e.star).map((v, i) => ({ line: [0, 0, v[0] === 0 ? Infinity : v[1] / v[0]], color: "var(--s2)", dash: true, name: i === 0 ? t("özvektör doğruları", "eigenvector lines") : null })), T = e.trace, D = e.det, w = Math.max(3, Math.abs(T) * 1.3), u = Math.max(3, Math.abs(D) * 1.3);
    show(pic, h("div", { class: "pair" }, plane({ view: [-R, R, -R, R], height: 400, width: 420, equal: true, xName: "x₁", yName: "x₂", read: false, onPick: (x, y) => { pts = [...pts.slice(-11), [x, y]]; paint(); }, label: t("Faz düzlemi", "Phase plane"), items: [arrows(f, [-R, R, -R, R], 15), ...lines, ...pts.map((z, i) => ({ path: [...run(z, -1).reverse(), ...run(z, 1)], color: HUES[i % 8 === 1 ? 4 : i % 8] })), { at: [0, 0], color: "var(--text)" }] }),
      h("div", {}, plane({ view: [-w, w, Math.min(-u * 0.6, D * 1.3), u], height: 260, width: 340, xName: t("iz", "trace"), yName: "det", read: false, label: t("İz ve determinant düzlemi", "The plane of trace and determinant"), items: [{ box: [-w, 0, 0, u], color: "var(--s3)", soft: 0.12 }, { f: (x) => (x * x) / 4, color: "var(--text-2)", name: t("Δ = 0 parabolü", "the parabola Δ = 0") }, { at: [T, D], label: "A" }] }))));
    const eq = (l, v) => `\\lambda = ${exactly(l)}:\\; ${col(v)}`;
    show(say, m(`\\(\\lambda^2 ${T === 0 ? "" : `${T > 0 ? "-" : "+"} ${Math.abs(T) === 1 ? "" : n(Math.abs(T), 2)}\\lambda`} ${D === 0 ? "" : `${D < 0 ? "-" : "+"} ${n(Math.abs(D), 2)}`} = 0\\)`, "p"), e.kind === "complex" ? m(`\\(\\lambda = ${e.re === 0 ? "" : exactly(e.re)}\\pm ${e.im === 1 ? "" : exactly(e.im)}i\\)`, "p") : m(`\\(${e.kind === "double" ? (e.star ? `\\lambda = ${exactly(e.values[0])}` : eq(e.values[0], e.vectors[0])) : e.values.map((l, i) => eq(l, e.vectors[i])).join(",\\qquad ")}\\)`, "p"), h("p", { class: "say", role: "status" }, h("b", {}, t(...NAMES[k.name])), k.stable ? `, ${t(...STABLE[k.stable])}` : "", e.kind === "double" ? t(e.star ? ": her yön özvektördür." : ": tek bir özvektör yönü var.", e.star ? ": every direction is an eigenvector." : ": there is only one direction of eigenvectors.") : "."));
  };
  const S = numbers(d.sets ?? "") && (d.sets ?? "1,1,4,1;-2,1,1,-2;1,-4,4,1;0,1,-1,0;1,-1,1,3;-1,-4,4,-1").split(";").map((s) => s.split(",").map(Number));
  fresh();
  tool(host, { title: t("Faz düzlemi", "Phase plane"), sub: t("x′ = Ax. Düzleme dokunun, oradan geçen yörünge çizilir.", "x′ = Ax. Touch the plane to draw the trajectory through that point."), controls: [h("div", { class: "ctl" }, h("span", { class: "ctl-label" }, "A ="), h("div", { class: "mx" }, cells.map((c, i) => { c.input.setAttribute("aria-label", `a${Math.floor(i / 2) + 1}${(i % 2) + 1}`); return c.el; }))), button(t("Yörüngeleri yenile", "Fresh trajectories"), () => { fresh(); paint(); })], body: [h("div", { class: "fm-ex" }, S.map((v) => chip(`(${v[0]} ${v[1]}; ${v[2]} ${v[3]})`.replaceAll("-", "−"), () => { cells.forEach((c, i) => { c.value = String(v[i]); }); fresh(); paint(); }))), pic, say] });
  paint();
}
/** Two tanks or two lovers do not matter here: both unknowns of a system against time, with sliders for the start */
export function pairs(host) {
  const d = host.dataset, a = numbers(d.a ?? "-2;1;1;-2"), [T, X0, Y0] = numbers(d.view ?? "5;3;0"), S = (label, value) => slider({ label, min: -4, max: 4, step: 0.5, value, format: (q) => nt(q, 1), onInput: () => paint() }), X = S("x₁(0)", X0), Y = S("x₂(0)", Y0), pic = h("div", {});
  const paint = () => { const p = follow((_, [x, y]) => [a[0] * x + a[1] * y, a[2] * x + a[3] * y], 0, [X.value, Y.value], T, 500, 40), top = Math.max(1, ...p.flatMap((q) => [Math.abs(q[1]), Math.abs(q[2])])) * 1.1; show(pic, h("div", { class: "pair" }, plane({ view: [-T * 0.03, T, -top, top], height: 300, width: 420, xName: "t", yName: "", read: false, items: [{ path: p.map((q) => [q[0], q[1]]), color: "var(--s1)", name: "x₁(t)" }, { path: p.map((q) => [q[0], q[2]]), color: "var(--s2)", name: "x₂(t)" }] }), plane({ view: [-top, top, -top, top], height: 300, width: 420, equal: true, xName: "x₁", yName: "x₂", read: false, items: [{ path: p.map((q) => [q[1], q[2]]), color: "var(--s7)", name: t("yörünge", "trajectory") }, { at: [X.value, Y.value], label: "t = 0" }] }))); };
  const row = (p, q) => `${p === 0 ? "" : `${p === 1 ? "" : p === -1 ? "-" : n(p)}x_1`}${q === 0 ? "" : `${q < 0 ? "-" : p === 0 ? "" : "+"}${Math.abs(q) === 1 ? "" : n(Math.abs(q))}x_2`}`;
  tool(host, { title: t("Aynı hareketin iki resmi", "Two pictures of one motion"), sub: t("Solda zamana karşı iki eğri, sağda düzlemde tek yörünge.", "On the left two curves against time, on the right one trajectory in the plane."), controls: [X.el, Y.el], body: [m(`\\(x_1' = ${row(a[0], a[1])}, \\qquad x_2' = ${row(a[2], a[3])}\\)`, "div", "big-f"), pic] });
  paint();
}
