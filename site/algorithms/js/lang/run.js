// Pseudocode, run. Arrays remember where they begin (A[1..n] or C[0..m, 0..n]); every line can be watched.
import { t } from "../../../shared/js/i18n.js";
import { PseudoError, parse } from "./parse.js";

const fail = (n, tr, en) => { throw new PseudoError(n, t(tr, en)); };
export const NIL = null;

/** An array with its own first index. */
export class Arr {
  constructor(items = [], from = 1) { this.a = items; this.from = from; }
  static of(list, from = 1) { return new Arr(list.map((x) => (Array.isArray(x) ? Arr.of(x, from) : x)), from); }
  /** An array with one element per name (a vertex, say). */
  static named(names, value) { const a = new Arr(names.map(() => (typeof value === "function" ? value() : value))); a.names = [...names]; return a; }
  static make(dims, k = 0) { const [lo, hi] = dims[k], next = () => (k + 1 < dims.length ? Arr.make(dims, k + 1) : undefined); if (hi === null) return Arr.named(lo, next); const n = Math.max(0, hi - lo + 1); return new Arr(Array.from({ length: n }, next), lo); }
  get length() { return this.a.length; }
  get to() { return this.from + this.a.length - 1; }
  plain() { return this.a.map(plain); }
}
/** Queue, stack, set and priority queue, with the operations the pseudocode of the course uses. */
class Box {
  constructor(kind, items = []) { this.kind = kind; this.items = items; }
  get size() { return this.items.length; }
}
export const plain = (v) => (v instanceof Arr ? v.plain() : v instanceof Box ? v.items.map((x) => plain(v.kind === "heap" ? x.v : x)) : Array.isArray(v) ? v.map(plain) : v);
export const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]))) || (a instanceof Arr && b instanceof Arr && same(a.a, b.a)) || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9);
/** A value as the reader would write it. */
export function write(v) {
  if (v === undefined) return "?"; if (v === null) return "NIL"; if (v === true) return t("doğru", "true"); if (v === false) return t("yanlış", "false");
  if (typeof v === "number") return v === Infinity ? "∞" : v === -Infinity ? "−∞" : String(Math.round(v * 1e6) / 1e6).replace("-", "−");
  if (v instanceof Arr) return `[${v.a.map(write).join(", ")}]`;
  if (v instanceof Box) return v.kind === "set" ? `{${v.items.map(write).join(", ")}}` : `⟨${(v.kind === "heap" ? sorted(v).map((x) => `${write(x.v)}:${write(x.key)}`) : v.items.map(write)).join(", ")}⟩`;
  if (Array.isArray(v)) return `(${v.map(write).join(", ")})`;
  if (typeof v === "object") return v.name ?? `{${Object.entries(v).map(([k, x]) => `${k}: ${write(x)}`).join(", ")}}`;
  return String(v);
}
const sorted = (h) => [...h.items].sort((a, b) => a.key - b.key || a.at - b.at);
const less = (a, b, n) => {
  if (typeof a === "number" && typeof b === "number") return a < b; if (typeof a === "string" && typeof b === "string") return a < b;
  if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) if (!same(a[i], b[i])) return less(a[i], b[i], n); return a.length < b.length; }
  return fail(n, a === undefined || b === undefined ? "Değeri olmayan bir öğe karşılaştırılıyor: önce ona değer verilmeli." : `${write(a)} ile ${write(b)} büyüklükçe karşılaştırılamaz.`, a === undefined || b === undefined ? "An element without a value is being compared: give it a value first." : `${write(a)} and ${write(b)} cannot be compared by size.`);
};
const num = (v, n) => (typeof v === "number" ? v : fail(n, v === undefined ? "Değeri olmayan bir değişken ya da öğe kullanılıyor." : `Burada bir sayı bekleniyordu, ${write(v)} geldi.`, v === undefined ? "A variable or element without a value is being used." : `A number was expected here, not ${write(v)}.`));
const truth = (v, n) => (typeof v === "boolean" ? v : fail(n, `Koşul doğru ya da yanlış olmalı, ${write(v)} geldi.`, `The condition must be true or false, not ${write(v)}.`));
const items = (v, n) => (v instanceof Arr ? v.a : v instanceof Box ? (v.kind === "heap" ? v.items.map((x) => x.v) : v.items) : Array.isArray(v) ? v : typeof v === "string" ? [...v] : fail(n, `${write(v)} bir liste değil.`, `${write(v)} is not a list.`));

const count = (v, n) => (v instanceof Arr || Array.isArray(v) || typeof v === "string" ? v.length : v instanceof Box ? v.size : fail(n, `${write(v)} değerinin uzunluğu yok.`, `${write(v)} has no length.`));
const FIELDS = { length: count, size: count, n: count };
const empty = (b, n) => { if (!b.size) fail(n, "Boş bir yapıdan öğe alınamaz.", "Nothing can be taken out of an empty structure."); };
let order = 0;
const push = (kind) => (b, n, v, key) => { if (b.kind === "heap") b.items.push({ v, key: num(key === undefined ? v : key, n), at: order++ }); else if (b.kind !== "set" || !b.items.some((x) => same(x, v))) b.items.push(v); void kind; };
const pop = (b, n) => { empty(b, n); if (b.kind === "queue") return b.items.shift(); if (b.kind === "heap") { const x = sorted(b)[0]; b.items.splice(b.items.indexOf(x), 1); return x.v; } return b.items.pop(); };
const top = (b, n) => { empty(b, n); return b.kind === "queue" ? b.items[0] : b.kind === "heap" ? sorted(b)[0].v : b.items.at(-1); };
const reKey = (b, n, v, key) => { const x = b.items.find((y) => same(y.v, v)); if (!x) fail(n, `${write(v)} kuyrukta yok.`, `${write(v)} is not in the queue.`); x.key = num(key, n); x.at = order++; };
const METHODS = {
  enqueue: push(), push: push(), add: push(), insert: push(), dequeue: pop, pop, extractMin: pop, removeMin: pop, top, peek: top, front: top, min: top, isEmpty: (b) => b.size === 0, decreaseKey: reKey,
  contains: (b, n, v) => b.items.some((x) => same(b.kind === "heap" ? x.v : x, v)), remove: (b, n, v) => { const i = b.items.findIndex((x) => same(b.kind === "heap" ? x.v : x, v)); if (i >= 0) b.items.splice(i, 1); },
};
const ARRAY = { append: (a, n, v) => { a.a.push(v); }, add: (a, n, v) => { a.a.push(v); } };

const BIN = {
  "+": (a, b, n) => (typeof a === "string" || typeof b === "string" ? (typeof a === "string" ? a : write(a)) + (typeof b === "string" ? b : write(b)) : a instanceof Arr && b instanceof Arr ? new Arr([...a.a, ...b.a], a.from) : num(a, n) + num(b, n)), "-": (a, b, n) => (a instanceof Box && b instanceof Box ? new Box("set", a.items.filter((x) => !b.items.some((y) => same(x, y)))) : num(a, n) - num(b, n)), "*": (a, b, n) => (num(a, n) === 0 || num(b, n) === 0 ? 0 : a * b),
  "/": (a, b, n) => (num(b, n) === 0 ? fail(n, "Sıfıra bölme.", "Division by zero.") : num(a, n) / b), div: (a, b, n) => (num(b, n) === 0 ? fail(n, "Sıfıra bölme.", "Division by zero.") : Math.floor(num(a, n) / b)), mod: (a, b, n) => (num(b, n) === 0 ? fail(n, "Sıfıra bölme.", "Division by zero.") : ((num(a, n) % b) + b) % b), "^": (a, b, n) => num(a, n) ** num(b, n),
  "==": (a, b) => same(a, b), "!=": (a, b) => !same(a, b), "<": less, ">": (a, b, n) => less(b, a, n), "<=": (a, b, n) => !less(b, a, n), ">=": (a, b, n) => !less(a, b, n),
  in: (a, b, n) => items(b, n).some((x) => same(x, a)), notin: (a, b, n) => !items(b, n).some((x) => same(x, a)), union: (a, b, n) => { const s = new Box("set", [...items(a, n)]); for (const x of items(b, n)) push()(s, n, x); return s; },
};
const BUILT = {
  min: (n, ...v) => (v.length === 1 && typeof v[0] !== "number" ? items(v[0], n) : v).reduce((a, b) => (less(b, a, n) ? b : a)), max: (n, ...v) => (v.length === 1 && typeof v[0] !== "number" ? items(v[0], n) : v).reduce((a, b) => (less(a, b, n) ? b : a)),
  floor: (n, x) => Math.floor(num(x, n)), ceil: (n, x) => Math.ceil(num(x, n)), abs: (n, x) => Math.abs(num(x, n)), sqrt: (n, x) => Math.sqrt(num(x, n)), lg: (n, x) => Math.log2(num(x, n)), log: (n, x) => Math.log2(num(x, n)), ln: (n, x) => Math.log(num(x, n)),
  length: (n, x) => count(x, n), len: (n, x) => count(x, n), size: (n, x) => count(x, n),
  Queue: () => new Box("queue"), Stack: () => new Box("stack"), Set: (n, x) => new Box("set", x ? [...items(x, n)] : []), PriorityQueue: () => new Box("heap"), MinHeap: () => new Box("heap"),
  reverse: (n, x) => new Arr([...items(x, n)].reverse(), x.from ?? 1), copy: (n, x) => new Arr([...items(x, n)], x.from ?? 1),
  sort: (n, x) => { items(x, n).sort((a, b) => (less(a, b, n) ? -1 : less(b, a, n) ? 1 : 0)); }, sorted: (n, x) => new Arr([...items(x, n)].sort((a, b) => (less(a, b, n) ? -1 : less(b, a, n) ? 1 : 0)), x.from ?? 1),
};
const RETURN = 1, BREAK = 2, CONTINUE = 3;

/**
 * Loads a program.
 *   watch(event)  { line, label, kind: "do" | "test" | "loop" | "return" | "call" | "back", value, vars(name), depth, func }: after each line with a label
 *                 (or every line with watchAll), and at every call and return
 *   limit         the number of steps after which the run is stopped
 * @returns {{ call(name, ...args): any, vars: Map, counts: Map<number, number>, printed: string[], steps: number, funcs }}
 */
export function load(source, { watch = null, watchAll = false, limit = 400000, seed = 1, given = {} } = {}) {
  const program = typeof source === "string" ? parse(source) : source, vars = new Map(Object.entries(given)), counts = new Map(), printed = [], api = { call, vars, counts, printed, steps: 0, funcs: program.funcs, natives: {} };
  let depth = 0, out, rnd = seed >>> 0 || 1;
  const random = () => { rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0; return rnd / 2 ** 32; };
  const step = (line) => { counts.set(line, (counts.get(line) ?? 0) + 1); if (++api.steps > limit) fail(line, "Program çok uzun sürdü: bitmeyen bir döngü ya da özyineleme olabilir.", "The program ran too long: maybe a loop or a recursion that never ends."); };
  const tell = (n, kind, env, value) => { if (watch && (watchAll || program.labels.has(n))) watch({ line: n, label: program.labels.get(n), kind, value, vars: (k) => (env.has(k) ? env.get(k) : vars.get(k)), env, depth, func: env.func }); };
  const lookup = (x, env) => {
    if (env.has(x.v)) return env.get(x.v); if (vars.has(x.v)) return vars.get(x.v);
    if (x.v === "NIL") return null; if (x.v === "true") return true; if (x.v === "false") return false; if (x.v === "infinity") return Infinity; if (x.v === "emptyset") return new Box("set"); if (["white", "gray", "black"].includes(x.v)) return x.v;
    return fail(x.n, `${x.v} adında bir değişken yok (ya da daha değeri yok).`, `There is no variable ${x.v} (or it has no value yet).`);
  };
  const slot = (a, i, n) => {
    if (a instanceof Map) return [a, i, true];
    if (typeof a === "string") a = new Arr([...a]);
    if (!(a instanceof Arr)) fail(n, a === undefined ? "Değeri olmayan bir şeyin öğesine bakılıyor." : `${write(a)} bir dizi değil.`, a === undefined ? "Looking at an element of something without a value." : `${write(a)} is not an array.`);
    if (a.names) { const k = a.names.indexOf(i); if (k < 0) fail(n, `${write(i)} diye bir köşe yok.`, `There is no vertex ${write(i)}.`); return [a.a, k]; }
    if (typeof i !== "number") fail(n, `Sıra bir sayı olmalı, ${write(i)} geldi.`, `An index must be a number, not ${write(i)}.`);
    if (!Number.isInteger(i)) fail(n, `Sıra bir tam sayı olmalı, ${write(i)} geldi: ⌊ ⌋ unutulmuş olabilir.`, `An index must be a whole number, not ${write(i)}: maybe ⌊ ⌋ is missing.`);
    if (i < a.from || i > a.to) fail(n, `Dizinin dışına çıkıldı: sıra ${write(i)}, dizi ${a.from}..${write(a.to)}.`, `Outside the array: index ${write(i)}, array ${a.from}..${write(a.to)}.`);
    return [a.a, i - a.from];
  };
  function ev(e, env) {
    switch (e.k) {
      case "lit": return e.v;
      case "name": return lookup(e, env);
      case "bin": return BIN[e.op](ev(e.a, env), ev(e.b, env), e.n);
      case "and": return truth(ev(e.a, env), e.n) && truth(ev(e.b, env), e.n);
      case "or": return truth(ev(e.a, env), e.n) || truth(ev(e.b, env), e.n);
      case "not": return !truth(ev(e.a, env), e.n);
      case "neg": return -num(ev(e.a, env), e.n);
      case "floor": return Math.floor(num(ev(e.a, env), e.n)); case "ceil": return Math.ceil(num(ev(e.a, env), e.n));
      case "tuple": return e.list.map((x) => ev(x, env));
      case "array": return new Arr(e.list.map((x) => ev(x, env)));
      case "set": { const s = new Box("set"); for (const x of e.list) push()(s, e.n, ev(x, env)); return s; }
      case "index": { const a = ev(e.a, env), i = ev(e.i, env), [l, k, map] = slot(a, i, e.n); return map ? l.get(i) : l[k]; }
      case "slice": { const a = ev(e.a, env), lo = num(ev(e.from, env), e.n), hi = num(ev(e.to, env), e.n); if (typeof a === "string") return a.slice(lo - 1, hi); if (hi < lo) return new Arr([]); slot(a, lo, e.n); slot(a, hi, e.n); return new Arr(a.a.slice(lo - a.from, hi - a.from + 1)); }
      case "new": return Arr.make(e.dims.map(([a, b]) => (b ? [num(ev(a, env), e.n), num(ev(b, env), e.n)] : [items(ev(a, env), e.n), null])));
      case "field": { const o = ev(e.a, env); if (o && typeof o === "object" && !(o instanceof Arr) && !(o instanceof Box) && !Array.isArray(o)) { if (!(e.f in o)) fail(e.n, `${e.f} alanı yok.`, `There is no field ${e.f}.`); return o[e.f]; } const f = FIELDS[e.f]; return f ? f(o, e.n) : fail(e.n, `${write(o)} değerinin ${e.f} alanı yok.`, `${write(o)} has no field ${e.f}.`); }
      case "call": return invoke(e, env);
      default: throw new Error(e.k);
    }
  }
  function invoke(e, env) {
    if (e.f.k === "field") {
      const o = ev(e.f.a, env), args = e.args.map((x) => ev(x, env)), m = o instanceof Box ? METHODS[e.f.f] : o instanceof Arr ? ARRAY[e.f.f] : null;
      if (!m) { if (e.f.f in FIELDS) return FIELDS[e.f.f](o, e.n); fail(e.n, `${write(o)} için ${e.f.f} diye bir işlem yok.`, `There is no operation ${e.f.f} for ${write(o)}.`); }
      return m(o, e.n, ...args);
    }
    if (e.f.k !== "name") fail(e.n, "Burada bir algoritmanın adı bekleniyordu.", "The name of an algorithm was expected here.");
    const name = e.f.v, args = e.args.map((x) => ev(x, env));
    if (program.funcs.has(name)) return call(name, args, e.n);
    if (api.natives[name]) return api.natives[name](...args);
    if (name === "print") { printed.push(args.map((x) => (typeof x === "string" ? x : write(x))).join(" ")); return undefined; }
    if (name === "random") { if (args.length < 2) return random(); const [a, b] = args; return a + Math.floor(random() * (b - a + 1)); }
    if (Object.hasOwn(BUILT, name)) { if (args.includes(undefined)) fail(e.n, `${name}: değeri olmayan bir öğe verildi.`, `${name} was given an element without a value.`); return BUILT[name](e.n, ...args); }
    const near = [...program.funcs.keys()].find((k) => k.toLowerCase() === name.toLowerCase());
    return fail(e.n, `${name} adında bir algoritma yok${near ? ` (${near} var: büyük küçük harf önemlidir)` : ""}.`, `There is no algorithm ${name}${near ? ` (there is ${near}: capitals matter)` : ""}.`);
  }
  function put(target, v, env) {
    if (target.k === "name") { if (!env.has(target.v) && vars.has(target.v)) vars.set(target.v, v); else env.set(target.v, v); return; }
    if (target.k === "tuple") { if (!Array.isArray(v) || v.length !== target.list.length) fail(target.n, `Sağ tarafta ${target.list.length} değer olmalı, ${write(v)} geldi.`, `The right side must give ${target.list.length} values, not ${write(v)}.`); target.list.forEach((x, i) => put(x, v[i], env)); return; }
    if (target.k === "index") { const a = ev(target.a, env), i = ev(target.i, env); if (a instanceof Arr && !a.names && i === a.to + 1 && a.grows) { a.a.push(v); return; } const [l, k, map] = slot(a, i, target.n); if (map) l.set(i, v); else l[k] = v; return; }
    const o = ev(target.a, env); if (!o || typeof o !== "object" || o instanceof Arr || o instanceof Box) fail(target.n, `${write(o)} değerinin ${target.f} alanı olamaz.`, `${write(o)} cannot have a field ${target.f}.`); o[target.f] = v;
  }
  function run(list, env) { for (const s of list) { const r = exec(s, env); if (r) return r; } return 0; }
  function exec(s, env) {
    if (s.k !== "repeat" && !s.quiet) step(s.n);
    switch (s.k) {
      case "set=": {
        const v = ev(s.e, env); if (v === undefined && s.e.k === "call") fail(s.n, "Bu algoritma bir değer döndürmüyor (return eksik olabilir).", "This algorithm returns no value (a return may be missing).");
        // "C[0..n] = 0" fills; a new array takes a single value for all its cells
        for (const x of s.to) if (x.k === "slice") fail(s.n, "Bir dizi parçasına değer verilemez; döngü kullanın.", "A part of an array cannot be assigned; use a loop.");
        for (const x of [...s.to].reverse()) put(x, v, env); if (!s.quiet) tell(s.n, "do", env); return 0;
      }
      case "swap": { const a = ev(s.a, env), b = ev(s.b, env); put(s.a, b, env); put(s.b, a, env); if (!s.quiet) tell(s.n, "do", env); return 0; }
      case "do": { const v = ev(s.e, env); if (!s.quiet) tell(s.n, "do", env, v); return 0; }
      case "if": { const c = truth(ev(s.c, env), s.n); tell(s.n, "test", env, c); return c ? run(s.yes, env) : s.no ? run(s.no, env) : 0; }
      case "while": for (;;) { const c = truth(ev(s.c, env), s.n); tell(s.n, "test", env, c); if (!c) return 0; const r = run(s.body, env); if (r === RETURN) return r; if (r === BREAK) return 0; step(s.n); }
      case "repeat": for (;;) { const r = run(s.body, env); if (r === RETURN) return r; if (r === BREAK) return 0; step(s.m); const c = truth(ev(s.c, env), s.m); tell(s.m, "test", env, c); if (c === s.stop) return 0; }
      case "for": {
        const a = num(ev(s.from, env), s.n), b = num(ev(s.to, env), s.n);
        for (let i = a; s.down ? i >= b : i <= b; i += s.down ? -1 : 1) { env.set(s.v, i); tell(s.n, "loop", env, true); const r = run(s.body, env); if (r === RETURN) return r; if (r === BREAK) return 0; i = env.get(s.v); step(s.n); }
        tell(s.n, "end", env, false); return 0;
      }
      case "each": { for (const x of [...items(ev(s.e, env), s.n)]) { put(s.v, x, env); tell(s.n, "loop", env, true); const r = run(s.body, env); if (r === RETURN) return r; if (r === BREAK) return 0; step(s.n); } tell(s.n, "end", env, false); return 0; }
      case "return": { out = s.e ? ev(s.e, env) : undefined; const mine = out; if (!s.quiet) tell(s.n, "return", env, mine); out = mine; return RETURN; }
      case "break": return BREAK; case "continue": return CONTINUE;
      default: throw new Error(s.k);
    }
  }
  function call(name, args = [], line = 0) {
    const f = program.funcs.get(name); if (!f) fail(line, `${name} adında bir algoritma yok.`, `There is no algorithm ${name}.`);
    if (args.length !== f.params.length) fail(line || f.n, `${name} ${f.params.length} değer ister (${f.params.join(", ")}), ${args.length} verildi.`, `${name} takes ${f.params.length} values (${f.params.join(", ")}), not ${args.length}.`);
    if (depth > 1500) fail(line || f.n, "Özyineleme çok derinleşti: temel durum eksik ya da hiç ulaşılmıyor.", "The recursion went too deep: the base case is missing or never reached.");
    const env = new Map(f.params.map((p, i) => [p, args[i]])); env.func = name; env.args = args; env.up = null;
    depth++; watch?.({ kind: "call", func: name, args, line: f.n, label: program.labels.get(f.n), env, vars: (k) => (env.has(k) ? env.get(k) : vars.get(k)), depth }); step(f.n);
    out = undefined; const r = run(f.body, env), v = r === RETURN ? out : undefined; out = undefined;
    watch?.({ kind: "back", func: name, args, value: v, line: f.n, env, vars: (k) => (env.has(k) ? env.get(k) : vars.get(k)), depth }); depth--;
    return v;
  }
  run(program.top, vars);
  api.call = (name, ...args) => call(name, args);
  return api;
}
