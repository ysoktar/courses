// Greedy algorithms: intervals, partitioning into rooms, lateness, fractional knapsack, Huffman codes.
import { Arr } from "../lang/run.js";
import { placeTree } from "../../../shared/stage/record.js";
import { range, word } from "./play.js";
import { bars, sortedJobs } from "./dp.js";

const JOBS = (value, extra = {}) => ({ type: "spans", label: ["Aralıklar: başlangıç–bitiş", "Intervals: start–finish"], value, min: 1, max: 10, ...extra });
const arr = (v) => Arr.of(v);

export const schedule = {
  name: ["Aralık seçimi", "Interval scheduling"], page: "greedy",
  code: `
Schedule(s, f, n)  // ‹f[1] ≤ f[2] ≤ … ≤ f[n]¦f[1] ≤ f[2] ≤ … ≤ f[n]›
  A = {1}                               //@first
  last = 1
  for i = 2 to n
    if s[i] ≥ f[last]                   //@look
      A = A ∪ {i}                       //@take
      last = i
  return A
`,
  input: { R: JOBS([[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [6, 10], [8, 11], [8, 12]]) },
  given: ({ R }, s) => { s.jobs = sortedJobs(R); s.tones = {}; return {}; },
  view: (s, m) => ({ nodes: [...bars(s.jobs.map((o) => ({ ...o, tone: s.tones[o.id] })), { m }), ...(s.free ? [{ id: "free", x: s.free * 26, y: -30, shape: "text", text: "▼" }] : [])], edges: [] }),
  at: {
    first: (e, s) => { s.tones[1] = "hit"; s.free = s.jobs[0].f; return [["En erken biten alınır; kaynak onun bitişinde (▼) boşalır.", "Take the one that finishes first; the resource is free at its finish (▼)."], {}]; },
    look: (e, s, rec) => { rec.count("compares"); const i = e.vars("i"), o = s.jobs[i - 1], l = s.jobs[e.vars("last") - 1]; if (!e.value) s.tones[i] = "gone"; return [e.value ? [`${i}: ${o.s} ≥ ${l.f}, çakışmıyor.`, `${i}: ${o.s} ≥ ${l.f}, no conflict.`] : [`${i}: ${o.s} < ${l.f}, son alınanla çakışıyor; atlanır.`, `${i}: ${o.s} < ${l.f}, it overlaps the last one taken; skip it.`], { focus: `j${i}` }]; },
    take: (e, s) => { const i = e.vars("i"); s.tones[i] = "hit"; s.free = s.jobs[i - 1].f; return [[`${i} alındı; ▼ şimdi ${s.free}.`, `${i} is taken; ▼ is at ${s.free} now.`], {}]; },
  },
  run: (api, input, s) => api.call("Schedule", arr(s.jobs.map((o) => o.s)), arr(s.jobs.map((o) => o.f)), s.jobs.length).items,
  end: (s, r) => [[`${r.length} aralık seçildi: ${r.join(", ")}. Daha fazlası olamaz.`, `${r.length} intervals chosen: ${r.join(", ")}. No choice has more.`], {}],
};

export const rooms = {
  name: ["Aralıkları odalara bölme", "Interval partitioning"], page: "interval-partitioning",
  code: `
Partition(s, f, n)  // ‹s[1] ≤ s[2] ≤ … ≤ s[n]¦s[1] ≤ s[2] ≤ … ≤ s[n]›
  Q = PriorityQueue()  // ‹odalar, boşalma anına göre¦rooms by the time they get free›
  d = 0
  for i = 1 to n
    if not Q.isEmpty() and free[Q.top()] ≤ s[i]     //@look
      r = Q.extractMin()
    else
      d = d + 1;  r = d                 //@open
    room[i] = r;  free[r] = f[i]
    Q.insert(r, f[i])                   //@put
  return d
`,
  input: { R: JOBS([[0, 3], [0, 7], [0, 3], [4, 7], [4, 11], [8, 11], [8, 15], [12, 15]]) },
  given: ({ R }, s) => { const n = R.length; s.jobs = R.map(([a, f]) => ({ s: a, f })).sort((a, b) => a.s - b.s || a.f - b.f).map((o, i) => ({ ...o, id: i + 1 })); s.room = {}; return { free: Arr.make([[1, n]]), room: Arr.make([[1, n]]) }; },
  view: (s, m) => { const n = Math.max(0, ...Object.values(s.room)), wait = s.jobs.filter((o) => !s.room[o.id]), y = (n + 1) * 32 + 28, all = Math.max(...s.jobs.map((o) => o.f)); return { nodes: [...range(1, n).map((r) => word(`room${r}`, -34, (r - 1) * 32, `${r}`)), ...s.jobs.map((o) => { const r = s.room[o.id], k = wait.indexOf(o), [b] = bars([{ ...o, row: 0 }], { m, axis: false }); return { ...b, y: r ? (r - 1) * 32 : y + k * 32, tone: b.tone ?? (r ? ["hit", "new", "on"][(r - 1) % 3] : undefined) }; }), ...range(0, all).map((x) => word(`ax${x}`, x * 26, y - 30, all > 18 && x % 2 ? "" : String(x), true))], edges: [] }; },
  at: {
    look: (e, s) => { const i = e.vars("i"), q = e.vars("Q"), top = q.size ? [...q.items].sort((a, b) => a.key - b.key || a.at - b.at)[0] : null; return [top ? [`${i} başlıyor (${s.jobs[i - 1].s}). En erken boşalan oda ${top.v}: ${top.key}. ${e.value ? "Boş." : "Hâlâ dolu, ötekiler de öyle."}`, `${i} starts (${s.jobs[i - 1].s}). The first room to get free is ${top.v}, at ${top.key}. ${e.value ? "It is free." : "Still taken, and so are the others."}`] : [`${i} başlıyor; daha hiç oda yok.`, `${i} starts; there is no room yet.`], { on: [`j${i}`] }]; },
    open: (e) => [[`Yeni oda: d = ${e.vars("d")}.`, `A new room: d = ${e.vars("d")}.`], { on: [`j${e.vars("i")}`] }],
    put: (e, s) => { const i = e.vars("i"); s.room[i] = e.vars("r"); return [[`${i} → ${s.room[i]}. oda; oda ${s.jobs[i - 1].f} anında boşalır.`, `${i} → room ${s.room[i]}; the room gets free at ${s.jobs[i - 1].f}.`], {}]; },
  },
  run: (api, input, s) => api.call("Partition", arr(s.jobs.map((o) => o.s)), arr(s.jobs.map((o) => o.f)), s.jobs.length),
  end: (s, d) => [[`${d} oda yetti. Aynı anda ${d} aralığın üst üste bindiği bir an var; daha az oda olamaz.`, `${d} rooms are enough. At some moment ${d} intervals overlap, so fewer rooms are impossible.`], {}],
};

export const lateness = {
  name: ["En büyük gecikmeyi azaltma", "Minimising lateness"], page: "exchange-arguments",
  code: `
MinLateness(t, d, n)  // ‹d[1] ≤ d[2] ≤ … ≤ d[n]¦d[1] ≤ d[2] ≤ … ≤ d[n]›
  now = 0;  L = 0                       //@sorted
  for i = 1 to n
    s[i] = now;  f[i] = now + t[i]
    now = f[i]
    L = max(L, f[i] − d[i])             //@place
  return L
`,
  input: { J: { type: "pairs", label: ["İşler: süre:son tarih", "Jobs: length:deadline"], value: [[3, 6], [2, 8], [1, 9], [4, 9], [3, 14], [2, 15]], min: 1, max: 8, lo: 1, hi: 30 } },
  given: ({ J }, s) => { s.jobs = J.map(([t, d]) => ({ t, d })).sort((a, b) => a.d - b.d).map((o, i) => ({ ...o, id: i + 1 })); s.placed = []; const n = J.length; return { s: Arr.make([[1, n]]), f: Arr.make([[1, n]]) }; },
  view: (s, m) => { const rest = s.jobs.filter((o) => !s.placed.some((p) => p.id === o.id)); let x = 0; return { nodes: [...bars([...s.placed.map((o) => ({ ...o, row: 0, tone: o.f > o.d ? "gone" : "hit" }))].concat(s.placed.length ? [] : [{ s: 0, f: s.jobs.reduce((a, o) => a + o.t, 0), id: "ghost", text: "", row: 0, tone: "dim" }]), { m, rows: 1 }).map((b) => (/^j\d/.test(b.id) ? { ...b, top: `d=${s.jobs[Number(b.id.slice(1)) - 1].d}` } : b)), ...rest.map((o) => { const b = { id: `j${o.id}`, x: (x + o.t / 2) * 26, y: 110, w: o.t * 26 - 3, h: 26, shape: "cell", text: String(o.id), top: `d=${o.d}` }; x += o.t + 0.6; return b; })], edges: [] }; },
  at: {
    sorted: () => [["İşler son tarihe göre sıralı bekliyor.", "The jobs wait, sorted by deadline."], {}],
    place: (e, s) => { const i = e.vars("i"), f = e.vars("f").a[i - 1], o = s.jobs[i - 1], late = f - o.d; s.placed.push({ ...o, s: f - o.t, f }); return [[`${i}: ${f - o.t}–${f}. ${late > 0 ? `Son tarih ${o.d}: ${late} gecikti.` : `Son tarih ${o.d}: vaktinde.`} L = ${e.vars("L")}.`, `${i}: ${f - o.t}–${f}. ${late > 0 ? `Deadline ${o.d}: late by ${late}.` : `Deadline ${o.d}: in time.`} L = ${e.vars("L")}.`], {}]; },
  },
  run: (api, input, s) => api.call("MinLateness", arr(s.jobs.map((o) => o.t)), arr(s.jobs.map((o) => o.d)), s.jobs.length),
  end: (s, r) => [[`En büyük gecikme ${r}. Hiçbir sıra bundan iyisini yapamaz.`, `The largest lateness is ${r}. No order does better.`], {}],
};

export const fractional = {
  name: ["Kesirli sırt çantası", "Fractional knapsack"], page: "interval-partitioning",
  code: `
FractionalKnapsack(w, v, n, W)  // ‹v/w azalırken¦by decreasing v/w›
  rest = W;  value = 0
  for i = 1 to n
    x = min(1, rest / w[i])             //@part
    value = value + x·v[i]
    rest = rest − x·w[i]                //@fill
  return value
`,
  input: { I: { type: "pairs", label: ["Eşyalar: ağırlık:değer", "Items: weight:value"], value: [[5, 30], [10, 20], [20, 100], [30, 90], [40, 160]], min: 1, max: 6, lo: 1, hi: 200 }, W: { type: "int", label: ["Kapasite W", "Capacity W"], value: 60, min: 1, max: 100 } },
  given: ({ I }, s) => { s.items = I.map(([w, v]) => ({ w, v })).sort((a, b) => b.v / b.w - a.v / a.w).map((o, i) => ({ ...o, id: i + 1 })); s.x = {}; return {}; },
  view: (s, m) => { const u = 420 / Math.max(s.in.W, ...s.items.map((o) => o.w)), full = []; let at = 0; for (const o of s.items) if (s.x[o.id]) { const w = o.w * s.x[o.id]; full.push({ id: `p${o.id}`, x: (at + w / 2) * u, y: 0, w: Math.max(6, w * u - 2), h: 40, shape: "cell", text: String(o.id), tone: s.x[o.id] < 1 ? "new" : "hit" }); at += w; } return { nodes: [{ id: "bag", x: (s.in.W * u) / 2, y: 0, w: s.in.W * u, h: 46, shape: "cell", text: "", tone: "dim" }, ...full, ...s.items.flatMap((o, i) => [{ id: `i${o.id}`, x: (o.w * u) / 2, y: 62 + i * 32, w: Math.max(18, o.w * u), h: 26, shape: "cell", text: String(o.id), tone: m.on?.includes(`i${o.id}`) ? "on" : s.x[o.id] === undefined ? undefined : "dim" }, word(`t${o.id}`, o.w * u + 82, 62 + i * 32, `${o.v}/${o.w} = ${Math.round((100 * o.v) / o.w) / 100}`)])], edges: [] }; },
  at: {
    part: (e, s) => { const i = e.vars("i"), o = s.items[i - 1], x = e.vars("x"); s.now = x; return x <= 0 ? null : [[`${i}: birim değeri en yüksek kalan. ${o.w} birimin ${x === 1 ? "tamamı sığar" : `${Math.round(x * o.w * 100) / 100} birimi sığar`}.`, `${i}: the best value per unit of those left. ${x === 1 ? `All ${o.w} units fit` : `${Math.round(x * o.w * 100) / 100} of its ${o.w} units fit`}.`], { on: [`i${i}`] }]; },
    fill: (e, s) => { const i = e.vars("i"); if (s.now <= 0) return null; s.x[i] = s.now; return [[`Değer ${Math.round(e.vars("value") * 100) / 100}, boş yer ${Math.round(e.vars("rest") * 100) / 100}.`, `Value ${Math.round(e.vars("value") * 100) / 100}, room left ${Math.round(e.vars("rest") * 100) / 100}.`], {}]; },
  },
  run: (api, { W }, s) => api.call("FractionalKnapsack", arr(s.items.map((o) => o.w)), arr(s.items.map((o) => o.v)), s.items.length, W),
};

const kids = (z) => (z.left ? [z.left, z.right] : []);
export const huffman = {
  name: ["Huffman kodu", "Huffman code"], page: "huffman",
  code: `
Huffman(C)
  Q = PriorityQueue()
  for each c in C: Q.insert(c, c.freq)          //@fill
  for i = 1 to C.length − 1
    x = Q.extractMin();  y = Q.extractMin()     //@two
    z = NewNode(x, y)  // ‹sıklıkları toplanır¦adds the freqs›
    Q.insert(z, z.freq)                         //@join
  return Q.extractMin()
`,
  input: { F: { type: "freqs", label: ["Harf:sıklık", "Letter:frequency"], value: [["a", 45], ["b", 13], ["c", 12], ["d", 16], ["e", 9], ["f", 5]], min: 2, max: 9 } },
  start: (s) => { s.trees = []; s.n = 0; },
  natives: (input, s) => ({ NewNode: (x, y) => ({ name: `z${++s.n}`, id: `z${s.n}`, freq: x.freq + y.freq, left: x, right: y }) }),
  view: (s, m) => {
    const nodes = [], edges = []; let x = 0;
    for (const t of [...s.trees].sort((a, b) => a.freq - b.freq || a.at - b.at)) {
      const place = placeTree(t, kids, { dy: 54, gap: 8, width: () => 38 }), wide = Math.max(...[...place.values()].map((p) => p.x)) + 19;
      for (const [n, p] of place) { nodes.push({ id: n.id, x: x + p.x, y: p.y, w: n.left ? 34 : 38, h: 32, shape: n.left ? "circle" : "cell", text: n.left ? String(n.freq) : `${n.name}`, sub: n.left ? null : String(n.freq), tone: m.on?.includes(n.id) ? "on" : m.fresh?.includes(n.id) ? "new" : n.left ? undefined : "hit" }); kids(n).forEach((k, b) => edges.push({ a: n.id, b: k.id, label: String(b), away: 9 })); }
      x += wide + 18;
    }
    return { nodes, edges };
  },
  at: {
    fill: (e, s) => { if (e.value !== true) return null; const c = e.vars("c"); c.at = s.trees.length; s.trees.push(c); return s.trees.length === s.in.F.length ? [["Her harf tek düğümlü bir ağaç; sıklığa göre sıralı.", "Every letter is a tree of one node, sorted by frequency."], {}] : null; },
    two: (e, s) => { const x = e.vars("x"), y = e.vars("y"); s.xy = [x, y]; return [[`En seyrek iki ağaç: ${x.freq} ve ${y.freq}.`, `The two rarest trees: ${x.freq} and ${y.freq}.`], { on: [x.id, y.id] }]; },
    join: (e, s) => { const z = e.vars("z"); z.at = 100 + s.n; s.trees = s.trees.filter((t) => !s.xy.includes(t)); s.trees.push(z); return [[`Birleştiler: ${s.xy[0].freq} + ${s.xy[1].freq} = ${z.freq}.`, `Joined: ${s.xy[0].freq} + ${s.xy[1].freq} = ${z.freq}.`], { fresh: [z.id] }]; },
  },
  run: (api, { F }, s) => { const C = arr(F.map(([name, freq]) => ({ name, id: `c${name}`, freq }))); s.root = api.call("Huffman", C); return codes(s.root); },
  end: (s, c) => { const bits = s.in.F.reduce((a, [k, f]) => a + f * c[k].length, 0), sum = s.in.F.reduce((a, [, f]) => a + f, 0); return [[`Kodlar: ${Object.entries(c).map(([k, v]) => `${k}=${v}`).join(", ")}. Ortalama ${(bits / sum).toFixed(2).replace(".", ",")} bit.`, `Codes: ${Object.entries(c).map(([k, v]) => `${k}=${v}`).join(", ")}. On average ${(bits / sum).toFixed(2)} bits.`], {}]; },
};
export function codes(z, at = "", out = {}) { if (!z.left) out[z.name] = at || "0"; else { codes(z.left, `${at}0`, out); codes(z.right, `${at}1`, out); } return out; }
