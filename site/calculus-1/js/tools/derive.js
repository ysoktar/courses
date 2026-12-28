// Tools for the derivative: secant to tangent, a derivative drawn by its slopes, step-by-step rules, implicit curves, which graph is f′.
import { h, t, tool, slider, select, choice, button, show } from "../../../shared/js/ui.js";
import { compile, diff, parse, steps, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { live, plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { shuffle } from "../../../shared/js/questions.js";
import { stepList } from "../../../shared/js/calc/words.js";

const sgn = (v, s = "") => (Math.abs(v) < 5e-4 ? "" : ` ${v > 0 ? "+" : "-"} ${n(Math.abs(v), 3)}${s}`);
/** y = k(x − a) + b as y = kx + c */
export const lineOf = (a, b, k) => { const c = b - k * a, K = n(k, 3); return `y = ${K === "0" ? n(c) : `${K === "1" ? "" : K === "-1" ? "-" : K}x${sgn(c)}`}`; };

/** Two points on a curve: the slope of the secant goes to the slope of the tangent */
export function secant(host) {
  let a = Number(host.dataset.a ?? 1); const say = h("p", { class: "big-f" }), table = h("div", { class: "scroll-x" });
  const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "x^2/2", onRead: () => paint(), examples: ["x^2/2", "x^3/4", "sqrt(x+4)", "sin x", "|x|"] }), H = slider({ label: t("h: iki nokta arası", "h: between the points"), min: 0, max: 30, step: 1, value: 0, format: (v) => nt(2 * 0.78 ** v, 3), onInput: () => paint() });
  const c = live(() => { const f = fm.now?.f ?? (() => NaN), d = 2 * 0.78 ** H.value, b = f(a), e = f(a + d), k = (e - b) / d, real = compile(diff(fm.now.ast))(a); return { view: [-5, 5, -3, 6], height: 380, items: [{ f, color: "var(--s1)" }, Number.isFinite(k) && { line: [a, b, k], color: "var(--s2)", thin: true, name: t("kesen", "secant") }, Number.isFinite(real) && { line: [a, b, real], color: "var(--good)", dash: true, thin: true, name: t("teğet", "tangent") }, Number.isFinite(e) && { seg: [a, b, a + d, b], color: "var(--text-2)", dash: true, thin: true }, Number.isFinite(e) && { seg: [a + d, b, a + d, e], color: "var(--text-2)", dash: true, thin: true }, Number.isFinite(e) && { at: [a + d, e], color: "var(--s2)", label: "Q" }, Number.isFinite(b) && { at: [a, b], color: "var(--s1)", label: "P", drag: (x) => { a = Math.round(Math.max(-4.5, Math.min(4.5, x)) * 10) / 10; paint(); } }].filter(Boolean) }; });
  const paint = () => {
    if (!fm.now) return; c.paint(); const f = fm.now.f, d = 2 * 0.78 ** H.value, q = (s) => (f(a + s) - f(a)) / s;
    show(say, m(`\\(\\frac{f(${n(a)}+h)-f(${n(a)})}{h} = \\frac{${n(f(a + d), 4)} - ${n(f(a), 4).replace(/^-.*/, "($&)")}}{${n(d, 4)}} = ${n(q(d), 4)}\\)`));
    show(table, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, ["h", "0,1", "0,01", "0,001", "−0,001", "−0,01", "−0,1"].map((s) => h("th", {}, t(s, s.replace(",", ".")))))), h("tbody", {}, h("tr", {}, h("td", {}, t("eğim", "slope")), [0.1, 0.01, 0.001, -0.001, -0.01, -0.1].map((s) => h("td", {}, nt(q(s), 4)))))));
  };
  tool(host, { title: t("Kesenden teğete", "From secant to tangent"), sub: t("h'yi küçültün: Q noktası P'ye kayar, kesen teğete döner. P'yi sürükleyebilirsiniz.", "Make h smaller: Q slides to P and the secant turns into the tangent. You can pull P."), controls: [fm.el, H.el], body: [c.el, say, table] });
  paint();
}

/** The slope at each point, written down as a second graph */
export function slopes(host) {
  let a = -1.6, seen = [-4, a]; const up = h("div", {}), say = h("p", { class: "say" });
  const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "x^3/6-x", onRead: () => { seen = [-4, a]; paint(); }, examples: ["x^3/6-x", "sin x", "x^2/3", "e^(x/2)", "|x|"] });
  const x = slider({ label: "x", min: -4, max: 4, step: 0.05, value: a, format: (v) => nt(v, 2), onInput: (v) => { a = v; seen = [Math.min(seen[0], v), Math.max(seen[1], v)]; paint(); } });
  const paint = () => {
    if (!fm.now) return; const f = fm.now.f, g = compile(diff(fm.now.ast)), k = g(a), b = f(a);
    show(up, plane({ view: [-4.5, 4.5, -3, 3], height: 230, yName: "f", items: [{ f, color: "var(--s1)" }, Number.isFinite(k) && { line: [a, b, k], color: "var(--s2)", thin: true }, { at: [a, b], color: "var(--s1)" }].filter(Boolean) }), plane({ view: [-4.5, 4.5, -3, 3], height: 230, yName: "f′", items: [{ f: g, from: seen[0], to: seen[1], color: "var(--s2)" }, Number.isFinite(k) && { seg: [a, 0, a, k], color: "var(--s2)", dash: true, thin: true }, Number.isFinite(k) && { at: [a, k], color: "var(--s2)", label: nt(k, 2) }].filter(Boolean) }));
    say.textContent = !Number.isFinite(k) ? t("Bu noktada teğet yok: türev tanımsız.", "No tangent here: the derivative does not exist.") : Math.abs(k) < 0.04 ? t("Teğet yatay: f′ grafiği x eksenini burada keser.", "The tangent is level: the graph of f′ meets the x axis here.") : k > 0 ? t(`f artıyor; eğim ${nt(k, 2)}, f′ eksenin üstünde.`, `f is rising; the slope is ${nt(k, 2)} and f′ is above the axis.`) : t(`f azalıyor; eğim ${nt(k, 2)}, f′ eksenin altında.`, `f is falling; the slope is ${nt(k, 2)} and f′ is below the axis.`);
  };
  tool(host, { title: t("Eğimlerden türev grafiği", "The graph of the derivative from slopes"), sub: t("x'i soldan sağa kaydırın: üstteki teğetin eğimi, alttaki grafiğin yüksekliği olur.", "Move x from left to right: the slope of the tangent above becomes the height of the graph below."), controls: [fm.el, x.el], body: [up, say] });
  paint();
}

/** Any derivative, with the rule used at every step */
export function derive(host) {
  const out = h("div", {}), res = h("div", { class: "big-f" }), box = h("div", {}); let open = true;
  const paint = () => {
    if (!fm.now) return; const s = steps(fm.now.ast), f = fm.now.f, g = compile(s.is); show(res, m(`\\(f'(x) = ${tex(s.is)}\\)`)); show(out, open ? stepList(s) : null);
    const v = Array.from({ length: 81 }, (_, i) => f(-4 + i / 10)).filter(Number.isFinite).sort((a, b) => a - b), within = (x) => Math.max(-20, Math.min(20, x)), lo = within(v[Math.floor(v.length * 0.08)] ?? -4), hi = within(v[Math.floor(v.length * 0.92)] ?? 4), c = (lo + hi) / 2, r = Math.min(20, Math.max(3, (hi - lo) * 0.75));
    show(box, plane({ view: [-5, 5, Math.min(c - r, -2), Math.max(c + r, 2)], height: 260, items: [{ f, color: "var(--s1)", name: "f", short: "f" }, { f: g, color: "var(--s2)", dash: true, name: "f′", short: "f′" }] }));
  };
  const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "x^2 sin(3x)", width: 22, onRead: paint, examples: (host.dataset.examples ?? "x^2 sin(3x);(x^2+1)/(x-1);sqrt(1-x^2);e^(-x^2);ln(cos x);x^x").split(";") }), flip = button(t("Adımları gizle", "Hide the steps"), () => { open = !open; flip.textContent = open ? t("Adımları gizle", "Hide the steps") : t("Adımları göster", "Show the steps"); paint(); }, "small");
  tool(host, { title: t("Adım adım türev", "Derivatives step by step"), sub: t("Önce kâğıtta alın, sonra adımları karşılaştırın. En dıştaki işlem en üstteki adımdır.", "Do it on paper first, then compare the steps. The outermost operation is the first step."), controls: [fm.el], body: [res, h("div", { class: "acts" }, flip), out, box], note: t("Sonuç sizinkinden farklı yazılmış olabilir: ikisi eşitse ikisi de doğrudur.", "The result may be written differently from yours: if the two are equal, both are right.") });
  paint();
}

// curves F(x, y) = 0 with a point for each parameter, and dy/dx
const CURVES = {
  circle: { name: () => t("çember", "circle"), eq: "x^{2}+y^{2}=25", d: "\\frac{dy}{dx} = -\\frac{x}{y}", p: (s) => [5 * Math.cos(s), 5 * Math.sin(s)], k: (x, y) => -x / y, from: 0, to: 2 * Math.PI, start: 0.93, view: [-9, 9, -6.5, 6.5] },
  ellipse: { name: () => t("eğik elips", "tilted ellipse"), eq: "x^{2}-xy+y^{2}=7", d: "\\frac{dy}{dx} = \\frac{y-2x}{2y-x}", p: (s) => { const u = Math.sqrt(14) * Math.cos(s), w = Math.sqrt(14 / 3) * Math.sin(s); return [(u - w) / Math.SQRT2, (u + w) / Math.SQRT2]; }, k: (x, y) => (y - 2 * x) / (2 * y - x), from: 0, to: 2 * Math.PI, start: 0.33, view: [-5, 5, -3.8, 3.8] },
  folium: { name: () => t("Descartes yaprağı", "folium of Descartes"), eq: "x^{3}+y^{3}=6xy", d: "\\frac{dy}{dx} = \\frac{2y-x^{2}}{y^{2}-2x}", p: (s) => { const q = Math.tan(s); return [(6 * q) / (1 + q ** 3), (6 * q * q) / (1 + q ** 3)]; }, k: (x, y) => (2 * y - x * x) / (y * y - 2 * x), from: -0.62, to: 2.19, start: Math.PI / 4, view: [-5.5, 5.5, -4, 4.2] },
  lemniscate: { name: () => t("lemniskat", "lemniscate"), eq: "(x^{2}+y^{2})^{2}=16(x^{2}-y^{2})", d: "\\frac{dy}{dx} = \\frac{x\\,(8-x^{2}-y^{2})}{y\\,(8+x^{2}+y^{2})}", p: (s) => { const c = 1 + Math.sin(s) ** 2; return [(4 * Math.cos(s)) / c, (4 * Math.sin(s) * Math.cos(s)) / c]; }, k: (x, y) => (x * (8 - x * x - y * y)) / (y * (8 + x * x + y * y)), from: 0, to: 2 * Math.PI, start: 0.35, view: [-5, 5, -3, 3] },
};
export function implicit(host) {
  const box = h("div", {}), say = h("div", { class: "big-f" });
  const pick = select({ label: t("Eğri", "Curve"), options: Object.entries(CURVES).map(([k, c]) => [k, c.name()]), value: host.dataset.curve ?? "circle", onChange: () => { pos.value = where(); paint(); } }), where = () => { const c = CURVES[pick.value]; return Math.round((1000 * (c.start - c.from)) / (c.to - c.from)); }, pos = slider({ label: t("noktanın yeri", "place of the point"), min: 0, max: 1000, step: 1, value: 0, format: () => "", onInput: () => paint() });
  const paint = () => {
    const c = CURVES[pick.value], at = (i) => c.from + ((c.to - c.from) * i) / 1000, [x, y] = c.p(at(pos.value)), k = c.k(x, y), steep = Math.abs(k) > 400, cross = Math.hypot(x, y) < 0.02 && pick.value !== "circle", pts = Array.from({ length: 401 }, (_, i) => c.p(at(i * 2.5))), nor = -1 / k;
    show(box, plane({ view: c.view, equal: true, height: 380, read: false, items: [{ path: pts, color: "var(--s1)" }, ...(cross ? [] : [{ line: [x, y, steep ? Infinity : k], color: "var(--s2)", thin: true, name: t("teğet", "tangent") }, { line: [x, y, steep ? 0 : Math.abs(k) < 1e-3 ? Infinity : nor], color: "var(--s3)", thin: true, dash: true, name: t("normal", "normal") }]), { at: [x, y] }] }));
    show(say, m(`\\(${c.eq}, \\qquad ${c.d}\\)`, "p"), cross ? h("p", {}, t("Eğri burada kendini kesiyor: iki teğet var, formül 0/0 verir.", "The curve crosses itself here: there are two tangents, and the formula gives 0/0.")) : m(`\\((x, y) = (${n(x, 2)},\\ ${n(y, 2)}), \\qquad ${steep ? t("\\text{teğet düşey, eğim yok}", "\\text{vertical tangent, no slope}") : `\\frac{dy}{dx} = ${n(k, 3)}, \\quad ${lineOf(x, y, k)}`}\\)`, "p"));
  };
  pos.value = where();
  tool(host, { title: t("Denklemle verilen eğriler", "Curves given by an equation"), sub: t("Noktayı eğri boyunca gezdirin. Teğetin yatay ve düşey olduğu yerleri formülden bulun, sonra burada denetleyin.", "Move the point along the curve. Find from the formula where the tangent is level or vertical, then check here."), controls: [pick.el, pos.el], body: [box, say] });
  paint();
}

const PAIRS = ["x^2/2-1", "x^3/6-x", "sin x", "cos x", "e^(x/2)", "-x^2/2+2", "x^4/16-x^2/2", "ln(x^2+1)", "arctan(2x)", "1/(x^2+1)", "-x^3/9+x", "x+1", "2-x/2", "sin(2x)/2", "e^(-x^2/2)*2", "sqrt(x^2+1)-1"].map((s) => parse(s));
/** One graph and four candidates for its derivative */
export function whichis(host) {
  const out = h("div", {}), r = randomFrom(); let right = 0, all = 0; const score = h("p", { class: "small muted" });
  const back = choice({ label: t("Yön", "Direction"), options: [["d", t("f verildi, f′ aranıyor", "given f, find f′")], ["f", t("f′ verildi, f aranıyor", "given f′, find f")]], value: "d", onChange: () => next() }), small = (a) => { const f = compile(a), c = back.value === "d" ? 0 : f(0); return plane({ view: [-4, 4, -3, 3], width: 300, height: 190, read: false, label: t("aday grafik", "candidate graph"), items: [{ f: (x) => f(x) - (back.value === "d" ? 0 : c * 0.5), color: "var(--s2)" }] }); };
  const next = () => {
    const f = r.pick(PAIRS), g = diff(f), given = back.value === "d" ? f : g, good = back.value === "d" ? g : f, slopesOf = (a) => compile(back.value === "d" ? a : diff(a)), far = (a, b) => { const u = slopesOf(a), w = slopesOf(b); let s = 0; for (let x = -3.5; x <= 3.5; x += 0.5) s += Math.min(3, Math.abs(u(x) - w(x))); return s > 5; };
    const pool = shuffle(r, [...PAIRS.map((q) => (back.value === "d" ? diff(q) : q)), ...(back.value === "d" ? [f] : [g])]), four = [good]; for (const q of pool) if (four.length < 4 && four.every((o) => far(o, q))) four.push(q);
    const say = h("p", { class: "say", role: "status" }); let tried = false;
    show(out, plane({ view: [-4, 4, -3, 3], height: 250, yName: back.value === "d" ? "f" : "f′", items: [{ f: compile(given), color: "var(--s1)" }] }), h("p", {}, back.value === "d" ? t("Hangisi f′ grafiğidir? Önce yatay teğetlere, sonra artan ve azalan yerlere bakın.", "Which is the graph of f′? Look at the level tangents first, then at where f rises and falls.") : t("Hangisi f olabilir? f′ nerede sıfır, nerede pozitif?", "Which can be f? Where is f′ zero, where is it positive?")), h("div", { class: "four" }, shuffle(r, four).map((a) => { const b = h("button", { type: "button", onclick: () => { const ok = a === good; if (!tried) { all++; if (ok) right++; tried = true; } b.classList.add(ok ? "right" : "wrong"); say.className = `say ${ok ? "ok" : "no"}`; show(say, ok ? ["✓ ", m(`\\(f(x) = ${tex(f)}, \\quad f'(x) = ${tex(g)}\\)`)] : t("✗ Değil: sıfırları ve işaretleri karşılaştırın.", "✗ No: compare the zeros and the signs.")); score.textContent = t(`${all} soruda ilk denemede ${right} doğru`, `${right} of ${all} right on the first try`); } }, small(a)); return b; })), say, h("div", { class: "acts" }, button(t("Yeni grafik →", "New graph →"), next, "primary")), score);
  };
  tool(host, { title: t("Hangisi türevin grafiği?", "Which is the graph of the derivative?"), controls: [back.el], body: [out] });
  next();
}
