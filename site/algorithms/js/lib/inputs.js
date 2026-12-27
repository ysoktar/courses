// What the reader may type for an algorithm: every kind of input can be read, written and drawn by lot.
import { GRAPHS, Graph } from "./graph.js";

const bad = (tr, en) => ({ error: [tr, en] });
const parts = (s) => s.trim().split(/[\s,;]+/).filter(Boolean);
const rnd = (a, b, r) => a + Math.floor(r() * (b - a + 1));
const many = (l, f) => (l.length < (f.min ?? 1) || l.length > f.max ? bad(`${f.min ?? 1} ile ${f.max} arasında öğe yazın.`, `Type between ${f.min ?? 1} and ${f.max} items.`) : null);
const pairs = (text, f, sep, names) => {
  const out = []; const re = new RegExp(`^(-?\\d{1,3})${sep}(\\d{1,3})(?::(\\d{1,3}))?$`);
  for (const w of parts(text.replace(/[–−]/g, "-"))) { const m = re.exec(w); if (!m || (names === 3) !== (m[3] !== undefined)) return bad(`“${w}” okunamadı.`, `Cannot read “${w}”.`); out.push(m.slice(1, names + 1).map(Number)); }
  return many(out, f) ?? { value: out };
};
const KINDS = {
  list: {
    read(s, f) { const l = parts(s).map((x) => Number(x.replace("−", "-"))), lo = f.lo ?? 0, hi = f.hi ?? 999; if (l.some((x) => !Number.isInteger(x) || x < lo || x > hi)) return bad(`${lo} ile ${hi} arasında tam sayılar yazın.`, `Type whole numbers from ${lo} to ${hi}.`); return many(l, f) ?? { value: f.sorted ? [...l].sort((a, b) => a - b) : l }; },
    write: (v) => v.join(" "), draw(f, r) { if (f.pool) { const out = new Set([f.pool[0]]); while (out.size < f.value.length) out.add(rnd(...f.pool, r)); return [...out].sort((a, b) => a - b); } const n = Math.min(f.max, Math.max(f.min, f.value.length)), hi = Math.min(f.hi ?? 99, 99), lo = f.lo ?? 1, l = Array.from({ length: n }, () => rnd(lo, hi, r)); return f.sorted ? l.sort((a, b) => a - b) : l; },
  },
  int: { read(s, f) { const v = Number(s.trim()); return s.trim() && Number.isInteger(v) && v >= f.min && v <= f.max ? { value: v } : bad(`${f.min} ile ${f.max} arasında bir tam sayı yazın.`, `Type a whole number from ${f.min} to ${f.max}.`); }, write: String, draw: (f, r) => rnd(Math.max(f.min, Math.ceil(f.max / 3)), f.max, r) },
  word: { read(s, f) { const v = s.trim().toLocaleUpperCase("en"); return v && v.length <= f.max && /^\S+$/.test(v) ? { value: v } : bad(`Boşluksuz, en çok ${f.max} harf.`, `No blanks, at most ${f.max} letters.`); }, write: String, draw: (f, r) => Array.from({ length: f.max - 1 }, () => "ABCD"[rnd(0, 3, r)]).join("") },
  pick: { read: (s) => ({ value: s }), write: String, draw: (f) => f.value },
  vertex: { read: (s) => ({ value: s }), write: String, draw: (f) => f.value },
  spans: { read(s, f) { const r = pairs(s, f, "-", 2); return r.value?.some(([a, b]) => a >= b || b > 24 || a < 0) ? bad("Başlangıç bitişten küçük, bitiş en çok 24 olmalı.", "The start must be before the finish, and the finish at most 24.") : r; }, write: (v) => v.map(([a, b]) => `${a}-${b}`).join(" "), draw: (f, r) => Array.from({ length: f.value.length }, () => { const a = rnd(0, 11, r); return [a, a + rnd(1, 5, r)]; }) },
  jobs: { read(s, f) { const r = pairs(s, f, "-", 3); return r.value?.some(([a, b]) => a >= b || b > 24 || a < 0) ? bad("Başlangıç bitişten küçük, bitiş en çok 24 olmalı.", "The start must be before the finish, and the finish at most 24.") : r; }, write: (v) => v.map(([a, b, w]) => `${a}-${b}:${w}`).join(" "), draw: (f, r) => Array.from({ length: f.value.length }, () => { const a = rnd(0, 9, r); return [a, a + rnd(2, 5, r), rnd(1, 9, r)]; }) },
  pairs: { read(s, f) { const r = pairs(s, f, ":", 2); return r.value?.some((p) => p.some((x) => x < f.lo || x > f.hi)) ? bad(`Sayılar ${f.lo} ile ${f.hi} arasında olmalı.`, `The numbers must be from ${f.lo} to ${f.hi}.`) : r; }, write: (v) => v.map((p) => p.join(":")).join(" "), draw: (f, r) => f.value.map(([a, b]) => [Math.max(f.lo, rnd(Math.ceil(a / 2), a * 2, r)), Math.max(f.lo, rnd(Math.ceil(b / 2), Math.min(f.hi, b * 2), r))]) },
  freqs: { read(s, f) { const out = [], seen = new Set(); for (const w of parts(s)) { const m = /^([^\s:]):(\d{1,4})$/u.exec(w); if (!m || Number(m[2]) < 1) return bad(`“${w}” okunamadı. Örnek: a:45`, `Cannot read “${w}”. Example: a:45`); if (seen.has(m[1])) return bad(`${m[1]} iki kez yazılmış.`, `${m[1]} is written twice.`); seen.add(m[1]); out.push([m[1], Number(m[2])]); } return many(out, f) ?? { value: out }; }, write: (v) => v.map(([a, b]) => `${a}:${b}`).join(" "), draw: (f, r) => f.value.map(([c]) => [c, rnd(1, 40, r)]) },
  points: { read(s, f) { const out = [], seen = new Set(); for (const w of s.trim().split(/\s+/).filter(Boolean)) { const m = /^\(?(\d{1,2}),(\d{1,2})\)?$/.exec(w); if (!m || Number(m[1]) > 16 || Number(m[2]) > 12) return bad(`“${w}” okunamadı. x en çok 16, y en çok 12: 3,7`, `Cannot read “${w}”. x at most 16, y at most 12: 3,7`); if (seen.has(m[1] + "/" + m[2])) return bad(`${w} iki kez yazılmış.`, `${w} is written twice.`); seen.add(m[1] + "/" + m[2]); out.push([Number(m[1]), Number(m[2])]); } return many(out, f) ?? { value: out }; }, write: (v) => v.map((p) => p.join(",")).join(" "), draw: (f, r) => { const xs = Array.from({ length: 17 }, (_, i) => i), out = []; for (let i = 0; i < f.value.length; i++) out.push([xs.splice(rnd(0, xs.length - 1, r), 1)[0], rnd(0, 12, r)]); return out; } },
  graph: {
    read(s, f, base) { const g = GRAPHS[base ?? f.value], r = Graph.read(s, g); if (r.error) return r; if (f.positive && r.edges.some((e) => e[2] < 0)) return bad("Bu algoritma negatif ağırlık kabul etmez.", "This algorithm accepts no negative weights."); const v = new Graph({ ...g, edges: s }); if (f.acyclic && cyclic(v)) return bad("Çizgede çevrim var; topolojik sıra yok.", "The graph has a cycle, so there is no topological order."); return { value: v }; },
    write: (v) => (v instanceof Graph ? v : new Graph(GRAPHS[v])).text, draw(f, r, base) { const g = new Graph(GRAPHS[base ?? f.value]); return g.weighted ? new Graph({ ...g, edges: g.edges.map(([a, b, w]) => [a, b, w < 0 ? -rnd(1, 3, r) : rnd(1, 9, r) + (w < 0 ? 0 : 1)]) }) : g; },
  },
};
export function cyclic(g) { const state = {}, go = (v) => { state[v] = 1; for (const w of g.neighbours(v)) if (state[w] === 1 || (!state[w] && go(w))) return true; state[v] = 2; return false; }; return g.vertices.some((v) => !state[v] && go(v)); }
export const readInput = (f, text, base) => KINDS[f.type].read(text, f, base);
export const writeInput = (f, value) => KINDS[f.type].write(value);
export const drawInput = (f, random, base) => KINDS[f.type].draw(f, random, base);
/** The values an algorithm starts with. */
export const startValues = (def) => Object.fromEntries(Object.entries(def.input).map(([k, f]) => [k, f.type === "graph" ? new Graph(GRAPHS[f.value]) : f.value]));
