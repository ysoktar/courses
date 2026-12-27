// Growth of functions, the constants behind O, recursion trees and the master theorem.
import { h, t, EN, fmt, fix, rich, sup, tool, field, select, slider, choice, stats, show, chart, sample } from "../../../shared/js/ui.js";
import * as A from "../lib/algos.js";
import { compile } from "../lib/expr.js";

const F = [["lg n", Math.log2], ["n", (n) => n], ["n lg n", (n) => n * Math.log2(n)], ["n²", (n) => n * n], ["n³", (n) => n ** 3], ["2ⁿ", (n) => 2 ** n]];
/** How long on a machine that does 10⁹ steps a second. */
export function growth(host) {
  const out = h("div", { class: "tool-body" });
  const time = (s) => (s < 1e-6 ? `${fmt(s * 1e9, 2)} ns` : s < 1e-3 ? `${fmt(s * 1e6, 2)} µs` : s < 1 ? `${fmt(s * 1e3, 2)} ms` : s < 120 ? `${fmt(s, 2)} ${t("sn", "s")}` : s < 7200 ? `${fmt(s / 60, 2)} ${t("dk", "min")}` : s < 172800 ? `${fmt(s / 3600, 2)} ${t("saat", "h")}` : s < 6.3e7 ? `${fmt(s / 86400, 2)} ${t("gün", "days")}` : s < 1e18 ? `${fmt(s / 3.156e7, 2)} ${t("yıl", "years")}` : t("evrenin yaşından uzun", "longer than the age of the universe"));
  const paint = () => {
    const N = 2 ** e.value;
    show(out, chart({ x: { label: "n", min: 1, max: 20 }, y: { label: t("adım sayısı", "steps"), min: 0, max: 120 }, height: 280, series: F.map(([name, f], i) => ({ name, color: `var(--s${i + 1})`, points: sample(f, 1, 20) })) }),
      h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("thead", {}, h("tr", {}, h("th", {}, "f(n)"), h("th", {}, t(`n = ${N} için adım`, `steps for n = ${N}`)), h("th", {}, t("saniyede 10⁹ adımla", "at 10⁹ steps a second")))), h("tbody", {}, F.map(([name, f]) => h("tr", {}, h("th", {}, name), h("td", {}, Number.isFinite(f(N)) ? fmt(f(N), 3) : t("300 basamaktan uzun", "more than 300 digits")), h("td", {}, time(f(N) / 1e9))))))));
  };
  const e = slider({ label: "n", min: 3, max: 24, step: 1, value: 10, format: (v) => `2${sup(v)}`, onInput: paint });
  tool(host, { title: t("Büyüme hızları", "Rates of growth"), sub: t("n'yi büyütün: tablodaki satırlar birbirinden kopar.", "Make n larger: the rows of the table drift apart."), controls: [e.el], body: [out] });
  paint();
}

/** Find c and n₀ for f(n) ≤ c·g(n). */
export function bigo(host) {
  const out = h("div", { class: "tool-body" }), paint = () => {
    let f, g; try { f = compile(inF.value, ["n"]); g = compile(inG.value, ["n"]); f({ n: 2 }); g({ n: 2 }); } catch { show(out, h("p", { class: "say no" }, t("Örnek: 2n^2 + n, n lg n, 2^n, sqrt(n)", "For example: 2n^2 + n, n lg n, 2^n, sqrt(n)"))); return; }
    const cv = c.value, k = n0.value, upper = side.value === "O", ok = (n) => (upper ? f({ n }) <= cv * g({ n }) * (1 + 1e-12) : f({ n }) * (1 + 1e-12) >= cv * g({ n })), hi = Math.max(20, 2 * k), bad = Array.from({ length: 2000 }, (_, i) => k + i).concat([5e3, 1e4, 1e5, 1e6]).find((n) => Number.isFinite(f({ n })) && Number.isFinite(g({ n })) && !ok(n));
    const top = Math.max(...sample((n) => f({ n }), 1, hi, 40).concat(sample((n) => cv * g({ n }), 1, hi, 40)).map((p) => p[1]).filter(Number.isFinite), 1);
    show(out, chart({ x: { label: "n", min: 1, max: hi }, y: { label: "", min: 0, max: top }, height: 290, series: [{ name: "f(n)", color: "var(--s1)", points: sample((n) => f({ n }), 1, hi) }, { name: `c·g(n), c = ${fmt(cv, 2)}`, color: "var(--s2)", points: sample((n) => cv * g({ n }), 1, hi) }], guides: [{ x: k, label: `n₀ = ${k}` }] }),
      h("p", { class: `say ${bad ? "no" : "ok"}`, role: "status" }, bad ? t(`✗ n = ${bad} için ${upper ? "f(n) > c·g(n)" : "f(n) < c·g(n)"}: bu c ve n₀ yetmiyor.`, `✗ For n = ${bad}, ${upper ? "f(n) > c·g(n)" : "f(n) < c·g(n)"}: this c and n₀ are not enough.`) : t(`✓ Denenen her n ≥ ${k} için ${upper ? "f(n) ≤ c·g(n)" : "f(n) ≥ c·g(n)"}. Kanıt için eşitsizliği cebirle gösterin.`, `✓ ${upper ? "f(n) ≤ c·g(n)" : "f(n) ≥ c·g(n)"} for every n ≥ ${k} tried. For a proof show the inequality by algebra.`)));
  };
  const inF = field({ label: "f(n)", value: host.dataset.f ?? "2n^2 + n", width: 9, onInput: paint }), inG = field({ label: "g(n)", value: host.dataset.g ?? "n^2", width: 7, onInput: paint }), side = choice({ label: t("Sınır", "Bound"), options: [["O", "O (≤)"], ["Ω", "Ω (≥)"]], value: "O", onChange: paint });
  const c = slider({ label: "c", min: 0.1, max: 10, step: 0.1, value: 2, format: (v) => fix(v, 1), onInput: paint }), n0 = slider({ label: "n₀", min: 1, max: 60, step: 1, value: 1, format: String, onInput: paint });
  tool(host, { title: t("c ve n₀'ı bulun", "Find c and n₀"), sub: t("Turuncu eğri n₀'dan sonra hep üstte (O) ya da altta (Ω) kalmalı.", "From n₀ on, the orange curve must stay above (O) or below (Ω)."), controls: [inF.el, inG.el, side.el, c.el, n0.el], body: [out] });
  paint();
}

const plainNum = (x) => (EN ? String(x) : String(x).replace(".", ","));
const powText = (e) => (e.p == null ? fmt(e.value, 3) : e.q === 1 ? String(e.p) : `${e.p}/${e.q}`);
const nPow = (e) => { const v = typeof e === "number" ? A.logRatio(2 ** e, 2) : e; return v.value === 0 ? "1" : v.value === 1 ? "n" : /^\d$/.test(powText(v)) ? `n${sup(powText(v))}` : `n^${powText(v)}`; };
const lgPow = (k) => (k === 0 ? "" : k === 1 ? "lg n" : `lg${sup(k)} n`);
/** n^e lg^k n as text, 1 when both are 0. */
export const orderText = (e, k) => { const p = nPow(e); return k ? (p === "1" ? lgPow(k) : `${p} ${lgPow(k)}`) : p; };
export function mastertool(host) {
  const out = h("div", { class: "tool-body" }), paint = () => {
    const [a, b, p, k] = [inA.value, inB.value, inP.value, inK.value]; if (![a, b, p, k].every(Number.isFinite) || a < 1 || b <= 1) { show(out, h("p", { class: "say no" }, t("a ≥ 1 ve b > 1 olmalı.", "a ≥ 1 and b > 1 are needed."))); return; }
    const r = A.master(a, b, p, k), pe = A.logRatio(2 ** p, 2), f = orderText(pe, k), w = nPow(r.e), levels = Math.min(7, 40), rows = Array.from({ length: levels }, (_, i) => (a / b ** p) ** i), max = Math.max(...rows);
    show(out, h("p", { class: "bigline" }, rich(`T(n) = ${a === 1 ? "" : plainNum(a)}T(n/${plainNum(b)}) + Θ(${f})`)), stats([[rich("log_b a"), powText(r.e), rich(`n^(log_b a) = ${w}`)], ["f(n)", rich(f)], [t("Durum", "Case"), r.kase ?? "–", { 1: t("f polinomca yavaş: yapraklar kazanır", "f is polynomially slower: the leaves win"), 2: t("aynı hız: her düzey eşit", "same rate: every level equal"), 3: t("f polinomca hızlı: kök kazanır", "f is polynomially faster: the root wins") }[r.kase] ?? t("teorem uygulanamaz", "the theorem does not apply")], ["T(n)", r.kase ? rich(`Θ(${orderText(r.kase === 3 ? pe : r.e, r.log)})`) : "?", null, true]]),
      r.kase === 3 && h("p", { class: "small" }, t(`Düzenlilik koşulu: a·f(n/b) ≤ c·f(n), c = a/bᵖ = ${fmt(r.ratio)} < 1 ✓`, `Regularity: a·f(n/b) ≤ c·f(n) with c = a/bᵖ = ${fmt(r.ratio)} < 1 ✓`)), !r.kase && h("p", { class: "small" }, rich(t("f(n) ile n^(log_b a) arasında yalnızca logaritma kadar fark var: polinom farkı olmadığı için 1. ve 3. durum tutmaz.", "f(n) and n^(log_b a) differ only by a logarithm: with no polynomial gap neither case 1 nor case 3 holds."))),
      h("div", { class: "bars" }, rows.map((x, i) => h("div", { class: "bar" }, h("span", {}, t(`düzey ${i}`, `level ${i}`)), h("div", { class: "bar-track" }, h("div", { class: "bar-fill", style: { width: `${(100 * x) / max}%`, "--c": "var(--s1)" } }), h("span", { class: "bar-text" }, `${fmt(x, 3)} · ${fmt(a ** i, 3)} ${t("düğüm", "nodes")}`))))), h("p", { class: "small muted" }, k ? t("Çubuk: düzeyin nᵖ kısmının kökün işine oranı (lg çarpanı katılmadan).", "Bar: the nᵖ part of the level's work relative to the root (without the lg factor).") : t("Çubuk: düzeyin toplam işinin kökün işine oranı, (a/bᵖ)ⁱ.", "Bar: the total work of the level relative to the root, (a/bᵖ)ⁱ.")));
  };
  const f = (label, v, w = 4) => field({ label, value: v, number: true, width: w, onInput: paint }), inA = f("a", Number(host.dataset.a ?? 4)), inB = f("b", Number(host.dataset.b ?? 2)), inP = f(t("p (nᵖ)", "p (nᵖ)"), Number(host.dataset.p ?? 1)), inK = f(t("k (lgᵏ n)", "k (lgᵏ n)"), Number(host.dataset.k ?? 0));
  tool(host, { title: t("Master teoremi", "The master theorem"), sub: "T(n) = a·T(n/b) + Θ(nᵖ lgᵏ n)", controls: [inA.el, inB.el, inP.el, inK.el], body: [out] });
  paint();
}

/** The recursion tree of a recurrence with one or two kinds of children. */
export function rectree(host) {
  const LIST = { merge: [[[2, 2]], 1, "2T(n/2) + n"], four: [[[4, 2]], 1, "4T(n/2) + n"], quad: [[[1, 4], [1, 2]], 2, "T(n/4) + T(n/2) + n²"], mid: [[[1, 2], [1, 3]], 1, "T(n/2) + T(n/3) + n"], third: [[[1, 3], [1, 1.5]], 1, "T(n/3) + T(2n/3) + n"], eight: [[[8, 2]], 1, "8T(n/2) + n"] };
  const out = h("div", { class: "tool-body" }), paint = () => {
    const [parts, p] = LIST[pick.value], share = parts.reduce((s, [a, b]) => s + a / b ** p, 0), kids = parts.flatMap(([a, b]) => Array(a).fill(b)), e = (tag, at, ...c) => h(`svg:${tag}`, at, ...c), W = 640, depth = kids.length > 4 ? 1 : 2, nodes = [], lines = [];
    const cost = (div) => { const d = Math.round(div * 1000) / 1000, m = [[1, "n"], [2.25, "4n/9"], [4.5, "2n/9"], [1.5, "2n/3"]].find(([x]) => Math.abs(x - d) < 0.01)?.[1] ?? `n/${d}`; return p === 1 ? m : m === "n" ? "n²" : `(${m})²`; };
    const walk = (div, d, x0, x1, px) => { const x = (x0 + x1) / 2, y = 24 + d * 66; if (px != null) lines.push(e("line", { x1: px, y1: y - 54, x2: x, y2: y - 14, class: "ln thin" })); nodes.push(e("text", { x, y, "text-anchor": "middle", style: d === 2 && kids.length > 2 ? "font-size:9px" : null }, cost(div))); if (d < depth) kids.forEach((b, i) => walk(div * b, d + 1, x0 + ((x1 - x0) * i) / kids.length, x0 + ((x1 - x0) * (i + 1)) / kids.length, x)); };
    walk(1, 0, 0, W, null);
    const lv = A.treeLevels(parts, p, 7), max = Math.max(...lv.map((l) => l.work)), eq = Math.abs(share - 1) < 1e-9, leaf = A.akraBazzi(parts);
    show(out, e("svg", { viewBox: `0 0 ${W} ${depth * 66 + 44}`, class: "tool-svg", role: "img", "aria-label": t("Özyineleme ağacının ilk düzeyleri", "The first levels of the recursion tree") }, lines, nodes), h("div", { class: "bars" }, lv.map((l) => h("div", { class: "bar" }, h("span", {}, t(`düzey ${l.level}`, `level ${l.level}`)), h("div", { class: "bar-track" }, h("div", { class: "bar-fill", style: { width: `${(100 * l.work) / max}%`, "--c": "var(--s1)" } }), h("span", { class: "bar-text" }, `${fmt(l.work, 3)} · ${p === 1 ? "n" : "n²"}`))))),
      h("p", { class: "say", role: "status" }, eq ? t(`Her düzey ${p === 1 ? "n" : "n²"} tutar ve Θ(lg n) düzey var: T(n) = Θ(${p === 1 ? "n" : "n²"} lg n).`, `Every level costs ${p === 1 ? "n" : "n²"} and there are Θ(lg n) levels: T(n) = Θ(${p === 1 ? "n" : "n²"} lg n).`) : share < 1 ? t(`Düzeyler ${fmt(share)} oranıyla küçülür: toplam en çok ${fmt(1 / (1 - share))} katı. T(n) = Θ(${p === 1 ? "n" : "n²"}), kök kazanır.`, `The levels shrink by ${fmt(share)}: the total is at most ${fmt(1 / (1 - share))} times the root. T(n) = Θ(${p === 1 ? "n" : "n²"}), the root wins.`) : t(`Düzeyler ${fmt(share)} katıyla büyür: yapraklar kazanır, T(n) = Θ(${nPow(leaf)}).`, `The levels grow by a factor of ${fmt(share)}: the leaves win, T(n) = Θ(${nPow(leaf)}).`)));
  };
  const pick = select({ label: "T(n) =", options: Object.entries(LIST).map(([k, v]) => [k, v[2]]), value: host.dataset.start ?? "merge", onChange: paint });
  tool(host, { title: t("Özyineleme ağacı", "Recursion tree"), sub: t("Önce bir düğümün işini, sonra düzeyin toplamını, en sonda düzeylerin toplamını bulun.", "First the work of a node, then the total of a level, last the total of the levels."), controls: [pick.el], body: [out] });
  paint();
}
