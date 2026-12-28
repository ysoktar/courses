// Tools for limits: approaching a point from both sides, the ε–δ game, halving an interval to catch a root.
import { h, t, tool, slider, select, button, field, show, sup } from "../../../shared/js/ui.js";
import { compile, parse, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";

const one = (s) => { const ast = parse(s); return { tex: tex(ast), f: compile(ast) }; };
// piecewise functions and floor: what the formula field cannot write
const step = { tex: "\\begin{cases} x+1, & x \\lt 1 \\\\ 4-x, & x \\ge 1 \\end{cases}", f: (x) => (x < 1 ? x + 1 : 4 - x) }, floor = { tex: "\\lfloor x \\rfloor", f: Math.floor };
export const PLACES = {
  hole: { ...one("(x^2-4)/(x-2)"), a: 2, view: [-2, 5, -2, 7] }, sine: { ...one("sin(x)/x"), a: 0, view: [-10, 10, -0.6, 1.4] }, root: { ...one("(sqrt(x+4)-2)/x"), a: 0, view: [-5, 8, -0.1, 0.6] }, jump: { ...step, a: 1, view: [-3, 5, -2, 5] }, floor: { ...floor, a: 2, view: [-1, 5, -2, 5] }, abs: { ...one("|x|/x"), a: 0, view: [-4, 4, -2, 2] }, pole: { ...one("1/(x-1)^2"), a: 1, view: [-3, 5, -1, 12] }, odd: { ...one("1/(x-1)"), a: 1, view: [-3, 5, -8, 8] }, wild: { ...one("sin(pi/x)"), a: 0, view: [-1.2, 1.2, -1.4, 1.4] }, squeeze: { ...one("x^2 sin(1/x)"), a: 0, view: [-0.3, 0.3, -0.05, 0.05] }, cosine: { ...one("(1-cos x)/x^2"), a: 0, view: [-9, 9, -0.2, 0.7] }, compound: { ...one("(1+x)^(1/x)"), a: 0, view: [-1, 4, 0, 5] },
};
/** What the values settle to: a number, ±Infinity or null */
export function settle(f, a, side) {
  const v = [1e-3, 1e-4, 1e-5, 1e-6].map((d) => f(a + side * d)); if (v.some(Number.isNaN)) return undefined;
  const w = Array.from({ length: 60 }, (_, i) => f(a + side * 1e-4 * (0.013 + i / 61))); if (Math.max(...w) - Math.min(...w) > 0.5 && Math.abs(v[3]) < 100) return null;
  if (Math.abs(v[3]) > 1e3 && Math.abs(v[3]) > 5 * Math.abs(v[1])) return Math.sign(v[3]) * Infinity;
  const near = v[2]; return Math.abs(near - Math.round(near)) < 2e-3 ? Math.round(near) + 0 : near;
}
/** <div data-widget="limit" data-set="hole,sine,jump"></div>; data-own lets the reader type a function */
export function limit(host) {
  const keys = (host.dataset.set ?? Object.keys(PLACES).join()).split(","), own = "own" in host.dataset, box = h("div", {}), table = h("div", { class: "scroll-x" }), say = h("p", { class: "say big-f" });
  let now = { ...PLACES[keys[0]] };
  const pick = select({ label: t("Fonksiyon", "Function"), options: [...keys.map((k) => [k, { hole: "(x² − 4)/(x − 2), x → 2", sine: "sin x / x, x → 0", root: "(√(x+4) − 2)/x, x → 0", jump: t("parçalı, x → 1", "piecewise, x → 1"), floor: "⌊x⌋, x → 2", abs: "|x|/x, x → 0", pole: "1/(x − 1)², x → 1", odd: "1/(x − 1), x → 1", wild: "sin(π/x), x → 0", squeeze: "x² sin(1/x), x → 0", cosine: "(1 − cos x)/x², x → 0", compound: "(1 + x)^(1/x), x → 0" }[k]]), ...(own ? [["own", t("kendi fonksiyonum", "my own function")]] : [])], value: keys[0], onChange: (k) => { mine.hidden = k !== "own"; if (k === "own") read(); else now = { ...PLACES[k] }; near.value = 1; paint(); } });
  const near = slider({ label: t("yaklaşma: uzaklık", "how near: distance"), min: 0, max: 6, step: 1, value: 1, format: (v) => nt(10 ** -v, 6), onInput: () => paint() });
  const read = () => { const a = at.value; if (fm.now && Number.isFinite(a)) { const f = fm.now.f, L = [-1, 1].map((s) => settle(f, a, s)).filter(Number.isFinite), c = L[0] ?? 0, r = Math.max(2, Math.abs(c) * 0.8); now = { tex: tex(fm.now.ast), f, a, view: [a - 4, a + 4, c - r * 1.5, c + r * 1.5] }; } };
  const fm = formula({ label: "f(x) =", value: "(x^3-1)/(x-1)", onRead: () => { read(); paint(); } }), at = field({ label: "a =", value: 1, number: true, width: 5, onInput: () => { read(); paint(); } }), mine = h("div", { class: "fig-controls", hidden: true }, fm.el, at.el);
  const paint = () => {
    const { f, a, view } = now, d = 10 ** -near.value, L = settle(f, a, -1), R = settle(f, a, 1), fa = f(a), shown = Math.max(d, 0), tx = (v) => (v === null || v === undefined ? "?" : n(v, 4));
    const rows = Array.from({ length: near.value + 1 }, (_, i) => 10 ** -i), y = (x) => { const v = f(x); return Number.isNaN(v) ? "–" : Math.abs(v) >= 1e5 ? `${nt(v / 10 ** Math.floor(Math.log10(Math.abs(v))), 1)}·10${sup(Math.floor(Math.log10(Math.abs(v))))}` : nt(v, 6); };
    show(box, plane({ view, height: 320, items: [{ f, color: "var(--s1)" }, { line: [a, 0, Infinity], color: "var(--axis)", dash: true, thin: true }, ...(Number.isFinite(f(a - shown)) ? [{ at: [a - shown, f(a - shown)], color: "var(--s2)", side: "w" }] : []), ...(Number.isFinite(f(a + shown)) ? [{ at: [a + shown, f(a + shown)], color: "var(--s3)", side: "e" }] : []), ...[...new Set([L, R])].filter((v) => Number.isFinite(v) && Math.abs(v - fa) > 1e-9 || (Number.isFinite(v) && Number.isNaN(fa))).map((v) => ({ at: [a, v], color: "var(--s1)", open: true })), ...(Number.isFinite(fa) && !(fa === L && fa === R) ? [{ at: [a, fa], color: "var(--s1)" }] : [])] }));
    show(table, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, [t("soldan x", "x from the left"), "f(x)", t("sağdan x", "x from the right"), "f(x)"].map((s) => h("th", {}, s)))), h("tbody", {}, rows.map((q, i) => h("tr", { class: i === rows.length - 1 ? "last" : null }, [nt(a - q, 6), y(a - q), nt(a + q, 6), y(a + q)].map((s) => h("td", {}, s)))))));
    const two = (L === R || Math.abs(L - R) < 1e-3 * Math.max(1, Math.abs(L))) && L !== null && L !== undefined, dir = (s) => (Number.isInteger(a) ? a : n(a)) + (s < 0 ? "^-" : "^+");
    const each = (v, s) => (v === undefined ? "" : v === null ? t(`\\(x \\to ${dir(s)}\\): değerler bir sayıya yerleşmiyor. `, `\\(x \\to ${dir(s)}\\): the values do not settle. `) : `\\(\\lim_{x \\to ${dir(s)}} f(x) = ${tx(v)}\\). `);
    show(say, m(`\\(f(x) = ${now.tex}\\). ${two ? `\\(\\lim_{x \\to ${n(a)}} f(x) = ${tx(L)}\\)${Number.isFinite(L) ? "" : t(" (sayı değil: limit yok, ama nasıl olmadığını söyler)", " (not a number: there is no limit, but this says in what way)")}. ` : `${each(L, -1)}${each(R, 1)}${L === undefined || R === undefined ? "" : t("Bu yüzden iki yanlı limit yoktur. ", "So the two-sided limit does not exist. ")}`}${Number.isFinite(fa) ? `\\(f(${n(a)}) = ${n(fa)}\\).` : t(`\\(f(${n(a)})\\) tanımsız.`, `\\(f(${n(a)})\\) has no value.`)}`));
  };
  tool(host, { title: t("Bir noktaya yaklaşmak", "Approaching a point"), sub: t("Kaydırıcıyla iki yandan yaklaşın; tabloda değerlerin nereye gittiğine bakın.", "Come nearer from both sides with the slider and watch where the values go in the table."), controls: [pick.el, near.el], body: [mine, box, say, table], note: t("Tablo bir kanıt değildir: yalnızca limitin ne olabileceğini gösterir.", "The table is not a proof: it only suggests what the limit may be.") });
  paint();
}

const GAMES = { "2x − 1, x → 2": { tex: "2x-1", f: (x) => 2 * x - 1, a: 2, L: 3, view: [-0.5, 4.5, -1.5, 7.5], max: (e) => e / 2, rule: "\\varepsilon/2" }, "x², x → 2": { tex: "x^{2}", f: (x) => x * x, a: 2, L: 4, view: [-0.5, 4.5, -1, 9], max: (e) => Math.min(Math.sqrt(4 + e) - 2, e < 4 ? 2 - Math.sqrt(4 - e) : Infinity), rule: "\\sqrt{4+\\varepsilon}-2" }, "√x, x → 4": { tex: "\\sqrt{x}", f: Math.sqrt, a: 4, L: 2, view: [-0.5, 9.5, -0.5, 4], max: (e) => Math.min(4 - (2 - e) ** 2, 4), rule: "4\\varepsilon-\\varepsilon^{2}" }, jump: { tex: step.tex, f: step.f, a: 1, L: 2, view: [-1.5, 3.5, -0.5, 4.5], max: (e) => (e > 1 ? e : 0) } };
/** You are given ε, find δ. */
export function epsdelta(host) {
  const box = h("div", {}), say = h("p", { class: "say big-f", role: "status" });
  const pick = select({ label: t("Oyun", "Game"), options: Object.keys(GAMES).map((k) => [k, k === "jump" ? t("sıçrayan fonksiyon, x → 1", "a function that jumps, x → 1") : k]), value: Object.keys(GAMES)[0], onChange: () => paint() });
  const e = slider({ label: t("hata payı ε", "error ε"), min: 0.1, max: 1.5, step: 0.05, value: 1, format: (v) => nt(v, 2), onInput: () => paint() }), d = slider({ label: t("sizin δ'nız", "your δ"), min: 0.01, max: 1.5, step: 0.01, value: 0.9, format: (v) => nt(v, 2), onInput: () => paint() });
  const paint = () => {
    const g = GAMES[pick.value], E = e.value, D = d.value, best = g.max(E); let out = 0; for (let i = 1; i < 400; i++) { const x = g.a - D + (2 * D * i) / 400; if (Math.abs(x - g.a) > 1e-9 && !(Math.abs(g.f(x) - g.L) < E)) out++; }
    show(box, plane({ view: g.view, height: 380, items: [{ band: [g.L - E, g.L + E], of: "y", color: "var(--s2)" }, { band: [g.a - D, g.a + D], of: "x", color: "var(--s1)" }, { f: g.f, color: "var(--axis)" }, { f: (x) => (Math.abs(x - g.a) < D ? g.f(x) : NaN), color: out ? "var(--critical)" : "var(--good)", read: false }, { at: [g.a, g.L], color: "var(--text-2)", open: true, label: `L = ${g.L}` }] }));
    say.className = `say big-f ${out ? "no" : "ok"}`;
    show(say, m(out ? t(`✗ \\(0 \\lt |x-${g.a}| \\lt ${n(D)}\\) iken bazı \\(f(x)\\) değerleri turuncu şeridin dışında. δ'yı küçültün.`, `✗ For \\(0 \\lt |x-${g.a}| \\lt ${n(D)}\\) some values \\(f(x)\\) leave the orange strip. Make δ smaller.`) : t(`✓ \\(0 \\lt |x-${g.a}| \\lt ${n(D)}\\) olan her x için \\(|f(x)-${g.L}| \\lt ${n(E)}\\).`, `✓ For every x with \\(0 \\lt |x-${g.a}| \\lt ${n(D)}\\) we have \\(|f(x)-${g.L}| \\lt ${n(E)}\\).`)), best > 0 ? m(` ${t("En büyük δ:", "Largest δ:")} \\(${g.rule ? `${g.rule} \\approx ` : ""}${n(best)}\\)`) : m(t(" Bu ε için hiçbir δ işe yaramaz: demek ki limit 2 değildir.", " No δ works for this ε: so 2 is not the limit.")));
  };
  tool(host, { title: t("ε–δ oyunu", "The ε–δ game"), sub: t("Turuncu şerit izin verilen hatadır. Mavi şeridi (δ), içindeki eğri parçası turuncudan taşmayacak kadar daraltın. Sonra ε'yi küçültün.", "The orange strip is the error allowed. Narrow the blue strip (δ) until the curve inside it does not leave the orange. Then make ε smaller."), controls: [pick.el, e.el, d.el], body: [box, say] });
  paint();
}

/** Bisection: the intermediate value theorem at work */
export function bisect(host) {
  const out = h("div", { class: "scroll-x" }), box = h("div", {}), say = h("p", { class: "say", role: "status" }); let rows = [];
  const a = field({ label: "a", value: Number(host.dataset.a ?? 1), number: true, width: 5, onInput: () => start() }), b = field({ label: "b", value: Number(host.dataset.b ?? 2), number: true, width: 5, onInput: () => start() });
  const go = button(t("Ortadan böl", "Halve"), () => { step2(); paint(); }, "primary"), ten = button(t("10 adım", "10 steps"), () => { for (let i = 0; i < 10; i++) step2(); paint(); });
  const step2 = () => { const [p, q] = rows.at(-1), f = fm.now.f, c = (p + q) / 2; if (f(c) === 0) rows.push([c, c]); else rows.push(f(p) * f(c) < 0 ? [p, c] : [c, q]); };
  const start = () => { rows = []; if (!fm.now || !(a.value < b.value)) { say.className = "say no"; say.textContent = t("a < b olacak biçimde iki sayı yazın.", "Type two numbers with a < b."); go.disabled = ten.disabled = true; return; } rows = [[a.value, b.value]]; paint(); };
  const paint = () => {
    const f = fm.now.f, [p0, q0] = rows[0], u = f(p0), w = f(q0), ok = u * w < 0, [p, q] = rows.at(-1); go.disabled = ten.disabled = !ok || q - p < 1e-9;
    say.className = `say ${ok ? "ok" : "no"}`; say.textContent = ok ? t(`f(${nt(p0)}) = ${nt(u)} ve f(${nt(q0)}) = ${nt(w)} ters işaretli; f sürekliyse arada kök vardır. Kök ${nt(p, 7)} ile ${nt(q, 7)} arasında.`, `f(${nt(p0)}) = ${nt(u)} and f(${nt(q0)}) = ${nt(w)} have opposite signs; if f is continuous there is a root between. It lies between ${nt(p, 7)} and ${nt(q, 7)}.`) : t(`f(${nt(p0)}) = ${nt(u)} ve f(${nt(q0)}) = ${nt(w)}: işaretler ters değil. Teorem burada bir şey söylemez; kök olmadığı anlamına da gelmez.`, `f(${nt(p0)}) = ${nt(u)} and f(${nt(q0)}) = ${nt(w)}: the signs are not opposite. The theorem says nothing here; it does not say there is no root either.`);
    const pad = (q0 - p0) * 0.6, top = Math.max(Math.abs(u), Math.abs(w), 0.5) * 1.5 || 2; show(box, plane({ view: [p0 - pad, q0 + pad, -top, top], height: 260, items: [{ band: [p, q], of: "x", color: "var(--accent)" }, { f, color: "var(--s1)" }, { at: [p0, u], color: "var(--s2)" }, { at: [q0, w], color: "var(--s2)" }] }));
    show(out, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, [t("adım", "step"), "a", "b", t("orta c", "middle c"), "f(c)"].map((s) => h("th", {}, s)))), h("tbody", {}, rows.slice(-9).map(([x, y], i, l) => h("tr", { class: i === l.length - 1 ? "last" : null }, [rows.length - l.length + i, nt(x, 6), nt(y, 6), nt((x + y) / 2, 6), nt(f((x + y) / 2), 6)].map((s) => h("td", {}, s)))))));
  };
  const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "x^3-x-2", onRead: () => start(), examples: ["x^3-x-2", "cos x - x", "e^x-3x", "x^5+x-1"] });
  tool(host, { title: t("Kökü köşeye sıkıştırmak", "Cornering a root"), sub: t("Uçlarda işaretler tersse aralığı ortadan bölün; her adımda işaretin değiştiği yarı kalır.", "When the signs at the ends differ, halve the interval; at each step the half where the sign changes is kept."), controls: [fm.el, a.el, b.el], body: [say, box, h("div", { class: "acts" }, go, ten, button(t("Başa dön", "Start again"), () => start())), out] });
  start();
}
