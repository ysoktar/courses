// Tools about cost: growth of functions, big-Oh witnesses, the growing array, load factors, tree heights, blocks on disk, and
// a red-black tree beside its (2,4) tree.
import { h, t, button, chart, choice, field, fmt, sample, select, show, slider, stats, tool } from "../../../shared/js/ui.js";
import { GROWTH, disk as onDisk, heights, lastFailure, measureLoad, pushes } from "../lib/costs.js";
import { Recorder, placeTree } from "../lib/record.js";
import { redblack } from "../lib/trees.js";
import { stage } from "./stage.js";

const SPAN = [[1e-9, "ns"], [1e-6, "µs"], [1e-3, "ms"], [1, "s"], [60, t("dk", "min")], [3600, t("saat", "h")], [86400, t("gün", "days")], [31557600, t("yıl", "years")]];
const time = (s) => { if (s > 31557600 * 1e9) return t("evrenden uzun", "longer than the universe"); let u = SPAN[0]; for (const x of SPAN) if (s >= x[0]) u = x; return `${fmt(s / u[0], 2)} ${u[1]}`; };
export function growth(host) {
  const box = h("div", { class: "scroll-x" });
  const draw = () => { const n = 10 ** e.value; show(box, h("table", { class: "simple" }, h("thead", {}, h("tr", {}, [t("büyüme", "growth"), t(`${fmt(n)} öğe`, `${fmt(n)} items`), t("süre", "time"), t("n iki katına çıkarsa", "if n doubles")].map((x) => h("th", {}, x)))), h("tbody", {}, GROWTH.map(([name, f]) => { const v = f(n), k = f(2 * n) / v; return h("tr", {}, h("th", {}, name), h("td", {}, v > 1e30 ? "> 10³⁰" : fmt(v)), h("td", {}, time(v * 1e-9)), h("td", {}, name === "log n" ? t("+1 adım", "+1 step") : k > 1e6 ? t("karesini alır", "is squared") : `× ${fmt(k, 2)}`)); })))); };
  const e = slider({ label: "n", min: 1, max: 9, step: 1, value: 3, format: (v) => `10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[v]}`, onInput: draw });
  tool(host, { title: t("Yedi hız: ne kadar sürer?", "Seven speeds: how long does it take?"), sub: t("Saniyede bir milyar basit işlem yapan bir bilgisayar.", "A computer that does a billion simple operations per second."), controls: [e.el], body: [box] });
  draw();
}

const F = { a: ["2n + 10", (n) => 2 * n + 10], b: ["n² + 3n", (n) => n * n + 3 * n], c: ["5 n log n", (n) => 5 * n * Math.log2(n)], d: ["n² / 4", (n) => (n * n) / 4], e: ["100", () => 100] };
const GS = { n: ["n", (n) => n], l: ["n log n", (n) => n * Math.log2(n)], q: ["n²", (n) => n * n], one: ["1", () => 1] };
export function witness(host) {
  const out = h("div", {}), draw = () => {
    const [fn, ff] = F[f.value], [gn, gg] = GS[g.value], c = k.value, far = 60, last = lastFailure(ff, gg, c, 5000), ok = last < 5000, top = Math.max(ff(far), c * gg(far)) * 1.05;
    show(out, chart({ x: { label: "n", min: 1, max: far }, y: { label: t("işlem", "operations"), min: 0, max: top }, series: [{ name: `f(n) = ${fn}`, color: "var(--s2)", points: sample(ff, 1, far) }, { name: `c·g(n) = ${fmt(c, 2)} · ${gn}`, color: "var(--s1)", points: sample((x) => c * gg(x), 1, far) }], guides: ok && last + 1 <= far && last ? [{ x: last + 1, label: `n₀ = ${last + 1}` }] : [] }),
      h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? t(`✓ Tanık bulundu: c = ${fmt(c, 2)}, n₀ = ${last + 1}. n ≥ n₀ için f(n) ≤ c·g(n), yani f(n), O(${gn}).`, `✓ A witness: c = ${fmt(c, 2)}, n₀ = ${last + 1}. For n ≥ n₀, f(n) ≤ c·g(n), so f(n) is O(${gn}).`) : t("✗ Bu c ile eğri eninde sonunda aşılıyor. c'yi büyütün; hiçbir c yetmiyorsa f, O(g) değildir.", "✗ With this c the curve is passed sooner or later. Increase c; if no c is enough, f is not O(g).")));
  };
  const f = select({ label: "f(n)", options: Object.entries(F).map(([v, x]) => [v, x[0]]), value: "a", onChange: draw }), g = select({ label: "g(n)", options: Object.entries(GS).map(([v, x]) => [v, x[0]]), value: "n", onChange: draw }), k = slider({ label: "c", min: 0.5, max: 20, step: 0.5, value: 2, format: (v) => fmt(v, 2), onInput: draw });
  tool(host, { title: t("Büyük O için tanık arayın", "Find a witness for big-Oh"), sub: t("Turuncu eğri bir yerden sonra hep mavinin altında kalmalı.", "From some point on the orange curve has to stay below the blue one."), controls: [f.el, g.el, k.el], body: [out] });
  draw();
}

export function amortized(host) {
  const out = h("div", {}), draw = () => {
    const n = N.value, w = pushes(n, plan.value), sum = w.reduce((a, b) => a + b, 0), top = Math.max(...w), W = 640, H = 170, bw = W / n; let run = 0;
    const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), avg = w.map((x, i) => { run += x; return [bw * (i + 0.5), H - (run / (i + 1) / top) * (H - 14)]; });
    show(out, h("div", { class: "chart" }, h("div", { class: "ch-legend" }, h("span", {}, h("i", { style: { borderColor: "var(--s1)" } }), t("tek push'un işi", "work of one push")), h("span", {}, h("i", { style: { borderColor: "var(--s2)" } }), t("o ana kadarki ortalama", "average so far"))),
      s("svg", { viewBox: `0 0 ${W} ${H + 18}`, class: "chart-svg", role: "img", "aria-label": t("Her push'un işi", "Work of every push") }, w.map((x, i) => s("rect", { x: i * bw + Math.min(1, bw * 0.12), y: H - (x / top) * (H - 14), width: bw - Math.min(2, bw * 0.24), height: (x / top) * (H - 14), fill: x > 1 ? "var(--s1)" : "color-mix(in srgb, var(--s1) 45%, var(--surface))" }, s("title", {}, `${i + 1}: ${x}`))), s("path", { d: `M${avg.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`, fill: "none", stroke: "var(--s2)", "stroke-width": 2.4 }), s("text", { x: 0, y: H + 14, class: "ch-tick" }, "1"), s("text", { x: W, y: H + 14, class: "ch-tick", "text-anchor": "end" }, String(n)), s("text", { x: 2, y: 11, class: "ch-tick" }, String(top)))),
    stats([[t("Toplam iş", "Total work"), String(sum), plan.value === "double" ? `< 3n = ${3 * n}` : `≈ n²/8 = ${Math.round((n * n) / 8)}`], [t("push başına", "Per push"), fmt(sum / n), t("amortize", "amortised"), true], [t("En pahalı tek push", "Costliest single push"), String(top)]]));
  };
  const plan = choice({ label: t("Dolunca", "When full"), options: [["double", t("iki katına çıkar", "double it")], ["step", t("4 hücre ekle", "add 4 cells")]], value: "double", onChange: draw }), N = slider({ label: "n", min: 8, max: 160, step: 1, value: 40, format: String, onInput: draw });
  tool(host, { title: t("Bir push'un gerçek bedeli", "The real price of a push"), controls: [plan.el, N.el], body: [out] });
  draw();
}

const KINDS = [["chaining", t("zincirleme", "chaining"), "var(--s3)"], ["linear", t("doğrusal yoklama", "linear probing"), "var(--s2)"], ["double", t("çift hash", "double hashing"), "var(--s1)"]];
export function load(host) {
  const out = h("div", {}), xs = Array.from({ length: 19 }, (_, i) => (i + 1) / 20), data = { hit: {}, miss: {} };
  for (const [k] of KINDS) { const m = xs.map((a) => measureLoad(k, a)); for (const w of ["hit", "miss"]) data[w][k] = xs.map((a, i) => [a, m[i][w]]); }
  const draw = () => { const a = L.value, i = Math.round(a * 20) - 1; show(out, chart({ x: { label: t("doluluk oranı λ", "load factor λ"), min: 0.05, max: 0.95 }, y: { label: t("bakılan hücre", "cells looked at"), min: 0, max: 12 }, series: KINDS.map(([k, name, color]) => ({ name, color, points: data[what.value][k] })), guides: [{ x: a, label: `λ = ${fmt(a, 2)}` }] }), stats(KINDS.map(([k, name]) => [name, fmt(data[what.value][k][i][1], 3)]))); };
  const what = choice({ label: t("Arama", "Search"), options: [["miss", t("bulunamayan", "unsuccessful")], ["hit", t("bulunan", "successful")]], value: "miss", onChange: draw }), L = slider({ label: "λ", min: 0.05, max: 0.95, step: 0.05, value: 0.5, format: (v) => fmt(v, 2), onInput: draw });
  tool(host, { title: t("Tablo doldukça ne olur?", "What happens as the table fills up?"), sub: t("1009 hücreli bir tabloda ölçüldü, rastgele anahtarlarla.", "Measured in a table of 1009 cells with random keys."), controls: [what.el, L.el], body: [out] });
  draw();
}

export function race(host) {
  const out = h("div", {}), NAMES = [["bst", t("İkili arama ağacı", "Binary search tree")], ["avl", "AVL"], ["redblack", t("Kırmızı–siyah", "Red-black")], ["btree", "(2,4)"]];
  const draw = () => { const n = N.value, r = heights(n, order.value), top = Math.max(...Object.values(r), 1); show(out, h("div", { class: "ds-bars" }, NAMES.map(([k, name]) => [h("span", {}, name), h("div", {}, h("i", { style: { width: `${Math.max(1, (100 * r[k]) / top)}%` } })), h("b", {}, String(r[k]))])), h("p", { class: "small muted" }, t(`${n} anahtar için olabilecek en küçük ikili ağaç yüksekliği: ⌊log₂ ${n}⌋ = ${Math.floor(Math.log2(n))}`, `The smallest possible height of a binary tree with ${n} keys: ⌊log₂ ${n}⌋ = ${Math.floor(Math.log2(n))}`))); };
  const order = choice({ label: t("Ekleme sırası", "Order of insertion"), options: [["random", t("rastgele", "random")], ["sorted", t("sıralı", "sorted")], ["zigzag", t("dıştan içe", "outside in")]], value: "random", onChange: draw }), N = slider({ label: "n", min: 7, max: 511, step: 8, value: 127, format: String, onInput: draw });
  tool(host, { title: t("Yükseklik yarışı", "A race of heights"), sub: t("Aynı anahtarlar, aynı sıra, dört ağaç. Çubuk, yüksekliktir.", "The same keys in the same order, four trees. The bars show the height."), controls: [order.el, N.el], body: [out] });
  draw();
}

export function disk(host) {
  const out = h("div", {}), draw = () => { const n = 10 ** e.value, r = onDisk({ n, block: b.value * 1024, key: k.value, ref: 8 }); show(out, stats([[t("Derece d", "Order d"), String(r.order), t(`düğüm başına en çok ${r.order - 1} anahtar`, `at most ${r.order - 1} keys per node`)], [t("B ağacında arama", "Search in a B-tree"), t(`${r.best}–${r.worst} okuma`, `${r.best}–${r.worst} reads`), t(`okuma 5 ms ise en çok ${r.worst * 5} ms`, `at 5 ms a read, at most ${r.worst * 5} ms`), true], [t("Dengeli ikili ağaçta", "In a balanced binary tree"), t(`${r.binary} okuma`, `${r.binary} reads`), `${r.binary * 5} ms`]])); };
  const e = slider({ label: t("kayıt sayısı", "records"), min: 3, max: 12, step: 1, value: 9, format: (v) => `10${{ 10: "¹⁰", 11: "¹¹", 12: "¹²" }[v] ?? "⁰¹²³⁴⁵⁶⁷⁸⁹"[v]}`, onInput: draw }), b = slider({ label: t("blok", "block"), min: 1, max: 64, step: 1, value: 4, format: (v) => `${v} KiB`, onInput: draw }), k = slider({ label: t("anahtar", "key"), min: 4, max: 128, step: 4, value: 8, format: (v) => t(`${v} bayt`, `${v} bytes`), onInput: draw });
  tool(host, { title: t("Diskte arama", "Searching on disk"), sub: t("Bir düğüm bir bloktur; çocuk adresi 8 bayt.", "One node is one block; the address of a child takes 8 bytes."), controls: [e.el, b.el, k.el], body: [out] });
  draw();
}

/** A red-black tree and the (2,4) tree it stands for: every black node with its red children is one node. */
export function twin(root) { if (!root) return { keys: [], kids: [] }; const keys = [], kids = [], side = (c) => { if (c?.red) { side(c.l); keys.push(c.key); side(c.r); } else kids.push(c); }; side(root.l); keys.push(root.key); side(root.r); return { keys, kids: kids.every((c) => !c) ? [] : kids.map(twin) }; }
export function twins(host) {
  const model = redblack.make(), a = stage(t("Kırmızı–siyah ağaç", "Red-black tree")), b = stage(t("(2,4) ağacı", "(2,4) tree")), say = h("p", { class: "ds-note", "aria-live": "polite" });
  const draw = () => {
    const s = model.view({}); a.fit([s]); a.draw(s); const root = twin(model.root()), K = 30, wide = (n) => Math.max(1, n.keys.length) * K + 8, at = placeTree(root, (n) => n.kids, { width: wide, gap: 16, dy: 64 }), nodes = [], edges = [], keys = [], id = (n) => `n${n.keys[0] ?? "x"}`;
    for (const [n, p] of at) { nodes.push({ id: id(n), ...p, w: wide(n), h: 32, shape: "cell", text: n.keys.length ? "" : "∅", tone: "box" }); n.keys.forEach((v, i) => keys.push({ id: `k${v}`, x: p.x + (i - (n.keys.length - 1) / 2) * K, y: p.y, w: K - 4, h: 25, shape: "cell", text: v, tone: "chip" })); n.kids.forEach((c, i) => edges.push({ a: id(n), b: id(c), dx: (i - n.keys.length / 2) * K })); }
    const z = { nodes: [...nodes, ...keys], edges }; b.fit([z]); b.draw(z);
  };
  const quiet = (op, v) => { const r = new Recorder(model.view); model.run(op, [v], r); return r.frames.at(-1)?.note ?? ""; };
  const key = field({ label: t("Anahtar", "Key"), value: 16, number: true, width: 5 }), act = (op) => { const v = key.value; if (!Number.isInteger(v) || v < 0 || v > 999 || (op === "add" && model.values().length > 20)) return; say.textContent = quiet(op, v); draw(); };
  key.input.addEventListener("keydown", (e) => { if (e.key === "Enter") act("add"); });
  for (const v of [4, 7, 12, 15, 3, 5, 14, 18]) quiet("add", v);
  tool(host, { title: t("Aynı ağacın iki resmi", "Two pictures of one tree"), sub: t("Her siyah düğüm, kırmızı çocuklarıyla birlikte (2,4) ağacının bir düğümüdür.", "Every black node together with its red children is one node of the (2,4) tree."), controls: [key.el, button(t("Ekle", "Insert"), () => act("add"), "small primary"), button(t("Sil", "Remove"), () => act("remove"), "small")], body: [h("div", { class: "ds-two" }, a.el, b.el), say] });
  draw();
}
