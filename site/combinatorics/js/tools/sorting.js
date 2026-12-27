// Insertion sort, merging with inversion counting, binary search and heaps, one step at a time.
import { h, t, tool, field, button, stats, show, choice } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import * as A from "../lib/algos.js";

const read = (s, max = 12) => s.split(/[\s,;]+/).filter(Boolean).map(Number).filter(Number.isFinite).slice(0, max);
const cells = (a, cls = () => "", first = 1) => h("div", { class: "cells" }, a.map((x, i) => h("span", { class: `cell idx ${cls(i)}`, "data-i": i + first }, x)));
const listField = (value, onInput, label = t("Dizi", "Array")) => field({ label, value, width: 17, onInput });
const presets = (input, paint, list) => h("div", { class: "btn-row" }, list.map(([name, v]) => button(name, () => { input.value = v; paint(); }, "small")));

const INS = ["for j ← 2 to n", "    key ← A[j]", "    i ← j − 1", "    while i > 0 and A[i] > key", "        A[i+1] ← A[i]", "        i ← i − 1", "    A[i+1] ← key"];
export function insertion(host) {
  const view = h("div", { class: "tool-body" }), code = h("pre", { class: "code" }, INS.map((l) => h("span", {}, l))), out = h("div", { class: "tool-body" });
  let steps = [];
  const st = stepper((i) => {
    const s = steps[i];
    [...code.children].forEach((c, k) => c.classList.toggle("on", k + 1 === s.line));
    show(view, cells(s.hole != null ? s.a.map((x, k) => (k === s.hole ? "·" : x)) : s.a, (k) => (k === s.hole ? "hole" : s.line === 5 && k === s.hole + 1 ? "b" : s.line === 7 && k === s.i + 1 ? "a" : k < s.j + (s.line === 7) ? "ok" : "")), stats([["key", s.key], ["j", s.j + 1], [t("Karşılaştırma", "Comparisons"), s.compares], [t("Kaydırma", "Shifts"), s.shifts]]),
      h("p", { class: "small" }, s.line === 2 ? t(`A[${s.j + 1}] = ${s.key} ele alındı; solundaki ${s.j} eleman sıralı.`, `A[${s.j + 1}] = ${s.key} is picked up; the ${s.j} element(s) to its left are sorted.`) : s.line === 5 ? t(`${s.a[s.hole]} > ${s.key}: bir sağa kaydı.`, `${s.a[s.hole]} > ${s.key}: it moved one to the right.`) : t(`${s.key} yerine kondu; ilk ${s.j + 1} eleman sıralı.`, `${s.key} is put in its place; the first ${s.j + 1} elements are sorted.`)));
  });
  const paint = () => { const a = read(input.value); if (a.length < 2) { show(out, h("p", { class: "say no" }, t("En az iki sayı yazın.", "Type at least two numbers."))); return; } show(out, view, st.el, code); steps = A.insertionSteps(a).steps; st.load(steps.length); };
  const input = listField("5, 2, 4, 6, 1, 3", paint);
  tool(host, { title: t("Yerleştirmeli sıralama", "Insertion sort"), sub: t("Sıralı ve ters sıralı dizide kaydırma sayısını karşılaştırın.", "Compare the number of shifts on a sorted and a reversed array."), controls: [input.el, presets(input, paint, [[t("Karışık", "Mixed"), "5, 2, 4, 6, 1, 3"], [t("Sıralı", "Sorted"), "1, 2, 3, 4, 5, 6"], [t("Ters", "Reversed"), "6, 5, 4, 3, 2, 1"]])], body: [out] });
  paint();
}

/** Merge sort as a tree; under it one merge step by step with the inversions it counts. */
export function mergetool(host) {
  const out = h("div", { class: "tool-body" }), view = h("div", { class: "tool-body" });
  let L, R, steps, total;
  const st = stepper((i) => {
    const s = i ? steps[i - 1] : null, li = s ? s.i + (s.from === "L") : 0, ri = s ? s.j + (s.from === "R") : 0, inv = steps.slice(0, i).reduce((x, y) => x + y.inv, 0);
    show(view, h("div", { class: "tool-row" }, h("div", {}, h("p", { class: "small muted" }, "L"), cells(L, (k) => (k < li ? "dim" : k === li ? "a" : s?.inv && s.from === "R" ? "b" : ""))), h("div", {}, h("p", { class: "small muted" }, "R"), cells(R, (k) => (k < ri ? "dim" : k === ri ? "c" : "")))), h("p", { class: "small muted" }, t("Birleşmiş dizi", "Merged array")), cells([...(s?.out ?? []), ...Array(L.length + R.length - (s?.out.length ?? 0)).fill("·")], (k) => (k < (s?.out.length ?? 0) ? "ok" : "hole")),
      h("p", { class: "small" }, !s ? t("İki parmak başta: her adımda küçük olanı alın.", "Two fingers at the start: take the smaller one each time.") : s.from === "L" ? t(`Soldan ${s.out.at(-1)} alındı: ters ikili yok.`, `${s.out.at(-1)} comes from the left: no inversion.`) : t(`Sağdan ${s.out.at(-1)} alındı: solda bekleyen ${s.inv} elemanın hepsi ondan büyük, +${s.inv} ters ikili.`, `${s.out.at(-1)} comes from the right: all ${s.inv} element(s) waiting on the left are larger, +${s.inv} inversion(s).`)),
      stats([[t("Bu birleştirmede", "In this merge"), inv, t("ters ikili", "inversions"), true], [t("Bütün dizide", "In the whole array"), total, t(`en çok ${((L.length + R.length) * (L.length + R.length - 1)) / 2}`, `at most ${((L.length + R.length) * (L.length + R.length - 1)) / 2}`)]]));
  });
  const paint = () => {
    const a = read(input.value, 8); if (a.length < 2) { show(out, h("p", { class: "say no" }, t("En az iki sayı yazın.", "Type at least two numbers."))); return; }
    const root = A.mergeSort(a), levels = [];
    const walk = (n, d) => { (levels[d] ??= []).push(n); n.kids.forEach((k) => walk(k, d + 1)); }; walk(root, 0);
    [L, R] = root.kids.map((k) => k.sorted); total = root.inv; steps = A.mergeSteps(L, R);
    show(out, h("div", { class: "msort" }, levels.map((row) => h("div", {}, row.map((n) => h("div", { class: "mnode", style: { flexGrow: n.a.length } }, h("span", {}, n.a.join(" ")), n.kids.length > 0 && h("b", {}, `↑ ${n.sorted.join(" ")}`)))))), h("p", { class: "small muted" }, t("Yukarıdan aşağı böl, aşağıdan yukarı (↑) birleştir. Aşağıda en üstteki birleştirme:", "Divide downwards, merge upwards (↑). Below, the topmost merge:")), view, st.el);
    st.load(steps.length + 1);
  };
  const input = listField("5, 2, 4, 7, 1, 3, 2, 6", paint, t("Dizi (en çok 8)", "Array (at most 8)"));
  tool(host, { title: t("Birleştirmeli sıralama ve ters ikililer", "Merge sort and inversions"), sub: t("Sağdan bir eleman alındığında solda bekleyen her eleman onunla bir ters ikili oluşturur.", "When an element is taken from the right, every element still waiting on the left forms an inversion with it."), controls: [input.el, presets(input, paint, [[t("Sıralı", "Sorted"), "1, 2, 3, 4, 5, 6, 7, 8"], [t("Ters", "Reversed"), "8, 7, 6, 5, 4, 3, 2, 1"]])], body: [out] });
  paint();
}

export function bsearch(host) {
  const out = h("div", { class: "tool-body" }), view = h("div", { class: "tool-body" });
  let a, x, r;
  const st = stepper((i) => { const s = r.steps[i], v = a[s.mid]; show(view, cells(a, (k) => (k < s.lo || k > s.hi ? "dim" : k === s.mid ? (v === x ? "ok" : "a") : "")), h("p", { class: "small" }, t(`Orta: A[${s.mid + 1}] = ${v}. `, `Middle: A[${s.mid + 1}] = ${v}. `), v === x ? t("Bulundu.", "Found.") : v < x ? t(`${v} < ${x}: sol yarı atılır.`, `${v} < ${x}: the left half goes.`) : t(`${v} > ${x}: sağ yarı atılır.`, `${v} > ${x}: the right half goes.`), i === r.steps.length - 1 && r.at < 0 ? t(" Aralık boşaldı: sayı dizide yok.", " The range is empty: the number is not there.") : "")); });
  const paint = () => { a = read(inA.value, 16).sort((p, q) => p - q); x = inX.value; if (!a.length || Number.isNaN(x)) return; r = A.binarySearch(a, x); show(out, view, st.el, h("p", { class: "small muted" }, t(`${a.length} elemanda en çok ⌊lg ${a.length}⌋ + 1 = ${Math.floor(Math.log2(a.length)) + 1} adım.`, `At most ⌊lg ${a.length}⌋ + 1 = ${Math.floor(Math.log2(a.length)) + 1} steps for ${a.length} elements.`))); st.load(r.steps.length); };
  const inA = listField("3, 5, 7, 8, 9, 12, 15", paint, t("Dizi (sıralanır)", "Array (gets sorted)")), inX = field({ label: t("Aranan", "Find"), value: 9, number: true, width: 4, onInput: paint });
  tool(host, { title: t("İkili arama", "Binary search"), sub: t("Her adımda aralığın yarısı atılır.", "Every step throws away half of the range."), controls: [inA.el, inX.el], body: [out] });
  paint();
}

/** A heap as a tree and as an array. */
function heapView(s, ghost) {
  const { a, n } = s, W = 640, d = Math.floor(Math.log2(a.length)), H = d * 66 + 60, e = (tag, at, ...c) => h(`svg:${tag}`, at, ...c), P = (i) => { const l = Math.floor(Math.log2(i)); return [((i - 2 ** l + 0.5) * W) / 2 ** l, l * 66 + 28]; };
  const cls = (i) => (i > n ? (ghost ? "ok" : "dim") : i === s.i || i === s.call ? "a" : s.swap && i === s.largest ? "b" : "");
  return [e("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg tree", role: "img", "aria-label": t("Yığın ağacı", "Heap tree") }, a.map((_, k) => { const i = k + 1; if (i === 1) return null; const [x, y] = P(i), [u, v] = P(i >> 1); return e("line", { x1: x, y1: y, x2: u, y2: v, class: `ln${i > n ? " thin" : ""}` }); }), a.map((x, k) => { const i = k + 1, [u, v] = P(i); return e("g", { class: `node ${cls(i)}` }, e("circle", { cx: u, cy: v, r: 18 }), e("text", { x: u, y: v + 5, "text-anchor": "middle" }, x), e("text", { x: u + (i % 2 ? 21 : -21), y: v - 10, "text-anchor": i % 2 ? "start" : "end", class: "mut" }, i)); })), cells(a, (k) => cls(k + 1))];
}
export function heap(host) {
  const view = h("div", { class: "tool-body" }), out = h("div", { class: "tool-body" }), mode0 = host.dataset.mode ?? "build";
  let steps = [];
  const text = (s) => (s.end ? (s.sorted ? t("Dizi sıralı.", "The array is sorted.") : t("Her düğüm çocuklarından büyük ya da eşit: bu bir maks-yığın.", "Every node is at least as large as its children: a max-heap."))
    : s.call ? t(`HEAPIFY(A, ${s.call}, ${s.n}) çağrılır: A[${s.call}] = ${s.a[s.call - 1]}.`, `HEAPIFY(A, ${s.call}, ${s.n}) is called: A[${s.call}] = ${s.a[s.call - 1]}.`) : s.out ? t(`Kökteki en büyük, ${s.out}. yere gitti ve yığından çıktı. Yeni kök yerine süzülecek.`, `The maximum moved from the root to place ${s.out} and left the heap. The new root will float down.`)
      : s.up ? t(`A[${s.i}] = ${s.a[s.i - 1]} ${s.i === 1 ? "köke ulaştı" : "ebeveyniyle karşılaştırılır"}.`, `A[${s.i}] = ${s.a[s.i - 1]} ${s.i === 1 ? "has reached the root" : "is compared with its parent"}.`) : s.swap ? t(`Üçünün en büyüğü A[${s.largest}] = ${s.a[s.largest - 1]}: ${s.a[s.i - 1]} ile yer değiştirir.`, `The largest of the three is A[${s.largest}] = ${s.a[s.largest - 1]}: it swaps with ${s.a[s.i - 1]}.`) : t(`A[${s.i}] = ${s.a[s.i - 1]} çocuklarından küçük değil: dur.`, `A[${s.i}] = ${s.a[s.i - 1]} is not smaller than its children: stop.`));
  const st = stepper((i) => { const s = steps[i]; show(view, heapView(s, mode.value === "sort"), h("p", { class: "small", role: "status" }, text(s))); });
  const paint = () => {
    const a = read(input.value, 15); if (a.length < 2) { show(out, h("p", { class: "say no" }, t("En az iki sayı yazın.", "Type at least two numbers."))); return; }
    show(out, view, st.el);
    if (mode.value === "sort") steps = A.heapSort(a).steps; else if (mode.value === "build") steps = A.buildHeap(a); else {
      A.buildHeap(a);
      if (mode.value === "max") { const max = a[0], n = a.length, b = [a[n - 1], ...a.slice(1, n - 1), max]; steps = [{ a: [...a], n }, { out: n, a: b, n: n - 1 }, ...A.heapify([...b], 1, n - 1)]; steps[0].call = 1; } else { const x = Math.max(...a) - 1; a.push(x); steps = A.siftUp(a, a.length).map((s) => ({ ...s, n: a.length, up: true })); steps.push({ end: true, a: [...a], n: a.length }); }
    }
    st.load(steps.length);
  };
  const input = listField("4, 1, 3, 2, 16, 9, 10, 14, 8, 7", paint, t("Dizi (en çok 15)", "Array (at most 15)")), mode = choice({ label: t("İşlem", "Operation"), options: [["build", "BUILD-HEAP"], ["max", "EXTRACT-MAX"], ["insert", "INSERT"], ["sort", "HEAPSORT"]], value: mode0, onChange: paint });
  tool(host, { title: t("Yığın", "Heap"), sub: t("Aynı dizi iki biçimde: ağaç ve sıralı hücreler. Düğümün yanındaki küçük sayı dizideki yeridir.", "The same array twice: as a tree and as cells. The small number by a node is its place in the array."), controls: [mode.el, input.el], body: [out] });
  paint();
}
