// Tools for sequences and series: points against a target, cobwebs, partial sums, rectangles, rearranging, power and Taylor series.
import { h, t, tool, slider, choice, button, field, show } from "../../../shared/js/ui.js";
import { tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { live, plane } from "../../../shared/js/calc/plane.js";
import { m, n as nx, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { real, sums, taylor, term } from "../lib/terms.js";

const span = (ys, floor = 0.4) => { const l = ys.filter(Number.isFinite), lo = Math.min(...l, 0), hi = Math.max(...l, 0), p = Math.max(floor * 0.2, (hi - lo) * 0.14); return [lo - p, hi + p]; };
const dots = (list, color) => list.map((q) => ({ at: q, color }));
const grid = (head, rows) => h("div", { class: "scroll-x" }, h("table", { class: "lt" }, h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((r) => h("tr", {}, r.map((x) => h("td", {}, x)))))));
const big = (y) => (!Number.isFinite(y) ? "–" : y !== 0 && (Math.abs(y) < 1e-4 || Math.abs(y) >= 1e6) ? y.toExponential(2).replace("e-", "·10⁻").replace("e+", "·10").replace(/10(⁻?)(\d+)/, (_, s, d) => `10${s}${[...d].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("")}`).replace(".", t(",", ".")).replace("-", "−") : nt(y, 5));

/** The limit when f(n) runs like L + a/n + b/n² + …: two estimates that agree, or null */
const fine = (f) => { const [p, q, r, s] = [512, 1024, 2048, 4096].map((k) => real(f(k))), a = [2 * q - p, 2 * r - q, 2 * s - r], b = [(4 * a[1] - a[0]) / 3, (4 * a[2] - a[1]) / 3]; return Math.abs(b[1] - b[0]) < 1e-7 * Math.max(1, Math.abs(b[1])) ? b[1] : null; };
// for 1/√n, ln n / n, 1/ln n and the like: far out, then along a power of n, or along a line in 1/ln n when even that is too slow
const slow = (f) => { const [p, q, r] = [1e4, 1e5, 1e6].map((n) => real(f(n))), d = (r - q) / (q - p || 1); return Math.abs(r - q) < 1e-9 ? r : d < 0.55 ? r + ((r - q) * d) / (1 - d) : 6 * r - 5 * q; };
/** The limit a sequence seems to have: a number, ±Infinity, or null */
export function goal(f) {
  const v = [2000, 4001, 8000, 16001].map((k) => real(f(k)));
  if (v.every((y) => Number.isFinite(y) && Math.abs(y) < 1e4)) { const d = Math.abs(v[3] - v[2]), e = Math.abs(v[1] - v[0]); if (d < 1e-9 || (d < 0.03 * Math.max(1, Math.abs(v[3])) && d < e * 0.93)) { const g = fine(f) ?? slow(f); return Math.abs(g) < 2e-3 ? 0 : g; } }
  if (v.every((y) => y > 0) && v[3] > v[1] * 1.02) return Infinity; if (v.every((y) => y < 0) && v[3] < v[1] * 1.02) return -Infinity;
  return null;
}
/** A sequence and its band */
export function sequence(host) {
  const pic = h("div", {}), say = h("div", { class: "big-f" }), table = h("div", {}), fm = formula({ label: "aₙ =", name: "a_n", vars: "n", value: host.dataset.f ?? "n/(n+1)", onRead: () => paint(), examples: (host.dataset.examples ?? "n/(n+1);(-1)^n/n;(1+1/n)^n;ln(n)/n;n^2/2^n;(-1)^n;sqrt(n)").split(";") });
  const E = slider({ label: t("bandın yarı genişliği ε", "half width ε of the band"), min: 0.02, max: 0.6, step: 0.01, value: 0.15, format: (q) => nt(q, 2), onInput: () => paint() }), M = slider({ label: t("kaç terim?", "how many terms?"), min: 10, max: 100, step: 5, value: 25, format: String, onInput: () => paint() });
  const paint = () => {
    if (!fm.now) return; const f = term(fm.now.ast), y = (k) => real(f(k)), k = M.value, L = goal(f), e = E.value, pts = Array.from({ length: k }, (_, i) => [i + 1, y(i + 1)]).filter((q) => Number.isFinite(q[1])), ok = L !== null && Number.isFinite(L); E.el.hidden = !ok;
    show(pic, plane({ view: [-k * 0.06, k * 1.05, ...span([...pts.map((q) => q[1]), ...(ok ? [L + e, L - e] : [])])], height: 300, xName: "n", yName: "aₙ", items: [...(ok ? [{ band: [L - e, L + e], of: "y", color: "var(--s3)" }, { line: [0, L, 0], color: "var(--s3)", dash: true }] : []), ...dots(pts, "var(--s1)")] }));
    let last = 0; if (ok) for (let i = 1; i <= 4000; i++) if (!(Math.abs(y(i) - L) < e)) last = i;
    show(say, m(ok ? `\\(\\lim_{n\\to\\infty} a_n = ${exactly(L, 4)}\\)` : L === null ? t("Tek bir sayıya yaklaşmıyor: ıraksak.", "It does not approach one number: divergent.") : t(`\\(a_n \\to ${L > 0 ? "" : "-"}\\infty\\): ıraksak.`, `\\(a_n \\to ${L > 0 ? "" : "-"}\\infty\\): divergent.`), "p"), ok ? m(last >= 4000 ? t("Bu band için N, 4000'den büyük.", "For this band N is greater than 4000.") : t(`\\(N = ${last}\\): \\(n > ${last}\\) olan bütün terimler bandın içinde.`, `\\(N = ${last}\\): all terms with \\(n > ${last}\\) lie in the band.`), "p") : null);
    const l = [1, 2, 5, 10, 100, 1000]; show(table, grid(["n", ...l.map(String)], [["aₙ", ...l.map((q) => big(y(q)))]]));
  };
  tool(host, { title: t("Dizi hangi sayıya gidiyor?", "Where is the sequence going?"), sub: t("Bandı daraltın: yakınsak bir dizide yalnız ilk birkaç terim dışarıda kalır, band ne kadar dar olursa olsun.", "Make the band narrower: in a convergent sequence only the first terms stay outside, however narrow the band is."), controls: [fm.el, E.el, M.el], body: [pic, say, table] });
  paint();
}

/** aₙ₊₁ = f(aₙ) as a staircase between the curve and the line y = x */
export function cobweb(host) {
  let k = 1, a = Number(host.dataset.a ?? 0); const fm = formula({ label: "f(x) =", value: host.dataset.f ?? "sqrt(2+x)", onRead: () => { k = 1; paint(); }, examples: (host.dataset.examples ?? "sqrt(2+x);(x+3/x)/2;1/(1+x);x/2+1;2x-1;cos(x)").split(";") }), A = field({ label: "a₁ =", value: a, number: true, width: 5, onInput: (q) => { if (Number.isFinite(q)) { a = q; k = 1; paint(); } } });
  const list = () => { const f = fm.now?.f ?? (() => NaN), l = [a]; for (let i = 1; i < k; i++) l.push(f(l.at(-1))); return l; }, table = h("div", {}), say = h("p", { class: "say", role: "status" });
  const c = live(() => { const f = fm.now?.f ?? (() => NaN), l = list().filter(Number.isFinite), top = Math.min(12, Math.max(3, ...l.map((q) => Math.abs(q) * 1.15))), low = Math.max(-12, Math.min(-0.4, ...l.map((q) => q * 1.15))), p = []; l.forEach((x, i) => { if (i + 1 < l.length) p.push([x, i ? x : 0], [x, l[i + 1]], [l[i + 1], l[i + 1]]); }); return { view: [low, top, low, top], height: 380, width: 420, equal: true, xName: "aₙ", yName: "aₙ₊₁", items: [{ line: [0, 0, 1], color: "var(--axis)", dash: true }, { f, color: "var(--s1)" }, { path: p.length ? p : [[a, 0], [a, 0]], color: "var(--s2)" }, { at: [a, 0], label: "a₁", drag: (x) => { a = Math.round(x * 20) / 20; A.value = nt(a, 2).replace("−", "-"); paint(); } }] }; });
  const paint = () => { if (!fm.now) return; c.paint(); const l = list(), d = Math.abs(l.at(-1) - l.at(-2)); show(table, grid(["n", ...l.map((_, i) => String(i + 1)).slice(-8)], [["aₙ", ...l.slice(-8).map((q) => big(q))]])); say.textContent = k < 4 ? t("Adım adım ilerleyin.", "Go on step by step.") : !Number.isFinite(l.at(-1)) ? t("Terimlerden biri tanımsız.", "One of the terms has no value.") : d < 1e-3 ? t(`Terimler ${nt(l.at(-1), 4)} çevresinde durdu: L = f(L).`, `The terms settle near ${nt(l.at(-1), 4)}: L = f(L).`) : Math.abs(l.at(-1)) > 50 ? t("Terimler sınırsız büyüyor.", "The terms grow without bound.") : t("Henüz durmadı.", "Not settled yet."); };
  tool(host, { title: t("Yinelemeli dizi: merdiven", "A recursive sequence as a staircase"), sub: t("Eğriye dik çık, y = x doğrusuna yatay git, yine eğriye… Limit, ikisinin kesiştiği yerdedir.", "Go up to the curve, across to the line y = x, up to the curve again… The limit is where the two meet."), controls: [fm.el, A.el], body: [c.el, h("div", { class: "acts" }, button(t("Bir adım", "One step"), () => { k = Math.min(60, k + 1); paint(); }, "primary"), button(t("Beş adım", "Five steps"), () => { k = Math.min(60, k + 5); paint(); }), button(t("Baştan", "Start again"), () => { k = 1; paint(); })), table, say] });
  paint();
}

/** Terms and partial sums side by side, with the numbers the tests look at */
export function partials(host) {
  const pic = h("div", {}), table = h("div", {}), say = h("div", { class: "big-f" }), from = Number(host.dataset.from ?? 1), show2 = host.dataset.show ?? "";
  const fm = formula({ label: "aₙ =", name: "a_n", vars: "n", value: host.dataset.f ?? "1/2^n", onRead: () => paint(), examples: (host.dataset.examples ?? "1/2^n;1/n;1/n^2;1/(n(n+1));(-1)^(n+1)/n;n/(n+1);1/n!").split(";") }), start = field({ label: t("ilk n", "first n"), value: from, number: true, width: 3, onInput: (q) => { if (Number.isInteger(q) && q >= 0) paint(); } }), M = slider({ label: t("kaç terim?", "how many terms?"), min: 5, max: 60, step: 1, value: 14, format: String, onInput: () => paint() });
  const paint = () => {
    const s0 = start.value; if (!fm.now || !Number.isInteger(s0) || s0 < 0) return; const f = term(fm.now.ast), all = sums(fm.now.ast, s0, 10000), k = M.value, l = all.slice(0, k), good = Number.isFinite(l.at(-1)[2]);
    if (!good) { show(say, h("p", { class: "say no" }, t("Terimlerden biri tanımsız: ilk n'yi büyütün.", "One of the terms has no value: raise the first n."))); show(pic); show(table); return; }
    const far = all[all.length - 1][2], mid = all[4999][2], early = all[999][2], still = Math.abs(far - mid) < 1e-6 * Math.max(1, Math.abs(far));
    show(pic, plane({ view: [s0 - k * 0.06 - 0.5, s0 + k * 1.03, ...span(l.flatMap((q) => [q[1], q[2]]))], height: 320, xName: "n", yName: "", read: false, items: [...l.map(([i, y]) => ({ box: [i - 0.3, 0, i + 0.3, y], color: "var(--s1)" })), { path: l.map(([i, , s]) => [i, s]), color: "var(--s2)", thin: true, name: t("kısmi toplam Sₙ", "partial sum Sₙ") }, ...dots(l.map(([i, , s]) => [i, s]), "var(--s2)"), ...(still ? [{ line: [0, far, 0], color: "var(--s3)", dash: true, name: t("toplam", "sum") }] : [])] }));
    const at = [1, 2, 3, 5, 10, 100, 1000].map((q) => s0 + q - 1), z = (i) => f(i), ratio = (i) => Math.exp(z(i + 1).l - z(i).l), root = (i) => Math.exp(z(i).l / i);
    show(table, grid(["n", ...at.map(String)], [["aₙ", ...at.map((i) => big(real(z(i))))], ["Sₙ", ...at.map((i) => big(all[i - s0][2]))], ...(show2.includes("ratio") ? [["|aₙ₊₁/aₙ|", ...at.map((i) => big(ratio(i)))]] : []), ...(show2.includes("root") ? [["ⁿ√|aₙ|", ...at.map((i) => (i ? big(root(i)) : "–"))]] : [])]));
    const e = `\\sum_{n=${s0}}^{\\infty} ${fm.now.ast.k === "+" ? `\\left(${tex(fm.now.ast)}\\right)` : tex(fm.now.ast)}`;
    show(say, m(still ? `\\(${e} ${t("= ", "= ")} ${exactly(far, 6)}\\)` : t(`\\(${e}\\): 1000, 5000 ve 10 000 terimin toplamı ${big(early)}; ${big(mid)}; ${big(far)}. Tablo karar vermez, test verir.`, `\\(${e}\\): the sums of 1000, 5000 and 10,000 terms are ${big(early)}, ${big(mid)}, ${big(far)}. A table does not decide; a test does.`), "p"));
  };
  tool(host, { title: t("Terimler ve kısmi toplamlar", "Terms and partial sums"), sub: t("Mavi çubuk terim, turuncu nokta o ana kadarki toplam. Terimlerin sıfıra gitmesi, toplamın durması demek değildir.", "A blue bar is a term, an orange dot the sum so far. Terms going to zero do not mean that the sum settles."), controls: [fm.el, start.el, M.el], body: [pic, say, table] });
  paint();
}

/** The integral test as rectangles, and the bounds for what is left over */
export function rects(host) {
  const pic = h("div", {}), say = h("div", { class: "big-f" }), side = choice({ label: t("Dikdörtgenler", "Rectangles"), options: [["over", t("eğrinin üstünde", "above the curve")], ["under", t("eğrinin altında", "below the curve")]], value: "over", onChange: () => paint() }), P = slider({ label: "p", min: 0.5, max: 3, step: 0.25, value: Number(host.dataset.p ?? 1), format: (q) => nt(q, 2), onInput: () => paint() }), K = slider({ label: "N", min: 2, max: 14, step: 1, value: 6, format: String, onInput: () => paint() });
  const paint = () => {
    const p = P.value, k = K.value, f = (x) => (x > 0 ? x ** -p : NaN), over = side.value === "over", I = (a, b) => (p === 1 ? Math.log(b / a) : (b ** (1 - p) - a ** (1 - p)) / (1 - p)); let S = 0; for (let i = 1; i <= k; i++) S += f(i);
    show(pic, plane({ view: [-0.4, 15.4, -0.12, 1.25], height: 300, items: [{ area: f, from: 1, to: over ? k + 1 : k, color: "var(--s1)" }, ...Array.from({ length: over ? k : k - 1 }, (_, i) => (over ? { box: [i + 1, 0, i + 2, f(i + 1)], color: "var(--s2)" } : { box: [i + 1, 0, i + 2, f(i + 2)], color: "var(--s2)" })), { f, color: "var(--s1)" }] }));
    show(say, m(over ? `\\(S_{${k}} = \\sum_{n=1}^{${k}} \\frac{1}{n^{${nx(p)}}} = ${nx(S, 4)} \\;\\ge\\; \\int_1^{${k + 1}} \\frac{dx}{x^{${nx(p)}}} = ${nx(I(1, k + 1), 4)}\\)` : `\\(S_{${k}} - a_1 = ${nx(S - 1, 4)} \\;\\le\\; \\int_1^{${k}} \\frac{dx}{x^{${nx(p)}}} = ${nx(I(1, k), 4)}\\)`, "p"),
      m(p <= 1 ? t("\\(N \\to \\infty\\) olunca integral sınırsız büyür; toplam ondan büyük: ıraksar.", "As \\(N \\to \\infty\\) the integral grows without bound, and the sum is larger: it diverges.") : t(`İntegral \\(${exactly(1 / (p - 1), 4)}\\)'ü geçemez; toplam en çok \\(1 + ${exactly(1 / (p - 1), 4)}\\): yakınsar.`, `The integral never exceeds \\(${exactly(1 / (p - 1), 4)}\\), so the sum is at most \\(1 + ${exactly(1 / (p - 1), 4)}\\): it converges.`), "p"),
      p > 1 ? m(t(`Kalan: \\(${nx(k + 1)}^{${nx(1 - p)}}/${nx(p - 1)} = ${nx((k + 1) ** (1 - p) / (p - 1), 4)} \\le R_{${k}} \\le ${nx(k ** (1 - p) / (p - 1), 4)}\\), yani toplam \\(${nx(S + (k + 1) ** (1 - p) / (p - 1), 4)}\\) ile \\(${nx(S + k ** (1 - p) / (p - 1), 4)}\\) arasında.`, `What is left: \\(${nx((k + 1) ** (1 - p) / (p - 1), 4)} \\le R_{${k}} \\le ${nx(k ** (1 - p) / (p - 1), 4)}\\), so the sum lies between \\(${nx(S + (k + 1) ** (1 - p) / (p - 1), 4)}\\) and \\(${nx(S + k ** (1 - p) / (p - 1), 4)}\\).`), "p") : null);
  };
  tool(host, { title: t("İntegral testi: terimler dikdörtgen olur", "The integral test: terms become rectangles"), sub: t("Her terim, tabanı 1 olan bir dikdörtgenin alanıdır. p'yi 1'in iki yanında deneyin.", "Each term is the area of a rectangle with base 1. Try p on both sides of 1."), controls: [P.el, K.el, side.el], body: [pic, say] });
  paint();
}

/** 1 − 1/2 + 1/3 − … in another order reaches any number */
export function rearrange(host) {
  const pic = h("div", {}), say = h("p", { class: "big-f" }), T = slider({ label: t("hedef", "target"), min: -1, max: 2, step: 0.05, value: 1.5, format: (q) => nt(q, 2), onInput: () => paint() }), K = slider({ label: t("kaç terim?", "how many terms?"), min: 5, max: 200, step: 1, value: 40, format: String, onInput: () => paint() });
  const paint = () => {
    let s = 0, p = 1, q = 2; const goal = T.value, pts = [[0, 0]], text = []; for (let i = 1; i <= K.value; i++) { if (s <= goal) { s += 1 / p; text.push(`+ \\frac{1}{${p}}`); p += 2; } else { s -= 1 / q; text.push(`- \\frac{1}{${q}}`); q += 2; } pts.push([i, s]); }
    show(pic, plane({ view: [-K.value * 0.06, K.value * 1.04, ...span([...pts.map((x) => x[1]), goal])], height: 260, xName: "n", yName: "Sₙ", items: [{ line: [0, goal, 0], color: "var(--s3)", dash: true, name: t("hedef", "target") }, { path: pts, color: "var(--s2)", name: "Sₙ" }], read: false }));
    show(say, m(`\\(${text.slice(0, 12).join(" ").replace(/^\+ /, "")} \\cdots \\qquad S_{${K.value}} = ${nx(s, 4)}\\)`));
  };
  tool(host, { title: t("Sırayı değiştirince toplam değişir", "Another order, another sum"), sub: t("Terimler 1 − 1/2 + 1/3 − 1/4 + … serisinin terimleri. Kural: hedefin altındaysak sıradaki artı terim, üstündeysek sıradaki eksi terim.", "The terms are those of 1 − 1/2 + 1/3 − 1/4 + … Rule: below the target take the next positive term, above it the next negative one."), controls: [T.el, K.el], body: [pic, say] });
  paint();
}

/** Σ cₙ (x − a)ⁿ: where does it converge? */
export function interval(host) {
  let x = Number(host.dataset.x ?? 0.5); const a = Number(host.dataset.a ?? 0), fm = formula({ label: "cₙ =", name: "c_n", vars: "n", value: host.dataset.f ?? "1/n", onRead: () => paint(), examples: (host.dataset.examples ?? "1;1/n;1/n^2;1/2^n;1/n!;n!;(-1)^n/(n 3^n)").split(";") }), A = field({ label: t("merkez a =", "centre a ="), value: a, number: true, width: 4, onInput: (q) => { if (Number.isFinite(q)) { x = q + 0.5; paint(); } } }), table = h("div", {}), say = h("div", { class: "big-f" });
  let R = 1, ends = [false, false], c0 = []; const pic = h("div", {}); const mid = () => A.value;
  const radius = (f) => { const g = (k) => Math.exp(f(k).l - f(k + 1).l), v = [g(500), g(1000), g(2000)]; if (v[2] > 100 && v[2] > v[0] * 1.3) return Infinity; if (v[2] < 0.01 && v[2] < v[0] * 0.8) return 0; const q = v[2] + (v[2] - v[1]); return Math.abs(q - Math.round(q * 12) / 12) < 2e-3 ? Math.round(q * 12) / 12 : q; };
  // at an endpoint: the terms go to zero fast enough (like 1/n^p with p > 1), or they change sign and go to zero
  const end = (f, s) => { const u = (k) => f(k).l + k * Math.log(R), p = -(u(20000) - u(2000)) / Math.log(10), sign = [2000, 2001, 2002, 2003].map((k) => f(k).s * (s < 0 && k % 2 ? -1 : 1)), alt = sign.every((q, i) => !i || q !== sign[i - 1]); return p > 1.02 || (alt && p > 0.02); };
  const c = live(() => { const f = fm.now && term(fm.now.ast), S = f ? sums(fm.now.ast, 1, 60) : [], w = Number.isFinite(R) && R > 0 ? R * 1.9 : 4, l = []; let s = 0; for (const [k, y] of S.slice(0, 40)) { s += y * (x - mid()) ** k; if (Math.abs(s) < 1e6) l.push([k, s]); } c0 = l; return { view: [mid() - w, mid() + w, -1, 1], height: 100, flat: true, yName: "", read: false, grid: false, items: [{ band: Number.isFinite(R) ? [mid() - R, mid() + R] : [mid() - 9, mid() + 9], of: "x", color: "var(--s3)" }, ...(Number.isFinite(R) && R > 0 ? [{ at: [mid() - R, 0], color: "var(--s3)", open: !ends[0] }, { at: [mid() + R, 0], color: "var(--s3)", open: !ends[1] }] : []), { at: [mid(), 0], color: "var(--text-2)", label: "a" }, { at: [x, 0], label: "x", side: "s", drag: (q) => { x = q; paint(); } }] }; });
  
  const paint = () => {
    if (!fm.now || !Number.isFinite(mid())) return; const f = term(fm.now.ast); R = radius(f); ends = Number.isFinite(R) && R > 0 ? [end(f, -1), end(f, 1)] : [false, false]; c.paint();
    show(pic, plane({ view: [-1.5, 41, ...span(c0.slice(0, 40).map((q) => Math.max(-30, Math.min(30, q[1]))), 1)], height: 210, xName: "n", yName: "Sₙ(x)", read: false, items: dots(c0, "var(--s2)") }));
    const I = R === 0 ? `x = ${exactly(mid())}` : !Number.isFinite(R) ? "(-\\infty, \\infty)" : `${ends[0] ? "[" : "("}${exactly(mid() - R)}${t(";\\, ", ", ")}${exactly(mid() + R)}${ends[1] ? "]" : ")"}`, d = Math.abs(x - mid());
    show(say, m(`\\(\\sum c_n ${mid() === 0 ? "x^n" : `\\left(x ${mid() < 0 ? "+" : "-"} ${exactly(Math.abs(mid()))}\\right)^n`}: \\quad R = \\lim\\left|\\frac{c_n}{c_{n+1}}\\right| = ${exactly(R, 3)}, \\qquad ${R === 0 ? t("\\text{yalnız}", "\\text{only}") : t("\\text{yakınsaklık aralığı}", "\\text{interval of convergence}")}\\; ${I}\\)`, "p"), m(d < R - 1e-3 ? t(`\\(x = ${nx(x, 2)}\\): aralığın içinde, kısmi toplamlar duruluyor.`, `\\(x = ${nx(x, 2)}\\): inside, the partial sums settle.`) : d > R + 1e-3 ? t(`\\(x = ${nx(x, 2)}\\): dışarıda, kısmi toplamlar savruluyor.`, `\\(x = ${nx(x, 2)}\\): outside, the partial sums run away.`) : t("Uç nokta: ayrıca bir seri testi gerekir.", "An endpoint: it needs a series test of its own."), "p"));
  };
  tool(host, { title: t("Yakınsaklık aralığı", "The interval of convergence"), sub: t("x'i sürükleyin ve alttaki kısmi toplamlara bakın. Dolu uç noktada seri yakınsar, boş uç noktada ıraksar.", "Pull x and watch the partial sums below. At a filled endpoint the series converges, at an open one it diverges."), controls: [fm.el, A.el], body: [c.el, pic, say, table] });
  paint();
}

/** A function and its Taylor polynomials */
export function taylorTool(host) {
  let x = Number(host.dataset.x ?? 1.5); const colors = ["var(--s2)", "var(--s3)"], fm = formula({ label: "f(x) =", value: host.dataset.f ?? "sin(x)", onRead: () => paint(), examples: (host.dataset.examples ?? "sin(x);cos(x);e^x;ln(1+x);1/(1-x);arctan(x);sqrt(1+x);e^(-x^2)").split(";") }), A = field({ label: t("merkez a =", "centre a ="), value: Number(host.dataset.a ?? 0), number: true, width: 4, onInput: () => paint() }), N = slider({ label: t("derece n", "degree n"), min: 0, max: 15, step: 1, value: Number(host.dataset.n ?? 3), format: String, onInput: () => paint() }), say = h("div", { class: "big-f" }), table = h("div", {});
  let cs = new Array(21).fill(0); const P = (k) => (u) => { let s = 0; for (let i = k; i >= 0; i--) s = s * (u - A.value) + cs[i]; return s; };
  const c = live(() => { const f = fm.now?.f ?? (() => NaN), a = Number.isFinite(A.value) ? A.value : 0, k = N.value, y = f(x), [p, q] = [P(k)(x), y], lim = Math.min(4, Math.max(2.4, Math.abs(cs[0] ?? 0) * 1.5)); return { view: [a - 6.3, a + 6.3, -lim, lim + 0.6], height: 340, items: [{ f, color: "var(--s1)", name: "f", short: "f" }, { f: P(k), color: colors[0], name: `P${[...String(k)].map((d) => "₀₁₂₃₄₅₆₇₈₉"[d]).join("")}`, short: "P" }, { seg: [x, p, x, q], color: "var(--s8)" }, { at: [a, f(a)], color: "var(--text-2)", label: "a" }, { at: [x, q], color: "var(--s1)", label: "x", drag: (z) => { x = Math.max(a - 6, Math.min(a + 6, z)); paint(); } }] }; });
  const paint = () => {
    if (!fm.now || !Number.isFinite(A.value)) return; const a = A.value; cs = taylor(fm.now.ast, a, 20);
    if (cs.some((y) => !Number.isFinite(y))) { show(say, h("p", { class: "say no" }, t("Bu fonksiyonun bu noktada Taylor serisi yok: a'yı değiştirin.", "This function has no Taylor series at this point: change a."))); cs = cs.map((y) => (Number.isFinite(y) ? y : 0)); c.paint(); return; }
    c.paint(); const k = N.value, base = a === 0 ? "x" : `\\left(x ${a < 0 ? "+" : "-"} ${exactly(Math.abs(a))}\\right)`, terms = cs.slice(0, k + 1).map((y, i) => (Math.abs(y) < 1e-12 ? null : [y, i])).filter(Boolean), part = (y, i) => { let q = exactly(Math.abs(y), 5), z = 1; if (/\./.test(q)) for (const d of [24, 30, 40, 48, 60, 120, 128, 256, 315, 720, 1024, 2835, 5040, 40320, 362880, 3628800, 39916800, 479001600, 6227020800]) if (Math.abs(Math.abs(y) * d - Math.round(Math.abs(y) * d)) < 1e-7 && Math.round(Math.abs(y) * d)) { let g = Math.round(Math.abs(y) * d), e = d; for (let u = 2; u <= g; u++) while (g % u === 0 && e % u === 0) { g /= u; e /= u; } q = `\\frac{${g}}{${e}}`; z = 0; break; } if (!i) return q; const w = `${base}${i > 1 ? `^{${i}}` : ""}`; return q === "1" && z ? w : `${q}${w}`; };
    const f = fm.now.f, more = terms.length > 7, text = terms.slice(0, 7).map(([y, i], j) => `${y < 0 ? "-" : j ? "+" : ""} ${part(y, i)}`).join(" ");
    show(say, m(`\\(P_{${k}}(x) = ${text || "0"}${more ? " + \\cdots" : ""}\\)`, "p"), m(`\\(f(${nx(x, 2)}) = ${nx(f(x), 6)}, \\qquad P_{${k}}(${nx(x, 2)}) = ${nx(P(k)(x), 6)}, \\qquad ${t("\\text{hata}", "\\text{error}")} = ${nx(f(x) - P(k)(x), 6)}\\)`, "p"));
    const l = [0, 1, 2, 3, 5, 7, 9, 15]; show(table, grid([t("derece", "degree"), ...l.map(String)], [[t("x'teki hata", "error at x"), ...l.map((q) => big(f(x) - P(q)(x)))]]));
  };
  tool(host, { title: t("Taylor polinomları", "Taylor polynomials"), sub: t("Dereceyi artırın: turuncu eğri maviye a'nın çevresinden başlayarak yapışır. x'i sürükleyip hatayı okuyun.", "Raise the degree: the orange curve clings to the blue one, starting around a. Pull x and read the error."), controls: [fm.el, A.el, N.el], body: [c.el, say, table] });
  paint();
}

/** Σ |x|ⁿ⁺¹/(n+1)! M: how many terms are enough? */
export function enough(host) {
  const CASES = { exp: ["eˣ", (x, n) => Math.exp(Math.max(0, x)) * Math.abs(x) ** (n + 1) / fact(n + 1), (x, n) => { let s = 0; for (let i = 0; i <= n; i++) s += x ** i / fact(i); return s; }, Math.exp, (x) => `M = ${x > 0 ? x === 1 ? "e" : `e^{${nx(x, 2)}}` : "1"}`], sin: ["sin x", (x, n) => Math.abs(x) ** (n + 1) / fact(n + 1), (x, n) => { let s = 0; for (let i = 1; i <= n; i += 2) s += ((i % 4 === 1 ? 1 : -1) * x ** i) / fact(i); return s; }, Math.sin, () => "M = 1"], cos: ["cos x", (x, n) => Math.abs(x) ** (n + 1) / fact(n + 1), (x, n) => { let s = 0; for (let i = 0; i <= n; i += 2) s += ((i % 4 === 0 ? 1 : -1) * x ** i) / fact(i); return s; }, Math.cos, () => "M = 1"] };
  const table = h("div", {}), say = h("div", { class: "big-f" }), F = choice({ label: t("Fonksiyon", "Function"), options: Object.entries(CASES).map(([k, q]) => [k, q[0]]), value: host.dataset.case ?? "exp", onChange: () => paint() }), X = slider({ label: "x", min: -3, max: 3, step: 0.1, value: Number(host.dataset.x ?? 1), format: (q) => nt(q, 1), onInput: () => paint() }), D = slider({ label: t("istenen hata", "error wanted"), min: 1, max: 8, step: 1, value: 4, format: (q) => `10${["", "⁻¹", "⁻²", "⁻³", "⁻⁴", "⁻⁵", "⁻⁶", "⁻⁷", "⁻⁸"][q]}`, onInput: () => paint() });
  const paint = () => {
    const [, bound, P, f, M] = CASES[F.value], x = X.value, goal = 10 ** -D.value; let k = 0; while (bound(x, k) > goal && k < 40) k++;
    const from = Math.max(0, k - 3), l = Array.from({ length: 5 }, (_, i) => from + i); show(table, grid(["n", ...l.map(String)], [[t("sınır", "bound"), ...l.map((q) => big(bound(x, q)))], [t("gerçek hata", "true error"), ...l.map((q) => big(Math.abs(f(x) - P(x, q))))], ["Pₙ(x)", ...l.map((q) => nt(P(x, q), 8))]]));
    show(say, m(`\\(|R_n(${nx(x, 1)})| \\le M\\,\\frac{|x|^{n+1}}{(n+1)!}, \\qquad ${M(x)}\\)`, "p"), m(t(`Sınır ilk kez \\(n = ${k}\\) için istenenin altına iner: \\(P_{${k}}(${nx(x, 1)}) = ${nx(P(x, k), 8)}\\).`, `The bound first drops below the goal for \\(n = ${k}\\): \\(P_{${k}}(${nx(x, 1)}) = ${nx(P(x, k), 8)}\\).`), "p"));
  };
  tool(host, { title: t("Kaç terim yeter?", "How many terms are enough?"), sub: t("Gerçek hatayı bilmeden, yalnız (n + 1)'inci türevin sınırıyla karar verilir.", "You decide without knowing the true error, only from a bound for the derivative number n + 1."), controls: [F.el, X.el, D.el], body: [table, say] });
  paint();
}
const fact = (k) => { let p = 1; for (let i = 2; i <= k; i++) p *= i; return p; };
