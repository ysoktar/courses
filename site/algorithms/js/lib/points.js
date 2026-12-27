// The closest pair of points in the plane: divide by a vertical line, then look at the strip around it.
import { Arr, write } from "../lang/run.js";
import { word } from "./play.js";

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), U = 26, H = 12, round = (d) => Math.round(d * 100) / 100, tr = (d) => (d === Infinity ? "∞" : String(round(d)).replace(".", ",")), en = (d) => write(round(d));
const wall = (id, x, tone) => ({ nodes: [{ id: `${id}a`, x, y: -16, w: 1, h: 1, shape: "nil", tone: "dim" }, { id: `${id}b`, x, y: H * U + 6, w: 1, h: 1, shape: "nil", tone: "dim" }], edges: [{ a: `${id}a`, b: `${id}b`, tone }] });
export const closest = {
  name: ["En yakın nokta çifti", "Closest pair of points"], page: "closest-pair",
  code: `
ClosestPair(Px, Py)  // ‹x'e ve y'ye göre sıralı¦sorted by x and by y›
  if Px.length ≤ 3  return BruteForce(Px)   //@base
  (Qx, Qy, Rx, Ry, L) = Split(Px, Py)       //@split
  δ₁ = ClosestPair(Qx, Qy)
  δ₂ = ClosestPair(Rx, Ry)
  δ = min(δ₁, δ₂)                           //@delta
  S = Strip(Py, L, δ)                       //@strip
  for i = 1 to S.length
    for j = i + 1 to min(i + 11, S.length)
      δ = min(δ, dist(S[i], S[j]))          //@pair
  return δ                                  //@back
`,
  input: { P: { type: "points", label: ["Noktalar: x,y", "Points: x,y"], value: [[1, 3], [2, 9], [4, 5], [5, 11], [7, 7], [8, 2], [9, 8], [12, 4], [13, 10], [15, 6]], min: 2, max: 12 } },
  start: (s) => { s.P = s.in.P.map(([x, y], i) => ({ name: `(${x}, ${y})`, id: `p${i}`, x, y })); s.best = null; },
  natives: (input, s) => ({
    BruteForce: (P) => { let d = Infinity; s.small = null; for (const a of P.a) for (const b of P.a) if (a.id < b.id && dist(a, b) < d) { d = dist(a, b); s.small = [a, b]; } return d; },
    Split: (Px, Py) => { const m = Math.ceil(Px.length / 2), left = new Set(Px.a.slice(0, m)); s.L = (Px.a[m - 1].x + Px.a[m].x) / 2; return [new Arr(Px.a.slice(0, m)), new Arr(Py.a.filter((p) => left.has(p))), new Arr(Px.a.slice(m)), new Arr(Py.a.filter((p) => !left.has(p))), s.L]; },
    Strip: (Py, L, d) => new Arr(Py.a.filter((p) => Math.abs(p.x - L) < d)), dist,
  }),
  view: (s, m) => {
    const walls = [...(s.lines ?? []).map((x, i) => wall(`w${i}`, x * U, i === s.lines.length - 1 ? undefined : "dim")), ...(s.strip ? [wall("sl", (s.strip[0] - s.strip[1]) * U, "gone"), wall("sr", (s.strip[0] + s.strip[1]) * U, "gone")] : [])];
    return { nodes: [{ id: "c0", x: 0, y: H * U, w: 1, h: 1, shape: "nil", tone: "dim" }, { id: "c1", x: 16 * U, y: 0, w: 1, h: 1, shape: "nil", tone: "dim" }, ...walls.flatMap((w) => w.nodes), ...s.P.map((p) => ({ id: p.id, x: p.x * U, y: (H - p.y) * U, w: 13, shape: "circle", text: "", tone: m.on?.includes(p.id) ? "on" : m.hit?.includes(p.id) || s.best?.includes(p) ? "hit" : s.active && !s.active.has(p) ? "dim" : undefined })), ...(s.note ? [word("dl", 8 * U, H * U + 26, s.note)] : [])], edges: [...walls.flatMap((w) => w.edges), ...(s.best ? [{ a: s.best[0].id, b: s.best[1].id, tone: "hit", id: "best" }] : []), ...(m.pair ? [{ a: m.pair[0], b: m.pair[1], tone: "on", id: "try" }] : [])] };
  },
  call: (e, s) => { if (e.func !== "ClosestPair") return; (s.stack ??= []).push({ P: e.args[0].a, best: null }); s.active = new Set(e.args[0].a); s.best = null; s.strip = null; },
  back: (e, s) => { if (e.func !== "ClosestPair") return; const f = s.stack.pop(), up = s.stack.at(-1); if (!up) return; (up.got ??= []).push(f.best); s.lines = up.lines; s.active = new Set(up.P); },
  at: {
    base: (e, s) => { if (!e.value) return null; const P = e.args ?? e.vars("Px").a, best = []; let d = Infinity; for (const a of P) for (const b of P) if (a.id < b.id && dist(a, b) < d) { d = dist(a, b); best.splice(0, 2, a, b); } const f = s.stack.at(-1); f.best = d < Infinity ? { d, pair: best } : { d, pair: null }; s.best = f.best.pair; return [[`${P.length} nokta: bütün çiftlere bakılır${d < Infinity ? `, en yakını ${tr(d)}` : ""}.`, `${P.length} ${P.length === 1 ? "point" : "points"}: try all pairs${d < Infinity ? `, the closest is ${en(d)}` : ""}.`], {}]; },
    split: (e, s) => { const f = s.stack.at(-1); f.lines = [...(s.stack.at(-2)?.lines ?? []), s.L]; s.lines = f.lines; f.L = s.L; return [[`Dikey çizgi noktaları ikiye böler: solda ${e.vars("Qx").length}, sağda ${e.vars("Rx").length}.`, `A vertical line divides the points: ${e.vars("Qx").length} on the left, ${e.vars("Rx").length} on the right.`], {}]; },
    delta: (e, s) => { const f = s.stack.at(-1), [a, b] = f.got; f.best = a.d <= b.d ? a : b; s.best = f.best.pair; return [[`δ = min(${tr(a.d)}; ${tr(b.d)}) = ${tr(f.best.d)}. Daha yakın bir çift varsa biri solda, biri sağdadır.`, `δ = min(${en(a.d)}, ${en(b.d)}) = ${en(f.best.d)}. A closer pair would have one point on each side.`], {}]; },
    strip: (e, s) => { const f = s.stack.at(-1), S = e.vars("S").a; if (f.best.d === Infinity) return null; s.strip = [f.L, f.best.d]; return [[`Çizgiye δ'dan yakın ${S.length} nokta: yalnızca bu şeritteki çiftler umut verir.`, `${S.length} points are closer to the line than δ: only pairs in this strip have a chance.`], { on: S.map((p) => p.id) }]; },
    pair: (e, s, rec) => { const f = s.stack.at(-1), S = e.vars("S").a, a = S[e.vars("i") - 1], b = S[e.vars("j") - 1], d = dist(a, b); rec.count("compares"); const better = d < f.best.d; if (better) { f.best = { d, pair: [a, b] }; s.best = [a, b]; } return [better ? [`${tr(d)} < δ: yeni en yakın çift.`, `${en(d)} < δ: a new closest pair.`] : [`Uzaklık ${tr(d)}: δ'dan küçük değil.`, `Distance ${en(d)}: not smaller than δ.`], { pair: [a.id, b.id], on: [a.id, b.id] }]; },
    back: (e, s) => { s.strip = null; return null; },
  },
  run: (api, input, s) => { const by = (k, o) => new Arr([...s.P].sort((a, b) => a[k] - b[k] || a[o] - b[o])); return api.call("ClosestPair", by("x", "y"), by("y", "x")); },
  end: (s, d) => { s.active = null; s.lines = []; return [[`En yakın çift: ${s.best.map((p) => p.name).join(" ve ")}, uzaklık ${tr(d)}.`, `The closest pair: ${s.best.map((p) => p.name).join(" and ")}, distance ${en(d)}.`], {}]; },
};
