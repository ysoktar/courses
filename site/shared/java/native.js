// The library methods that cannot be written in Java itself: text, boxes, files, threads, sorting.
import { Arr, Box, Exit, intern, Str, WAIT } from "./run.js";
import { arith, convert, hashText, text } from "./values.js";
import { isPrim, P } from "./types.js";

const bits = new DataView(new ArrayBuffer(8));
export const hashDouble = (v) => { bits.setFloat64(0, v); return bits.getInt32(0) ^ bits.getInt32(4); };
const S = (s) => new Str(s);
const at = (m, s, i) => { if (i < 0 || i >= s.length) m.throwEx("StringIndexOutOfBoundsException", `Index ${i} out of bounds for length ${s.length}`); return s.charCodeAt(i); };
const sub = (m, s, a, b) => { if (a < 0 || b > s.length || a > b) m.throwEx("StringIndexOutOfBoundsException", `Range [${a}, ${b}) out of bounds for length ${s.length}`); return S(s.slice(a, b)); };
const need = (m, x) => { if (x === null) m.throwEx("NullPointerException"); return x; };
const code = (x) => (typeof x === "number" ? String.fromCodePoint(x) : x.s);
const regex = (r, f = "gu") => { try { return new RegExp(r, f); } catch { return new RegExp(r, f.replace("u", "")); } };
/** limit 0 drops empty strings at the end, a positive one stops after that many parts, a negative one keeps everything. */
function split(m, s, r, limit) {
  const l = [];
  let last = 0;
  for (const x of s.matchAll(regex(r))) { const end = x.index + x[0].length; if (limit > 0 && l.length === limit - 1) break; if (end === 0 || (!x[0] && x.index >= s.length)) continue; l.push(s.slice(last, x.index)); last = end; }
  l.push(s.slice(last));
  if (!limit) while (l.length > 1 && !l.at(-1)) l.pop();
  return new Arr(m.T.string, !limit && l.length === 1 && last && !l[0] ? [] : l.map(S));
}
const trimJ = (s) => s.replace(/^[\0- ]+|[\0- ]+$/g, "");
function parseWhole(m, s, radix, lo, hi) {
  if (s === null) m.throwEx("NumberFormatException", "Cannot parse null string");
  const t = s.s, d = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, radix), bad = () => m.throwEx("NumberFormatException", `For input string: "${t}"${radix !== 10 ? ` under radix ${radix}` : ""}`);
  if (!new RegExp(`^[-+]?[${d}]+$`, "i").test(t)) bad();
  let v = 0n;
  for (const c of t.replace(/^[-+]/, "").toLowerCase()) v = v * BigInt(radix) + BigInt(d.indexOf(c));
  if (t[0] === "-") v = -v;
  if (v < lo || v > hi) bad();
  return v;
}

/** Decimal digits of a double rounded half up to n places, as Java's formatter does. */
export function fixed(v, n) {
  const sign = v < 0 || Object.is(v, -0) ? "-" : "", [m, e] = Math.abs(v).toExponential().split("e"), d = m.replace(".", ""), point = Number(e) + 1;
  let whole = BigInt(d), scale = d.length - point; // value = whole / 10^scale
  if (scale > n) { const cut = 10n ** BigInt(scale - n), q = whole / cut; whole = q + (whole % cut * 2n >= cut ? 1n : 0n); scale = n; }
  const t = (whole * 10n ** BigInt(n - scale)).toString().padStart(n + 1, "0");
  return sign + (n ? `${t.slice(0, -n)}.${t.slice(-n)}` : t);
}
const group = (s) => s.replace(/^(-?)(\d+)/, (_, a, b) => a + b.replace(/\B(?=(\d{3})+$)/g, ","));
function* format(m, f, args) {
  if (f === null) m.throwEx("NullPointerException");
  let out = "", next = 0, last = 0;
  const re = /%(\d+\$)?([-#+ 0,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g;
  for (let x; (x = re.exec(f.s));) {
    const between = f.s.slice(last, x.index);
    if (between.includes("%")) m.throwEx("UnknownFormatConversionException", "Conversion = '%'");
    out += between; last = re.lastIndex;
    const [spec, idx, flags, width, prec, c] = x, w = Number(width ?? 0), p = prec ? Number(prec.slice(1)) : null;
    const pad = (s) => (flags.includes("-") ? s.padEnd(w) : flags.includes("0") && /^[-+]?\d/.test(s) ? (/^[-+]/.test(s) ? s[0] + s.slice(1).padStart(w - 1, "0") : s.padStart(w, "0")) : s.padStart(w));
    if (c === "n") { out += "\n"; continue; }
    if (c === "%") { out += pad("%"); continue; }
    if (!"bBhHsScCdoxXeEfgG".includes(c)) m.throwEx("UnknownFormatConversionException", `Conversion = '${c}'`);
    const i = idx ? parseInt(idx) - 1 : next++;
    if (!args || i >= args.a.length) m.throwEx("MissingFormatArgumentException", `Format specifier '${spec}'`);
    const v = args.a[i], bad = () => m.throwEx("IllegalFormatConversionException", `${c} != ${m.nameOf(v)}`), plus = (s) => (flags.includes("+") && s[0] !== "-" ? `+${s}` : flags.includes(" ") && s[0] !== "-" ? ` ${s}` : s);
    if (c === "s" || c === "S") { let s = yield* m.str(v); if (p !== null) s = s.slice(0, p); out += pad(c === "S" ? s.toUpperCase() : s); continue; }
    if (c === "b" || c === "B") { out += pad(String(v !== null && (!(v instanceof Box) || v.type !== "boolean" || v.v))); continue; }
    if (v === null) { out += pad("null"); continue; }
    if (c === "c" || c === "C") { if (!(v instanceof Box) || !["char", "int", "byte", "short"].includes(v.type)) bad(); const s = String.fromCharCode(v.v); out += pad(c === "C" ? s.toUpperCase() : s); continue; }
    if ("doxX".includes(c)) {
      if (!(v instanceof Box) || !["int", "long", "byte", "short"].includes(v.type)) bad();
      if (c === "d") { const s = String(v.v); out += pad(plus(flags.includes(",") ? group(s) : s)); } else { const n = BigInt.asUintN(v.type === "long" ? 64 : v.type === "int" ? 32 : v.type === "short" ? 16 : 8, BigInt(v.v)).toString(c === "o" ? 8 : 16); out += pad(c === "X" ? n.toUpperCase() : n); }
      continue;
    }
    if ("eEfgG".includes(c)) {
      if (!(v instanceof Box) || !["double", "float"].includes(v.type)) bad();
      const n = v.type === "float" ? Number(text(v.v, "float")) : v.v;
      let s;
      if (!Number.isFinite(n)) s = Number.isNaN(n) ? "NaN" : n > 0 ? "Infinity" : "-Infinity";
      else if (c === "f") { s = fixed(n, p ?? 6); if (flags.includes(",")) s = group(s); } else s = n.toExponential(p ?? 6).replace(/e([+-])(\d)$/, "e$10$2");
      out += pad(plus(c === "E" ? s.toUpperCase() : s));
      continue;
    }
    m.throwEx("UnknownFormatConversionException", `Conversion = '${c}'`);
  }
  if (f.s.slice(last).includes("%")) m.throwEx("UnknownFormatConversionException", "Conversion = '%'");
  return S(out + f.s.slice(last));
}

function* order(m, self, [arr, n, c]) {
  if (n < 2) return undefined;
  const cmp = m.method(m.D("Comparator"), "compare", 2), nat = m.method(m.D("Comparable"), "compareTo", 1), type = { k: "c", d: m.D("Comparable"), a: [] };
  const less = function* (a, b) { // is a > b?
    if (c) return (yield* m.invoke(cmp, c, [a, b])) > 0;
    if (a === null) m.npe("Cannot invoke \"java.lang.Comparable.compareTo(Object)\"");
    if (!m.instance(a, type)) m.castFail(a, type);
    if (a instanceof Str && b instanceof Str) return a.s > b.s;
    if (a instanceof Box && b instanceof Box && a.type === b.type) return a.v > b.v;
    if (a instanceof Str || a instanceof Box) m.castFail(need(m, b), { k: "c", d: m.classOf(a), a: [] });
    return (yield* m.invoke(nat, a, [b])) > 0;
  };
  let a = arr.a.slice(0, n), b = new Array(n);
  for (let w = 1; w < n; w *= 2) {
    for (let lo = 0; lo < n; lo += 2 * w) {
      const mid = Math.min(lo + w, n), hi = Math.min(lo + 2 * w, n);
      for (let i = lo, j = mid, k = lo; k < hi; k++) b[k] = i < mid && (j >= hi || !(yield* less(a[i], a[j]))) ? a[i++] : a[j++];
    }
    [a, b] = [b, a];
  }
  for (let i = 0; i < n; i++) arr.a[i] = a[i];
  return undefined;
}
function* deep(m, a) { if (a === null) return "null"; const l = []; for (const x of a.a) l.push(isPrim(a.e) ? text(x, a.e.n) : x instanceof Arr ? yield* deep(m, x) : yield* m.str(x)); return `[${l.join(", ")}]`; }
/** Object streams: a copy of everything that can be reached, with transient fields left out. */
function freeze(m, seen, o) {
  if (o === null || o instanceof Str || o instanceof Box) return { v: o };
  if (seen.has(o)) return seen.get(o);
  const x = { o };
  seen.set(o, x);
  if (o instanceof Arr) { x.e = o.e; x.a = isPrim(o.e) ? o.a.slice() : o.a.map((y) => freeze(m, seen, y)); return x; }
  if (o.name !== undefined) return x;
  const ser = { k: "c", d: m.D("Serializable"), a: [] };
  if ((!o.cls.lib || ["Object", "Thread"].includes(o.cls.name)) && (o.lam || !m.instance(o, ser))) m.throwEx("NotSerializableException", m.nameOf(o));
  x.f = [];
  for (const [f, v] of o.f) if (!f.mods.has("transient") && (f.owner.lib || m.T.subclass(f.owner, ser.d))) x.f.push([f, isPrim(f.type) ? { v } : freeze(m, seen, v)]);
  return x;
}
function* thaw(m, got, x) {
  if ("v" in x) return x.v;
  if (got.has(x)) return got.get(x);
  if (x.a) { const a = new Arr(x.e, []); got.set(x, a); for (const y of x.a) a.a.push(isPrim(x.e) ? y : yield* thaw(m, got, y)); return a; }
  if (!x.f) return x.o;
  const o = m.alloc(x.o.cls);
  o.env = x.o.env; got.set(x, o);
  let c = o.cls;
  while (c && m.T.subclass(c, m.D("Serializable"))) c = c.ext?.d;
  const ctor = c && !c.lib && c.ctors.find((k) => !k.params.length); // the first class above that is not Serializable is built in the usual way
  if (ctor) yield { m: ctor, self: o, args: [] };
  for (const [f, v] of x.f) o.f.set(f, yield* thaw(m, got, v));
  return o;
}
const math = (f) => (m, s, a) => f(...a);
const num = (to) => (m, s) => convert(s.v, s.type, to);
const boxed = (n) => ({ [`${n}.intValue`]: num("int"), [`${n}.longValue`]: num("long"), [`${n}.doubleValue`]: num("double"), [`${n}.toString`]: (m, s) => S(text(s.v, s.type)), [`${n}.equals`]: (m, s, [o]) => o instanceof Box && o.type === s.type && Object.is(o.v, s.v) });
const chr = (c) => String.fromCharCode(c);

export const NATIVE = {
  "Object.getClass": (m, s) => m.classObject(m.typeOf(s)),
  "Object.hashCode": (m, s) => m.hash(s),
  "Object.notify": (m, s) => m.notify(s, false), "Object.notifyAll": (m, s) => m.notify(s, true),
  "Object.wait": (m, s, [ms]) => m.waitOn(s, Number(ms)),
  "Object.clone": (m, s) => {
    if (s instanceof Arr) return new Arr(s.e, s.a.slice());
    if (!m.instance(s, { k: "c", d: m.D("Cloneable"), a: [] })) m.throwEx("CloneNotSupportedException", m.nameOf(s));
    const o = m.alloc(s.cls); for (const [f, v] of s.f) o.f.set(f, v); o.env = s.env; return o;
  },
  "Class.getName": (m, s) => S(m.typeName(s.of)), "Class.getSimpleName": (m, s) => S(m.T.show(s.of).replace("<anonymous class>", "")), "Class.isInstance": (m, s, [o]) => m.instance(o, s.of), "Class.getSuperclass": (m, s) => (s.of.d?.ext ? m.classObject(s.of.d.ext) : null),
  "Enum.name": (m, s) => intern(s.name), "Enum.ordinal": (m, s) => s.ord, "Enum.getDeclaringClass": (m, s) => m.classObject({ k: "c", d: s.cls.anon ? s.cls.ext.d : s.cls, a: [] }),
  "enum.values": (m, s, a, x) => new Arr({ k: "c", d: x.owner, a: [] }, m.statics.get(x.owner).values.slice()),
  "enum.valueOf": (m, s, [n], x) => m.statics.get(x.owner).values.find((o) => o.name === need(m, n).s) ?? m.throwEx("IllegalArgumentException", `No enum constant ${x.owner.path}.${n.s}`),
  "record.get": (m, s, a, x) => s.f.get(x.field),
  *"record.toString"(m, s) { const l = []; for (const f of s.cls.fields) if (f.comp) l.push(`${f.name}=${yield* m.show(s.f.get(f), f.type)}`); return S(`${s.cls.name}[${l.join(", ")}]`); },
  *"record.equals"(m, s, [o]) { if (!o || o.cls !== s.cls) return false; for (const f of s.cls.fields) if (f.comp) { const a = s.f.get(f), b = o.f.get(f); if (isPrim(f.type) ? !Object.is(a, b) : a !== b && (a === null || !(yield* m.invoke(m.method(m.object, "equals", 1), a, [b])))) return false; } return true; },
  *"record.hashCode"(m, s) { let h = 0; for (const f of s.cls.fields) if (f.comp) { const v = isPrim(f.type) ? m.box(s.f.get(f), f.type.n) : s.f.get(f); h = (Math.imul(31, h) + (v === null ? 0 : yield* m.invoke(m.method(m.object, "hashCode"), v, []))) | 0; } return h; },

  "String.length": (m, s) => s.s.length, "String.charAt": (m, s, [i]) => at(m, s.s, i), "String.isEmpty": (m, s) => !s.s, "String.isBlank": (m, s) => !s.s.trim(),
  "String.substring": (m, s, [a, b]) => sub(m, s.s, a, b ?? s.s.length), "String.indexOf": (m, s, [x, f]) => s.s.indexOf(code(x), f ?? 0), "String.lastIndexOf": (m, s, [x]) => s.s.lastIndexOf(code(x)),
  *"String.contains"(m, s, [x]) { return s.s.includes(yield* m.str(need(m, x))); }, "String.startsWith": (m, s, [x]) => s.s.startsWith(x.s), "String.endsWith": (m, s, [x]) => s.s.endsWith(x.s),
  "String.equals": (m, s, [o]) => o instanceof Str && o.s === s.s, "String.equalsIgnoreCase": (m, s, [o]) => o !== null && o.s.toLowerCase() === s.s.toLowerCase(), "String.hashCode": (m, s) => hashText(s.s),
  "String.compareTo": (m, s, [o]) => { const a = s.s, b = need(m, o).s; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a.charCodeAt(i) - b.charCodeAt(i); return a.length - b.length; },
  "String.toLowerCase": (m, s) => S(s.s.toLowerCase()), "String.toUpperCase": (m, s) => S(s.s.toUpperCase()), "String.trim": (m, s) => S(trimJ(s.s)), "String.strip": (m, s) => S(s.s.trim()), "String.concat": (m, s, [x]) => S(s.s + x.s),
  "String.repeat": (m, s, [n]) => { if (n < 0) m.throwEx("IllegalArgumentException", `count is negative: ${n}`); return S(s.s.repeat(Math.min(n, 100000))); },
  "String.replace": (m, s, [a, b]) => S(s.s.split(code(a)).join(code(b))), "String.replaceAll": (m, s, [r, b]) => S(s.s.replace(regex(r.s), b.s.replace(/\$(\d)/g, "$$$1"))), "String.matches": (m, s, [r]) => regex(`^(?:${r.s})$`, "u").test(s.s),
  "String.split": (m, s, [r]) => split(m, s.s, r.s, 0), "String.splitN": (m, s, [r, n]) => split(m, s.s, r.s, n),
  "String.bytes": (m, s, [cs]) => new Arr(P("byte"), cs.s.toUpperCase() === "UTF-8" ? [...new TextEncoder().encode(s.s)].map((b) => (b << 24) >> 24) : [...s.s].map((c) => (c.charCodeAt(0) < (cs.s === "US-ASCII" ? 128 : 256) ? (c.charCodeAt(0) << 24) >> 24 : 63))),
  "String.toCharArray": (m, s) => new Arr(P("char"), [...Array(s.s.length).keys()].map((i) => s.s.charCodeAt(i))), "String.intern": (m, s) => intern(s.s),
  *"String.valueOf"(m, s, [v], x) { const t = x.params[0].type; return S(isPrim(t) ? text(v, t.n) : t.k === "a" ? String.fromCharCode(...need(m, v).a) : yield* m.str(v)); },
  "String.format": (m, s, [f, a]) => format(m, f, a),

  ...boxed("Integer"), ...boxed("Long"), ...boxed("Double"), ...boxed("Float"), ...boxed("Short"), ...boxed("Byte"), ...boxed("Boolean"), ...boxed("Character"),
  "Boolean.booleanValue": (m, s) => s.v, "Character.charValue": (m, s) => s.v, "Double.hashCode": (m, s) => hashDouble(s.v),
  "Integer.parseInt": (m, s, [x, r]) => Number(parseWhole(m, x, r ?? 10, -2147483648n, 2147483647n)), "Long.parseLong": (m, s, [x]) => parseWhole(m, x, 10, -(2n ** 63n), 2n ** 63n - 1n),
  "Integer.toHexString": (m, s, [i]) => S((i >>> 0).toString(16)), "Integer.toBinaryString": (m, s, [i]) => S((i >>> 0).toString(2)),
  "Double.parseDouble": (m, s, [x]) => { const t = need(m, x).s.trim(); if (!t) m.throwEx("NumberFormatException", "empty String"); if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?[dDfF]?$/.test(t)) { if (t === "NaN") return NaN; m.throwEx("NumberFormatException", /^[-+]?\d*\.\d*\./.test(t) ? "multiple points" : `For input string: "${t}"`); } return parseFloat(t); },
  "Double.compare": (m, s, [a, b]) => (a < b ? -1 : a > b ? 1 : Object.is(a, b) ? 0 : Number.isNaN(a) ? 1 : Number.isNaN(b) ? -1 : Object.is(a, -0) ? -1 : 1),
  "Character.isLetter": (m, s, [c]) => /\p{L}/u.test(chr(c)), "Character.isDigit": (m, s, [c]) => /\p{Nd}/u.test(chr(c)), "Character.isWhitespace": (m, s, [c]) => /[\t-\r\x1c- ]/.test(chr(c)), "Character.isUpperCase": (m, s, [c]) => /\p{Lu}/u.test(chr(c)), "Character.isLowerCase": (m, s, [c]) => /\p{Ll}/u.test(chr(c)),
  "Character.toUpperCase": (m, s, [c]) => { const u = chr(c).toUpperCase(); return u.length === 1 ? u.charCodeAt(0) : c; }, "Character.toLowerCase": (m, s, [c]) => chr(c).toLowerCase().charCodeAt(0),

  ...Object.fromEntries(["sqrt", "pow", "floor", "ceil", "sin", "cos", "tan", "log", "log10", "exp", "hypot"].map((n) => [`Math.${n}`, math(Math[n])])),
  "Math.random": (m) => (m.rnd ?? Math.random)(), "Math.round": (m, s, [x]) => convert(Math.floor(x + 0.5), "double", "long"),
  "System.currentTimeMillis": (m) => BigInt(m.now + Math.floor(m.clock + m.count / 1e5)), "System.exit": (m, s, [c]) => { throw new Exit(c); }, "System.identityHashCode": (m, s, [o]) => (o ? m.hash(o) : 0),
  "System.arraycopy": (m, s, [a, i, b, j, n]) => { need(m, a); need(m, b); if (i < 0 || j < 0 || n < 0 || i + n > a.a.length || j + n > b.a.length) { const last = i < 0 || i + n > a.a.length; m.throwEx("ArrayIndexOutOfBoundsException", `arraycopy: last ${last ? "source" : "destination"} index ${last ? i + n : j + n} out of bounds for ${isPrim(a.e) ? a.e.n : "object array"}[${last ? a.a.length : b.a.length}]`); } const part = a.a.slice(i, i + n); for (let k = 0; k < n; k++) b.a[j + k] = part[k]; },

  *"Throwable.printStackTrace"(m, s) { m.print(2, yield* m.traceText(s)); },
  "Thread.start": (m, s) => { if (m.threadOf(s)) m.throwEx("IllegalThreadStateException"); const t = m.newThread(s, s.f.get(m.field(m.D("Thread"), "name")).s), d = m.classOf(s), run = m.lib.implementation.call(d.checker, d, m.method(m.D("Thread"), "run")); t.gen0 = () => m.start(run, s, []); m.ready(t); m.log(t, "start", null); },
  *"Thread.join"(m, s, [ms]) { const t = m.threadOf(s); if (!t || t.state === "TERMINATED") return; t.joiners.push(m.cur); m.cur.state = ms ? "TIMED_WAITING" : "WAITING"; if (ms) m.cur.wake = m.clock + Number(ms); m.log(m.cur, "join", s); yield WAIT; },
  "Thread.interrupt": (m, s) => { const t = m.threadOf(s); if (!t) return; t.interrupted = true; if (["WAITING", "TIMED_WAITING"].includes(t.state)) { t.state = "RUNNABLE"; t.wake = null; } },
  "Thread.isInterrupted": (m, s) => m.threadOf(s)?.interrupted ?? false, "Thread.interrupted": (m) => { const i = m.cur.interrupted; m.cur.interrupted = false; return i; },
  "Thread.isAlive": (m, s) => { const t = m.threadOf(s); return Boolean(t) && t.state !== "TERMINATED"; },
  "Thread.getState": (m, s) => { const d = m.D("Thread").inner.get("State"), n = m.threadOf(s)?.state ?? "NEW"; return (function* () { yield* m.init(d); return m.statics.get(d).values.find((o) => o.name === n); })(); },
  "Thread.currentThread": (m) => { if (!m.cur.obj) { const o = m.alloc(m.D("Thread")); o.f.set(m.field(m.D("Thread"), "name"), S(m.cur.name)); o.f.set(m.field(m.D("Thread"), "priority"), 5); m.cur.obj = o; } return m.cur.obj; },
  *"Thread.yield"(m) { m.cur.yielding = true; yield WAIT; }, "Thread.sleep": (m, s, [ms]) => m.sleep(Number(ms)), "Thread.threadId": (m, s) => { const t = m.threadOf(s); return !t || t === m.main ? 1n : BigInt(t.n + 20); },

  "Disk.read": (m, s, [p]) => (m.files.has(p.s) ? S(m.files.get(p.s)) : null), "Disk.write": (m, s, [p, t]) => { m.files.set(p.s, t.s); }, "Disk.append": (m, s, [p, t]) => { m.files.set(p.s, (m.files.get(p.s) ?? "") + t.s); }, "Disk.delete": (m, s, [p]) => m.files.delete(p.s) || m.dirs.delete(p.s), "Disk.stdin": (m) => S(m.stdin), "Disk.out": (m, s, [fd, t]) => m.print(fd, t.s),
  "Disk.list": (m) => new Arr(m.T.string, [...m.files.keys(), ...m.dirs].filter((x) => x !== ".").sort().map(S)), "Disk.isDir": (m, s, [p]) => m.dirs.has(p.s), "Disk.mkdir": (m, s, [p]) => { if (m.dirs.has(p.s) || m.files.has(p.s)) return false; m.dirs.add(p.s); return true; },

  "Disk.ofDouble": (m, s, [d]) => { bits.setFloat64(0, d); const a = [...Array(8).keys()].map((i) => bits.getUint8(i)); bits.setFloat32(0, d); for (let i = 0; i < 4; i++) a.push(bits.getUint8(i)); return S(String.fromCharCode(...a)); },
  "Disk.toDouble": (m, s, [t]) => { for (let i = 0; i < t.s.length; i++) bits.setUint8(i, t.s.charCodeAt(i)); return t.s.length === 8 ? bits.getFloat64(0) : bits.getFloat32(0); },
  "Disk.freeze": (m, s, [self, o]) => { const id = freeze(m, self.seen ??= new Map(), o); (m.blobs ??= []).push([self.seen, id]); return S(`${o === null ? "p" : `sr${m.nameOf(o)}`}#${m.blobs.length - 1}\xff`); },
  "Disk.thaw": (m, s, [self, r]) => { const [map, x] = m.blobs[Number(r.s.split("#")[1])]; void map; return thaw(m, self.got ??= new Map(), x); },
  "Arrays.order": order, "Arrays.sortPrim": (m, s, [a]) => { need(m, a).a.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)); }, "Arrays.boxed": (m, s, [a]) => new Arr(m.T.object, isPrim(a.e) ? a.a.map((x) => m.box(x, a.e.n)) : a.a),
  "Arrays.copy": (m, s, [a, i, j]) => { need(m, a); if (j < i) { if (i === 0) m.throwEx("NegativeArraySizeException", String(j)); m.throwEx("IllegalArgumentException", `${i} > ${j}`); } if (i < 0 || i > a.a.length) m.throwEx("ArrayIndexOutOfBoundsException", `Array index out of range: ${i}`); return new Arr(a.e, Array.from({ length: j - i }, (_, k) => (i + k < a.a.length ? a.a[i + k] : isPrim(a.e) ? (a.e.n === "boolean" ? false : a.e.n === "long" ? 0n : 0) : null))); },
  *"Arrays.deepToString"(m, s, [a]) { return S(yield* deep(m, a)); },
};
export { arith };
