// Dynamic programming: the recurrence is the pseudocode, the picture is the table, and the arrows are the cells a cell is made of.
import { Arr, write } from "../lang/run.js";
import { cells, range, word } from "./play.js";

const arr = (v) => Arr.of(v);
/** A table of cells: rows a..b, columns c..d. id t<i>_<j>; heads name the rows and columns. */
export function grid(M, { m = {}, rows, cols, rowHead = String, colHead = String, w = 40, y = 0, tones = {}, x = 0, corner = "" } = {}) {
  const [a, b] = rows, [c, d] = cols, mark = (id) => (m.fresh?.includes(id) ? "new" : m.hit?.includes(id) ? "hit" : m.on?.includes(id) ? "on" : tones[id]);
  return [word("corner", x + (c - 1) * w, y + (a - 1) * 34, corner, true), ...range(c, d).map((j) => word(`hc${j}`, x + j * w, y + (a - 1) * 34, colHead(j), true)), ...range(a, b).flatMap((i) => [word(`hr${i}`, x + (c - 1) * w, y + i * 34, rowHead(i), true), ...range(c, d).map((j) => { const v = M?.a[i - M.from]?.a[j - M.a[i - M.from].from]; return { id: `t${i}_${j}`, x: x + j * w, y: y + i * 34, w, h: 34, shape: "cell", text: v === undefined ? "" : write(v), tone: mark(`t${i}_${j}`) ?? (v === undefined ? "dim" : undefined) }; })])];
}
const arrows = (s) => (s.from ?? []).map((a) => ({ a, b: s.to, arrow: true, tone: "on" }));
const cell = (i, j) => `t${i}_${j}`;
const done = (path) => ({ hit: path });

export const coins = {
  name: ["Para üstü", "Making change"], page: "dynamic-programming",
  code: `
MinCoins(d, k, n)  // ‹d[1] = 1¦d[1] = 1›
  C = new array [0..n];  last = new array [1..n]
  C[0] = 0                              //@zero
  for p = 1 to n
    C[p] = ∞
    for i = 1 to k
      if d[i] ≤ p and C[p − d[i]] + 1 < C[p]    //@try
        C[p] = C[p − d[i]] + 1
        last[p] = d[i]
    print(C[p])                         //@fixed
  return C[n]
`,
  input: { d: { type: "list", label: ["Paralar", "Coins"], value: [1, 5, 8, 10], min: 1, max: 5, lo: 1, hi: 50, sorted: true, pool: [1, 12] }, n: { type: "int", label: ["n", "n"], value: 13, min: 1, max: 18 } },
  check: ({ d }) => (d[0] !== 1 ? ["En küçük para 1 olmalı; yoksa her tutar ödenemez.", "The smallest coin must be 1, or some amounts cannot be paid."] : null),
  view: (s, m) => ({ nodes: [...cells(s.C ?? [], { from: 0, m, title: "C", w: 36 }), ...(s.last ? cells([undefined, ...range(1, s.in.n).map((p) => s.last.a[p - 1])], { from: 0, id: "l", y: 74, m, title: "last", w: 36, index: false }) : [])], edges: (s.from ?? []).map((p) => ({ a: `a${p}`, b: `a${s.p}`, arrow: true, bend: 16 + 5 * (s.p - p) ** 0.7, tone: p === s.best ? "hit" : "on" })) }),
  start: (s) => { s.C = Array(s.in.n + 1).fill(undefined); },
  at: {
    zero: (e, s) => { s.C[0] = 0; s.last = e.vars("last"); return [["0 kuruş için 0 para: temel durum.", "0 coins for the amount 0: the base case."], { fresh: ["a0"] }]; },
    try: (e, s, rec) => { rec.count("compares"); return null; },
    fixed: (e, s) => { const p = s.p = e.vars("p"), C = e.vars("C").a, ways = s.in.d.filter((x) => x <= p); s.C = [...C]; s.from = ways.map((x) => p - x); s.best = p - s.last.a[p - 1]; return [[`C[${p}] = 1 + min(${ways.map((x) => `C[${p - x}]`).join(", ")}) = 1 + ${Math.min(...ways.map((x) => C[p - x]))} = ${C[p]}; son para ${s.last.a[p - 1]}.`, `C[${p}] = 1 + min(${ways.map((x) => `C[${p - x}]`).join(", ")}) = 1 + ${Math.min(...ways.map((x) => C[p - x]))} = ${C[p]}; the last coin is ${s.last.a[p - 1]}.`], { fresh: [`a${p}`] }]; },
  },
  run: (api, { d, n }) => api.call("MinCoins", arr(d), d.length, n),
  end: (s, r) => { const used = [], hit = []; let p = s.in.n; while (p > 0) { hit.push(`a${p}`); used.push(s.last.a[p - 1]); p -= s.last.a[p - 1]; } s.from = []; return [[`Geriye izlenir: ${used.join(" + ")} = ${s.in.n}, ${r} para.`, `Traced back: ${used.join(" + ")} = ${s.in.n}, ${r} ${r === 1 ? "coin" : "coins"}.`], done([...hit, "a0"])]; },
};

export const lcs = {
  name: ["En uzun ortak alt dizi (LCS)", "Longest common subsequence"], page: "lcs",
  code: `
LCS(X, Y, m, n)
  C = new array [0..m, 0..n]
  for i = 0 to m: C[i, 0] = 0
  for j = 0 to n: C[0, j] = 0
  for i = 1 to m                              //@row
    for j = 1 to n
      if X[i] == Y[j]
        C[i, j] = C[i − 1, j − 1] + 1         //@match
      else if C[i − 1, j] ≥ C[i, j − 1]
        C[i, j] = C[i − 1, j]                 //@up
      else
        C[i, j] = C[i, j − 1]                 //@left
  return C[m, n]
`,
  input: { X: { type: "word", label: ["X", "X"], value: "KITAP", max: 7 }, Y: { type: "word", label: ["Y", "Y"], value: "KATIP", max: 8 } },
  view: (s, m) => ({ nodes: grid(s.C, { m, rows: [0, s.in.X.length], cols: [0, s.in.Y.length], rowHead: (i) => (i ? s.in.X[i - 1] : "–"), colHead: (j) => (j ? s.in.Y[j - 1] : "–"), w: 38 }), edges: arrows(s) }),
  at: Object.fromEntries([["row", (e, s) => { s.C = e.vars("C"); s.from = []; const i = e.vars("i"); return i === 1 ? [["Boş önekle ortak uzunluk 0: ilk satır ve sütun.", "With an empty prefix the common length is 0: the first row and column."], {}] : null; }],
    ...[["match", -1, -1], ["up", -1, 0], ["left", 0, -1]].map(([k, a, b]) => [k, (e, s) => { const i = e.vars("i"), j = e.vars("j"), x = s.in.X[i - 1], y = s.in.Y[j - 1], v = e.vars("C").a[i].a[j]; s.to = cell(i, j); s.from = [cell(i + a, j + b)]; return [k === "match" ? [`${x} = ${y}: çaprazdaki + 1 = ${v}.`, `${x} = ${y}: the diagonal + 1 = ${v}.`] : k === "up" ? [`${x} ≠ ${y}: üst ve soldan büyüğü; üstteki ${v}.`, `${x} ≠ ${y}: the larger of above and left; above it is ${v}.`] : [`${x} ≠ ${y}: soldaki daha büyük: ${v}.`, `${x} ≠ ${y}: the left one is larger: ${v}.`], { fresh: [cell(i, j)], on: k === "match" ? [cell(i - 1, j - 1)] : [cell(i - 1, j), cell(i, j - 1)] }]; }])]),
  run: (api, { X, Y }) => api.call("LCS", X, Y, X.length, Y.length),
  end: (s, r) => { let i = s.in.X.length, j = s.in.Y.length, w = ""; const C = s.C.a, path = []; while (i && j) { path.push(cell(i, j)); if (s.in.X[i - 1] === s.in.Y[j - 1]) { w = s.in.X[i - 1] + w; i--; j--; } else if (C[i - 1].a[j] >= C[i].a[j - 1]) i--; else j--; } s.from = []; s.word = w; return [[`Uzunluk ${r}. Sağ alttan geri yürüyünce ortak alt dizi: ${w || "(boş)"}.`, `Length ${r}. Walking back from the bottom right gives the subsequence ${w || "(empty)"}.`], done(path)]; },
};

export const chain = {
  name: ["Matris zinciri", "Matrix chain"], page: "matrix-chain",
  code: `
MatrixChain(p, n)  // ‹A_i: p[i−1] × p[i]¦A_i: p[i−1] × p[i]›
  for i = 1 to n: m[i, i] = 0                 //@base
  for L = 2 to n  // ‹zincirin uzunluğu¦length of the chain›
    for i = 1 to n − L + 1
      j = i + L − 1
      m[i, j] = ∞
      for k = i to j − 1
        q = m[i, k] + m[k + 1, j] + p[i−1]·p[k]·p[j]    //@try
        if q < m[i, j]
          m[i, j] = q;  s[i, j] = k
      print(m[i, j])                          //@fixed
  return m[1, n]
`,
  input: { p: { type: "list", label: ["Boyutlar p₀ … pₙ", "Sizes p₀ … pₙ"], value: [4, 10, 3, 12, 20], min: 3, max: 7, lo: 1, hi: 60 } },
  given: ({ p }, s) => { const n = s.n = p.length - 1; s.M = Arr.make([[1, n], [1, n]]); s.S = Arr.make([[1, n], [1, n]]); return { m: s.M, s: s.S }; },
  view: (s, m) => ({ nodes: grid(s.M, { m, rows: [1, s.n], cols: [1, s.n], w: 62, rowHead: (i) => `i=${i}`, colHead: (j) => `j=${j}` }).filter((x) => !/^t/.test(x.id) || Number(x.id.slice(1).split("_")[0]) <= Number(x.id.split("_")[1])), edges: [] }),
  at: {
    base: (e, s) => (e.vars("i") === s.n ? [["Tek matris: çarpma yok, köşegen 0.", "A single matrix: no multiplication, the diagonal is 0."], { fresh: range(1, s.n).map((i) => cell(i, i)) }] : null),
    try: (e, s) => { const [i, j, k, q] = ["i", "j", "k", "q"].map(e.vars), p = s.in.p, M = s.M.a; return [[`k = ${k}: ${M[i - 1].a[k - 1]} + ${M[k].a[j - 1]} + ${p[i - 1]}·${p[k]}·${p[j]} = ${q}.`, `k = ${k}: ${M[i - 1].a[k - 1]} + ${M[k].a[j - 1]} + ${p[i - 1]}·${p[k]}·${p[j]} = ${q}.`], { on: [cell(i, k), cell(k + 1, j)], fresh: [cell(i, j)] }]; },
    fixed: (e, s) => { const [i, j] = ["i", "j"].map(e.vars), k = s.S.a[i - 1].a[j - 1]; return j - i < 2 ? null : [[`En küçüğü ${s.M.a[i - 1].a[j - 1]}, k = ${k}: (A${i}…A${k})(A${k + 1}…A${j}).`, `The smallest is ${s.M.a[i - 1].a[j - 1]}, k = ${k}: (A${i}…A${k})(A${k + 1}…A${j}).`], { hit: [cell(i, j)] }]; },
  },
  run: (api, { p }) => api.call("MatrixChain", new Arr(p, 0), p.length - 1),
  end: (s, r) => [[`En az ${r} çarpma: ${parens(s.S, 1, s.n)}.`, `At least ${r} multiplications: ${parens(s.S, 1, s.n)}.`], done([cell(1, s.n)])],
};
export const parens = (S, i, j) => (i === j ? `A${i}` : `(${parens(S, i, S.a[i - 1].a[j - 1])}${parens(S, S.a[i - 1].a[j - 1] + 1, j)})`);

/** Intervals as bars on a time axis. list: [{ s, f, v?, id, tone, row }] */
export function bars(list, { y = 0, unit = 26, m = {}, rows, axis = true, prefix = "j" } = {}) {
  const end = Math.max(...list.map((o) => o.f)), n = rows ?? list.length;
  return [...list.map((o, k) => ({ id: `${prefix}${o.id ?? k + 1}`, x: ((o.s + o.f) / 2) * unit, y: y + (o.row ?? k) * 32, w: Math.max(10, (o.f - o.s) * unit - 3), h: 26, shape: "cell", text: o.text ?? String(o.id ?? k + 1), tone: ["gone", "fresh", "hit", "on", "dim"].reduce((t, key) => t ?? (m[key]?.includes(`${prefix}${o.id ?? k + 1}`) ? (key === "fresh" ? "new" : key) : undefined), undefined) ?? o.tone })),
    ...(axis ? range(0, end).map((x) => word(`ax${prefix}${x}`, x * unit, y + n * 32 + 2, end > 18 && x % 2 ? "" : String(x), true)) : [])];
}
export const sortedJobs = (list) => list.map(([s, f, v]) => ({ s, f, v })).sort((a, b) => a.f - b.f || a.s - b.s).map((o, i) => ({ ...o, id: i + 1 }));
const before = (jobs, j) => { let p = 0; for (const o of jobs) if (o.f <= jobs[j - 1].s) p = o.id; return p; };
export const weighted = {
  name: ["Ağırlıklı aralık seçimi", "Weighted interval scheduling"], page: "weighted-intervals",
  code: `
WeightedIntervals(v, p, n)  // ‹bitişe göre sıralı¦sorted by finish›
  M = new array [0..n];  M[0] = 0
  for j = 1 to n
    M[j] = max(M[j − 1], v[j] + M[p[j]])      //@fill
  return M[n]

Schedule(j)
  if j == 0  return
  if v[j] + M[p[j]] > M[j − 1]          //@back
    Schedule(p[j]);  print(j)
  else  Schedule(j − 1)
`,
  input: { R: { type: "jobs", label: ["Aralıklar: başlangıç–bitiş:değer", "Intervals: start–finish:value"], value: [[0, 3, 3], [1, 5, 6], [4, 7, 4], [3, 8, 8], [6, 10, 5], [8, 11, 4]], min: 2, max: 8 } },
  given: ({ R }, s) => { s.jobs = sortedJobs(R); s.p = s.jobs.map((o) => before(s.jobs, o.id)); s.v = s.jobs.map((o) => o.v); s.M = []; s.take = []; return { M: null, v: arr(s.v), p: arr(s.p) }; },
  view: (s, m) => { const y = s.jobs.length * 32 + 62, n = s.jobs.length; return { nodes: [...bars(s.jobs.map((o) => ({ ...o, text: o.f - o.s > 1 ? `${o.id}: ${o.v}` : o.v })), { m }), ...cells([undefined, ...s.v], { from: 0, y, id: "v", title: "v", index: false, m }), ...cells([undefined, ...s.p], { from: 0, y: y + 42, id: "p", title: "p", index: false, m }), ...cells(range(0, n).map((j) => s.M[j]), { from: 0, y: y + 84, id: "a", title: "M", m })], edges: [] }; },
  at: {
    fill: (e, s) => { const j = e.vars("j"), M = e.vars("M").a; s.M = [...M]; const a = M[j - 1], b = s.v[j - 1] + M[s.p[j - 1]], own = b > a; return [[`${j} alınmazsa M[${j - 1}] = ${a}; alınırsa ${s.v[j - 1]} + M[${s.p[j - 1]}] = ${b}. ${own ? "Almak" : "Almamak"} iyi: M[${j}] = ${M[j]}.`, `Without ${j}: M[${j - 1}] = ${a}; with it: ${s.v[j - 1]} + M[${s.p[j - 1]}] = ${b}. ${own ? "Take it" : "Leave it"}: M[${j}] = ${M[j]}.`], { fresh: [`a${j}`], on: [`a${j - 1}`, `a${s.p[j - 1]}`, `v${j}`, `j${j}`], }]; },
    back: (e, s) => { const j = e.vars("j"); if (e.value) s.take.push(j); return [e.value ? [`Geri izleme: ${s.v[j - 1]} + M[${s.p[j - 1]}] > M[${j - 1}], ${j} seçilmiş. Sırada ${s.p[j - 1]}.`, `Tracing back: ${s.v[j - 1]} + M[${s.p[j - 1]}] > M[${j - 1}], so ${j} was taken. Next: ${s.p[j - 1]}.`] : [`Geri izleme: ${j} seçilmemiş. Sırada ${j - 1}.`, `Tracing back: ${j} was not taken. Next: ${j - 1}.`], { hit: s.take.map((x) => `j${x}`), on: [`a${j}`] }]; },
  },
  run: (api, input, s) => { const r = api.call("WeightedIntervals", arr(s.v), arr(s.p), s.jobs.length); api.vars.set("M", arr0(s.M)); api.call("Schedule", s.jobs.length); return r; },
  end: (s, r) => [[`Toplam değer ${r}: ${s.take.reverse().join(", ")} numaralı aralıklar.`, `Total value ${r}: intervals ${s.take.join(", ")}.`], { hit: s.take.map((x) => `j${x}`), dim: s.jobs.filter((o) => !s.take.includes(o.id)).map((o) => `j${o.id}`) }],
};
const arr0 = (v) => new Arr([...v], 0);

export const knapsack = {
  name: ["0-1 sırt çantası", "0-1 knapsack"], page: "knapsack",
  code: `
Knapsack(w, v, n, W)
  V = new array [0..n, 0..W]
  for c = 0 to W: V[0, c] = 0             //@base
  for k = 1 to n
    for c = 0 to W
      V[k, c] = V[k − 1, c]  // ‹k alınmaz¦leave k›
      if w[k] ≤ c and v[k] + V[k − 1, c − w[k]] > V[k, c]
        V[k, c] = v[k] + V[k − 1, c − w[k]]  // ‹k alınır¦take k›
      print(V[k, c])                      //@fixed
  return V[n, W]
`,
  input: { I: { type: "pairs", label: ["Eşyalar: ağırlık:değer", "Items: weight:value"], value: [[2, 3], [3, 4], [4, 5], [5, 6]], min: 1, max: 5, lo: 1, hi: 20 }, W: { type: "int", label: ["Kapasite W", "Capacity W"], value: 7, min: 1, max: 10 } },
  view: (s, m) => ({ nodes: grid(s.V, { m, rows: [0, s.in.I.length], cols: [0, s.in.W], rowHead: (k) => (k ? `k=${k}` : "0"), colHead: (c) => String(c), corner: "c", w: 40 }).map((x) => (/^hr[1-9]/.test(x.id) ? { ...x, text: `${s.in.I[Number(x.id.slice(2)) - 1].join(":")}` } : x)), edges: arrows(s) }),
  at: {
    base: (e, s) => { if (e.vars("c") !== s.in.W) return null; s.V = e.vars("V"); return [["Eşya yokken değer 0. (Satır başları ağırlık:değer, sütunlar kapasite c.)", "With no items the value is 0. (Rows are headed weight:value; columns are the capacity c.)"], {}]; },
    fixed: (e, s) => { const k = e.vars("k"), c = e.vars("c"), [w, v] = s.in.I[k - 1], V = s.V.a, up = V[k - 1].a[c], got = V[k].a[c]; s.to = cell(k, c); if (w > c) { s.from = [cell(k - 1, c)]; return c && c < w - 1 ? null : [[`c < ${w}: ${k}. eşya sığmaz, üstteki değer iner.`, `c < ${w}: item ${k} does not fit; the value above comes down.`], { fresh: range(0, c).map((x) => cell(k, x)), on: [cell(k - 1, c)] }]; } const other = v + V[k - 1].a[c - w]; s.from = [got > up ? cell(k - 1, c - w) : cell(k - 1, c)]; return [[`Almazsan ${up}, alırsan ${v} + V[${k - 1}, ${c - w}] = ${other}: ${got}.`, `Leave it: ${up}; take it: ${v} + V[${k - 1}, ${c - w}] = ${other}: ${got}.`], { fresh: [cell(k, c)], on: [cell(k - 1, c), cell(k - 1, c - w)] }]; },
  },
  run: (api, { I, W }) => api.call("Knapsack", arr(I.map((x) => x[0])), arr(I.map((x) => x[1])), I.length, W),
  end: (s, r) => { const path = [], took = []; let c = s.in.W; for (let k = s.in.I.length; k > 0; k--) { path.push(cell(k, c)); if (s.V.a[k].a[c] !== s.V.a[k - 1].a[c]) { took.unshift(k); c -= s.in.I[k - 1][0]; } } s.from = []; s.took = took; return [[`En çok ${r}. Geri izlenince alınanlar: ${took.join(", ") || "hiçbiri"}. (Üstündekiyle aynıysa o eşya alınmamıştır.)`, `At most ${r}. Tracing back, the items taken: ${took.join(", ") || "none"}. (If a cell equals the one above, the item was not taken.)`], done(path)]; },
};
