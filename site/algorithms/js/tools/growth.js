// Tools about cost: recursion trees and the master theorem, limits of quotients, counted sorts, and the game of comparisons.
import { h, t, button, chart, choice, fmt, rich, show, slider, stats, sup, tool } from "../../../shared/js/ui.js";
import { stage } from "../../../shared/stage/stage.js";
import { placeTree } from "../../../shared/stage/record.js";
import { whole } from "./player.js";
import { Adversary, LIMITS, comparisons, levels, master, selectComparisons } from "../lib/analysis.js";

const KS = [["0", "1"], ["0.5", "√n"], ["1", "n"], ["2", "n²"], ["3", "n³"]], power = (k) => KS.find((x) => Number(x[0]) === k)[1];
export function recurrence(host) {
  const out = h("div", { class: "ds" }), draw = () => {
    const A = a.value, B = b.value, K = Number(k.value), h0 = B === 2 ? 5 : 4, l = levels(A, B, K, h0), top = Math.max(...l.map((x) => x.work)), m = master(A, B, K), e = whole(m.e), f = power(K);
    const st = stage(t("Özyineleme ağacının üstü", "The top of the recursion tree")), kids = (n) => (n.d < 2 && A ** (n.d + 1) <= 16 ? (n.c ??= Array.from({ length: A }, (_, i) => ({ d: n.d + 1, id: `${n.id}${i}` }))) : []), root = { d: 0, id: "n" }, at = placeTree(root, kids, { dy: 58, gap: 5, width: () => 42 }), size = (d) => (d ? `n/${B ** d}` : "n"), scene = { nodes: [...at].map(([n, p]) => ({ id: n.id, ...p, w: 42, h: 26, shape: "cell", text: size(n.d) })), edges: [...at.keys()].flatMap((n) => kids(n).map((c) => ({ a: n.id, b: c.id }))) };
    st.fit([scene]); st.draw(scene, false);
    const say = { 1: t(`log_b a = ${e} > k = ${whole(K)}: iş aşağıya indikçe büyür, yaprakların sayısı belirler: Θ(n^${e}).`, `log_b a = ${e} > k = ${whole(K)}: the work grows on the way down, the number of leaves decides: Θ(n^${e}).`), 2: t(`log_b a = ${e} = k: her düzeyde aynı iş, log n düzey: Θ(${f === "1" ? "" : `${f} `}log n).`, `log_b a = ${e} = k: the same work on every level, log n levels: Θ(${f === "1" ? "" : `${f} `}log n).`), 3: t(`log_b a = ${e} < k = ${whole(K)}: iş aşağıya indikçe azalır, kök belirler: Θ(${f}).`, `log_b a = ${e} < k = ${whole(K)}: the work shrinks on the way down, the root decides: Θ(${f}).`) }[m.cas];
    show(out, h("p", { class: "al-eq mono" }, `T(n) = ${A === 1 ? "" : A}T(n/${B}) + ${f}`), st.el, h("p", { class: "small muted" }, t(`n = ${B}${sup(h0)} = ${B ** h0} için her düzeydeki toplam iş:`, `The total work of each level for n = ${B}${sup(h0)} = ${B ** h0}:`)),
      h("div", { class: "ds-bars" }, l.map((x) => [h("span", { class: "small" }, rich(`${whole(x.nodes)} × ${K ? `${whole(x.size)}${K === 1 ? "" : K === 0.5 ? "^(1/2)" : sup(K)}` : 1}`)), h("div", {}, h("i", { style: { width: `${Math.max(0.6, (100 * x.work) / top)}%` } })), h("b", {}, whole(x.work))])),
      h("p", { class: "say ok" }, t(`${m.cas}. durum. `, `Case ${m.cas}. `), rich(say)));
  };
  const a = slider({ label: t("a: alt problem sayısı", "a: number of subproblems"), min: 1, max: 9, step: 1, value: Number(host.dataset.a ?? 2), format: String, onInput: draw }), b = slider({ label: t("b: küçülme çarpanı", "b: shrinking factor"), min: 2, max: 4, step: 1, value: Number(host.dataset.b ?? 2), format: String, onInput: draw }), k = choice({ label: t("Bölme ve birleştirme işi", "Work to divide and combine"), options: KS, value: host.dataset.k ?? "1", onChange: draw });
  tool(host, { title: t("Özyineleme ağacı ve ana teorem", "The recursion tree and the master theorem"), sub: t("Çubukların boyuna bakın: aşağıya doğru uzuyor mu, eşit mi, kısalıyor mu?", "Look at the bars: do they get longer on the way down, stay equal, or get shorter?"), controls: [a.el, b.el, k.el], body: [out] });
  draw();
}

const SIGNS = { o: ["f = o(g)", t("f daha yavaş", "f is slower")], t: ["f = Θ(g)", t("aynı", "the same")], w: ["f = ω(g)", t("f daha hızlı", "f is faster")] };
export function limit(host) {
  let i = 0; const out = h("div", {}), head = h("div", { class: "al-pair" }), row = h("div", { class: "btn-row" });
  const load = (k) => { i = (k + LIMITS.length) % LIMITS.length; const x = LIMITS[i]; show(head, h("span", { class: "small muted" }, `${i + 1} / ${LIMITS.length}`), h("span", {}, rich(`f(n) = ${x.f}`)), h("span", {}, rich(`g(n) = ${x.g}`))); show(row, Object.entries(SIGNS).map(([s, [a, b]]) => button(`${a} · ${b}`, () => answer(s), "small"))); show(out); };
  const answer = (s) => {
    const x = LIMITS[i], ok = s === x.sign, from = x.from ?? 0, pts = Array.from({ length: 121 }, (_, q) => { const m = from + ((x.to - from) * q) / 120; return [m, x.r(m)]; }).filter((p) => Number.isFinite(p[1])), lo = Math.min(0, ...pts.map((p) => p[1])), hi = Math.max(1, ...pts.map((p) => p[1]));
    show(out, h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? "✓ " : "✗ ", `${SIGNS[x.sign][0]}. `, t(...x.why)), chart({ height: 230, x: { label: "log₂ n", min: from, max: x.to }, y: { label: "log₂ (f/g)", min: lo * 1.1, max: hi * 1.1 }, series: [{ name: "f/g", color: "var(--s1)", points: pts }] }), h("p", { class: "small muted" }, t("Her iki eksen de logaritmik: sağdaki her adım n'yi ikiye katlar. Eğri −∞'a inerse f = o(g), bir sabitte kalırsa Θ, sınırsız çıkarsa ω.", "Both axes are logarithmic: every step to the right doubles n. If the curve falls to −∞, f = o(g); if it stays at a constant, Θ; if it rises without bound, ω.")));
  };
  tool(host, { title: t("Limit kuralı: hangisi hızlı büyür?", "The limit rule: which one grows faster?"), sub: t("Önce kâğıtta f/g'yi sadeleştirin, sonra seçin.", "First simplify f/g on paper, then choose."), body: [head, row, out, h("div", { class: "btn-row" }, button("←", () => load(i - 1), "small"), button(t("Sonraki çift →", "Next pair →"), () => load(i + 1), "small primary"))] });
  load(0);
}

const LINES = { insertion: [t("eklemeli", "insertion sort"), "var(--s2)"], merge: [t("birleştirmeli", "merge sort"), "var(--s3)"], last: [t("quicksort, pivot sondaki", "quicksort, last as pivot"), "var(--s4)"], random: [t("quicksort, rastgele pivot", "quicksort, random pivot"), "var(--s1)"] };
export function measured(host) {
  const out = h("div", {}), kinds = (host.dataset.kinds ?? "insertion,merge,last,random").split(","), sizes = [2, 10, 25, 50, 75, 100, 150, 200, 250, 300];
  let r = 11; const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }, list = (n) => { const a = Array.from({ length: n }, (_, i) => i); if (order.value === "sorted") return a; if (order.value === "reversed") return a.reverse(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const draw = () => { const data = kinds.map((k) => sizes.map((n) => [n, Array.from({ length: 5 }, () => comparisons(k, list(n), rand)).reduce((a, b) => a + b, 0) / 5])), last = data.map((d) => d.at(-1)[1]), all = Math.max(...last), low = Math.min(...last), max = zoom.checked ? Math.max(low * 2.2, 6000) : all; show(out, chart({ height: 300, x: { label: "n", min: 0, max: 300 }, y: { label: t("karşılaştırma", "comparisons"), min: 0, max: max * 1.05 }, series: kinds.map((k, i) => ({ name: LINES[k][0], color: LINES[k][1], points: data[i] })) }), stats(kinds.map((k, i) => [LINES[k][0], whole(Math.round(last[i])), "n = 300"]))); };
  const zoom = h("input", { type: "checkbox", onchange: () => draw() }), order = choice({ label: t("Girdi", "Input"), options: [["random", t("karışık", "shuffled")], ["sorted", t("sıralı", "sorted")], ["reversed", t("ters sıralı", "reversed")]], value: host.dataset.order ?? "random", onChange: draw });
  tool(host, { title: t("Sayılan karşılaştırmalar", "Comparisons, counted"), sub: t("Her nokta beş denemenin ortalaması. Girdiyi “sıralı” yapın ve pivotu sondaki öğe olan sürüme bakın.", "Every point is the average of five runs. Switch the input to “sorted” and look at the version with the last element as pivot."), controls: [order.el, h("label", { class: "ds-self small" }, zoom, " ", t("alt kısmı büyüt", "zoom into the lower part")), button(t("Yeniden dene", "Try again"), () => draw(), "small")], body: [out] });
  draw();
}

export function selecting(host) {
  const out = h("div", {}), draw = () => { const n = 1000, runs = Array.from({ length: 200 }, () => { const a = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5); return selectComparisons(a, Math.max(1, Math.round(n * q.value)), Math.random); }), avg = runs.reduce((a, b) => a + b, 0) / runs.length, max = Math.max(...runs), bins = Array(25).fill(0); for (const x of runs) bins[Math.min(24, Math.floor(x / 250))]++; const top = Math.max(...bins);
    show(out, h("div", { class: "al-hist", role: "img", "aria-label": t("Karşılaştırma sayılarının dağılımı", "How the numbers of comparisons are spread") }, bins.map((c, i) => h("i", { style: { height: `${(100 * c) / top}%` }, title: `${i * 250}–${(i + 1) * 250}: ${c}` }))), h("p", { class: "small muted al-axis" }, h("span", {}, "0"), h("span", {}, t("karşılaştırma", "comparisons")), h("span", {}, "6000+")), stats([[t("Ortalama", "Average"), whole(Math.round(avg)), `${fmt(avg / n, 3)} · n`, true], [t("En kötüsü", "The worst"), whole(max), `${fmt(max / n, 3)} · n`], [t("Sıralasaydık", "If we sorted"), `≈ ${whole(Math.round(n * Math.log2(n)))}`, "n log₂ n"]])); };
  const q = slider({ label: t("aranan sıra k / n", "rank k / n"), min: 0, max: 1, step: 0.05, value: 0.5, format: (v) => fmt(v, 2), onInput: draw });
  tool(host, { title: t("200 deneme, 1000 öğe", "200 runs, 1000 elements"), sub: t("Rastgele pivotla k'ıncı küçüğü bulurken sayılan karşılaştırmalar.", "Comparisons counted while finding the k-th smallest with random pivots."), controls: [q.el, button(t("Yeniden dene", "Try again"), draw, "small")], body: [out] });
  draw();
}

/** Sorting against an opponent who answers so that as many orders as possible stay open. */
export function adversary(host) {
  let g; const L = "ABCDE", out = h("div", { class: "ds" }), pairs = h("div", { class: "btn-row" });
  const start = () => { g = new Adversary(Number(n.value)); draw(); };
  const draw = () => {
    const names = [...L.slice(0, g.n)], fact = Array.from({ length: g.n }, (_, i) => i + 1).reduce((a, b) => a * b, 1), over = g.left.length === 1;
    show(pairs, names.flatMap((a, i) => names.slice(i + 1).map((b, k) => { const j = i + 1 + k, x = button(`${a} : ${b}`, () => { g.ask(i, j); draw(); }, "small mono"); x.disabled = over || g.known(i, j); return x; })));
    show(out, h("p", { class: "mono" }, g.asked.map(([i, j, less, y, z]) => h("span", { class: "al-ask" }, `${L[i]} ${less ? "<" : ">"} ${L[j]} `, h("small", {}, `(${y} | ${z}) `)))), stats([[t("Hâlâ mümkün sıralama", "Orders still possible"), String(g.left.length), t(`başta ${fact}`, `${fact} at the start`), true], [t("Karşılaştırma", "Comparisons"), String(g.asked.length), t(`en az ⌈log₂ ${fact}⌉ = ${Math.ceil(Math.log2(fact))}`, `at least ⌈log₂ ${fact}⌉ = ${Math.ceil(Math.log2(fact))}`)]]),
      over && h("p", { class: "say ok", role: "status" }, t(`Sıra belli: ${order(g).join(" < ")}. ${g.asked.length} karşılaştırma sürdü${g.asked.length === Math.ceil(Math.log2(fact)) ? "; daha azı olamaz." : "; daha iyi sorular daha azıyla bitirirdi."}`, `The order is known: ${order(g).join(" < ")}. It took ${g.asked.length} comparisons${g.asked.length === Math.ceil(Math.log2(fact)) ? "; fewer are impossible." : "; better questions would have needed fewer."}`)), !over && g.left.length <= 8 && h("p", { class: "small muted mono" }, g.left.map((p) => order({ left: [p], n: g.n }).join("<")).join("  ")));
  };
  const order = (x) => [...L.slice(0, x.n)].sort((a, b) => x.left[0][L.indexOf(a)] - x.left[0][L.indexOf(b)]);
  const n = choice({ label: t("Öğe", "Items"), options: [["3", "3"], ["4", "4"], ["5", "5"]], value: "4", onChange: start });
  tool(host, { title: t("Rakibe karşı sıralama", "Sorting against an opponent"), sub: t("Karşılaştırılacak iki öğeyi siz seçersiniz. Rakip, geriye daha çok olasılık bırakan yanıtı verir (parantezdeki iki sayının büyüğü).", "You choose the two items to compare. The opponent gives the answer that leaves more possibilities (the larger of the two numbers in brackets)."), controls: [n.el, button(t("Baştan", "Start over"), start, "small")], body: [pairs, out] });
  start();
}
