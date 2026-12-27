// Sorting and searching in arrays: insertion sort, merging, merge sort, inversions, partition, quicksort, selection, counting and radix sort.
import { Arr } from "../lang/run.js";
import { cells, range, tone, word } from "./play.js";

const LIST = (value, extra = {}) => ({ type: "list", label: ["A", "A"], value, min: 2, max: 9, ...extra });
const arr = (v) => Arr.of(v), ids = (a, b, id = "a") => range(a, b).map((i) => `${id}${i}`);
const val = (v) => String(v).replace("-", "−");

export const insertion = {
  name: ["Eklemeli sıralama", "Insertion sort"], page: "algorithms",
  code: `
InsertionSort(A, n)
  for j = 2 to n                    //@next
    key = A[j]                      //@key
    i = j − 1
    while i > 0 and A[i] > key      //@look
      A[i + 1] = A[i]               //@shift
      i = i − 1
    A[i + 1] = key                  //@place
`,
  input: { A: LIST([5, 2, 8, 3, 9, 6]) },
  view: (s, m) => ({ nodes: [...cells(s.A?.a ?? s.in.A, { m, tops: { i: s.i, j: s.j }, tones: Object.fromEntries(range(1, s.done ?? 1).map((i) => [i, "new"])) }), ...(s.key == null ? [] : [word("kt", 0, 74, "key ="), { id: "key", x: 46, y: 74, w: 42, h: 34, shape: "cell", text: String(s.key), tone: "on" }])], edges: [] }),
  at: {
    next: (e, s) => { s.j = e.vars("j"); s.done = s.j - 1; s.i = null; return [[`j = ${s.j}: ilk ${s.done} öğe kendi aralarında sıralı (değişmez).`, `j = ${s.j}: the first ${s.done} elements are sorted among themselves (the invariant).`], {}]; },
    key: (e, s) => { s.key = e.vars("key"); return [[`${s.key} ele alındı; yeri sola doğru aranacak.`, `${s.key} is taken in hand; its place is searched to the left.`], { focus: `a${s.j}` }]; },
    look: (e, s, rec) => { s.i = e.vars("i"); if (s.i > 0) rec.count("compares"); const a = s.i > 0 ? s.A.a[s.i - 1] : null; return s.i === 0 ? [[`Solda öğe kalmadı: döngü biter.`, "Nothing is left on the left: the loop ends."], {}] : [e.value ? [`${a} > ${s.key}: ${a} bir sağa kayacak.`, `${a} > ${s.key}: ${a} will move one to the right.`] : [`${a} ≤ ${s.key}: ${s.key} bunun hemen sağına.`, `${a} ≤ ${s.key}: ${s.key} goes right after it.`], { focus: `a${s.i}` }]; },
    shift: (e, s, rec) => { rec.count("moves"); return [[`A[${s.i + 1}] = A[${s.i}].`, `A[${s.i + 1}] = A[${s.i}].`], { fresh: [`a${s.i + 1}`], dim: [`a${s.i}`] }]; },
    place: (e, s) => { const i = e.vars("i") + 1, k = s.key; s.key = null; s.i = null; s.done = s.j; return [[`${k}, ${i}. yere yazıldı. İlk ${s.j} öğe artık sıralı.`, `${k} is written to place ${i}. The first ${s.j} elements are sorted now.`], { hit: [`a${i}`] }]; },
  },
  start: (s) => { s.A = arr(s.in.A); },
  run: (api, { A }, s) => { api.call("InsertionSort", s.A, A.length); return s.A.plain(); },
  end: (s) => { s.j = null; s.done = 0; return [["Bitti.", "Done."], { hit: ids(1, s.in.A.length) }]; },
};

export const merge = {
  name: ["Birleştirme (merge)", "Merging"], page: "merge-sort",
  code: `
Merge(A, p, m, r)
  B = new array [p..r]
  i = p;  j = m + 1                         //@start
  for k = p to r
    if j > r or (i ≤ m and A[i] ≤ A[j])     //@look
      B[k] = A[i];  i = i + 1               //@left
    else
      B[k] = A[j];  j = j + 1               //@right
  for k = p to r
    A[k] = B[k]
`,
  input: { L: { type: "list", label: ["Sol yarı (sıralı)", "Left half (sorted)"], value: [2, 5, 7, 9], min: 1, max: 6, sorted: true }, R: { type: "list", label: ["Sağ yarı (sıralı)", "Right half (sorted)"], value: [1, 3, 5, 8], min: 1, max: 6, sorted: true } },
  view: (s, m) => ({ nodes: [...cells([...s.in.L, ...s.in.R], { m, tops: { i: s.i <= s.in.L.length ? s.i : null, j: s.j }, title: "A" }), ...cells(range(1, s.n).map((k) => s.B?.[k - 1]), { y: 92, id: "b", m, tops: { k: s.k }, title: "B", index: false })], edges: s.move ? [{ a: s.move[0], b: s.move[1], arrow: true, tone: "on" }] : [] }),
  at: {
    start: (e, s) => { s.i = 1; s.j = s.in.L.length + 1; return [["i sol yarının, j sağ yarının başında.", "i is at the start of the left half, j at the start of the right one."], {}]; },
    look: (e, s, rec) => { s.i = e.vars("i"); s.j = e.vars("j"); s.k = e.vars("k"); s.move = null; const A = [...s.in.L, ...s.in.R], l = s.i <= s.in.L.length, r = s.j <= A.length, take = e.value ? s.i : s.j; if (l && r) rec.count("compares"); return [l && r ? [`${A[s.i - 1]} ile ${A[s.j - 1]}: küçüğü ${A[take - 1]}${A[s.i - 1] === A[s.j - 1] ? " (eşitlikte soldaki)" : ""}.`, `${A[s.i - 1]} or ${A[s.j - 1]}: the smaller is ${A[take - 1]}${A[s.i - 1] === A[s.j - 1] ? " (the left one if equal)" : ""}.`] : [`Bir yarı bitti; kalan ${A[take - 1]} doğrudan alınır.`, `One half is used up; ${A[take - 1]} is simply taken.`], { on: [l && `a${s.i}`, r && `a${s.j}`].filter(Boolean), focus: `a${take}` }]; },
    left: (e, s, rec) => take(e, s, rec, s.i), right: (e, s, rec) => take(e, s, rec, s.j),
  },
  start: (s) => { s.n = s.in.L.length + s.in.R.length; s.B = []; s.A = arr([...s.in.L, ...s.in.R]); s.gone = []; },
  run: (api, { L }, s) => { api.call("Merge", s.A, 1, L.length, s.n); return s.A.plain(); },
  end: (s) => { s.move = null; s.i = s.j = s.k = null; return [["B sıralı; A'ya geri kopyalanır.", "B is sorted; it is copied back to A."], { hit: ids(1, s.n, "b") }]; },
};
function take(e, s, rec, from) { rec.count("moves"); s.B[s.k - 1] = e.vars("A").a[from - 1]; s.move = [`a${from}`, `b${s.k}`]; s.gone.push(`a${from}`); return [[`B[${s.k}] = ${s.B[s.k - 1]}.`, `B[${s.k}] = ${s.B[s.k - 1]}.`], { fresh: [`b${s.k}`], dim: s.gone }]; }

/** The boxes of a recursion on ranges p..r of an array: one row per depth. */
function levels(s, m, { w = 38 } = {}) {
  const nodes = [], edges = [], n = s.in.A.length, dy = 66;
  for (const c of s.calls) {
    const gap = (d, i) => range(1, d).reduce((g, q) => g + s.calls.filter((o) => o.d === q && o.p <= i && o.p > 1 && (o.side ?? 0) === 1).length * 9, 0), y = c.d * dy;
    c.list.forEach((v, k) => { const i = c.p + k, id = `c${c.id}_${i}`; nodes.push({ id, x: i * w + gap(c.d, i), y, w: w - 2, h: 32, shape: "cell", text: String(v), top: k === 0 ? c.label ?? "" : "", tone: tone(id, m) ?? c.tones?.[i] ?? (c.done ? "hit" : c.id === s.now ? undefined : "dim") }); });
    const up = s.calls.find((o) => o.id === c.up), mid = (o) => `c${o.id}_${o.p + ((o.list.length - 1) >> 1)}`;
    if (up && c.list.length && up.list.length) edges.push({ a: mid(up), b: mid(c), tone: c.id === s.now ? "on" : undefined });
  }
  void n; return { nodes, edges };
}
const enter = (e, s) => { const [A, p, r] = e.args, up = s.stack.at(-1), c = { id: s.calls.length, d: s.stack.length, p, r, list: A.a.slice(p - 1, r), up: up?.id, side: up && p > up.p ? 1 : 0 }; s.calls.push(c); s.stack.push(c); s.now = c.id; return c; };
const leave = (e, s) => { const c = s.stack.pop(); c.done = true; s.now = s.stack.at(-1)?.id; return c; };

const mergeText = `
Merge(A, p, m, r)
  B = new array [p..r]
  i = p;  j = m + 1
  for k = p to r
    if j > r or (i ≤ m and A[i] ≤ A[j])
      B[k] = A[i];  i = i + 1
    else
      B[k] = A[j];  j = j + 1
  for k = p to r
    A[k] = B[k]`;
export const mergeSort = {
  name: ["Birleştirmeli sıralama", "Merge sort"], page: "merge-sort",
  code: `
MergeSort(A, p, r)                  //@call
  if p < r                          //@base
    m = ⌊(p + r)/2⌋                 //@split
    MergeSort(A, p, m)
    MergeSort(A, m + 1, r)
    Merge(A, p, m, r)               //@merge
${mergeText}
`,
  input: { A: LIST([7, 5, 2, 4, 1, 6, 3, 8]) },
  view: (s, m) => levels(s, m),
  call: (e, s) => { if (e.func === "MergeSort") enter(e, s); }, back: (e, s) => { if (e.func === "MergeSort") leave(e, s); },
  at: {
    call: (e, s, rec) => { rec.count("calls"); const c = s.stack.at(-1); return [[`MergeSort(A, ${c.p}, ${c.r})`, `MergeSort(A, ${c.p}, ${c.r})`], { on: c.list.map((_, k) => `c${c.id}_${c.p + k}`) }]; },
    base: (e, s) => { const c = s.stack.at(-1); if (e.value) return null; c.done = true; return [[`Tek öğe: zaten sıralı.`, "A single element: already sorted."], {}]; },
    split: (e, s) => { const c = s.stack.at(-1), q = e.vars("m"); return [[`m = ${q}: önce ${c.p}..${q}, sonra ${q + 1}..${c.r}.`, `m = ${q}: first ${c.p}..${q}, then ${q + 1}..${c.r}.`], { fresh: range(c.p, q).map((i) => `c${c.id}_${i}`) }]; },
    merge: (e, s, rec) => { const c = s.stack.at(-1); c.list = e.vars("A").a.slice(c.p - 1, c.r); c.done = true; rec.count("moves", c.list.length); return [[`İki sıralı yarı birleşti: ${c.list.join(" ")}. Bu çağrının işi ${c.list.length} öğeyi yazmak.`, `The two sorted halves are merged: ${c.list.join(" ")}. The work of this call is writing ${c.list.length} elements.`], {}]; },
  },
  start: (s) => { s.calls = []; s.stack = []; s.A = arr(s.in.A); },
  run: (api, { A }, s) => { api.call("MergeSort", s.A, 1, A.length); return s.A.plain(); },
};

export const inversions = {
  name: ["Evirme sayma", "Counting inversions"], page: "merge-sort",
  code: `
MergeAndCount(A, p, m, r)
  B = new array [p..r]
  i = p;  j = m + 1;  count = 0               //@start
  for k = p to r
    if j > r or (i ≤ m and A[i] < A[j])       //@look
      B[k] = A[i];  i = i + 1                 //@left
    else
      B[k] = A[j];  j = j + 1
      count = count + (m − i + 1)             //@right
  for k = p to r
    A[k] = B[k]
  return count
`,
  input: { ...merge.input, L: { ...merge.input.L, value: [2, 5, 7, 9] }, R: { ...merge.input.R, value: [1, 3, 6, 8] } }, distinct: true,
  view: (s, m) => { const v = merge.view(s, m); return { ...v, nodes: [...v.nodes, word("cnt", 60, 150, `count = ${s.count ?? 0}`)] }; },
  at: {
    start: merge.at.start, look: (e, s, rec) => merge.at.look(e, s, rec), left: (e, s, rec) => take(e, s, rec, s.i),
    right: (e, s, rec) => { const [, m] = take(e, s, rec, s.j), left = s.in.L.length - s.i + 1, v = s.B[s.k - 1]; s.count = e.vars("count"); return [left > 0 ? [`${v}, solda bekleyen ${left} öğenin hepsinden küçük: count += ${left}.`, `${v} is smaller than all ${left} elements still waiting on the left: count += ${left}.`] : [`Solda bekleyen yok: count değişmez.`, "Nobody is waiting on the left: count stays."], { ...m, on: ids(s.i, s.in.L.length) }]; },
  },
  start: merge.start,
  run: (api, { L }, s) => api.call("MergeAndCount", s.A, 1, L.length, s.n),
  end: (s, r) => { s.move = null; return [[`İki yarı arasında ${r} evirme var; üstelik dizi de sıralandı.`, `There are ${r} inversions between the halves, and the array got sorted on the way.`], { hit: ids(1, s.n, "b") }]; },
};

/** Array elements that keep their identity while they are swapped. */
const movers = (s, m, tops = {}, tones = {}) => {
  const above = {}; for (const [k, i] of Object.entries(tops)) if (i != null) above[i] = above[i] ? `${above[i]},${k}` : k;
  const at = (k) => (k - 1) * 42;
  return [...s.A.a.map((v, k) => ({ id: `v${s.id[k]}`, x: k * 42, y: 0, w: 42, h: 36, shape: "cell", text: val(v), sub: String(k + 1), top: above[k + 1] ?? "", tone: tone(`a${k + 1}`, m) ?? tones[k + 1] })), ...(above[0] ? [word("zero", at(0), -23, above[0])] : [])];
};
const swapped = (s, i, j) => { [s.id[i - 1], s.id[j - 1]] = [s.id[j - 1], s.id[i - 1]]; };
const partitionText = `
Partition(A, p, r)
  x = A[r]                          //@pivot
  i = p − 1
  for j = p to r − 1
    if A[j] ≤ x                     //@look
      i = i + 1
      swap A[i], A[j]               //@swap
  swap A[i + 1], A[r]               //@middle
  return i + 1`;
const partitionSteps = {
  pivot: (e, s) => { s.p = e.vars("p"); s.r = e.vars("r"); s.i = s.p - 1; s.j = null; s.x = e.vars("x"); s.tones = { ...s.fixed, [s.r]: "on" }; return [[`Pivot x = A[${s.r}] = ${s.x}.`, `The pivot is x = A[${s.r}] = ${s.x}.`], { on: [`a${s.r}`] }]; },
  look: (e, s, rec) => { s.i = e.vars("i"); s.j = e.vars("j"); rec.count("compares"); const v = s.A.a[s.j - 1]; if (!e.value) s.tones[s.j] = "gone"; return [e.value ? [`${v} ≤ ${s.x}: küçükler bölgesine geçecek.`, `${v} ≤ ${s.x}: it will join the small ones.`] : [`${v} > ${s.x}: olduğu yerde kalır, büyükler bölgesi uzar.`, `${v} > ${s.x}: it stays, the region of the large ones grows.`], { focus: `a${s.j}` }]; },
  swap: (e, s, rec) => { s.i = e.vars("i"); swapped(s, s.i, s.j); rec.count("swaps"); if (s.i !== s.j) s.tones[s.j] = "gone"; s.tones[s.i] = "new"; return [[`i = ${s.i}; A[${s.i}] ile A[${s.j}] yer değiştirdi${s.i === s.j ? " (aynı yer)" : ""}.`, `i = ${s.i}; A[${s.i}] and A[${s.j}] changed places${s.i === s.j ? " (the same place)" : ""}.`], {}]; },
  middle: (e, s, rec) => { const q = e.vars("i") + 1; swapped(s, q, s.r); rec.count("swaps"); s.i = s.j = null; if (q !== s.r) s.tones[s.r] = "gone"; s.tones[q] = "hit"; s.fixed = { ...s.fixed, [q]: "hit" }; s.q = q; return [[`Pivot ${s.x}, ${q}. yere geçti: son yeri burası.`, `The pivot ${s.x} moves to place ${q}: its final place.`], {}]; },
};
export const partition = {
  name: ["Partition", "Partition"], page: "quicksort", code: partitionText,
  input: { A: LIST([6, 10, 3, 8, 1, 9, 4, 7]) },
  view: (s, m) => ({ nodes: movers(s, m, { i: s.i, j: s.j }, s.tones), edges: [] }), at: partitionSteps,
  start: (s) => { s.A = arr(s.in.A); s.id = range(0, s.in.A.length - 1); s.tones = {}; s.fixed = {}; },
  run: (api, { A }, s) => [api.call("Partition", s.A, 1, A.length), s.A.plain()],
  end: (s, [q]) => [[`Dönen değer q = ${q}. Solunda ${q - 1}, sağında ${s.in.A.length - q} öğe var.`, `The value returned is q = ${q}. There are ${q - 1} elements on its left and ${s.in.A.length - q} on its right.`], {}],
};
export const quicksort = {
  name: ["Hızlı sıralama (quicksort)", "Quicksort"], page: "quicksort",
  code: ({ rule }) => `
QuickSort(A, p, r)
  if p < r                          //@base
    k = ${rule === "last" ? "r" : "random(p, r)"};  swap A[k], A[r]     //@choose
    q = Partition(A, p, r)
    QuickSort(A, p, q − 1)
    QuickSort(A, q + 1, r)
${partitionText}
`,
  input: { A: LIST([6, 10, 3, 8, 1, 9, 4, 7]), rule: { type: "pick", label: ["Pivot", "Pivot"], options: [["random", "rastgele", "random"], ["last", "sondaki", "the last"]], value: "random" } },
  view: (s, m) => ({ nodes: movers(s, m, { i: s.i, j: s.j }, s.tones), edges: [] }),
  at: {
    base: (e, s) => { s.p = e.vars("p"); s.r = e.vars("r"); s.i = s.j = null; const out = { ...s.fixed }; for (const i of range(1, s.A.length)) if (!out[i] && (i < s.p || i > s.r)) out[i] = "dim"; if (e.value) { s.tones = out; return null; } if (s.p !== s.r) return null; s.fixed[s.p] = "hit"; s.tones = { ...out, [s.p]: "hit" }; return [[`${s.p}..${s.r}: tek öğe, yerinde.`, `${s.p}..${s.r}: one element, in its place.`], {}]; },
    choose: (e, s, rec) => { const k = e.vars("k"); swapped(s, k, s.r); rec.count("calls"); return [[`Alt dizi ${s.p}..${s.r}. ${s.in.rule === "last" ? "Pivot sondaki öğe." : `Zar ${k}. öğeyi seçti; sona alındı.`}`, `Subarray ${s.p}..${s.r}. ${s.in.rule === "last" ? "The pivot is the last element." : `The die chose element ${k}; it goes to the end.`}`], { on: [`a${s.r}`] }]; },
    ...partitionSteps,
    pivot: (e, s) => { for (const i of range(s.p, s.r)) delete s.tones[i]; const dim = Object.fromEntries(Object.entries(s.tones).filter(([, t]) => t === "dim")), r = partitionSteps.pivot(e, s); Object.assign(s.tones, dim); return r; },
  },
  start: partition.start,
  run: (api, { A }, s) => { api.call("QuickSort", s.A, 1, A.length); return s.A.plain(); },
  end: (s) => { s.tones = {}; return [["Her öğe bir kez pivot oldu ya da tek kaldı: dizi sıralı.", "Every element was a pivot once or was left alone: the array is sorted."], { hit: ids(1, s.in.A.length) }]; },
};
export const select = {
  name: ["k'ıncı küçüğü bulma", "Finding the k-th smallest"], page: "selection",
  code: `
Select(A, p, r, k)
  if p == r return A[p]                     //@one
  q = RandomPartition(A, p, r)
  rank = q − p + 1                          //@rank
  if k == rank return A[q]                  //@found
  if k < rank return Select(A, p, q − 1, k)       //@left
  return Select(A, q + 1, r, k − rank)      //@right

RandomPartition(A, p, r)
  t = random(p, r);  swap A[t], A[r]        //@choose
  return Partition(A, p, r)
${partitionText.replace(/ *\/\/@(?!pivot|middle)\w+/g, "")}
`,
  input: { A: LIST([6, 10, 3, 8, 1, 9, 4, 7]), k: { type: "int", label: ["k", "k"], value: 3, min: 1, max: 9 } },
  check: ({ A, k }) => (k > A.length ? [`k en çok ${A.length} olabilir.`, `k can be at most ${A.length}.`] : null),
  view: (s, m) => ({ nodes: [...movers(s, m, {}, s.tones), word("k", 40, 62, `k = ${s.k}`)], edges: [] }),
  at: {
    one: (e, s) => { if (!e.value) return null; const p = e.vars("p"); return [[`Tek öğe kaldı: yanıt ${s.A.a[p - 1]}.`, `One element is left: the answer is ${s.A.a[p - 1]}.`], { hit: [`a${p}`] }]; },
    choose: (e, s) => { const t = e.vars("t"); s.p = e.vars("p"); s.r = e.vars("r"); s.tones = {}; for (const i of range(1, s.A.length)) if (i < s.p || i > s.r) s.tones[i] = "dim"; swapped(s, t, s.r); return [[`${s.p}..${s.r} içinden pivot: ${s.A.a[s.r - 1]}.`, `The pivot from ${s.p}..${s.r}: ${s.A.a[s.r - 1]}.`], { on: [`a${s.r}`] }]; },
    pivot: () => null, middle: () => null,
    rank: (e, s, rec) => { const q = e.vars("q"); rec.count("compares", e.vars("r") - e.vars("p")); s.order(); for (const i of range(s.p, s.r)) s.tones[i] = i < q ? "new" : i > q ? "gone" : "hit"; return [[`Bölündü. Pivot ${s.A.a[q - 1]} bu parçanın ${e.vars("rank")}. küçüğü.`, `Partitioned. The pivot ${s.A.a[q - 1]} is number ${e.vars("rank")} of this part.`], {}]; },
    found: (e, s) => (e.value ? [[`Aranan sıra tam bu: ${s.A.a[e.vars("q") - 1]}.`, `This is the rank we look for: ${s.A.a[e.vars("q") - 1]}.`], { hit: [`a${e.vars("q")}`] }] : null),
    left: (e, s) => { if (!e.value) return null; const q = e.vars("q"); return [[`k = ${s.k} < ${e.vars("rank")}: yanıt solda; pivot ve sağı atılır.`, `k = ${s.k} < ${e.vars("rank")}: the answer is on the left; the pivot and what is right of it are dropped.`], { on: ids(s.p, q - 1), dim: ids(q, s.r) }]; },
  },
  call: (e, s, rec) => { if (e.func !== "Select" || !s.p) return; const [, p, r, k] = e.args; if (p > s.p) { const was = s.k; s.k = k; rec.step([`k = ${was}, pivotun sırasından büyük: yanıt sağda, k artık ${was} − ${was - k} = ${k}.`, `k = ${was} is larger than the rank of the pivot: the answer is on the right, and k becomes ${was} − ${was - k} = ${k}.`], { on: ids(p, r), dim: ids(s.p, p - 1) }, "right"); } s.k = k; },
  start: (s) => { partition.start(s); s.k = s.in.k; s.key = new Map(s.in.A.map((v, i) => [`${v}/${i}`, i])); s.order = () => { const free = s.id.map((d) => ({ d, v: s.in.A[d] })); s.id = s.A.a.map((v) => { const i = free.findIndex((x) => x.v === v); return free.splice(i, 1)[0].d; }); }; },
  run: (api, { A, k }, s) => api.call("Select", s.A, 1, A.length, k),
};

export const counting = {
  name: ["Sayarak sıralama", "Counting sort"], page: "linear-sorting",
  code: `
CountingSort(A, n, k)  // ‹değerler 0..k¦values 0..k›
  C = new array [0..k];  B = new array [1..n]
  for v = 0 to k: C[v] = 0
  for j = 1 to n
    C[A[j]] = C[A[j]] + 1           //@count
  for v = 1 to k
    C[v] = C[v] + C[v − 1]          //@sum
  for j = n downto 1
    B[C[A[j]]] = A[j]               //@put
    C[A[j]] = C[A[j]] − 1           //@less
  return B
`,
  input: { A: { type: "list", label: ["A (0–6 arası)", "A (from 0 to 6)"], value: [4, 1, 3, 4, 3, 0, 1], min: 2, max: 10, hi: 6 } },
  view: (s, m) => ({ nodes: [...cells(s.in.A, { m, title: "A", tops: { j: s.j } }), ...cells(s.C ?? [], { y: 92, id: "c", from: 0, m, title: "C" }), ...cells(range(1, s.in.A.length).map((i) => s.B?.a[i - 1]), { y: 184, id: "b", m, title: "B" })], edges: (s.links ?? []).map(([a, b]) => ({ a, b, arrow: true, tone: "on" })) }),
  at: {
    count: (e, s) => { s.C = [...e.vars("C").a]; s.j = e.vars("j"); const v = s.in.A[s.j - 1]; s.links = [[`a${s.j}`, `c${v}`]]; return [[`A[${s.j}] = ${v}: C[${v}] bir artar.`, `A[${s.j}] = ${v}: C[${v}] goes up by one.`], { on: [`a${s.j}`], fresh: [`c${v}`] }]; },
    sum: (e, s) => { s.C = [...e.vars("C").a]; s.j = null; s.links = []; const v = e.vars("v"); return [[`C[${v}] = ${s.C[v]}: ${v} ya da küçük olan ${s.C[v]} öğe var.`, `C[${v}] = ${s.C[v]}: ${s.C[v]} elements are ${v} or smaller.`], { on: [`c${v - 1}`], fresh: [`c${v}`] }]; },
    put: (e, s) => { s.j = e.vars("j"); s.B = e.vars("B"); const v = s.in.A[s.j - 1], at = s.C[v]; s.links = [[`a${s.j}`, `c${v}`], [`c${v}`, `b${at}`]]; return [[`Sondan başa: ${v} için yer C[${v}] = ${at}.`, `From the end: the place for ${v} is C[${v}] = ${at}.`], { on: [`a${s.j}`, `c${v}`], fresh: [`b${at}`] }]; },
    less: (e, s) => { s.C = [...e.vars("C").a]; const v = s.in.A[s.j - 1]; return [[`C[${v}] bir azalır: sıradaki ${v} bunun soluna yazılacak.`, `C[${v}] goes down by one: the next ${v} will go to the left of this one.`], { on: [`c${v}`] }]; },
  },
  run: (api, { A }, s) => { s.K = Math.max(...A); return api.call("CountingSort", arr(A), A.length, s.K).plain(); },
  end: (s) => { s.links = []; s.j = null; return [["Bitti. Eşit değerler ilk sıralarını korudu: kararlı sıralama.", "Done. Equal values kept their first order: a stable sort."], { hit: ids(1, s.in.A.length, "b") }]; },
};
const digit = (v, d) => Math.floor(v / 10 ** (d - 1)) % 10;
export const radix = {
  name: ["Basamak sıralaması (radix)", "Radix sort"], page: "linear-sorting",
  code: `
RadixSort(A, n, d)  // ‹d basamaklı sayılar¦numbers with d digits›
  for t = 1 to d                    //@digit
    A = StableSortByDigit(A, n, t)  //@sorted
  return A
`,
  input: { A: { type: "list", label: ["Sayılar (en çok 3 basamak)", "Numbers (at most 3 digits)"], value: [329, 457, 657, 839, 436, 720, 355], min: 2, max: 8, hi: 999 } },
  view: (s, m) => ({ nodes: s.cols.flatMap((col, c) => [word(`h${c}`, c * 96, -34, c ? `t = ${c}` : "A"), ...col.map((i, k) => ({ id: `r${c}_${i}`, x: c * 96, y: k * 36, w: 64, h: 32, shape: "cell", text: String(s.in.A[i]).padStart(s.d, "0"), tone: tone(`r${c}_${i}`, m) ?? (c < s.cols.length - 1 ? "dim" : c === s.d ? "hit" : undefined) }))]), edges: s.cols.length > 1 ? s.cols.at(-1).map((i) => ({ a: `r${s.cols.length - 2}_${i}`, b: `r${s.cols.length - 1}_${i}` })) : [] }),
  start: (s) => { s.d = String(Math.max(...s.in.A)).length; s.cols = [range(0, s.in.A.length - 1)]; },
  natives: (input, s) => ({ StableSortByDigit: (A, n, t) => { s.next = [...s.cols.at(-1)].sort((a, b) => digit(input.A[a], t) - digit(input.A[b], t)); return arr(s.next.map((i) => input.A[i])); } }),
  at: {
    digit: (e) => { const t = e.vars("t"); return [[`t = ${t}: ${["birler", "onlar", "yüzler"][t - 1]} basamağına göre sırala.`, `t = ${t}: sort by the ${["ones", "tens", "hundreds"][t - 1]} digit.`], {}]; },
    sorted: (e, s) => { s.cols.push(s.next); const t = e.vars("t"); return [[`Son ${t} basamağa göre artık sıralı. Bu basamağı eşit olanlar önceki sıralarını korudu.`, `Sorted by the last ${t} digits now. Those with equal digits kept their earlier order.`], {}]; },
  },
  run: (api, { A }, s) => api.call("RadixSort", arr(A), A.length, s.d).plain(),
};

export const greater = {
  name: ["Önceki daha büyük öğe", "Previous greater element"], page: "loops",
  code: `
PreviousGreater(A, n)
  S = Stack();  P = new array [1..n]
  for i = 1 to n                                    //@next
    while not S.isEmpty() and A[S.top()] ≤ A[i]     //@look
      S.pop()                                       //@pop
    if S.isEmpty()  P[i] = 0
    else  P[i] = S.top()
    S.push(i)                                       //@push
  return P
`,
  input: { A: LIST([4, 3, 9, 5, 2, 6, 8, 7], { max: 10 }) },
  view: (s, m) => ({ nodes: [...cells(s.in.A, { m, title: "A", tops: { i: s.i } }), ...cells(range(1, s.in.A.length).map((i) => s.P[i - 1]), { y: 88, id: "p", m, title: "P", index: false }), ...cells(s.S.map((i) => s.in.A[i - 1]), { y: 156, id: "s", m, title: "S", index: false, tones: Object.fromEntries(s.S.map((_, k) => [k + 1, k === s.S.length - 1 ? "on" : undefined])) })], edges: [] }),
  start: (s) => { s.P = []; s.S = []; },
  at: {
    next: (e, s) => { s.i = e.vars("i"); return [[`i = ${s.i}, A[i] = ${s.in.A[s.i - 1]}. Yığında (S) yanıt olabilecek öğeler bekliyor.`, `i = ${s.i}, A[i] = ${s.in.A[s.i - 1]}. On the stack (S) wait the elements that can still be an answer.`], { on: [`a${s.i}`] }]; },
    look: (e, s, rec) => { if (!e.value) return null; rec.count("compares"); const k = s.S.at(-1); return [[`${s.in.A[k - 1]} ≤ ${s.in.A[s.i - 1]}: ${s.in.A[k - 1]} bundan sonra kimsenin yanıtı olamaz.`, `${s.in.A[k - 1]} ≤ ${s.in.A[s.i - 1]}: ${s.in.A[k - 1]} can be nobody's answer any more.`], { on: [`a${s.i}`], focus: `a${k}` }]; },
    pop: (e, s, rec) => { rec.count("pops"); s.S.pop(); return [["Yığından çıkar.", "It leaves the stack."], { on: [`a${s.i}`] }]; },
    push: (e, s, rec) => { rec.count("pushes"); const p = e.vars("P").a[s.i - 1]; s.P[s.i - 1] = p; s.S.push(s.i); return [p ? [`Yanıt yığının üstü: P[${s.i}] = ${p} (değeri ${s.in.A[p - 1]}). Sonra ${s.in.A[s.i - 1]} yığına girer.`, `The answer is the top of the stack: P[${s.i}] = ${p} (its value is ${s.in.A[p - 1]}). Then ${s.in.A[s.i - 1]} is pushed.`] : [`Yığın boş: solda daha büyük yok, P[${s.i}] = 0. ${s.in.A[s.i - 1]} yığına girer.`, `The stack is empty: nothing larger on the left, P[${s.i}] = 0. ${s.in.A[s.i - 1]} is pushed.`], { fresh: [`p${s.i}`], hit: p ? [`a${p}`] : [], on: [`a${s.i}`] }]; },
  },
  run: (api, { A }) => api.call("PreviousGreater", arr(A), A.length).plain(),
  end: (s) => [[`Her öğe yığına bir kez girdi, en çok bir kez çıktı: toplam en çok ${2 * s.in.A.length} yığın işlemi.`, `Every element was pushed once and popped at most once: at most ${2 * s.in.A.length} stack operations in all.`], {}],
};
