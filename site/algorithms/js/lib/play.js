// An algorithm of the course: its pseudocode, and what each marked line looks like. The pseudocode is what runs; the pictures follow it.
//   { name, page, code, input: { key: field }, view(s, marks) → scene, at: { label: (event, s) → [note, marks] | null },
//     run(api, input, s) → result, given?(input, s), start?(s, rec), end?(s, result, rec), limit? }
// s is where a definition keeps what it needs for its pictures; s.in is the input.
import { Recorder } from "../../../shared/stage/record.js";
import { load } from "../lang/run.js";

/** The text the reader sees and where its marked lines are: { text, lines: Map label → line }. */
export function listing(code) {
  const lines = new Map(), text = code.replace(/^\n|\s+$/g, "").split("\n").map((l, i) => { const m = /\/\/@(\w+)/.exec(l); if (m && !lines.has(m[1])) lines.set(m[1], i + 1); return l.replace(/\s*\/\/@\w+/, ""); });
  return { text: text.join("\n"), lines };
}
/** The pseudocode for an input: some algorithms show another line with another choice of the reader. */
export const codeOf = (def, input) => (typeof def.code === "function" ? def.code(input) : def.code);
export function play(def, input) {
  const s = { in: input }, rec = new Recorder((m) => def.view(s, m));
  const given = def.given?.(input, s) ?? {};
  const api = load(codeOf(def, input), { given, limit: def.limit ?? 60000, seed: input.seed ?? 1, watch: (e) => {
    if (e.kind === "call") def.call?.(e, s, rec); else if (e.kind === "back") def.back?.(e, s, rec);
    if (!e.label || e.kind === "back" || e.kind === "end") return;
    const step = def.at[e.label]?.(e, s, rec);
    if (step) rec.step(step[0], step[1], e.label);
  } });
  Object.assign(api.natives, def.natives?.(input, s));
  s.api = api;
  def.start?.(s, rec);
  const result = def.run(api, input, s);
  const last = def.end?.(s, result, rec);
  if (last) rec.step(last[0], last[1], last[2] ?? null);
  return { frames: rec.frames, result, s, api };
}

// ---------------------------------------------------------------- pieces of pictures
const tone = (id, m) => { for (const [key, name] of [["gone", "gone"], ["fresh", "new"], ["hit", "hit"], ["on", "on"], ["dim", "dim"]]) if (m[key]?.includes(id)) return name; return undefined; };
/** The cells of an array: ids a1, a2 …; tops: { name: index } writes the names of indices above their cells. */
export function cells(list, { from = 1, y = 0, x = 0, w = 42, id = "a", m = {}, tops = {}, index = true, title, tones = {} } = {}) {
  const above = new Map();
  for (const [name, i] of Object.entries(tops)) if (Number.isInteger(i) && i >= from && i < from + list.length) above.set(i, above.has(i) ? `${above.get(i)},${name}` : name);
  const out = list.map((v, k) => { const i = k + from, key = `${id}${i}`; return { id: key, x: x + k * w, y, w, h: 36, shape: "cell", text: v === undefined || v === null ? "" : v === Infinity ? "∞" : v === -Infinity ? "−∞" : String(v), sub: index ? String(i) : null, top: above.get(i) ?? "", tone: tone(key, m) ?? tones[i] ?? (v === undefined ? "dim" : undefined) }; });
  if (title) out.unshift({ id: `${id}-title`, x: x - w / 2 - 8 - title.length * 3.6, y, shape: "text", text: title });
  return out;
}
export const word = (id, x, y, text, dim) => ({ id, x, y, shape: "text", text, tone: dim ? "dim" : undefined });
export const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export { tone };
