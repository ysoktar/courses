// Tools for the integral: rectangles, area as a function, area between curves, endless regions, families of antiderivatives, methods.
import { h, t, tool, slider, select, choice, button, field, show } from "../../../shared/js/ui.js";
import { ONE, add, compile, diff, div, fn, mul, num, parse, pow, sub, tex, v } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { live, plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly, zeros } from "../../../shared/js/calc/study.js";
import { partial, poly } from "../../../shared/js/calc/pfrac.js";
import { integral } from "../../../shared/js/stats/num.js";

const X = v("x"), area = (f, a, b) => (b < a ? -integral(f, b, a, 60) : integral(f, a, b, 60));
const span = (f, a, b) => { const l = Array.from({ length: 121 }, (_, i) => f(a + ((b - a) * i) / 120)).filter(Number.isFinite); const lo = Math.min(0, ...l), hi = Math.max(0, ...l), p = Math.max(0.6, (hi - lo) * 0.18); return [Math.max(-40, lo - p), Math.min(40, hi + p)]; };

/** Riemann sums */
export function riemann(host) {
  const box = h("div", {}), say = h("div", { class: "big-f" }), table = h("div", { class: "scroll-x" }), fm = formula({ label: "f(x) =", value: host.dataset.f ?? "x^2", onRead: () => paint(), examples: ["x^2", "4-x^2", "sin x", "sqrt(x)", "x^3-3x"] });
  const a = field({ label: "a =", value: Number(host.dataset.a ?? 0), number: true, width: 4, onInput: () => paint() }), b = field({ label: "b =", value: Number(host.dataset.b ?? 2), number: true, width: 4, onInput: () => paint() });
  const how = choice({ label: t("Yükseklik", "Height"), options: [["l", t("sol uç", "left end")], ["r", t("sağ uç", "right end")], ["m", t("orta", "middle")], ["t", t("yamuk", "trapezium")]], value: "r", onChange: () => paint() }), N = slider({ label: "n", min: 1, max: 60, step: 1, value: 4, format: String, onInput: () => paint() });
  const sum = (f, A, B, k, w) => { const d = (B - A) / k; let s = 0; for (let i = 0; i < k; i++) { const x = A + i * d; s += w === "t" ? (f(x) + f(x + d)) / 2 : f(x + { l: 0, r: d, m: d / 2 }[w]); } return s * d; };
  const paint = () => {
    const [A, B] = [a.value, b.value]; if (!fm.now || !(A < B)) return; const f = fm.now.f, k = N.value, d = (B - A) / k, w = how.value, pad = (B - A) * 0.18, real = area(f, A, B), boxes = Array.from({ length: k }, (_, i) => { const x = A + i * d, y = f(x + { l: 0, r: d, m: d / 2, t: 0 }[w]); return w === "t" ? { path: [[x, 0], [x, f(x)], [x + d, f(x + d)], [x + d, 0]], close: true, fill: "var(--s2)", color: "var(--s2)", thin: true } : { box: [x, 0, x + d, y], color: "var(--s2)" }; });
    if (!Number.isFinite(real)) { show(say, h("p", { class: "say no" }, t("Fonksiyon bu aralığın tamamında tanımlı değil.", "The function has no value on part of this interval."))); show(box); show(table); return; }
    show(box, plane({ view: [A - pad, B + pad, ...span(f, A, B)], height: 330, items: [...boxes, { f, color: "var(--s1)" }] }));
    const s = sum(f, A, B, k, w); show(say, m(`\\(\\Delta x = ${n(d, 4)}, \\qquad S_{${k}} = ${n(s, 5)}, \\qquad \\int_{${exactly(A)}}^{${exactly(B)}} ${fm.now.ast.k === "+" ? `\\left(${tex(fm.now.ast)}\\right)` : tex(fm.now.ast)}\\,dx \\approx ${n(real, 5)}, \\qquad ${t("\\text{fark}", "\\text{difference}")} = ${n(s - real, 5)}\\)`, "p"));
    show(table, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, ["n", 4, 10, 100, 1000].map((q) => h("th", {}, String(q))))), h("tbody", {}, h("tr", {}, h("td", {}, "Sₙ"), [4, 10, 100, 1000].map((q) => h("td", {}, nt(sum(f, A, B, q, w), 5)))))));
  };
  tool(host, { title: t("Dikdörtgenlerle alan", "Area by rectangles"), sub: t("n'yi büyütün: yükseklik nasıl seçilirse seçilsin toplam aynı sayıya gider. Eksenin altındaki dikdörtgenler eksi sayılır.", "Make n larger: however the heights are chosen, the sum goes to the same number. Rectangles below the axis count as negative."), controls: [fm.el, a.el, b.el, how.el, N.el], body: [box, say, table] });
  paint();
}

/** A(x) = ∫ₐˣ f, drawn as x moves */
export function accumulate(host) {
  let x = Number(host.dataset.x ?? 1), a = Number(host.dataset.a ?? 0); const down = h("div", {}), say = h("p", { class: "big-f" }); let far = [];
  const fm = formula({ label: "f(t) =", value: host.dataset.f ?? "2-t", vars: "t", name: "f(t)", onRead: () => paint(), examples: (host.dataset.examples ?? "2-t;t^2/3;cos t;1/t;e^(-t)").split(";") }), A = field({ label: "a =", value: a, number: true, width: 4, onInput: (q) => { if (Number.isFinite(q)) { a = q; paint(); } } });
  const c = live(() => { const f = fm.now?.f ?? (() => NaN); return { view: [-1.5, 6.5, -2.6, 3.2], height: 260, xName: "t", yName: "f", items: [{ area: f, from: Math.min(a, x), to: Math.max(a, x), color: x >= a ? "var(--s3)" : "var(--s8)", sign: x >= a ? "var(--s8)" : "var(--s3)" }, { f, color: "var(--s1)" }, { line: [a, 0, Infinity], color: "var(--axis)", dash: true, thin: true }, { seg: [x, 0, x, f(x)], color: "var(--s2)" }, { at: [x, 0], label: "x", side: "s", drag: (q) => { x = Math.max(-1.4, Math.min(6.4, q)); paint(); } }] }; });
  const paint = () => {
    if (!fm.now) return; c.paint(); const f = fm.now.f, F = area(f, a, x), G = []; let s = 0; const step = 0.05; G.push([a, 0]); for (let q = a; q < 6.45; q += step) { s += area2(f, q, q + step); G.push([q + step, s]); } s = 0; const L = []; for (let q = a; q > -1.45; q -= step) { s -= area2(f, q - step, q); L.unshift([q - step, s]); } far = [...L, ...G].filter((q) => Number.isFinite(q[1]));
    show(down, plane({ view: [-1.5, 6.5, -2.6, 3.2], height: 260, yName: "A", read: false, items: [{ path: far, color: "var(--s3)" }, ...(Number.isFinite(F) ? [{ line: [x, F, f(x)], color: "var(--s2)", thin: true }, { at: [x, F], color: "var(--s3)", label: nt(F, 2) }] : [])] }));
    show(say, m(Number.isFinite(F) ? `\\(A(x) = \\int_{${n(a)}}^{${n(x, 2)}} f(t)\\,dt = ${n(F, 3)}, \\qquad A'(x) = f(x) = ${n(f(x), 3)}\\)` : t("Bu aralıkta f tanımsız: integral alınamaz.", "f has no value on part of this interval: there is no integral.")));
  };
  const area2 = (f, p, q) => ((q - p) / 6) * (f(p) + 4 * f((p + q) / 2) + f(q));
  tool(host, { title: t("Biriken alan", "Area that adds up"), sub: t("x'i sürükleyin. Alttaki grafiğin eğimi (turuncu) her yerde üstteki grafiğin yüksekliğidir: temel teorem budur.", "Pull x. The slope of the lower graph (orange) is everywhere the height of the upper graph: this is the fundamental theorem."), controls: [fm.el, A.el], body: [c.el, down, say] });
  paint();
}

/** Area between two curves */
export function between(host) {
  const box = h("div", {}), say = h("div", { class: "big-f" }), F = formula({ label: h("span", {}, h("i", { class: "sw", style: { background: "var(--s1)" } }), "f(x) ="), value: host.dataset.f ?? "x+2", onRead: () => paint() }), G = formula({ label: h("span", {}, h("i", { class: "sw", style: { background: "var(--s2)" } }), "g(x) ="), name: "g(x)", value: host.dataset.g ?? "x^2", onRead: () => paint() });
  const paint = () => {
    if (!F.now || !G.now) return; const f = F.now.f, g = G.now.f, e = (x) => f(x) - g(x), z = zeros(e, -8, 8);
    if (z.length < 2) { show(say, h("p", { class: "say no" }, t("Eğriler −8 ile 8 arasında iki yerde kesişmiyor: kapalı bölge yok.", "The curves do not meet twice between −8 and 8: no region is closed off."))); show(box, plane({ view: [-6, 6, -5, 8], items: [{ f, color: "var(--s1)" }, { f: g, color: "var(--s2)" }] })); return; }
    const use = z.slice(0, 6), a = use[0], b = use.at(-1), ys = Array.from({ length: 80 }, (_, i) => a + ((b - a) * i) / 79).flatMap((x) => [f(x), g(x)]).filter(Number.isFinite), lo = Math.min(...ys, 0), hi = Math.max(...ys, 0), p = Math.max(1, (hi - lo) * 0.2), w = Math.max(0.8, (b - a) * 0.3);
    show(box, plane({ view: [a - w, b + w, lo - p, hi + p], height: 340, items: [{ area: f, g, from: a, to: b, color: "var(--s3)" }, { f, color: "var(--s1)", name: "f", short: "f" }, { f: g, color: "var(--s2)", name: "g", short: "g" }, ...use.map((x) => ({ at: [x, f(x)], color: "var(--text-2)" }))] }));
    let all = 0; const lines = use.slice(1).map((q, i) => { const p0 = use[i], up = e((p0 + q) / 2) > 0, s = Math.abs(area(e, p0, q)); all += s; const top = up ? F.now.ast : G.now.ast, low = up ? G.now.ast : F.now.ast; return m(`\\(\\int_{${exactly(p0)}}^{${exactly(q)}} \\left[\\left(${tex(top)}\\right)-\\left(${tex(low)}\\right)\\right]dx = ${exactly(s, 4)}\\)`, "p"); });
    show(say, m(t(`Kesişme: \\(x = ${use.map((x) => exactly(x)).join(",\\ ")}\\)`, `They meet at \\(x = ${use.map((x) => exactly(x)).join(",\\ ")}\\)`), "p"), lines, use.length > 2 ? m(`\\(${t("\\text{toplam alan}", "\\text{total area}")} = ${exactly(all, 4)}\\)`, "p") : null);
  };
  tool(host, { title: t("İki eğri arasındaki alan", "The area between two curves"), sub: t("Kesişme noktaları integralin sınırlarıdır. Eğriler yer değiştirirse integral bölünür.", "The meeting points are the limits. If the curves change places the integral is split."), controls: [F.el, G.el], body: [box, say, h("div", { class: "fm-ex" }, [["x+2", "x^2"], ["x^3", "x"], ["sqrt(x)", "x^2"], ["4-x^2", "x^2-4"], ["x^3-3x", "x"]].map(([p, q]) => h("button", { type: "button", class: "chip-btn", onclick: () => { F.value = p; G.value = q; paint(); } }, `${p} ; ${q}`)))] });
  paint();
}

const END = { p: { name: () => t("1/xᵖ, 1'den sonsuza", "1/xᵖ, from 1 to infinity") }, q: { name: () => t("1/xᵖ, 0'dan 1'e", "1/xᵖ, from 0 to 1") }, e: { name: () => t("e⁻ˣ, 0'dan sonsuza", "e⁻ˣ, from 0 to infinity"), f: (x) => Math.exp(-x), a: 0, F: (b) => 1 - Math.exp(-b), tex: "e^{-x}", val: 1, view: [-0.5, 9, -0.2, 1.3] }, bell: { name: () => t("1/(1 + x²), 0'dan sonsuza", "1/(1 + x²), from 0 to infinity"), f: (x) => 1 / (1 + x * x), a: 0, F: Math.atan, tex: "\\frac{1}{1+x^{2}}", val: Math.PI / 2, view: [-0.5, 9, -0.2, 1.3] }, cos: { name: () => t("cos x, 0'dan sonsuza", "cos x, from 0 to infinity"), f: Math.cos, a: 0, F: Math.sin, tex: "\\cos x", val: null, view: [-0.5, 14, -1.3, 1.3] } };
/** Endless regions */
export function improper(host) {
  const box = h("div", {}), table = h("div", { class: "scroll-x" }), say = h("p", { class: "say big-f", role: "status" });
  const pick = select({ label: t("İntegral", "Integral"), options: Object.entries(END).map(([k, q]) => [k, q.name()]), value: host.dataset.case ?? "p", onChange: () => paint() }), P = slider({ label: "p", min: 0.5, max: 2.5, step: 0.25, value: 2, format: (q) => nt(q, 2), onInput: () => paint() }), R = slider({ label: t("sınır ne kadar uzakta?", "how far is the limit?"), min: 0, max: 6, step: 0.5, value: 1, format: (q) => (pick.value === "q" ? `a = ${nt(10 ** -q, 6)}` : `b = ${nt(10 ** q, 1)}`), onInput: () => paint() });
  const paint = () => {
    const k = pick.value, p = P.value, f = k === "p" || k === "q" ? (x) => (x > 0 ? x ** -p : NaN) : END[k].f, L = 10 ** R.value, G = (x) => (p === 1 ? Math.log(x) : x ** (1 - p) / (1 - p)); P.el.hidden = !(k === "p" || k === "q");
    const val = (l) => (k === "p" ? G(l) - G(1) : k === "q" ? G(1) - G(1 / l) : END[k].F(l)), lim = k === "p" ? (p > 1 ? 1 / (p - 1) : Infinity) : k === "q" ? (p < 1 ? 1 / (1 - p) : Infinity) : END[k].val, view = k === "p" ? [-0.4, 11, -0.15, 1.5] : k === "q" ? [-0.08, 1.5, -0.8, 11] : END[k].view, from = k === "p" ? 1 : k === "q" ? 1 / L : 0, to = k === "q" ? 1 : L;
    show(box, plane({ view, height: 280, items: [{ area: f, from, to, color: "var(--s3)", sign: "var(--s8)" }, { f, color: "var(--s1)" }] }));
    const ls = [1, 2, 3, 4, 5, 6].map((q) => 10 ** q); show(table, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, h("th", {}, k === "q" ? "a" : "b"), ls.map((q) => h("th", {}, k === "q" ? nt(1 / q, 6) : nt(q))))), h("tbody", {}, h("tr", {}, h("td", {}, t("alan", "area")), ls.map((q) => h("td", {}, nt(val(q), 4)))))));
    const what = k === "p" ? `\\int_{1}^{\\infty} \\frac{dx}{x^{${n(p, 2)}}}` : k === "q" ? `\\int_{0}^{1} \\frac{dx}{x^{${n(p, 2)}}}` : `\\int_{0}^{\\infty} ${END[k].tex}\\,dx`; say.className = `say big-f ${lim === null || lim === Infinity ? "no" : "ok"}`;
    show(say, m(lim === null ? t(`\\(${what}\\) ıraksak: değerler −1 ile 1 arasında salınır, bir sayıya yerleşmez.`, `\\(${what}\\) diverges: the values swing between −1 and 1 and never settle.`) : lim === Infinity ? t(`\\(${what} = \\infty\\): ıraksak. Alan yavaş da olsa her sayıyı aşar.`, `\\(${what} = \\infty\\): divergent. The area passes every number, if slowly.`) : t(`\\(${what} = ${exactly(lim)}\\): yakınsak.`, `\\(${what} = ${exactly(lim)}\\): convergent.`)));
  };
  tool(host, { title: t("Sonsuz uzun bölgenin alanı", "The area of an endless region"), sub: t("Sınırı uzaklaştırın ve p'yi 1'in iki yanında deneyin.", "Move the limit away and try p on both sides of 1."), controls: [pick.el, P.el, R.el], body: [box, table, say] });
  paint();
}

/** The family F(x) + C, and the one through a chosen point */
export function family(host) {
  const LIST = { "2x": "x^2", "cos x": "sin x", "1/x": "ln|x|", "x^2-1": "x^3/3-x", "e^x": "e^x" }; let at = [1, 2]; const say = h("p", { class: "big-f" });
  const pick = select({ label: "f(x)", options: Object.keys(LIST).map((k) => [k, k.replace("^2", "²").replace("^x", "ˣ")]), value: "2x", onChange: () => paint() });
  const c = live(() => { const F = compile(parse(LIST[pick.value])), C = at[1] - F(at[0]); return { view: [-4.5, 4.5, -4, 5], height: 360, read: false, items: [...Array.from({ length: 11 }, (_, i) => ({ f: (x) => F(x) + (i - 5) * 1.5, color: "var(--axis)", thin: true })), { f: (x) => (pick.value === "1/x" && x * at[0] < 0 ? NaN : F(x) + C), color: "var(--s2)" }, { at, drag: (x, y) => { at = [Math.round(Math.max(-4, Math.min(4, x)) * 4) / 4 || (pick.value === "1/x" ? 0.25 : 0), Math.round(Math.max(-3.5, Math.min(4.5, y)) * 4) / 4]; paint(); } }] }; });
  const paint = () => { if (pick.value === "1/x" && at[0] === 0) at[0] = 1; c.paint(); const F = parse(LIST[pick.value]), C = at[1] - compile(F)(at[0]); show(say, m(`\\(F(x) = ${tex(F)} + C, \\qquad F(${n(at[0])}) = ${n(at[1])} \\;\\Rightarrow\\; C = ${n(C, 3)}\\)`)); };
  tool(host, { title: t("Bir fonksiyon, sonsuz ters türev", "One function, endless antiderivatives"), sub: t("Hepsinin eğimi her x'te aynıdır. Noktayı sürükleyin: yalnız bir tanesi oradan geçer.", "All of them have the same slope at every x. Pull the point: only one passes through it."), controls: [pick.el], body: [c.el, say] });
  paint();
}

/** Is F an antiderivative of f? The page differentiates F and compares. */
export function checker(host) {
  const say = h("div", {}); const paint = () => {
    if (!f.now || !F.now) { show(say); return; } const d = diff(F.now.ast), g = compile(d), k = f.now.f; const ratio = new Set(); let seen = 0, bad = 0; for (let x = -7.13; x < 8; x += 0.37) { const p = g(x), q = k(x); if (!Number.isFinite(p) || !Number.isFinite(q)) continue; seen++; if (Math.abs(p - q) > 1e-6 * Math.max(1, Math.abs(q))) bad++; if (Math.abs(q) > 1e-6) ratio.add((p / q).toFixed(5)); }
    const ok = seen > 2 && !bad, r = ratio.size === 1 ? Number([...ratio][0]) : null;
    show(say, m(`\\(F'(x) = ${tex(d)}\\)`, "p", "big-f"), h("p", { class: `say ${ok ? "ok" : "no"}`, role: "status" }, ok ? t("✓ F′ = f: cevabınız doğru. (+C yazmayı unutmayın.)", "✓ F′ = f: your answer is right. (Do not forget +C.)") : r ? m(t(`✗ Yalnız bir çarpan eksik: \\(F' = ${exactly(r)} \\cdot f\\). Cevabınızı \\(${exactly(r)}\\) sayısına bölün.`, `✗ Only a factor is off: \\(F' = ${exactly(r)} \\cdot f\\). Divide your answer by \\(${exactly(r)}\\).`)) : t("✗ F′ ile f farklı.", "✗ F′ and f differ.")));
  };
  const f = formula({ label: "f(x) =", value: host.dataset.f ?? "x e^(2x)", onRead: () => paint() }), F = formula({ label: "F(x) =", name: "F(x)", value: host.dataset.g ?? "x e^(2x)/2", onRead: () => paint() }); for (const q of [f, F]) q.input.addEventListener("input", paint);
  tool(host, { title: t("İntegral denetleyicisi", "Integral checker"), sub: t("f'nin integralini kâğıtta alın, sonucu F'ye yazın; sayfa türevini alıp karşılaştırsın. Sınavda da böyle denetleyin.", "Integrate f on paper and type the result as F; the page differentiates it and compares. Do the same in the exam."), controls: [f.el, F.el], body: [say] });
  paint();
}

const ex = (s) => parse(s), PARTS = [
  { f: "x e^x", opts: [["x", "e^x", 1], ["e^x", "x", 0]], done: "x e^x-e^x" }, { f: "x cos x", opts: [["x", "cos x", 1], ["cos x", "x", 0]], done: "x sin x+cos x" }, { f: "x ln x", opts: [["ln x", "x", 1], ["x", "ln x", 0]], done: "x^2 ln x/2-x^2/4" }, { f: "arctan x", opts: [["arctan x", "1", 1]], done: "x arctan x-ln(1+x^2)/2" }, { f: "x^2 e^(-x)", opts: [["x^2", "e^(-x)", 1], ["e^(-x)", "x^2", 0]], done: "-(x^2+2x+2)e^(-x)" }, { f: "ln x", opts: [["ln x", "1", 1]], done: "x ln x-x" },
], ANTI = { "e^x": "e^x", "cos x": "sin x", x: "x^2/2", "1": "x", "ln x": "x ln x-x", "e^(-x)": "-e^(-x)", "x^2": "x^3/3" };
/** Choose u and dv, and see whether the new integral is easier */
export function parts(host) {
  const out = h("div", {}), pick = select({ label: t("İntegral", "Integral"), options: PARTS.map((p, i) => [String(i), `∫ ${p.f.replace("^x", "ˣ").replace("^2", "²").replace("^(-x)", "⁻ˣ")} dx`]), value: host.dataset.n ?? "0", onChange: () => paint() });
  const paint = () => { const P = PARTS[Number(pick.value)], res = h("div", { class: "big-f" });
    show(out, m(`\\(\\int ${tex(ex(P.f))}\\,dx\\)`, "p", "big-f"), h("div", { class: "acts" }, P.opts.map(([u, dv, good]) => button(m(`\\(u = ${tex(ex(u))}, \\quad dv = ${dv === "1" ? "" : tex(ex(dv))}\\,dx\\)`), () => { const U = ex(u), V = ex(ANTI[dv]), dU = diff(U), rest = mul(V, dU); show(res, m(`\\(du = ${tex(dU)}\\,dx, \\qquad v = ${tex(V)}\\)`, "p"), m(`\\(\\int u\\,dv = uv-\\int v\\,du = ${tex(mul(U, V))} - \\int \\left(${tex(rest)}\\right)dx\\)`, "p"), h("p", { class: `say ${good ? "ok" : "no"}` }, good ? t("✓ Kalan integral daha basit. Bitirin, sonra sonucu açın.", "✓ The integral that is left is simpler. Finish it, then open the result.") : t("✗ Kalan integral ilkinden zor: seçimi değiştirin.", "✗ The integral that is left is harder than the first: change the choice.")), good && button(t("Sonucu göster", "Show the result"), (e) => { e.currentTarget.replaceWith(m(`\\(= ${tex(ex(P.done))} + C\\)`)); }, "small")); }))), res); };
  tool(host, { title: t("u'yu seçin, kalan integrale bakın", "Choose u, look at the integral that is left"), controls: [pick.el], body: [out] });
  paint();
}

const Lin = (r) => ({ p: poly(-r, 1), a: sub(X, num(r)) }), PF = [
  { n: "3x+1", P: [1, 3], f: [[Lin(1), 1], [Lin(-3), 1]] }, { n: "x^2+4", P: [4, 0, 1], f: [[Lin(0), 1], [Lin(2), 1], [Lin(-1), 1]] }, { n: "2x+3", P: [3, 2], f: [[Lin(1), 2]] }, { n: "x+4", P: [4, 1], f: [[Lin(0), 1], [{ p: poly(1, 0, 1), a: add(pow(X, num(2)), ONE) }, 1]] }, { n: "x^3+1", P: [1, 0, 0, 1], f: [[Lin(0), 1], [Lin(2), 1]] }, { n: "5x^2-x+2", P: [2, -1, 5], f: [[Lin(1), 1], [{ p: poly(4, 0, 1), a: add(pow(X, num(2)), num(4)) }, 1]] },
];
const polyAst = (p) => add(...p.map((c, i) => mul(num(c), pow(X, num(i)))).reverse());
/** Partial fractions with the letters first and the numbers after */
export function split(host) {
  const out = h("ol", { class: "calc-steps" }), pick = select({ label: t("Kesir", "Fraction"), options: PF.map((q, i) => [String(i), `(${q.n}) / ${q.f.map(([g, k]) => `(${{ 2: "x²+" }[g.p.length - 1] ? `x²+${g.p[0]}` : g.p[0].n === 0n ? "x" : `x${g.p[0].n > 0n ? "+" : "−"}${String(g.p[0].n).replace("-", "")}`})${k > 1 ? "²" : ""}`).join("")}`.replace("^2", "²").replace("^3", "³")]), value: host.dataset.n ?? "0", onChange: () => { seen = 1; paint(); } }); let seen = 1;
  const more = button(t("Sonraki adım", "Next step"), () => { seen++; paint(); }, "primary");
  const paint = () => {
    const q = PF[Number(pick.value)], res = partial(poly(...q.P), q.f.map(([g, k]) => ({ p: g.p, k }))), Q = mul(...q.f.map(([g, k]) => pow(g.a, num(k)))), frac = div(ex(q.n), Q), letters = "ABCDEFG"; let i = 0; const shape = res.terms.map((s) => { const a = tex(polyAst(s.p)), up = s.p.length === 2 ? letters[i++] : `${letters[i++]}x+${letters[i++]}`; return `\\frac{${up}}{${s.k > 1 ? `(${a})^{${s.k}}` : a}}`; }), w = polyAst(res.whole), zero = res.whole.length === 1 && res.whole[0].n === 0n;
    const val = []; for (const s of res.terms) if (s.p.length === 2) val.push(s.num[0]); else val.push(s.num[1] ?? num(0).v, s.num[0]); const pieces = res.terms.filter((s) => s.num.some((c) => c.n !== 0n)).map((s) => div(polyAst(s.num), pow(polyAst(s.p), num(s.k)))), sum = zero ? pieces : [w, ...pieces];
    const prim = add(...(zero ? [] : [add(...res.whole.map((c, j) => mul(num(c), num(1, j + 1), pow(X, num(j + 1)))))]), ...res.terms.map((s) => { const a = polyAst(s.p); if (s.p.length === 2) return s.k === 1 ? mul(num(s.num[0]), fn("ln", fn("abs", a))) : mul(num(s.num[0]), num(-1, s.k - 1), pow(a, num(1 - s.k))); const r = Math.sqrt(s.p[0].value), b = num(s.num[1] ?? 0), c = num(s.num[0]); return add(mul(b, num(1, 2), fn("ln", a)), mul(c, num(1, r), fn("arctan", div(X, num(r))))); }));
    const st = [m(`\\(${tex(frac)}${zero ? t("\\): payın derecesi paydadan küçük, bölme gerekmez.", "\\): the numerator has the lower degree, no division needed.") : t(` = ${tex(w)} + \\ldots\\): payın derecesi küçük değil, önce polinom bölmesi yapılır.`, ` = ${tex(w)} + \\ldots\\): the numerator does not have the lower degree, so divide first.`)}`), m(t(`Her çarpana kendi kesri: \\(${shape.join(" + ")}\\)`, `A fraction for every factor: \\(${shape.join(" + ")}\\)`)), m(t(`Paydaları temizleyip kökleri yerine koyarak ya da katsayıları eşleyerek: \\(${val.map((x, j) => `${letters[j]} = ${tex(num(x))}`).join(", \\ ")}\\)`, `Clear the denominators, then put in the roots or compare coefficients: \\(${val.map((x, j) => `${letters[j]} = ${tex(num(x))}`).join(", \\ ")}\\)`)), m(`\\(${tex(frac)} = ${sum.map((s, j) => { const z = tex(s); return j && !z.startsWith("-") ? `+ ${z}` : z; }).join(" ")}\\)`), m(`\\(\\int ${tex(frac)}\\,dx = ${tex(prim)} + C\\)`)];
    show(out, st.slice(0, seen).map((x) => h("li", {}, x))); more.disabled = seen >= st.length;
  };
  tool(host, { title: t("Basit kesirler, adım adım", "Partial fractions, step by step"), sub: t("Her adımı önce kâğıtta yapın.", "Do every step on paper first."), controls: [pick.el], body: [out, h("div", { class: "acts" }, more)] });
  paint();
}

const TRI = { minus: { name: "√(a² − x²)", sub: "x = a\\sin\\theta", dx: "dx = a\\cos\\theta\\,d\\theta", root: "\\sqrt{a^{2}-x^{2}} = a\\cos\\theta", sides: ["x", "√(a² − x²)", "a"], range: "-\\tfrac{\\pi}{2}\\le\\theta\\le\\tfrac{\\pi}{2}", id: "1-\\sin^{2}\\theta=\\cos^{2}\\theta" }, plus: { name: "√(a² + x²)", sub: "x = a\\tan\\theta", dx: "dx = a\\sec^{2}\\theta\\,d\\theta", root: "\\sqrt{a^{2}+x^{2}} = a\\sec\\theta", sides: ["x", "a", "√(a² + x²)"], range: "-\\tfrac{\\pi}{2}\\lt\\theta\\lt\\tfrac{\\pi}{2}", id: "1+\\tan^{2}\\theta=\\sec^{2}\\theta" }, less: { name: "√(x² − a²)", sub: "x = a\\sec\\theta", dx: "dx = a\\sec\\theta\\tan\\theta\\,d\\theta", root: "\\sqrt{x^{2}-a^{2}} = a\\tan\\theta", sides: ["√(x² − a²)", "a", "x"], range: "0\\le\\theta\\lt\\tfrac{\\pi}{2}", id: "\\sec^{2}\\theta-1=\\tan^{2}\\theta" } };
/** Which substitution, and the triangle that brings the answer back to x */
export function triangle(host) {
  const pic = h("div", {}), side = h("div", { class: "big-f" }), pick = choice({ label: t("Kökün içi", "Under the root"), options: Object.entries(TRI).map(([k, q]) => [k, q.name]), value: host.dataset.kind ?? "minus", onChange: () => paint() });
  const paint = () => { const q = TRI[pick.value], S = (tag, a, ...c) => h(`svg:${tag}`, a, ...c); show(pic, S("svg", { viewBox: "0 0 330 210", class: "chart-svg plane-svg pic", role: "img", "aria-label": t("Dik üçgen", "Right triangle") }, S("path", { d: "M40 175H250V40Z", fill: "var(--accent)", "fill-opacity": 0.12, stroke: "var(--text-2)", "stroke-width": 2.5, "stroke-linejoin": "round" }), S("path", { d: "M236 175v-14h14", fill: "none", stroke: "var(--text-2)" }), S("path", { d: "M82 175a42 42 0 0 0 -6.6 -22.700", fill: "none", stroke: "var(--s2)", "stroke-width": 2.5 }), S("text", { x: 92, y: 165, class: "ch-note strong" }, "θ"), S("text", { x: 256, y: 112, class: "ch-note strong" }, q.sides[0]), S("text", { x: 145, y: 196, class: "ch-note strong", "text-anchor": "middle" }, q.sides[1]), S("text", { x: 132, y: 92, class: "ch-note strong", "text-anchor": "end" }, q.sides[2])));
    show(side, [q.sub, q.dx, q.root, q.id, q.range].map((x) => m(`\\(${x}\\)`, "p"))); };
  tool(host, { title: t("Üç kök, üç üçgen", "Three roots, three triangles"), sub: t("Yerine koyarken soldaki üçgeni çizin: sonunda θ'dan x'e onunla dönülür.", "Draw the triangle when you substitute: at the end it takes you back from θ to x."), controls: [pick.el], body: [h("div", { class: "pair" }, pic, side)] });
  paint();
}
