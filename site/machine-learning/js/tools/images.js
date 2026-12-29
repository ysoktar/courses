// Filters, the sizes of a convolutional network, the memory cell, attention and word windows.
import { button, chart, choice, field, h, sample, show, slider, stats, t, tool } from "../../../shared/js/ui.js";
import { check, s, say, table } from "../../../shared/js/drawing.js";
import { stepper } from "../../../shared/js/stepper.js";
import { convOut, sum } from "../lib/ml.js";
import { attend, lstmStep, windows } from "../lib/steps.js";
import { num, numbers, pct, plane, shares } from "./plane.js";

// ---------- one dimension ----------
export function conv1d(host) {
  let f = [2, 4, 6, 3, 0, 3, 9], g = [1, 1, 1], div = 3, C = null; const box = h("div"), err = h("div"), frac = (v) => (div === 1 ? num(v) : `${num(v)}/${div}`);
  const load = () => {
    const w = flip.value ? [...g].reverse() : g, k = w.length;
    if ([...f, ...g].some((v) => !Number.isFinite(v)) || !f.length || !k || k % 2 === 0 || k > f.length) { show(err, say(t("Sayıları virgülle ayırın; filtre tek sayıda (1, 3, 5) eleman içermeli ve diziden uzun olmamalı.", "Separate numbers with commas; the filter needs an odd number of entries (1, 3, 5) and must not be longer than the signal."), false)); show(box); return; }
    show(err); const r = (k - 1) / 2, p = pad.value === "none" ? 0 : r, at = (i) => (i < 0 ? (pad.value === "zero" ? 0 : f[0]) : i >= f.length ? (pad.value === "zero" ? 0 : f.at(-1)) : f[i]), row = Array.from({ length: f.length + 2 * p }, (_, i) => ({ v: at(i - p), extra: i < p || i >= f.length + p })), n = convOut(f.length, k, p, stride.value);
    C = { w, k, row, out: Array.from({ length: n }, (_, i) => { const from = i * stride.value, terms = w.map((v, j) => [v, row[from + j].v]); return { from, terms, v: sum(terms.map(([a, b]) => a * b)) / div }; }) }; st.load(n, Math.min(st.at, n - 1));
  };
  const st = stepper((i) => { if (!C) return; const q = C.out[i]; show(box, h("p", { class: "small muted" }, t("Dizi (kesikli kutular dolgudur)", "Signal (dashed boxes are padding)")), h("div", { class: "cells" }, C.row.map((c, j) => h("span", { class: `${c.extra ? "extra" : ""} ${j >= q.from && j < q.from + C.k ? "in" : ""}` }, num(c.v)))), h("div", { class: "cells" }, C.row.map((_, j) => { const m = j - q.from; return h("span", { class: m >= 0 && m < C.k ? "w" : "none" }, m >= 0 && m < C.k ? frac(C.w[m]) : ""); })), h("p", { class: "sum" }, `${div === 1 ? "" : "("}${q.terms.map(([a, b]) => `${a < 0 ? `(${num(a)})` : num(a)}·${b < 0 ? `(${num(b)})` : num(b)}`).join(" + ")}${div === 1 ? "" : `) / ${div}`} = ${num(q.v)}`), h("p", { class: "small muted" }, t(`Çıktı: ${C.out.length} sayı`, `Output: ${C.out.length} numbers`)), h("div", { class: "cells" }, C.out.map((o, j) => h("span", { class: j === i ? "in" : j < i ? "" : "wait" }, j <= i ? num(o.v) : "?")))); }, { speed: 900 });
  const sig = field({ label: t("Dizi", "Signal"), value: "2, 4, 6, 3, 0, 3, 9", width: 15, onInput: (v) => { f = numbers(v); load(); } }), ker = field({ label: t("Filtre", "Filter"), value: "1, 1, 1", width: 8, onInput: (v) => { g = numbers(v); div = 1; load(); } }), pad = choice({ label: t("Dolgu", "Padding"), options: [["none", t("yok", "none")], ["zero", t("sıfır", "zero")], ["same", t("aynı değer", "same value")]], value: "none", onChange: () => load() }), stride = slider({ label: t("Adım", "Stride"), min: 1, max: 3, step: 1, value: 1, format: String, onInput: () => load() }), flip = check(t("önce filtreyi ters çevir", "flip the filter first"), false, () => load()), put = (list, d, name) => button(name, () => { g = list; div = d; ker.value = list.map((v) => num(v)).join(", "); load(); }, "small");
  tool(host, { title: t("Filtreyi kaydırın", "Slide the filter"), sub: t("Her adımda üst üste gelen sayılar çarpılıp toplanır.", "At each step the numbers above each other are multiplied and added."), controls: [sig.el, ker.el, put([1, 1, 1], 3, t("kutu ⅓", "box ⅓")), put([-1, 0, 1], 1, t("fark", "difference")), put([-1, 2, -1], 1, t("tepe", "peak")), pad.el, stride.el, flip.el], body: [err, st.el, box] }); load();
}

// ---------- two dimensions ----------
const PICTURES = {
  page: [t("sayfadaki 4 × 4", "the 4 × 4 of the page"), [[1, 2, 0, 1], [3, 1, 2, 0], [0, 2, 1, 3], [2, 0, 1, 1]]],
  square: [t("kare", "square"), Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_q, c) => (r > 2 && r < 7 && c > 2 && c < 7 ? 9 : 1)))],
  slope: [t("çapraz", "diagonal"), Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_q, c) => (c > r ? 8 : 1)))],
  spots: [t("benekli", "speckled"), Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_q, c) => ((r * 7 + c * 3) % 11 === 0 ? 9 : 2)))],
};
const FILTERS = { laplace: ["Laplace", [[0, 1, 0], [1, -4, 1], [0, 1, 0]], 1], box: [t("kutu ⅑", "box ⅑"), [[1, 1, 1], [1, 1, 1], [1, 1, 1]], 9], vertical: [t("Sobel, dikey kenar", "Sobel, vertical edges"), [[1, 0, -1], [2, 0, -2], [1, 0, -1]], 1], horizontal: [t("Sobel, yatay kenar", "Sobel, horizontal edges"), [[1, 2, 1], [0, 0, 0], [-1, -2, -1]], 1], same: [t("hiçbir şey yapma", "do nothing"), [[0, 0, 0], [0, 1, 0], [0, 0, 0]], 1] };
export function conv2d(host) {
  let pic = "page", ker = "laplace", at = [0, 0]; const box = h("div");
  const grid = (M, { cell, on, pick, name }) => { const all = M.flat(), lo = Math.min(...all), hi = Math.max(...all); return h("div", { class: "pix", role: "group", "aria-label": name, style: { "--n": M[0].length } }, M.flatMap((row, r) => row.map((v, c) => h(pick ? "button" : "span", { type: pick ? "button" : null, class: on(r, c) ? "on" : "", style: { "--v": hi > lo ? (v - lo) / (hi - lo) : 0.5 }, onclick: pick ? () => { at = [r, c]; draw(); } : null }, cell || M.length < 9 ? num(v, 1) : h("small", {}, num(v, 1)))))); };
  const draw = () => {
    const A = PICTURES[pic][1], [, K, div] = FILTERS[ker], n = A.length - 2, out = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_q, c) => sum(K.flatMap((row, i) => row.map((v, j) => v * A[r + i][c + j]))) / div)); at = at.map((v) => Math.min(v, n - 1)); const [r, c] = at, terms = K.flatMap((row, i) => row.map((v, j) => [v, A[r + i][c + j]])).filter(([v]) => v);
    show(box, h("div", { class: "pix-row" }, h("div", {}, h("p", { class: "small muted" }, t("Görüntü", "Image")), grid(A, { on: (i, j) => i >= r && i < r + 3 && j >= c && j < c + 3, name: t("Görüntü", "Image") })), h("div", {}, h("p", { class: "small muted" }, div === 1 ? t("Filtre", "Filter") : t(`Filtre (her biri / ${div})`, `Filter (each / ${div})`)), h("div", { class: "pix plain", style: { "--n": 3 } }, K.flat().map((v) => h("span", {}, num(v))))), h("div", {}, h("p", { class: "small muted" }, t("Çıktı: bir kareye dokunun", "Output: tap a square")), grid(out, { on: (i, j) => i === r && j === c, pick: true, name: t("Çıktı", "Output") }))),
      h("p", { class: "sum" }, `${div === 1 ? "" : "("}${terms.map(([v, x], i) => (i ? (v < 0 ? " − " : " + ") : v < 0 ? "−" : "") + (Math.abs(v) === 1 ? num(x) : `${Math.abs(v)}·${num(x)}`)).join("")}${div === 1 ? "" : `) / ${div}`} = ${num(out[r][c])}`));
  };
  tool(host, { title: t("Bir filtre görüntüye ne yapar?", "What does a filter do to an image?"), sub: t("Koyu kare büyük sayıdır. Çerçeveli 3 × 3 bölge, seçili çıktıyı üretir.", "A dark square is a large number. The framed 3 × 3 patch produces the chosen output."), controls: [choice({ label: t("Görüntü", "Image"), options: Object.entries(PICTURES).map(([k, v]) => [k, v[0]]), value: pic, onChange: (v) => { pic = v; draw(); } }).el, choice({ label: t("Filtre", "Filter"), options: Object.entries(FILTERS).map(([k, v]) => [k, v[0]]), value: ker, onChange: (v) => { ker = v; draw(); } }).el], body: [box] }); draw();
}

// ---------- sizes and parameters ----------
const PAGE_NET = [{ type: "conv", n: 16, f: 3, p: 1, s: 1 }, { type: "pool", f: 2, s: 2 }, { type: "conv", n: 32, f: 3, p: 1, s: 1 }, { type: "pool", f: 2, s: 2 }, { type: "dense", n: 10 }];
/** Size and number of parameters after each layer; stops at a layer that does not fit. */
export function sizes([H, W, C], layers) {
  const out = []; let q = { H, W, C, flat: 0 };
  for (const l of layers) {
    if (l.type === "dense") { const into = q.flat || q.H * q.W * q.C; q = { flat: l.n }; out.push({ ...q, w: into * l.n + l.n, sum: `(${into} + 1) · ${l.n}` }); continue; }
    if (q.flat) { out.push({ error: true }); break; }
    const p = l.p ?? 0, a = convOut(q.H, l.f, p, l.s), b = convOut(q.W, l.f, p, l.s); if (a < 1 || b < 1) { out.push({ error: true }); break; }
    const w = l.type === "conv" ? (l.f * l.f * q.C + 1) * l.n : 0, note = l.type === "conv" ? `(${l.f}·${l.f}·${q.C} + 1) · ${l.n}` : "–"; q = { H: a, W: b, C: l.type === "conv" ? l.n : q.C, flat: 0 }; out.push({ ...q, w, sum: note });
  }
  return out;
}
export function shapes(host) {
  let layers = PAGE_NET.map((l) => ({ ...l })); const size = [32, 32, 3], box = h("div"), NAME = { conv: t("evrişim", "convolution"), pool: t("max havuzlama", "max pooling"), dense: t("tam bağlı", "dense") };
  const cell = (l, k, label) => field({ label, value: l[k], number: true, width: 3, onInput: (v) => { if (Number.isInteger(v) && v >= (k === "p" ? 0 : 1)) { l[k] = v; result(); } } }).el, out = h("div");
  const result = () => { const R = sizes(size, layers), all = sum(R.map((r) => r.w ?? 0)), group = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, " "); show(out, table([[t("katman", "layer"), "l"], t("çıktı", "output"), [t("parametre", "parameters"), "l"]], [[[t("girdi", "input"), "l"], size.join(" × "), ["", "l"]], ...R.map((r, i) => (r.error ? [[NAME[layers[i].type], "l"], [t("sığmıyor", "does not fit"), "bad"], ["", "l"]] : [[NAME[layers[i].type], "l"], r.flat ? String(r.flat) : `${r.H} × ${r.W} × ${r.C}`, [r.w ? `${r.sum} = ${group(r.w)}` : "0", "l"]]))]), stats([[t("Toplam parametre", "Total parameters"), group(all), null, true]])); };
  const draw = () => { show(box, layers.map((l, i) => h("div", { class: "layer" }, h("b", {}, `${i + 1}. ${NAME[l.type]}`), l.type === "conv" && [cell(l, "n", t("filtre sayısı", "filters")), cell(l, "f", "F"), cell(l, "p", "P"), cell(l, "s", "S")], l.type === "pool" && [cell(l, "f", "F"), cell(l, "s", "S")], l.type === "dense" && cell(l, "n", t("nöron", "neurons")), button("×", () => { layers.splice(i, 1); draw(); }, "small")))); for (const b of box.querySelectorAll(".btn")) b.setAttribute("aria-label", t("Katmanı sil", "Remove this layer")); result(); };
  const add = (l) => () => { const d = layers.findIndex((q) => q.type === "dense"); if (l.type === "dense" || d < 0) layers.push({ ...l }); else layers.splice(d, 0, { ...l }); draw(); };
  tool(host, { title: t("Ağın boyutlarını izleyin", "Follow the sizes of a network"), sub: t("Her katman için (W − F + 2P) / S + 1 hesaplanır; sonuç tam değilse aşağı yuvarlanır.", "Each layer gives (W − F + 2P) / S + 1, rounded down if it is not whole."), controls: [...[t("yükseklik", "height"), t("genişlik", "width"), t("kanal", "channels")].map((label, i) => field({ label, value: size[i], number: true, width: 4, onInput: (v) => { if (Number.isInteger(v) && v > 0) { size[i] = v; result(); } } }).el), button(t("+ evrişim", "+ convolution"), add({ type: "conv", n: 32, f: 3, p: 1, s: 1 }), "small"), button(t("+ havuzlama", "+ pooling"), add({ type: "pool", f: 2, s: 2 }), "small"), button(t("+ tam bağlı", "+ dense"), add({ type: "dense", n: 64 }), "small"), button(t("Sayfadaki ağ", "Network of the page"), () => { layers = PAGE_NET.map((l) => ({ ...l })); draw(); })], body: [box, out] }); draw();
}

// ---------- the memory cell ----------
export function lstm(host) {
  const box = h("div"), S = { c: [t("eski bellek c", "old memory c"), -3, 3, 2], f: [t("unutma kapısı f", "forget gate f"), 0, 1, 0.9], i: [t("girdi kapısı i", "input gate i"), 0, 1, 0.2], g: [t("yeni içerik g", "new content g"), -1, 1, 0.5], o: [t("çıktı kapısı o", "output gate o"), 0, 1, 1] }, C = Object.fromEntries(Object.entries(S).map(([k, [label, min, max, value]]) => [k, slider({ label, min, max, step: k === "f" ? 0.01 : 0.05, value, format: (v) => num(v, 2), onInput: () => draw() })]));
  const draw = () => {
    const v = Object.fromEntries(Object.entries(C).map(([k, q]) => [k, q.value])), r = lstmStep(v), keep = v.f ** 20;
    show(box, h("p", { class: "sum" }, `c = ${num(v.f)}·${v.c < 0 ? `(${num(v.c)})` : num(v.c)} + ${num(v.i)}·${v.g < 0 ? `(${num(v.g)})` : num(v.g)} = `, h("b", {}, num(r.c))), h("p", { class: "sum" }, `h = ${num(v.o)}·tanh(${num(r.c)}) = `, h("b", {}, num(r.h))),
      chart({ height: 200, x: { label: t("geri gidilen adım", "steps back"), min: 0, max: 20 }, y: { label: t("kalan gradyan", "gradient left"), min: 0, max: 1.02 }, series: [{ name: `fᵏ, f = ${num(v.f)}`, color: "var(--accent)", points: sample((k) => v.f ** k, 0, 20) }] }), say(keep > 0.3 ? t(`Kapı bu kadar açık kalırsa 20 adım öncesine gradyanın ${pct(100 * keep)} kadarı ulaşır.`, `If the gate stays this open, ${pct(100 * keep)} of the gradient reaches 20 steps back.`) : t(`20 adım öncesine ulaşan gradyan ${keep < 0.001 ? "binde birden az" : `yalnız ${num(keep, 3)}`}: ağ o kadar eskiyi unutmayı seçmiş demektir.`, `${keep < 0.001 ? "Less than a thousandth" : `Only ${num(keep, 3)}`} of the gradient reaches 20 steps back: the network has chosen to forget the distant past.`)));
  };
  tool(host, { title: t("Kapıları açın, kapatın", "Open and close the gates"), sub: t("f = 1 ve i = 0 yapın: bellek hiç değişmez. f = 0, i = 1: tamamen yenilenir.", "Set f = 1 and i = 0: the memory does not change. f = 0, i = 1: it is replaced."), controls: Object.values(C).map((q) => q.el), body: [box] }); draw();
}

// ---------- attention ----------
export function attention(host) {
  const HS = [[1, 0], [0, 1], [1, 1]]; let q = [2, 0]; const box = h("div"), arrow = (v, cls) => (P, Q) => s("line", { x1: P(0), y1: Q(0), x2: P(v[0]), y2: Q(v[1]), class: cls });
  const draw = () => { const r = attend(HS, q); show(box, h("div", { class: "two" }, plane({ x: [-3, 3], y: [-3, 3], names: [], onPick: (a, b) => { q = [Math.round(a * 4) / 4, Math.round(b * 4) / 4]; draw(); }, under: [(P, Q) => [s("line", { x1: P(-3), x2: P(3), y1: Q(0), y2: Q(0), class: "nl" }), s("line", { x1: P(0), x2: P(0), y1: Q(-3), y2: Q(3), class: "nl" })], arrow(q, "new"), arrow(r.context, "ctx")], over: [(P, Q) => HS.map((v, i) => [s("circle", { cx: P(v[0]), cy: Q(v[1]), r: 4 + 14 * r.weights[i], class: "pa" }), s("text", { x: P(v[0]) + 14, y: Q(v[1]) - 10, class: "pn" }, `h${i + 1}`)]), (P, Q) => s("text", { x: P(q[0]) + 6, y: Q(q[1]) - 6, class: "pn" }, "s")] }),
    h("div", {}, h("p", {}, `s = (${num(q[0])}; ${num(q[1])})`), table(["", t("puan h·s", "score h·s"), t("ağırlık", "weight")], HS.map((v, i) => [[`h${i + 1} = (${v.join("; ")})`, "l"], num(r.scores[i]), [num(r.weights[i]), "hot"]])), shares(r.weights.map((w, i) => [`h${i + 1}`, w, num(w)])), h("p", { class: "sum" }, `c = (${num(r.context[0])}; ${num(r.context[1])})`)))); };
  tool(host, { title: t("Çözücü nereye bakıyor?", "Where does the decoder look?"), sub: t("Çözücünün durumunu (s) değiştirmek için düzleme dokunun. Dairenin büyüklüğü ağırlıktır.", "Tap the plane to change the decoder state s. The size of a circle is its weight."), controls: [button("s = (2; 0)", () => { q = [2, 0]; draw(); }, "small"), button("s = (0; 3)", () => { q = [0, 3]; draw(); }, "small"), button("s = (0; 0)", () => { q = [0, 0]; draw(); }, "small")], body: [box] }); draw();
}

// ---------- word windows ----------
export function skipgram(host) {
  let words = t("kedi sıcak sobanın yanında sessizce uyudu", "the cat slept quietly beside the stove").split(" ").slice(0, 14); const box = h("div");
  const draw = () => { const m = mode.value, list = windows(words, size.value, m); show(box, list.length ? table([[t("girdi", "input"), "l"], [t("tahmin edilecek", "to be predicted"), "l"]], list.map(([a, b]) => [[a.join(", "), "l"], [b, "l"]])) : say(t("En az iki kelime yazın.", "Type at least two words."), false), h("p", { class: "small muted" }, t(`${words.length} kelimeden ${list.length} eğitim örneği çıktı.`, `${words.length} words gave ${list.length} training examples.`) + (m === "skip" ? t(" Skip-gram her komşu için ayrı bir örnek yazar.", " Skip-gram writes a separate example for every neighbour.") : t(" CBOW her kelime için tek örnek yazar, komşuları birlikte girdi olur.", " CBOW writes one example per word, with its neighbours together as the input.")))); };
  const mode = choice({ label: t("Yöntem", "Method"), options: [["skip", "skip-gram"], ["cbow", "CBOW"]], value: "skip", onChange: () => draw() }), size = slider({ label: t("Pencere", "Window"), min: 1, max: 4, step: 1, value: 1, format: String, onInput: () => draw() });
  tool(host, { title: t("Cümleden eğitim örnekleri", "Training examples from a sentence"), sub: t("Kendi cümlenizi yazın.", "Type your own sentence."), controls: [field({ label: t("Cümle", "Sentence"), value: words.join(" "), width: 24, onInput: (v) => { words = v.trim().split(/\s+/).filter(Boolean).slice(0, 14); draw(); } }).el, mode.el, size.el], body: [box] }); draw();
}
