// Interactive figures of the GPU algorithm pages. A page places <div data-pattern="scan|compact|radix|sparse|cost"></div>
// and loads this module after layout.js. The arithmetic is in pattern-model.js.
import { h, $$ } from "./lib/ui.js";
import { t as tl, EN } from "../../shared/js/i18n.js";
import { scanSteps, exclusive, compact, radixPass, sparseFormats, breakEven } from "./pattern-model.js";

const dec = (x, d) => { const s = x.toFixed(d); return EN ? s : s.replace(".", ","); };
const button = (label, onclick) => { const b = h("button", { type: "button", class: "btn small" }, label); b.addEventListener("click", onclick); return b; };
const select = (label, options, value, onchange) => {
  const el = h("select", {}, ...options.map(([v, txt]) => h("option", { value: v, selected: String(v) === String(value) ? true : null }, txt)));
  el.addEventListener("change", () => onchange(el.value));
  return h("label", {}, label, el);
};
/** The list of whole numbers typed by the reader; null if it is not one. */
function readList(text, max) {
  const xs = text.split(/[\s,;]+/).filter(Boolean).map(Number);
  return xs.length === 8 && xs.every((x) => Number.isInteger(x) && x >= 0 && x <= max) ? xs : null;
}
function listField(values, max, onchange) {
  const input = h("input", { type: "text", value: values.join(" "), inputmode: "numeric", class: "ptn-list" });
  const note = h("span", { class: "ptn-note", role: "status" });
  input.addEventListener("input", () => {
    const xs = readList(input.value, max);
    input.setAttribute("aria-invalid", xs ? "false" : "true");
    note.textContent = xs ? "" : tl(`0 ile ${max} arasında 8 tam sayı yazın`, `type 8 whole numbers between 0 and ${max}`);
    if (xs) onchange(xs);
  });
  return h("label", {}, tl("Dizi", "Array"), input, note);
}
/** Rows of eight cells with a name in front; a cell is a value or [value, class]. */
function rows(list) {
  return h("div", { class: "ptn-scroll" }, h("table", { class: "ptn-rows" }, h("tbody", {}, ...list.map(([name, cells, note]) => h("tr", {},
    h("th", { scope: "row" }, name), ...cells.map((c) => { const [v, cls] = Array.isArray(c) ? c : [c]; return h("td", { class: cls || null }, v === null ? "·" : String(v)); }),
    note ? h("td", { class: "ptn-note" }, note) : null)))));
}
function frame(root, title, text) {
  const controls = h("div", { class: "wgt-controls" }), figure = h("div", { class: "ptn-figure" }), out = h("div", { class: "wgt-out", "aria-live": "polite" });
  root.replaceWith(h("div", { class: "wgt" }, h("div", { class: "wgt-title" }, title), h("div", { class: "wgt-sub" }, text), controls, figure, out));
  return { controls, figure, out };
}
const thread = (xs) => xs.map((_, t) => [t, "ptn-idx"]);

function scan(root) {
  let values = [2, 1, 4, 3, 0, 5, 1, 2], step = 0;
  const w = frame(root, tl("Blok içi scan, adım adım", "The block scan, step by step"),
    tl("Her adımda bir thread, d uzağındaki komşusunun eski değerini kendine ekler. d her adımda ikiye katlanır.", "In every step a thread adds the old value of its neighbour at distance d. d doubles in every step."));
  const back = button(tl("← Geri", "← Back"), () => { step--; draw(); }), next = button(tl("Sonraki adım →", "Next step →"), () => { step++; draw(); });
  w.controls.append(listField(values, 99, (xs) => { values = xs; step = 0; draw(); }), h("span", { class: "btn-row" }, back, next));
  function draw() {
    const steps = scanSteps(values), list = [[tl("thread", "thread"), thread(values)], [tl("girdi", "input"), values]];
    for (const s of steps.slice(0, step)) list.push([`d = ${s.d}`, s.after.map((v, t) => [v, t >= s.d ? "ptn-hot" : "ptn-done"])]);
    if (step > steps.length) list.push([tl("exclusive", "exclusive"), exclusive(steps.at(-1).after).map((v) => [v, "ptn-done"])]);
    back.disabled = step === 0;
    next.disabled = step > steps.length;
    w.figure.replaceChildren(rows(list));
    const s = steps[step - 1];
    w.out.textContent = step === 0 ? tl("Henüz adım atılmadı.", "No step taken yet.")
      : s ? tl(`d = ${s.d}: ${8 - s.d} thread toplama yaptı. Örnek: thread 7 = ${s.before[7]} + ${s.before[7 - s.d]} = ${s.after[7]}. Artık her thread en fazla ${2 * s.d} elemanın toplamını tutuyor.`, `d = ${s.d}: ${8 - s.d} threads added. Example: thread 7 = ${s.before[7]} + ${s.before[7 - s.d]} = ${s.after[7]}. Every thread now holds the sum of at most ${2 * s.d} elements.`)
        : tl("Exclusive scan: sonuç bir sağa kaydırılır, başa 0 gelir. Kendisi hariç, solundakilerin toplamı.", "Exclusive scan: shift the result right by one and put 0 in front. The sum of what stands to the left, without the element itself.");
  }
  draw();
}

function compaction(root) {
  let values = [7, 12, 3, 18, 5, 9, 14, 1], limit = 8;
  const w = frame(root, tl("Compaction: işaretle, scan, dağıt", "Compaction: flag, scan, scatter"),
    tl("Eşikten küçük elemanlar kalır. Bayrakların exclusive scan'i, her elemanın çıktıdaki yerini verir.", "Elements below the threshold stay. The exclusive scan of the flags gives every element its place in the output."));
  w.controls.append(listField(values, 99, (xs) => { values = xs; draw(); }),
    select(tl("Koşul", "Condition"), [5, 8, 10, 15].map((x) => [x, `x < ${x}`]), limit, (v) => { limit = Number(v); draw(); }));
  function draw() {
    const c = compact(values, (v) => v < limit), mark = (xs) => xs.map((v, i) => [v, c.flags[i] ? "ptn-hot" : "ptn-off"]);
    w.figure.replaceChildren(rows([["i", thread(values)], [tl("girdi", "input"), mark(values)], ["flag", mark(c.flags)], ["pos", mark(c.pos)],
      [tl("çıktı", "output"), values.map((_, i) => (i < c.count ? [c.out[i], "ptn-done"] : [null, "ptn-off"]))]]));
    w.out.textContent = c.count
      ? tl(`${c.count} eleman kaldı. Örnek: girdi[${c.flags.lastIndexOf(1)}] → çıktı[${c.pos[c.flags.lastIndexOf(1)]}], çünkü önünde kalan ${c.pos[c.flags.lastIndexOf(1)]} eleman var.`, `${c.count} elements stay. Example: input[${c.flags.lastIndexOf(1)}] → output[${c.pos[c.flags.lastIndexOf(1)]}], because ${c.pos[c.flags.lastIndexOf(1)]} kept elements stand before it.`)
      : tl("Hiçbir eleman koşulu sağlamıyor; çıktı boş.", "No element meets the condition; the output is empty.");
  }
  draw();
}

function radix(root) {
  let keys = [6, 3, 5, 0, 7, 2, 4, 1], pass = 0;
  const w = frame(root, tl("Radix sort: bit bit", "Radix sort: bit by bit"),
    tl("3 bitlik anahtarlar. Her geçiş bir bite bakar: biti 0 olanlar öne, 1 olanlar arkaya, grup içi sıra bozulmadan.", "3-bit keys. Every pass looks at one bit: keys with bit 0 go to the front, keys with bit 1 behind them, and the order inside a group is kept."));
  const back = button(tl("← Geri", "← Back"), () => { pass--; draw(); }), next = button(tl("Sonraki bit →", "Next bit →"), () => { pass++; draw(); });
  w.controls.append(listField(keys, 7, (xs) => { keys = xs; pass = 0; draw(); }), h("span", { class: "btn-row" }, back, next));
  const show = (k) => `${k} (${k.toString(2).padStart(3, "0")})`;
  function draw() {
    let now = keys, last = null;
    for (let b = 0; b < pass; b++) { last = radixPass(now, b); last.from = now; now = last.out; }
    const list = [["t", thread(keys)]];
    if (last) {
      const c = (xs) => xs.map((v, i) => [v, last.bits[i] ? "ptn-hot" : "ptn-done"]);
      list.push([tl("anahtar", "key"), c(last.from.map(show))], [`bit ${pass - 1}`, c(last.bits)], [tl("önündeki 1'ler", "ones before"), c(last.onesBefore)], [tl("yeni yer", "new place"), c(last.pos)]);
    }
    list.push([last ? tl("sonuç", "result") : tl("anahtar", "key"), now.map(show)]);
    back.disabled = pass === 0;
    next.disabled = pass === 3;
    w.figure.replaceChildren(rows(list));
    w.out.textContent = last ? tl(`Biti 0 olan ${last.zeros} anahtar var; biti 1 olanların yerleri ${last.zeros}'dan başlar.${pass === 3 ? " Üç bit bitti: dizi sıralı." : ""}`, `${last.zeros} keys have bit 0, so the places of the keys with bit 1 start at ${last.zeros}.${pass === 3 ? " All three bits are done: the array is sorted." : ""}`)
      : tl("En düşük bitten (bit 0) başlanır.", "The passes start with the lowest bit (bit 0).");
  }
  draw();
}

const MATRICES = {
  even: { label: ["dengeli satırlar", "even rows"], m: [[4, 1, 0, 0, 0, 0], [1, 4, 0, 0, 0, 0], [0, 0, 4, 1, 0, 0], [0, 0, 1, 4, 0, 0], [0, 0, 0, 0, 4, 1], [0, 0, 0, 0, 1, 4]] },
  mixed: { label: ["değişken satırlar", "rows of varying length"], m: [[5, 0, 0, 2, 0, 0], [0, 3, 0, 0, 0, 0], [1, 0, 6, 0, 4, 0], [0, 0, 0, 7, 0, 0], [0, 2, 0, 0, 8, 1], [0, 0, 0, 0, 0, 9]] },
  long: { label: ["bir uzun satır", "one long row"], m: [[1, 2, 3, 4, 5, 6], [0, 7, 0, 0, 0, 0], [0, 0, 8, 0, 0, 0], [0, 0, 0, 9, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 2]] },
};
function sparse(root) {
  let name = "mixed", m = MATRICES[name].m.map((r) => [...r]);
  const w = frame(root, tl("Seyrek matris biçimleri", "Sparse matrix formats"),
    tl("Bir hücreye tıklayınca sıfır ile sıfırdan farklı arasında değişir; diziler hemen yenilenir.", "Click a cell to switch it between zero and non-zero; the arrays follow at once."));
  w.controls.append(select(tl("Hazır örnek", "Preset"), Object.entries(MATRICES).map(([k, v]) => [k, v.label[EN ? 1 : 0]]), name, (v) => { name = v; m = MATRICES[v].m.map((r) => [...r]); draw(); }));
  const grid = h("div", { class: "ptn-matrix", role: "group", "aria-label": tl("6 × 6 matris", "6 × 6 matrix") });
  const cells = m.map((r, i) => r.map((_, j) => { const b = button("", () => { m[i][j] = m[i][j] ? 0 : ((i + 2 * j) % 9) + 1; draw(); }); b.className = "ptn-cell"; grid.append(b); return b; }));
  const arrays = h("div", { class: "ptn-arrays" });
  w.figure.classList.add("ptn-sparse");
  w.figure.append(grid, arrays);
  const line = (label, xs) => h("div", {}, h("strong", {}, `${label} `), h("code", {}, xs.map((x) => (x === null ? "×" : x)).join(" ")));
  function draw() {
    cells.forEach((r, i) => r.forEach((b, j) => { b.textContent = m[i][j] || "·"; b.classList.toggle("on", m[i][j] !== 0); b.setAttribute("aria-label", tl(`satır ${i}, sütun ${j}: ${m[i][j]}`, `row ${i}, column ${j}: ${m[i][j]}`)); }));
    const f = sparseFormats(m);
    arrays.replaceChildren(h("div", { class: "ptn-head" }, "CSR"), line("rowPtr", f.rowPtr), line("col", f.col), line("val", f.val),
      h("div", { class: "ptn-head" }, tl(`ELL (genişlik ${f.width}, sütun sütun; × = dolgu)`, `ELL (width ${f.width}, column by column; × = padding)`)), line("col", f.ellCol), line("val", f.ellVal),
      h("div", { class: "ptn-head" }, "COO"), line("row", f.row), line("col", f.col), line("val", f.val));
    w.out.textContent = tl(`${f.nnz} sıfırdan farklı eleman. ELL ${f.slots} yer ayırır, ${f.slots - f.nnz} tanesi dolgu. Satır başına bir thread'le en uzun satır ${f.width} tur sürer; thread'lerin doluluğu %${dec(100 * f.use, 0)}.`,
      `${f.nnz} non-zeros. ELL reserves ${f.slots} slots, ${f.slots - f.nnz} of them padding. With one thread per row the longest row takes ${f.width} rounds; the threads are busy ${dec(100 * f.use, 0)}% of the time.`);
  }
  draw();
}

function cost(root) {
  const st = { ops: 1, link: 25, memory: 400, gpu: 10000, cpu: 200, out: true, n: 1e8 };
  const w = frame(root, tl("GPU'ya taşımaya değer mi?", "Is it worth moving to the GPU?"),
    tl("100 milyon float. GPU süresi: gidiş kopyası + kernel + dönüş kopyası. Kernel ya belleği ya hesabı bekler; hangisi uzunsa o belirler.", "100 million floats. GPU time: copy in + kernel + copy out. The kernel waits for memory or for arithmetic, whichever takes longer."));
  const opt = (label, key, xs) => select(label, xs.map(([v, t]) => [v, t]), st[key], (v) => { st[key] = Number(v); draw(); });
  w.controls.append(opt(tl("Eleman başına işlem", "Operations per element"), "ops", [1, 4, 16, 64, 256, 1024].map((x) => [x, x])),
    opt(tl("Host–GPU bağlantısı", "Host–GPU link"), "link", [[12, "12 GB/s (PCIe 3)"], [25, "25 GB/s (PCIe 4)"], [50, "50 GB/s (PCIe 5)"]]),
    opt(tl("CPU hızı", "CPU speed"), "cpu", [[10, tl("10 GFLOP/s (tek çekirdek)", "10 GFLOP/s (one core)")], [200, tl("200 GFLOP/s (bütün çekirdekler)", "200 GFLOP/s (all cores)")]]),
    select(tl("Dönüş kopyası", "Copy back"), [[1, tl("var", "yes")], [0, tl("yok (tek sayı döner)", "no (one number returns)")]], 1, (v) => { st.out = v === "1"; draw(); }));
  const bar = (name, parts, max) => h("div", { class: "ptn-bar" }, h("span", {}, name), h("div", {}, ...parts.map(([v, cls]) => h("i", { class: cls, style: `width:${Math.max(0.4, (100 * v) / max)}%` }))), h("code", {}, `${dec(parts.reduce((a, [v]) => a + v, 0), 1)} ms`));
  function draw() {
    const r = breakEven(st), max = Math.max(r.total, r.host);
    w.figure.replaceChildren(bar("GPU", [[r.copy, "ptn-copy"], [r.kernel, "ptn-kernel"]], max), bar("CPU", [[r.host, "ptn-cpu"]], max),
      h("div", { class: "legend" }, h("span", {}, h("i", { class: "ptn-copy" }), tl(`kopya ${dec(r.copy, 1)} ms`, `copy ${dec(r.copy, 1)} ms`)), h("span", {}, h("i", { class: "ptn-kernel" }), `kernel ${dec(r.kernel, 1)} ms`), h("span", {}, h("i", { class: "ptn-cpu" }), "CPU")));
    w.out.textContent = r.speedup > 1 ? tl(`GPU ${dec(r.speedup, 1)} kat hızlı. Sürenin %${dec((100 * r.copy) / r.total, 0)}'i kopya.`, `The GPU is ${dec(r.speedup, 1)} times faster. ${dec((100 * r.copy) / r.total, 0)}% of its time is copying.`)
      : tl(`CPU ${dec(1 / r.speedup, 1)} kat hızlı: kopyalamak hesabın kendisinden uzun sürüyor.`, `The CPU is ${dec(1 / r.speedup, 1)} times faster: copying takes longer than the computation itself.`);
  }
  draw();
}

const PATTERNS = { scan, compact: compaction, radix, sparse, cost };
for (const el of $$("[data-pattern]")) PATTERNS[el.dataset.pattern]?.(el);
