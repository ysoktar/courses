// Tools for functions and their graphs: a plotter, sign tables, transformations, the unit circle, inverses.
import { h, t, tool, slider, select, choice, button, show } from "../../../shared/js/ui.js";
import { compile, parse, fraction, has, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { live, plane, piText } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly, gaps, signs as signsOf, zeros } from "../../../shared/js/calc/study.js";
import { union } from "../../../shared/js/calc/set.js";

const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)"];

/** <div data-widget="plot" data-f="x^2;2x-1" data-view="-5,5,-4,8" data-pi></div> */
export function plot(host) {
  const start = (host.dataset.f ?? "x^2-2x-1;x-1").split(";"), first = (host.dataset.view ?? "-6,6,-5,7").split(",").map(Number); let view = [...first], pi = "pi" in host.dataset;
  const box = h("div", {}), rows = [0, 1, 2].map((i) => formula({ label: h("span", {}, h("i", { class: "sw", style: { background: COLORS[i] } }), `y${"₁₂₃"[i]} =`), value: start[i] ?? "", name: `y_${i + 1}`, onRead: () => paint(), width: 18 }));
  const paint = () => show(box, plane({ view, pi, height: 380, items: rows.flatMap((r, i) => (r.now ? [{ f: r.now.f, color: COLORS[i], short: `y${"₁₂₃"[i]}` }] : [])) }));
  const zoom = (k) => { const [a, b, c, d] = view, u = (a + b) / 2, w = (c + d) / 2; view = [u + (a - u) * k, u + (b - u) * k, w + (c - w) * k, w + (d - w) * k]; paint(); }, move = (dx, dy) => { const [a, b, c, d] = view, u = ((b - a) / 5) * dx, w = ((d - c) / 5) * dy; view = [a + u, b + u, c + w, d + w]; paint(); };
  for (const r of rows) r.input.addEventListener("input", paint);
  tool(host, { title: t("Grafik çizici", "Graph plotter"), sub: t("Üç fonksiyona kadar yazın: x^2 - 3x, sin(2x), sqrt(x+1), e^(-x), |x-2|, ln x. Grafiğin üzerinde gezinince değerler okunur.", "Type up to three functions: x^2 - 3x, sin(2x), sqrt(x+1), e^(-x), |x-2|, ln x. Move over the graph to read values."), body: [h("div", { class: "pair" }, rows.map((r) => r.el)), h("div", { class: "acts" }, [["−", t("uzaklaş", "zoom out"), () => zoom(1.5)], ["+", t("yaklaş", "zoom in"), () => zoom(1 / 1.5)], ["←", t("sola", "left"), () => move(-1, 0)], ["→", t("sağa", "right"), () => move(1, 0)], ["↑", t("yukarı", "up"), () => move(0, 1)], ["↓", t("aşağı", "down"), () => move(0, -1)]].map(([s, name, f]) => { const b = button(s, f, "small"); b.setAttribute("aria-label", name); return b; }), button(t("π ölçeği", "scale in π"), () => { pi = !pi; paint(); }, "small"), button(t("Başa dön", "Reset"), () => { view = [...first]; paint(); }, "small")), box] });
  paint();
}

/** A sign table of the factors of a formula, and the solution of f > 0 and the like. <div data-widget="signs" data-f="(x-1)(x+2)/(x-3)"></div> */
export function signs(host) {
  const out = h("div", { class: "scroll-x" }), sol = h("p", { class: "big-f" }), pic = h("div", {});
  const want = choice({ label: t("Çözülecek", "Solve"), options: [[">", "f > 0"], [">=", "f ≥ 0"], ["<", "f < 0"], ["<=", "f ≤ 0"]], value: host.dataset.rel ?? ">", onChange: () => paint() });
  const paint = () => {
    if (!fm.now) return;
    const { ast, f } = fm.now, [u, w] = fraction(ast), parts = (a) => (a.k === "*" ? a.a : [a]).filter((q) => has(q, "x")).map((q) => (q.k === "^" && q.e.k === "n" ? { ast: q, base: q.b } : { ast: q, base: q }));
    const rows = [...parts(u).map((p) => ({ ...p, down: false })), ...parts(w).map((p) => ({ ...p, down: true }))].map((p) => ({ ...p, f: compile(p.ast), z: zeros(compile(p.base)) }));
    const zero = zeros(f), hole = gaps(f).filter((x) => !zero.some((z) => Math.abs(z - x) < 1e-6)), pts = [...new Set([...zero, ...hole, ...rows.flatMap((r) => r.z)].map((x) => Number(x.toFixed(9))))].sort((a, b) => a - b), near = (l, x) => l.some((z) => Math.abs(z - x) < 1e-6);
    if (pts.length > 7) { show(out, h("p", { class: "say no" }, t("Bu aralıkta çok fazla sıfır var; başka bir fonksiyon deneyin.", "Too many zeros here; try another function."))); show(sol); show(pic); return; }
    const all = signsOf(f, pts), pos = want.value[0] === ">", closed = want.value.length > 1, hit = (s) => s === (pos ? 1 : -1), sign = (s) => h("td", { class: s > 0 ? "plus" : s < 0 ? "minus" : null }, s > 0 ? "+" : s < 0 ? "−" : "×");
    const line = (name, sg, at, cls) => h("tr", { class: cls }, h("th", { scope: "row" }, name), sg.map((s, i) => { const c = sign(s); if (cls && hit(s)) c.classList.add("in"); return [c, i < pts.length && h("td", { class: "pt" }, at(pts[i]))]; }));
    show(out, h("table", { class: "sg" }, h("thead", {}, h("tr", {}, h("th", {}, "x"), pts.map((p) => [h("th", {}), h("th", { class: "pt" }, m(`\\(${exactly(p)}\\)`))]), h("th", {}))), h("tbody", {}, rows.length > 1 && rows.map((r) => line(m(`\\(${tex(r.ast)}\\)${r.down ? t(" (paydada)", " (below)") : ""}`), signsOf(r.f, pts), (p) => (near(r.z, p) ? "0" : ""))), line(m("\\(f(x)\\)"), all, (p) => (near(zero, p) ? "0" : near(hole, p) ? "‖" : ""), "all"))));
    // the pieces of the solution, joined where the point between them belongs to it
    const list = []; all.forEach((s, i) => { const a = i ? pts[i - 1] : -Infinity, b = i < pts.length ? pts[i] : Infinity, last = list.at(-1), left = i > 0 && closed && near(zero, a), right = i < pts.length && closed && near(zero, b); if (hit(s)) { if (last && last[1] === a && left) { last[1] = b; last[3] = right; } else list.push([a, b, left, right]); } else if (i < pts.length && closed && near(zero, b) && !hit(all[i + 1])) list.push([b, b, true, true]); });
    show(sol, m(`\\(${tex(ast)} ${{ ">": "\\gt", ">=": "\\ge", "<": "\\lt", "<=": "\\le" }[want.value]} 0 \\iff x \\in ${union(list)}\\)`));
    const lo = Math.min(-3, ...pts) - 2, hi = Math.max(3, ...pts) + 2;
    show(pic, plane({ view: [lo, hi, -6, 6], height: 220, items: [...list.filter((q) => q[0] !== q[1]).map(([a, b]) => ({ band: [Math.max(a, lo), Math.min(b, hi)], of: "x", color: "var(--accent)" })), { f, color: "var(--s1)" }, ...hole.map((x) => ({ line: [x, 0, Infinity], color: "var(--critical)", dash: true, thin: true })), ...zero.map((x) => ({ at: [x, 0], color: "var(--s1)", open: !closed }))] }));
  };
  const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "(x-1)(x+2)/(x-3)", onRead: paint, examples: ["(x-1)(x+2)/(x-3)", "x^2-5x+6", "(x+1)^2(x-4)", "x(x^2-4)", "(3-x)/x^2"] });
  tool(host, { title: t("İşaret tablosu", "Sign table"), sub: t("Çarpanlara ayrılmış bir ifade yazın. Her çarpan bir satır olur; işaretler çarpılınca son satır çıkar.", "Type an expression in factors. Each factor becomes a row; multiplying the signs gives the last row."), controls: [fm.el, want.el], body: [out, sol, pic], note: t("‖: fonksiyon tanımsız. Tablo −12 ile 12 arasındaki noktaları arar.", "‖: the function has no value. The table looks for points between −12 and 12.") });
  paint();
}

const BASE = { "x²": ["x^2", "x^{2}"], "√x": ["sqrt(x)", "\\sqrt{x}"], "|x|": ["abs(x)", "|x|"], "x³": ["x^3", "x^{3}"], "1/x": ["1/x", "\\frac{1}{x}"], "sin x": ["sin x", "\\sin x"], "eˣ": ["e^x", "e^{x}"], "ln x": ["ln x", "\\ln x"] };
/** y = a·f(b(x − h)) + k, with a hidden target to hit */
export function transform(host) {
  const box = h("div", {}), line = h("p", { class: "big-f" }), say = h("p", { class: "say", role: "status" }); let target = null;
  const base = select({ label: t("Temel fonksiyon", "Basic function"), options: Object.keys(BASE).map((k) => [k, k]), value: host.dataset.base ?? "x²", onChange: () => { target = null; say.textContent = ""; paint(); } });
  const S = Object.entries({ a: [-3, 3, 0.5, 1], b: [-3, 3, 0.5, 1], h: [-4, 4, 0.5, 0], k: [-4, 4, 0.5, 0] }).map(([name, [min, max, step, value]]) => [name, slider({ label: name, min, max, step, value, format: (v) => nt(v, 1), onInput: () => paint() })]), P = Object.fromEntries(S), get = () => Object.fromEntries(S.map(([k, s]) => [k, s.value]));
  const make = (f, q) => (x) => q.a * f(q.b * (x - q.h)) + q.k;
  const paint = () => {
    const f = compile(parse(BASE[base.value][0])), q = get(), g = make(f, q), sgn = (v, s) => (v === 0 ? "" : ` ${v > 0 ? "+" : "-"} ${n(Math.abs(v))}${s ?? ""}`), inside = `${q.b === 1 ? "" : q.b === -1 ? "-" : n(q.b)}${q.h === 0 ? "x" : q.b === 1 ? `x${sgn(-q.h)}` : `(x${sgn(-q.h)})`}`;
    show(line, m(`\\(y = ${q.a === 1 ? "" : q.a === -1 ? "-" : n(q.a)}\\,f\\left(${inside}\\right)${sgn(q.k)}, \\qquad f(x) = ${BASE[base.value][1]}\\)`));
    show(box, plane({ view: [-7, 7, -6, 6], height: 360, equal: true, items: [{ f, color: "var(--axis)", dash: true, name: "f(x)", short: "f" }, target && { f: make(f, target), color: "var(--s3)", name: t("hedef", "target"), short: t("hedef", "target") }, { f: g, color: "var(--s1)", name: "y", short: "y" }].filter(Boolean) }));
    if (target) { let ok = 0, all = 0; for (let x = -6; x <= 6; x += 0.37) { const u = g(x), w = make(f, target)(x); if (Number.isNaN(u) && Number.isNaN(w)) continue; all++; if (Math.abs(u - w) < 1e-6) ok++; } const hit = all > 3 && ok === all; say.className = `say ${hit ? "ok" : ""}`; say.textContent = hit ? t("✓ Hedefi yakaladınız.", "✓ You hit the target.") : t("Mavi eğrinizi yeşilin üzerine oturtun.", "Lay your blue curve on the green one."); }
  };
  const draw = (l) => l[Math.floor(Math.random() * l.length)];
  const aim = () => { do target = { a: draw([-2, -1, 1, 2]), b: draw([-1, 1, 1, 2]), h: draw([-3, -2, -1, 1, 2, 3]), k: draw([-2, -1, 0, 1, 2, 3]) }; while (base.value === "ln x" && target.b < 0); P.a.value = 1; P.b.value = 1; P.h.value = 0; P.k.value = 0; paint(); };
  tool(host, { title: t("Grafiği taşı, ger, çevir", "Shift, stretch and flip a graph"), sub: t("Kaydırıcılar y = a·f(b(x − h)) + k ifadesini değiştirir. “Yeni hedef” ile yeşil eğriyi yakalamayı deneyin.", "The sliders change y = a·f(b(x − h)) + k. Press “New target” and try to hit the green curve."), controls: [base.el, ...S.map(([, s]) => s.el)], body: [line, box, h("div", { class: "acts" }, button(t("Yeni hedef", "New target"), aim, "primary"), button(t("Sıfırla", "Reset"), () => { target = null; say.textContent = ""; P.a.value = 1; P.b.value = 1; P.h.value = 0; P.k.value = 0; paint(); })), say] });
  paint();
}

// exact sines of the special angles
const SIN = { 0: "0", 30: "\\frac{1}{2}", 45: "\\frac{\\sqrt2}{2}", 60: "\\frac{\\sqrt3}{2}", 90: "1" };
const sine = (d) => { d = ((d % 360) + 360) % 360; const neg = d > 180, a = neg ? d - 180 : d, b = a > 90 ? 180 - a : a; return SIN[b] === undefined ? null : `${neg && b !== 0 ? "-" : ""}${SIN[b]}`; }, cosine = (d) => sine(d + 90);
const TAN = { 0: "0", 30: "\\frac{\\sqrt3}{3}", 45: "1", 60: "\\sqrt3", 90: null }, tangent = (d) => { d = ((d % 180) + 180) % 180; if (d === 90) return "–"; const neg = d > 90, b = neg ? 180 - d : d; return TAN[b] === undefined ? null : `${neg ? "-" : ""}${TAN[b]}`; };
/** The unit circle beside the graph it draws */
export function circle(host) {
  let deg = 60; const out = h("div", { class: "scroll-x" }), wave = h("div", {});
  const which = choice({ label: t("Sağdaki grafik", "Graph on the right"), options: [["sin", "sin θ"], ["cos", "cos θ"], ["tan", "tan θ"]], value: "sin", onChange: () => paint() }), F = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
  const turn = slider({ label: t("açı θ", "angle θ"), min: 0, max: 360, step: 15, value: deg, format: (v) => `${v}° = ${piText((v * Math.PI) / 180)}`, onInput: (v) => { deg = v; paint(); } });
  const c = live(() => { const a = (deg * Math.PI) / 180, x = Math.cos(a), y = Math.sin(a); return { view: [-1.45, 1.45, -1.45, 1.45], equal: true, width: 400, height: 400, read: false, label: t("Birim çember", "Unit circle"), items: [
    { path: Array.from({ length: 121 }, (_, i) => [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)]), color: "var(--axis)", close: true }, { path: Array.from({ length: 41 }, (_, i) => [0.28 * Math.cos((i / 40) * a), 0.28 * Math.sin((i / 40) * a)]), color: "var(--accent)", thin: true },
    { seg: [0, 0, x, y], color: "var(--text-2)" }, { seg: [x, 0, x, y], color: "var(--s1)" }, { seg: [0, 0, x, 0], color: "var(--s2)" }, which.value === "tan" && Math.abs(x) > 0.05 && Math.abs(y / x) < 1.45 && { seg: [1, 0, 1, y / x], color: "var(--s3)" },
    { at: [x, y], drag: (u, w) => { deg = Math.round((((Math.atan2(w, u) * 180) / Math.PI + 360) % 360) / 5) * 5; turn.value = deg; paint(); }, label: `P` }].filter(Boolean) }; });
  const paint = () => {
    const a = (deg * Math.PI) / 180, v = (e, x) => e ?? n(x, 3); c.paint();
    show(out, h("div", { class: "stats" }, [[t("sin θ (mavi, dikey)", "sin θ (blue, upright)"), v(sine(deg), Math.sin(a))], [t("cos θ (turuncu, yatay)", "cos θ (orange, level)"), v(cosine(deg), Math.cos(a))], ["tan θ", v(tangent(deg), Math.tan(a))]].map(([l, x]) => h("div", { class: "stat" }, h("div", { class: "stat-label" }, l), h("div", { class: "stat-value" }, x === "–" ? t("tanımsız", "no value") : m(`\\(${x}\\)`))))));
    const f = F[which.value], y = f(a); show(wave, plane({ view: [-0.4, 2 * Math.PI + 0.3, which.value === "tan" ? -3.4 : -1.45, which.value === "tan" ? 3.4 : 1.45], pi: true, width: 520, height: 400, xName: "θ", items: [{ f, color: { sin: "var(--s1)", cos: "var(--s2)", tan: "var(--s3)" }[which.value] }, Math.abs(y) < 1e6 && { seg: [a, 0, a, y], color: "var(--text-2)", dash: true, thin: true }, Math.abs(y) < 1e6 && { at: [a, y] }].filter(Boolean) }));
  };
  tool(host, { title: t("Birim çember", "The unit circle"), sub: t("P noktasını çember üzerinde sürükleyin ya da kaydırıcıyı oynatın.", "Pull P around the circle, or move the slider."), controls: [turn.el, which.el], body: [h("div", { class: "pair" }, c.el, wave), out] });
  paint();
}

const INV = {
  "x² (x ≥ 0)": { f: "x^2", from: 0, g: "sqrt(x)", view: [-2, 5, -2, 5], one: true }, "x²": { f: "x^2", view: [-4, 4, -2, 5], one: false, why: () => t("Yatay doğru iki noktada kesiyor: 4 değeri hem 2'den hem −2'den gelir. Tersi alınamaz; tanım kümesini x ≥ 0 ile sınırlayın.", "A level line meets it twice: the value 4 comes from 2 and from −2. There is no inverse; restrict the domain to x ≥ 0.") },
  "eˣ": { f: "e^x", g: "ln x", view: [-4, 5, -4, 5], one: true }, "x³": { f: "x^3", g: "x^(1/3)", view: [-3, 3, -3, 3], one: true }, "2x − 3": { f: "2x-3", g: "(x+3)/2", view: [-5, 5, -5, 5], one: true },
  "sin x": { f: "sin x", view: [-7, 7, -3, 3], one: false, why: () => t("Sinüs her değeri sonsuz kez alır. [−π/2, π/2] aralığına sınırlanınca birebir olur; tersi arcsin'dir.", "Sine takes every value infinitely often. Restricted to [−π/2, π/2] it is one-to-one; its inverse is arcsin.") },
  "sin x, [−π/2, π/2]": { f: "sin x", from: -Math.PI / 2, to: Math.PI / 2, g: "arcsin x", view: [-2.4, 2.4, -2, 2], one: true }, "tan x, (−π/2, π/2)": { f: "tan x", from: -Math.PI / 2, to: Math.PI / 2, g: "arctan x", view: [-5, 5, -5, 5], one: true },
};
/** The horizontal line test, and the inverse as a mirror image in y = x */
export function inverse(host) {
  const box = h("div", {}), say = h("p", { class: "say" }); const pick = select({ label: "f(x)", options: Object.keys(INV).map((k) => [k, k]), value: host.dataset.f ?? "x²", onChange: () => { const v = INV[pick.value].view; if (level.value > v[3]) level.value = 1; paint(); } });
  const level = slider({ label: t("yatay doğru y =", "level line y ="), min: -3, max: 5, step: 0.1, value: 1.5, format: (v) => nt(v, 1), onInput: () => paint() });
  const paint = () => {
    const I = INV[pick.value], f = compile(parse(I.f)), y = level.value, hits = zeros((x) => f(x) - y, Math.max(I.from ?? -Infinity, I.view[0] - 1), Math.min(I.to ?? Infinity, I.view[1] + 1)), g = I.g && compile(parse(I.g));
    show(box, plane({ view: I.view, equal: true, height: 400, items: [{ line: [0, 0, 1], color: "var(--axis)", dash: true, thin: true, name: "y = x" }, { line: [0, y, 0], color: "var(--s3)", thin: true }, { f, from: I.from, to: I.to, color: "var(--s1)", name: "f", short: "f" }, I.one && { f: g, from: pick.value.startsWith("x²") ? 0 : undefined, color: "var(--s2)", name: "f⁻¹", short: "f⁻¹" }, ...hits.map((x) => ({ at: [x, y], color: "var(--s1)" })), I.one && hits.length && { at: [y, hits[0]], color: "var(--s2)" }].filter(Boolean) }));
    say.className = `say ${I.one ? "ok" : "no"}`; say.textContent = I.one ? hits.length ? t(`Bir kesişme: f(${nt(hits[0], 2)}) = ${nt(y, 2)}, yani f⁻¹(${nt(y, 2)}) = ${nt(hits[0], 2)}. İki nokta y = x'e göre simetriktir.`, `One meeting point: f(${nt(hits[0], 2)}) = ${nt(y, 2)}, so f⁻¹(${nt(y, 2)}) = ${nt(hits[0], 2)}. The two points mirror each other in y = x.`) : t("Bu yükseklikte kesişme yok: değer görüntü kümesinde değil.", "No meeting point at this height: the value is not in the range.") : `${t(`${hits.length} kesişme görünüyor. `, `${hits.length} meeting points in view. `)}${I.why()}`;
  };
  tool(host, { title: t("Yatay doğru testi ve ters fonksiyon", "The horizontal line test and the inverse"), sub: t("Yatay doğruyu oynatın: her yükseklikte en çok bir kez keserse fonksiyonun tersi vardır.", "Move the level line: if it meets the graph at most once at every height, the function has an inverse."), controls: [pick.el, level.el], body: [box, say] });
  paint();
}
