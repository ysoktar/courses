// A stream pipeline in slow motion: every element that is pulled through, one stage after the other, lazily.
export const STAGES = {
  filterEven: { code: "filter(x -> x % 2 == 0)", type: "filter", f: (x) => x % 2 === 0 },
  filterBig: { code: "filter(x -> x > 3)", type: "filter", f: (x) => x > 3 },
  square: { code: "map(x -> x * x)", type: "map", f: (x) => x * x },
  plus: { code: "map(x -> x + 1)", type: "map", f: (x) => x + 1 },
  sorted: { code: "sorted()", type: "sorted" },
  distinct: { code: "distinct()", type: "distinct" },
  limit2: { code: "limit(2)", type: "limit", n: 2 },
};
export const ENDS = { toList: "toList()", sum: "mapToInt(x -> x).sum()", first: "findFirst()", none: "" };
/** @returns {{ events: { stage: number, x: number, y?: number, what: "in"|"pass"|"drop"|"hold"|"release"|"out" }[], result, pulled: number }} */
export function flow(source, names, end) {
  const st = names.map((n) => STAGES[n]), events = [], out = [], left = st.map((s) => s.n), seen = st.map(() => new Set()), held = st.map(() => []);
  let pulled = 0, stop = false;
  if (end === "none") return { events, result: null, pulled };
  /** Sends x on from stage i; false when the pipeline wants no more. */
  const push = (x, i) => {
    if (i === st.length) { out.push(x); events.push({ stage: i, x, what: "out" }); if (end === "first") return false; return true; }
    const s = st[i];
    if (s.type === "filter") { const ok = s.f(x); events.push({ stage: i, x, what: ok ? "pass" : "drop" }); return ok ? push(x, i + 1) : true; }
    if (s.type === "map") { const y = s.f(x); events.push({ stage: i, x, y, what: "pass" }); return push(y, i + 1); }
    if (s.type === "distinct") { const ok = !seen[i].has(x); seen[i].add(x); events.push({ stage: i, x, what: ok ? "pass" : "drop" }); return ok ? push(x, i + 1) : true; }
    if (s.type === "limit") { if (!left[i]) return false; left[i]--; events.push({ stage: i, x, what: "pass" }); return push(x, i + 1) && left[i] > 0; }
    held[i].push(x); events.push({ stage: i, x, what: "hold" });
    return true;
  };
  for (const x of source) { if (stop) break; pulled++; events.push({ stage: -1, x, what: "in" }); if (!push(x, 0)) stop = true; }
  st.forEach((s, i) => { if (s.type === "sorted") for (const x of held[i].sort((a, b) => a - b)) { events.push({ stage: i, x, what: "release" }); if (!push(x, i + 1)) break; } });
  return { events, result: end === "toList" ? out : end === "sum" ? out.reduce((a, b) => a + b, 0) : out[0] ?? null, pulled };
}
/** The bytes DataOutputStream writes for a value. */
export function bytesOf(type, v) {
  const b = new DataView(new ArrayBuffer(8));
  if (type === "int") { b.setInt32(0, v); return [0, 1, 2, 3].map((i) => b.getUint8(i)); }
  if (type === "double") { b.setFloat64(0, v); return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => b.getUint8(i)); }
  if (type === "boolean") return [v ? 1 : 0];
  if (type === "char") { const c = String(v).charCodeAt(0) || 0; return [c >> 8, c & 255]; }
  const u = [...new TextEncoder().encode(String(v))];
  return type === "UTF" ? [u.length >> 8, u.length & 255, ...u] : u; // text: what a Writer would write
}
