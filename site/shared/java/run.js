// Runs a checked program. Every Java call is handed to a loop that keeps the call stack itself, so deep recursion, single
// steps and several threads all work the same way: a generator per call, and the loop decides whose turn it is.
import { P, isPrim } from "./types.js";
import { arith, BOX, convert, text, UNBOX, zero } from "./values.js";
import { NATIVE } from "./native.js";
import { SWING_NATIVE } from "./swing.js";

export class Obj { constructor(cls, id) { this.cls = cls; this.id = id; this.f = new Map(); this.env = null; this.mon = null; } }
export class Str { constructor(s) { this.s = s; } }
export class Box { constructor(cls, type, v) { this.cls = cls; this.type = type; this.v = v; } }
export class Arr { constructor(e, a) { this.e = e; this.a = a; this.mon = null; } }
/** A Java exception on its way up the stack. */
export class Thrown { constructor(o) { this.o = o; } }
export class Exit { constructor(code) { this.code = code; } }
const TICK = { tick: true }, STOP = { stop: true }, WAIT = { wait: true };
const BRK = { t: "b" }, CNT = { t: "c" }, RET = { t: "r" };

const interned = new Map();
export const pooled = (x) => interned.get(x.s) === x;
export const intern = (s) => { let x = interned.get(s); if (!x) interned.set(s, x = new Str(s)); return x; };

// ---- what can be computed without calling Java code
const KIDS = { paren: ["e"], unary: ["e"], binary: ["a", "b"], cond: ["c", "a", "b"], index: ["e", "i"], instanceof: ["e"], cast: ["e"], assign: ["a", "b"], incdec: ["e"], select: ["e"] };
function pure(e, cls) {
  if (e.pure !== undefined) return e.pure;
  let ok;
  if (e.const !== undefined) ok = true;
  else if (e.f?.mods.has("static")) ok = e.f.owner === cls;
  else if (["lit", "name", "this"].includes(e.k)) ok = true;
  else if (e.k === "binary" && e.concat) ok = [e.a, e.b].every((x) => pure(x, cls) && (isPrim(x.ty) || x.const !== undefined || (x.ty.k === "c" && x.ty.d.lib && x.ty.d.name === "String")));
  else if (e.k === "assign" && e.concat) ok = false;
  else if (e.k === "select" && e.e.k === "super") ok = true;
  else ok = KIDS[e.k] ? KIDS[e.k].every((q) => pure(e[q], cls)) : false;
  e.shared = (["assign", "incdec"].includes(e.k) && !strip(e.k === "assign" ? e.a : e.e).v) || (KIDS[e.k] ?? []).some((q) => e[q].shared);
  return (e.pure = ok);
}
const strip = (e) => (e.k === "paren" ? strip(e.e) : e);

export class Machine {
  /**
   * @param {{ user: object, lib: object, main: object }} prog
   * @param {{ stdin?: string, files?: Record<string,string>, args?: string[], limit?: number, trace?: boolean, onTick?: (m: Machine) => void, seed?: number, every?: number, now?: number, pick?: Function }} [opts]
   */
  constructor(prog, opts = {}) {
    this.prog = prog; this.user = prog.user; this.lib = prog.lib; this.T = prog.lib.T; this.opts = opts;
    this.out = []; this.outSize = 0; this.count = 0; this.limit = opts.limit ?? 3e6; this.clock = 0; this.ids = 0; this.exitCode = 0; this.status = "ready";
    this.statics = new Map(); this.classes = new Map(); this.is = new Map(); this.boxes = new Map(); this.threads = []; this.multi = false; this.events = [];
    this.files = new Map(Object.entries(opts.files ?? {})); this.dirs = new Set(["."]); this.stdin = opts.stdin ?? ""; this.now = opts.now ?? 1735689600000;
    this.rnd = opts.seed === undefined ? null : (() => { let x = (opts.seed * 2654435761 + 1) >>> 0; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; })();
    this.D = (n) => this.lib.tops.get(n);
    this.string = this.D("String"); this.object = this.D("Object");
    const t = this.main = this.newThread(null, "main");
    t.gen0 = () => this.launch(prog.main, prog.main.params.length ? [new Arr(this.T.string, (opts.args ?? []).map((s) => new Str(s)))] : []);
    this.ready(t);
  }

  // ---------------------------------------------------------------- objects
  alloc(d) { const o = new Obj(d, ++this.ids); for (let c = d; c; c = c.ext?.d) for (const f of c.fields) if (!f.mods.has("static")) o.f.set(f, isPrim(f.type) ? zero(f.type.n) : null); return o; }
  box(v, type) {
    if (type === "boolean" || (type !== "double" && type !== "float" && v >= -128 && v <= 127)) { const key = type + v; let b = this.boxes.get(key); if (!b) this.boxes.set(key, b = new Box(this.D(BOX[type]), type, v)); return b; }
    return new Box(this.D(BOX[type]), type, v);
  }
  classOf(o) { return o instanceof Str ? this.string : o.cls ?? this.object; }
  typeOf(o) { return o instanceof Arr ? { k: "a", e: o.e } : { k: "c", d: this.classOf(o), a: [] }; }
  instance(o, type) {
    if (o === null) return false;
    const t = this.T.erase(type);
    if (t.k === "c" && t.d === this.object) return true;
    if (o instanceof Arr) return this.T.sub(this.T.erase(this.typeOf(o)), t);
    if (t.k !== "c") return false;
    if (o.lam) return o.face === t.d || this.T.subclass(o.face, t.d);
    const c = this.classOf(o);
    let m = this.is.get(c);
    if (!m) this.is.set(c, m = new Map());
    if (!m.has(t.d)) m.set(t.d, this.T.subclass(c, t.d));
    return m.get(t.d);
  }
  className(d) { return d.pkg ? `${d.pkg}.${d.bin}` : d.bin; }
  typeName(t) { if (t.k === "a") { const c = { int: "I", long: "J", double: "D", float: "F", boolean: "Z", char: "C", byte: "B", short: "S" }; return `[${t.e.k === "a" ? this.typeName(t.e) : isPrim(t.e) ? c[t.e.n] : `L${this.typeName(this.T.erase(t.e))};`}`; } return isPrim(t) ? t.n : this.className(this.T.erase(t).d); }
  nameOf(o) { return o.lam ? `${this.className(o.fr.cls)}$$Lambda` : this.typeName(this.typeOf(o)); }
  classObject(type) { const n = this.typeName(this.T.erase(type)); let c = this.classes.get(n); if (!c) { c = this.alloc(this.D("Class")); c.of = this.T.erase(type); this.classes.set(n, c); } return c; }
  hash(o) { if (!o.hash) { this.hashes = (Math.imul(this.hashes ?? 0x2f1b3d5, 1103515245) + 12345) & 0x7fffffff; o.hash = this.hashes; } return o.hash; }

  // ---------------------------------------------------------------- exceptions
  field(d, name) { d.byName ??= new Map(d.fields.map((f) => [f.name, f])); return d.byName.get(name); }
  makeEx(name, msg) { const d = typeof name === "string" ? this.D(name) : name, o = this.alloc(d); if (msg !== undefined) o.f.set(this.field(this.D("Throwable"), "message"), msg === null ? null : new Str(msg)); o.trace = this.stack(); return o; }
  throwEx(name, msg) { throw new Thrown(this.makeEx(name, msg)); }
  stack() { return (this.cur?.frames ?? []).filter((f) => f.user && f.m).map((f) => ({ cls: f.cls.bin, m: f.m.isCtor ? "<init>" : f.m.name, line: f.line })).reverse(); }
  message(o) { const m = o.f.get(this.field(this.D("Throwable"), "message")); return m && m.s; }
  *traceText(o, start = "") {
    let s = start + (yield* this.str(o)) + "\n";
    for (const t of (o.trace ?? []).slice(0, 1024)) s += `\tat ${t.cls}.${t.m}(Main.java:${t.line})\n`;
    const c = o.f.get(this.field(this.D("Throwable"), "cause")), sup = o.f.get(this.field(this.D("Throwable"), "suppressed"));
    if (sup) for (const x of this.items(sup)) s += (yield* this.traceText(x, "\tSuppressed: "));
    return c && c !== o ? s + (yield* this.traceText(c, "Caused by: ")) : s;
  }
  castFail(o, t) {
    const a = this.nameOf(o), b = this.typeName(this.T.erase(t)), base = (n) => /^\[*L?java\./.test(n) || /^\[+[A-Z]$/.test(n), where = (n) => (base(n) ? "module java.base of loader 'bootstrap'" : "unnamed module of loader 'app'");
    this.throwEx("ClassCastException", `class ${a} cannot be cast to class ${b} (${base(a) === base(b) ? `${a} and ${b} are in ${where(a)}` : `${a} is in ${where(a)}; ${b} is in ${where(b)}`})`);
  }
  short(d) { return ["String", "Object"].includes(d.name) && d.lib ? d.name : this.className(d); }
  sig(m, on) { const n = (t) => (t.k === "a" ? `${n(t.e)}[]` : isPrim(t) ? t.n : this.short(this.T.erase(t).d)); return `${this.short(on?.k === "c" && on.d.lib && m.owner !== this.object ? on.d : m.owner)}.${m.name}(${m.params.map((p) => n(p.type)).join(", ")})`; }
  why(e) { // the part of a NullPointerException message that says what was null
    const in_ = (x) => {
      x = strip(x);
      if (x.k === "cast") return in_(x.e);
      if (x.const !== undefined) return String(x.const);
      if (x.v) return x.v.name;
      if (x.f) return x.f.mods.has("static") ? `${this.className(x.f.owner)}.${x.f.name}` : x.k === "name" ? `this.${x.f.name}` : `${in_(x.e)}.${x.f.name}`;
      if (x.k === "this") return "this";
      if (x.k === "call") return this.sig(x.m, x.e?.ty);
      if (x.k === "index") return `${in_(x.e)}[${in_(x.i)}]`;
      return "...";
    };
    const x = strip(e), y = x.k === "cast" ? strip(x.e) : x;
    if (y.k === "lit") return "";
    return y.k === "call" ? ` because the return value of "${this.sig(y.m, y.e?.ty)}" is null` : y.v || y.f || y.k === "index" ? ` because "${in_(y)}" is null` : "";
  }
  npe(what, e) { this.throwEx("NullPointerException", e ? what + this.why(e) : what); }

  // ---------------------------------------------------------------- values
  /** Boxing, unboxing and widening. */
  conv(v, from, to, e) {
    if (isPrim(to)) {
      if (isPrim(from)) return convert(v, from.n, to.n);
      if (v === null) { const u = this.T.unbox(from) ?? to; this.npe(`Cannot invoke "java.lang.${BOX[u.n]}.${u.n}Value()"`, e); }
      if (!(v instanceof Box)) this.castFail(v, this.T.box(to));
      return convert(v.v, v.type, to.n);
    }
    if (!isPrim(from)) return v;
    const n = to.k === "c" && to.d.lib && UNBOX[to.d.name];
    return n ? this.box(convert(v, from.n, n), n) : this.box(v, from.n);
  }
  after(e, v) { // the cast that generic members need, then the conversion the context asks for
    if (e.cast && v !== null && !this.instance(v, e.cast)) this.castFail(v, e.cast);
    return e.to ? this.conv(v, e.ty, e.to, e) : v;
  }
  constant(e) { if (e.cv === undefined) e.cv = typeof e.const === "string" ? intern(e.const) : e.const; return e.to ? this.conv(e.cv, e.ty, e.to, e) : e.cv; }
  text(v, type) { return isPrim(type) ? text(v, type.n) : v === null ? "null" : v.s; }
  binary(e, a, b) {
    if (e.refs) return (a === b) === (e.op === "==");
    const r = arith(e.op, e.type, a, b);
    if (r === undefined) this.throwEx("ArithmeticException", "/ by zero");
    return r;
  }
  outer(fr, hops) { let o = fr.self, c = fr.cls; for (let i = 0; i < hops; i++) { o = o.env.get(c).outer; c = c.outer; } return o; }
  getVar(fr, v) {
    if (fr.vars.has(v)) return fr.vars.get(v);
    if (fr.up?.has(v)) return fr.up.get(v);
    return undefined;
  }
  element(e, a, i, set) {
    if (a === null) { const t = e.ty; this.npe(`Cannot ${set ? "store to" : "load from"} ${isPrim(t) ? (t.n === "byte" || t.n === "boolean" ? "byte/boolean" : t.n) : "object"} array`, e.e); }
    if (i < 0 || i >= a.a.length) this.throwEx("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${a.a.length}`);
    return a.a[i];
  }
  newArray(type, sizes, at = 0) {
    const n = sizes[at];
    if (n < 0) this.throwEx("NegativeArraySizeException", String(n));
    if (n > 2e6) this.throwEx("OutOfMemoryError", "Java heap space");
    const e = this.T.erase(type.e);
    return new Arr(e, at + 1 < sizes.length ? Array.from({ length: n }, () => this.newArray(type.e, sizes, at + 1)) : new Array(n).fill(isPrim(e) ? zero(e.n) : null));
  }
  store(e, fr, ref, v) { // e: the variable; ref: its object, or [array, index]
    if (e.v) { fr.vars.set(e.v, v); return; }
    if (e.f) { if (e.f.mods.has("static")) this.statics.get(e.f.owner).f.set(e.f, v); else { if (ref === null) this.npe(`Cannot assign field "${e.f.name}"`, e.e); ref.f.set(e.f, v); } return; }
    const [a, i] = ref;
    this.element(e, a, i, true);
    if (v !== null && !isPrim(a.e) && !this.instance(v, a.e)) this.throwEx("ArrayStoreException", this.nameOf(v));
    a.a[i] = v;
  }
  load(e, fr, ref) {
    if (e.v) return this.getVar(fr, e.v);
    if (e.f) { if (e.f.mods.has("static")) return this.statics.get(e.f.owner).f.get(e.f); if (ref === null) this.npe(`Cannot read field "${e.f.name}"`, e.e); return ref.f.get(e.f); }
    return this.element(e, ref[0], ref[1]);
  }
  /** x op= y and x++ : the new value of the variable. */
  step(type, prim, op, bin, old, b, from) {
    const a = isPrim(type) ? old : this.conv(old, type, P(prim)), r = arith(op, bin, convert(a, prim, bin), b);
    if (r === undefined) this.throwEx("ArithmeticException", "/ by zero");
    const v = convert(r, bin, prim);
    void from;
    return isPrim(type) ? v : this.box(v, prim);
  }

  // ---------------------------------------------------------------- expressions without calls
  ev(e, fr) { return e.const !== undefined ? this.constant(e) : this.after(e, this.ev0(e, fr)); }
  ev0(e, fr) {
    switch (e.k) {
      case "lit": return null;
      case "paren": return this.ev(e.e, fr);
      case "this": return this.outer(fr, e.hops);
      case "name": return e.v ? this.getVar(fr, e.v) : this.load(e, fr, e.f.mods.has("static") ? null : e.hops ? this.outer(fr, e.hops) : fr.self);
      case "select": {
        if (e.f?.mods.has("static")) return this.load(e, fr);
        const o = e.e.k === "super" ? fr.self : this.ev(e.e, fr);
        if (e.length) { if (o === null) this.npe("Cannot read the array length", e.e); return o.a.length; }
        return this.load(e, fr, o);
      }
      case "index": { const a = this.ev(e.e, fr), i = this.ev(e.i, fr); return this.element(e, a, i); }
      case "unary": { const v = this.ev(e.e, fr), t = e.ty.n; return e.op === "!" ? !v : e.op === "-" ? (t === "int" ? -v | 0 : t === "long" ? BigInt.asIntN(64, -v) : -v) : e.op === "~" ? ~v : v; }
      case "binary": {
        if (e.concat) return new Str(this.text(this.ev(e.a, fr), e.a.to ?? e.a.ty) + this.text(this.ev(e.b, fr), e.b.to ?? e.b.ty));
        const a = this.ev(e.a, fr);
        if (e.op === "&&") return a && this.ev(e.b, fr);
        if (e.op === "||") return a || this.ev(e.b, fr);
        return this.binary(e, a, this.ev(e.b, fr));
      }
      case "cond": return this.ev(this.ev(e.c, fr) ? e.a : e.b, fr);
      case "instanceof": return this.test(e, fr, this.ev(e.e, fr));
      case "cast": return this.cast(e, this.ev(e.e, fr));
      case "assign": {
        const x = strip(e.a), ref = this.ref(x, fr);
        if (e.op === "=") { const v = this.ev(e.b, fr); this.store(x, fr, ref, v); return v; }
        const old = this.load(x, fr, ref), v = this.step(e.a.ty, e.prim, e.bin, e.type, old, this.ev(e.b, fr));
        this.store(x, fr, ref, v);
        return v;
      }
      case "incdec": { const x = strip(e.e), ref = this.ref(x, fr), old = this.load(x, fr, ref), v = this.inc(e, old); this.store(x, fr, ref, v); return e.prefix ? v : old; }
      default: throw new Error(`ev ${e.k}`);
    }
  }
  inc(e, old) { if (old === null) this.npe(`Cannot invoke "java.lang.${BOX[e.prim]}.${e.prim}Value()"`, e.e); const t = ["long", "float", "double"].includes(e.prim) ? e.prim : "int"; return this.step(e.e.ty, e.prim, e.op === "++" ? "+" : "-", t, old, t === "long" ? 1n : 1); }
  ref(x, fr) {
    if (x.v || x.f?.mods.has("static")) return null;
    if (x.k === "name") return this.outer(fr, x.hops);
    if (x.k === "select") return x.e.k === "super" ? fr.self : this.ev(x.e, fr);
    return [this.ev(x.e, fr), this.ev(x.i, fr)];
  }
  test(e, fr, v) { const r = this.instance(v, e.target); if (r && e.v) fr.vars.set(e.v, v); return r; }
  cast(e, v) {
    const t = e.target;
    if (isPrim(t) || isPrim(e.e.to ?? e.e.ty)) return this.conv(v, e.e.to ?? e.e.ty, t, e.e);
    if (v !== null && !this.instance(v, t)) this.castFail(v, t);
    return v;
  }

  // ---------------------------------------------------------------- expressions that may call
  *gx(e, fr) {
    if (e.const !== undefined) return this.constant(e);
    if (pure(e, fr.cls) && !(this.multi && e.shared && fr.user)) return this.after(e, this.ev0(e, fr));
    return this.after(e, yield* this.gx0(e, fr));
  }
  *gref(x, fr) {
    if (x.v) return null;
    if (x.f?.mods.has("static")) { yield* this.init(x.f.owner); return null; }
    if (x.k === "name") return this.outer(fr, x.hops);
    if (x.k === "select") return x.e.k === "super" ? fr.self : yield* this.gx(x.e, fr);
    const a = yield* this.gx(x.e, fr);
    return [a, yield* this.gx(x.i, fr)];
  }
  *gx0(e, fr) {
    switch (e.k) {
      case "paren": return yield* this.gx(e.e, fr);
      case "name": yield* this.init(e.f.owner); return this.load(e, fr, null);
      case "select": {
        if (e.f?.mods.has("static")) { yield* this.init(e.f.owner); return this.load(e, fr, null); }
        const o = yield* this.gx(e.e, fr);
        if (e.length) { if (o === null) this.npe("Cannot read the array length", e.e); return o.a.length; }
        return this.load(e, fr, o);
      }
      case "index": { const a = yield* this.gx(e.e, fr), i = yield* this.gx(e.i, fr); return this.element(e, a, i); }
      case "unary": { const v = yield* this.gx(e.e, fr), t = e.ty.n; return e.op === "!" ? !v : e.op === "-" ? (t === "int" ? -v | 0 : t === "long" ? BigInt.asIntN(64, -v) : -v) : e.op === "~" ? ~v : v; }
      case "binary": {
        if (e.concat) { const a = yield* this.show(yield* this.gx(e.a, fr), e.a.to ?? e.a.ty); return new Str(a + (yield* this.show(yield* this.gx(e.b, fr), e.b.to ?? e.b.ty))); }
        const a = yield* this.gx(e.a, fr);
        if (e.op === "&&") return a && (yield* this.gx(e.b, fr));
        if (e.op === "||") return a || (yield* this.gx(e.b, fr));
        return this.binary(e, a, yield* this.gx(e.b, fr));
      }
      case "cond": return yield* this.gx((yield* this.gx(e.c, fr)) ? e.a : e.b, fr);
      case "instanceof": return this.test(e, fr, yield* this.gx(e.e, fr));
      case "cast": return this.cast(e, yield* this.gx(e.e, fr));
      case "assign": {
        const x = strip(e.a), ref = yield* this.gref(x, fr);
        if (e.op === "=") { const v = yield* this.gx(e.b, fr); if (this.multi && fr.user && !x.v) yield TICK; this.store(x, fr, ref, v); return v; }
        const old = this.load(x, fr, ref), b = yield* this.gx(e.b, fr), v = e.concat ? new Str((old === null ? "null" : old.s) + (yield* this.show(b, e.b.to ?? e.b.ty))) : this.step(e.a.ty, e.prim, e.bin, e.type, old, b);
        if (this.multi && fr.user && !x.v) yield TICK;
        this.store(x, fr, ref, v);
        return v;
      }
      case "incdec": { const x = strip(e.e), ref = yield* this.gref(x, fr), old = this.load(x, fr, ref), v = this.inc(e, old); if (this.multi && fr.user && !x.v) yield TICK; this.store(x, fr, ref, v); return e.prefix ? v : old; }
      case "newarray": { const s = []; for (const q of e.sizes) s.push(yield* this.gx(q, fr)); return this.newArray(e.ty, s); }
      case "arrayinit": { const a = []; for (const q of e.items) a.push(yield* this.gx(q, fr)); return new Arr(this.T.erase(e.ty.e), a); }
      case "classlit": return this.classObject(e.target);
      case "lambda": return this.lambda(e, fr);
      case "mref": {
        if (!e.recv) return this.lambda(e.lam, fr);
        const r = yield* this.gx(e.e, fr);
        if (r === null) this.throwEx("NullPointerException");
        const l = this.lambda(e.lam, fr);
        l.up.set(e.recv, r);
        return l;
      }
      case "switchx": { const r = yield* this.switching(e, fr); void r; const v = fr.yielded; return v; }
      case "call": return yield* this.call(e, fr);
      case "new": return yield* this.create(e, fr);
      default: throw new Error(`gx ${e.k}`);
    }
  }
  lambda(e, fr) { const o = new Obj(this.object, ++this.ids); o.lam = e; o.fr = fr; o.up = fr.up ? new Map([...fr.up, ...fr.vars]) : new Map(fr.vars); o.face = e.fn.d; o.sam = e.fn.m; return o; }
  *args(list, m, va, fr) {
    const a = [];
    for (const x of list) a.push(yield* this.gx(x, fr));
    if (va < 0) return a;
    return [...a.slice(0, va), new Arr(this.T.erase(m.params.at(-1).type.e), a.slice(va))];
  }
  *call(e, fr) {
    const { m } = e;
    let self = null;
    if (e.mode === "static") { if (e.e && !e.onType && !pure(e.e, fr.cls)) yield* this.gx(e.e, fr); } else if (e.mode === "super") self = e.e.of ? this.outer(fr, e.hops ?? 0) : fr.self;
    else self = e.e ? yield* this.gx(e.e, fr) : this.outer(fr, e.hops);
    const args = yield* this.args(e.args, m, e.va ?? -1, fr);
    if (e.mode === "static") yield* this.init(m.owner);
    else if (self === null) this.npe(`Cannot invoke "${this.sig(m, e.e?.ty)}"`, e.e);
    return yield* this.invoke(m, self, args, e.mode === "virtual");
  }
  /** Finds the code for m and runs it. */
  *invoke(m, self, args, virtual = true) {
    if (self && virtual) {
      if (self.lam) {
        if (m.mods.has("abstract") && !this.object.methods.some((o) => o.mods.has("public") && o.name === m.name && o.params.length === m.params.length)) return yield { lam: self, args };
        if (m.mods.has("abstract")) m = this.object.methods.find((o) => o.name === m.name && o.params.length === m.params.length);
      } else {
        const d = this.classOf(self), impl = this.lib.implementation.call(d.checker, d, m);
        if (!impl) this.throwEx("ClassCastException", `class ${this.nameOf(self)} cannot be cast to class ${this.className(m.owner)}`);
        m = impl;
      }
    }
    if (m.native) {
      const f = NATIVE[m.native] ?? SWING_NATIVE[m.native];
      if (!f) throw new Error(`native ${m.native}`);
      const r = f(this, self, args, m);
      return r && typeof r.next === "function" && !(r instanceof Obj) ? yield* r : r;
    }
    return yield { m, self, args };
  }
  string2(s) { return new Str(s); }
  method(d, name, n = 0) { for (let c = d; c; c = c.ext?.d) { const m = c.methods.find((x) => x.name === name && x.params.length === n); if (m) return m; } return null; }
  *str(o) { // String.valueOf
    if (o === null) return "null";
    if (o instanceof Str) return o.s;
    if (o instanceof Box) return text(o.v, o.type);
    const r = yield* this.invoke(this.method(this.object, "toString"), o, []);
    return r === null ? "null" : r.s;
  }
  *show(v, type) { return isPrim(type) ? text(v, type.n) : yield* this.str(v); }

  // ---------------------------------------------------------------- new
  *create(e, fr) {
    const d = e.cd;
    if (e.outer) { const o = yield* this.gx(e.outer, fr); if (o === null) this.throwEx("NullPointerException"); return yield* this.build(d, e.ctor, yield* this.args(e.args, e.ctor.m, e.ctor.va, fr), o, null); }
    const args = e.ctor ? yield* this.args(e.args, e.ctor.m, e.ctor.va, fr) : [];
    yield* this.init(d);
    return yield* this.build(d, e.ctor, args, d.isStatic ? null : d.anon || d.local ? fr.self && this.outer(fr, d.anon ? 0 : e.hops) : this.outer(fr, e.hops), d.anon || d.local || this.localSuper(d) ? fr : null);
  }
  decode(bytes, cs) { const u = Uint8Array.from(bytes, (b) => b & 255), n = cs ? cs.f.get(this.field(cs.cls, "n")).s.toUpperCase() : "UTF-8"; return n === "UTF-8" ? new TextDecoder("utf-8", { ignoreBOM: true }).decode(u) : n === "ISO-8859-1" || n === "US-ASCII" ? String.fromCharCode(...u) : new TextDecoder(n).decode(u); }
  localSuper(d) { for (let c = d.ext?.d; c; c = c.ext?.d) if (c.local || c.anon) return true; return false; }
  *build(d, ctor, args, outer, fr) {
    if (d.name === "String" && d.lib) return new Str(args.length ? (args[0] instanceof Arr ? (args[0].e.n === "byte" ? this.decode(args[0].a, args[1]) : String.fromCharCode(...args[0].a)) : args[0].s) : "");
    if (d.name === "Object" && d.lib) return new Obj(d, ++this.ids);
    const o = this.alloc(d), up = fr && (fr.up ? new Map([...fr.up, ...fr.vars]) : new Map(fr.vars));
    for (let c = d, out = outer; c; c = c.ext?.d) {
      if (c.isStatic && !up) continue;
      o.env ??= new Map();
      if (c !== d && !c.isStatic) { let q = o, k = d; while (q && !(k && this.T.subclass(k, c.outer) && q !== o)) { const n = q.env?.get(k); q = n?.outer ?? null; k = k?.outer; if (!q) break; } out = q ?? outer; }
      o.env.set(c, { outer: c.isStatic ? null : out, vars: up });
    }
    if (this.T.subclass(d, this.D("Throwable"))) o.trace = this.stack();
    if (d.anon) { if (ctor) yield { m: ctor.m, self: o, args }; yield { inits: d, self: o }; } else yield { m: ctor.m, self: o, args };
    return o;
  }

  // ---------------------------------------------------------------- class initialisation
  *init(d) {
    const s = this.statics.get(d);
    if (s && (s.done || s.by === this.cur)) return;
    if (s) { while (!s.done) { this.cur.state = "BLOCKED"; s.waiting.push(this.cur); yield WAIT; } return; }
    const st = { f: new Map(), done: false, by: this.cur, waiting: [] };
    this.statics.set(d, st);
    for (const f of d.fields) if (f.mods.has("static")) st.f.set(f, f.const !== undefined ? this.fieldConst(f) : isPrim(f.type) ? zero(f.type.n) : null);
    if (d.ext) yield* this.init(d.ext.d);
    if (d.inits.some((i) => i.static)) {
      try { yield { inits: d, self: null, static: true }; } catch (x) {
        if (!(x instanceof Thrown) || this.instance(x.o, { k: "c", d: this.D("Error"), a: [] })) throw x;
        const o = this.makeEx("ExceptionInInitializerError"); o.f.set(this.field(this.D("Throwable"), "cause"), x.o); throw new Thrown(o);
      }
    }
    st.done = true;
    for (const t of st.waiting) t.state = "RUNNABLE";
  }
  fieldConst(f) { const v = typeof f.const === "string" ? intern(f.const) : f.const; return isPrim(f.type) || typeof f.const === "string" ? v : this.conv(v, f.init.ty, f.type); }

  // ---------------------------------------------------------------- frames
  frame(m, cls, self, line) { const env = self?.env?.get(cls); return { m, cls, self, vars: new Map(), up: env?.vars ?? null, user: !cls.lib, line, id: ++this.ids }; }
  /** The generator that runs a call, and its frame. */
  start(m, self, args) {
    const c = m.owner.checker;
    if (!m.checked) { c.body(m); if (c.errors.length + (c.lib ? 0 : c.flow.length)) throw new Error(`library: ${[...c.errors, ...c.flow][0].message}`); }
    const fr = this.frame(m, m.owner, self, m.line);
    m.vars?.forEach((v, i) => fr.vars.set(v, args[i]));
    fr.gen = m.isCtor ? this.ctor(m, fr, args) : m.mods.has("synchronized") ? this.locked(m, fr) : this.body(m.body, fr);
    return fr;
  }
  startLambda(l, args) {
    const { lam: e, fr: from } = l, fr = { m: e.lamM ??= { name: "lambda", params: [], vars: e.vars, lambda: true }, cls: from.cls, self: from.self, vars: new Map(), up: l.up, user: from.user, line: e.line, id: ++this.ids };
    e.vars.forEach((v, i) => fr.vars.set(v, args[i]));
    fr.gen = e.body.k === "block" ? this.body(e.body, fr) : this.lambdaValue(e.body, fr);
    return fr;
  }
  *lambdaValue(e, fr) { if (++this.count > this.limit) yield STOP; if (fr.user && this.ticking) yield TICK; return yield* this.gx(e, fr); }
  startInits(q) {
    const d = q.inits, fr = this.frame({ name: q.static ? "<clinit>" : "<init>", isCtor: !q.static, params: [], vars: [] }, d, q.self, d.line);
    d.checker.initCode(d);
    fr.gen = this.inits(d, fr, Boolean(q.static));
    return fr;
  }
  *body(b, fr) { fr.ret = undefined; if (yield* this.st(b, fr)) return fr.ret; return undefined; }
  *locked(m, fr) {
    let o = fr.self;
    if (!o) o = this.classObject({ k: "c", d: m.owner, a: [] });
    yield* this.enter(o);
    try { return yield* this.body(m.body, fr); } finally { this.leave(o); }
  }
  *ctor(m, fr, args) {
    const d = m.owner, self = fr.self;
    if (m.record) { d.fields.filter((f) => f.comp).forEach((f, i) => self.f.set(f, args[i])); return; }
    const list = m.body?.body ?? [], first = list[0]?.k === "ctorcall" ? list[0] : null, sup = first ? first.ctor : m.superCtor;
    if (first) { fr.line = first.line; if (fr.user && this.ticking) yield TICK; }
    if (sup && !(sup.m.owner.lib && sup.m.owner.name === "Object")) { const a = first ? yield* this.args(first.args, sup.m, sup.va, fr) : yield* this.args([], sup.m, sup.va, fr); yield { m: sup.m, self, args: a }; }
    if (first?.which !== "this") yield* this.inits(d, fr, false);
    for (let i = first ? 1 : 0; i < list.length; i++) if (yield* this.st(list[i], fr)) break;
    if (m.compact) d.fields.filter((f) => f.comp).forEach((f, i) => self.f.set(f, fr.vars.get(m.vars[i])));
  }
  *inits(d, fr, isStatic) {
    const st = isStatic ? this.statics.get(d).f : null;
    d.checker.initCode(d);
    for (const i of d.inits) {
      if (i.static !== isStatic) continue;
      if (i.constants) {
        const all = [];
        for (const [n, c] of d.node.constants.entries()) {
          fr.line = c.line;
          const a = yield* this.args(c.args, c.ctor.m, c.ctor.va, fr), cd = c.cd ?? d, o = this.alloc(cd);
          o.name = c.name; o.ord = n; o.env = new Map([[d, { outer: null, vars: null }], [cd, { outer: null, vars: null }]]);
          yield { m: c.ctor.m, self: o, args: a };
          if (c.cd) yield { inits: c.cd, self: o };
          st.set(d.fields.find((f) => f.constant === c), o); all.push(o);
        }
        this.statics.get(d).values = all;
      } else if (i.field) {
        if (isStatic && i.field.const !== undefined) continue;
        fr.line = i.field.line;
        if (fr.user && this.ticking) yield TICK;
        const v = yield* this.gx(i.field.init, fr);
        if (isStatic) st.set(i.field, v); else fr.self.f.set(i.field, v);
      } else yield* this.st(i.body, fr);
    }
  }

  // ---------------------------------------------------------------- statements: undefined, or how they ended
  get ticking() { return this.multi || this.opts.trace; }
  *st(s, fr) {
    if (s.k === "block") { for (const x of s.body) { const r = yield* this.st(x, fr); if (r) return r; } return undefined; }
    fr.line = s.line;
    if (++this.count > this.limit) yield STOP;
    if (fr.user && s.k !== "try" && s.k !== "while" && s.k !== "for" && s.k !== "do" && s.k !== "foreach" && s.k !== "localclass" && s.k !== "label" && s.k !== "empty" && this.ticking) yield TICK;
    switch (s.k) {
      case "expr": if (pure(s.e, fr.cls) && !(this.multi && s.e.shared)) this.ev(s.e, fr); else yield* this.gx(s.e, fr); return undefined;
      case "local":
        for (const [i, q] of s.vars.entries()) { if (q.init) { const v = yield* this.gx(q.init, fr); fr.vars.set(s.vs[i], v); } else fr.vars.delete(s.vs[i]); }
        return undefined;
      case "if": if (yield* this.gx(s.c, fr)) return yield* this.st(s.a, fr); return s.b ? yield* this.st(s.b, fr) : undefined;
      case "return": fr.ret = s.e ? yield* this.gx(s.e, fr) : undefined; return RET;
      case "while": for (;;) { if (yield* this.turn(s.c.line ?? s.line, fr)); if (!(yield* this.gx(s.c, fr))) return undefined; const r = this.end(yield* this.st(s.body, fr), s); if (r) return r === BRK ? undefined : r; }
      case "do": for (;;) { const r = this.end(yield* this.st(s.body, fr), s); if (r) return r === BRK ? undefined : r; yield* this.turn(s.c.line ?? s.line, fr); if (!(yield* this.gx(s.c, fr))) return undefined; }
      case "for":
        if (fr.user && this.ticking && s.init.length) yield TICK;
        for (const i of s.init) yield* i.k === "local" ? this.locals(i, fr) : this.gx(i.e, fr);
        for (;;) {
          yield* this.turn(s.line, fr);
          if (s.c && !(yield* this.gx(s.c, fr))) return undefined;
          const r = this.end(yield* this.st(s.body, fr), s);
          if (r) return r === BRK ? undefined : r;
          fr.line = s.line;
          for (const u of s.update) yield* this.gx(u.e, fr);
        }
      case "foreach": return yield* this.each(s, fr);
      case "break": return s.label ? { t: "b", label: s.label } : BRK;
      case "continue": return s.label ? { t: "c", label: s.label } : CNT;
      case "throw": { const o = yield* this.gx(s.e, fr); if (o === null) this.npe("Cannot throw exception", s.e); throw new Thrown(o); }
      case "try": return yield* this.trying(s, fr);
      case "switch": { const r = yield* this.switching(s.e, fr); return r === BRK ? undefined : r; }
      case "yield": fr.yielded = yield* this.gx(s.e, fr); return { t: "y" };
      case "arrowvalue": { const v = yield* this.gx(s.e, fr); if (!s.sw.isExpr) return undefined; fr.yielded = v; return { t: "y" }; }
      case "label": { const r = yield* this.st(s.body, fr); return r?.t === "b" && r.label === s.name ? undefined : r; }
      case "sync": { const o = yield* this.gx(s.e, fr); if (o === null) this.npe("Cannot enter synchronized block", s.e); yield* this.enter(o); try { return yield* this.st(s.body, fr); } finally { this.leave(o); } }
      case "empty": case "localclass": case "assert": return undefined;
      case "ctorcall": return undefined;
      default: throw new Error(`st ${s.k}`);
    }
  }
  launch(m, args) { const fr = this.start(m, null, args), { gen } = fr; fr.gen = (function* (vm) { yield* vm.init(m.owner); return yield* gen; })(this); return fr; }
  *locals(s, fr) { for (const [i, q] of s.vars.entries()) if (q.init) fr.vars.set(s.vs[i], yield* this.gx(q.init, fr)); }
  *turn(line, fr) { fr.line = line; if (++this.count > this.limit) yield STOP; if (fr.user && this.ticking) yield TICK; }
  end(r, s) { // what a loop makes of how its body ended: undefined goes on, BRK stops
    if (!r || r === CNT) return undefined;
    if (r === BRK) return BRK;
    if (r.label && r.label === s.label) return r.t === "c" ? undefined : BRK;
    return r;
  }
  *each(s, fr) {
    const c = yield* this.gx(s.e, fr);
    if (s.array) {
      if (c === null) this.npe("Cannot read the array length", s.e);
      for (const x of c.a) {
        yield* this.turn(s.line, fr);
        fr.vars.set(s.v, this.conv(x, s.el, s.v.type));
        const r = this.end(yield* this.st(s.body, fr), s);
        if (r) return r === BRK ? undefined : r;
      }
      return undefined;
    }
    if (c === null) { const t = this.T.erase(s.e.ty).d; this.npe(`Cannot invoke "${this.className(t)}.iterator()"`, s.e); }
    this.itM ??= [this.method(this.D("Iterable"), "iterator"), this.method(this.D("Iterator"), "hasNext"), this.method(this.D("Iterator"), "next")];
    const it = yield* this.invoke(this.itM[0], c, []);
    for (;;) {
      yield* this.turn(s.line, fr);
      if (!(yield* this.invoke(this.itM[1], it, []))) return undefined;
      const x = yield* this.invoke(this.itM[2], it, []);
      if (x !== null && !isPrim(s.v.type) && !this.instance(x, s.v.type)) this.castFail(x, s.v.type);
      fr.vars.set(s.v, this.conv(x, s.el, s.v.type));
      const r = this.end(yield* this.st(s.body, fr), s);
      if (r) return r === BRK ? undefined : r;
    }
  }
  *switching(e, fr) {
    let v = yield* this.gx(e.e, fr);
    if (e.mode === "prim") { if (!isPrim(e.e.ty)) v = this.conv(v, e.e.ty, P(e.prim), e.e); } else {
      if (v === null) this.npe(e.mode === "string" ? "Cannot invoke \"String.hashCode()\"" : `Cannot invoke "${this.className(this.T.upper(e.e.ty).d)}.ordinal()"`, e.e);
      v = e.mode === "string" ? v.s : v.name;
    }
    let at = e.cases.findIndex((c) => c.keys.includes(v));
    if (at < 0) at = e.cases.findIndex((c) => c.isDefault);
    if (at < 0) return undefined;
    for (; at < e.cases.length; at++) {
      for (const s of e.cases[at].body) { const r = yield* this.st(s, fr); if (r) return r.t === "y" ? undefined : r; }
      if (e.cases[at].arrow) break;
    }
    return undefined;
  }
  *trying(s, fr) {
    let r, err = null, open = [];
    try {
      for (const q of s.res) { fr.line = q.line; if (fr.user && this.ticking) yield TICK; const v = yield* this.gx(q.init, fr); if (q.v) fr.vars.set(q.v, v); open.push([q, v]); }
      r = yield* this.st(s.body, fr);
    } catch (x) { if (!(x instanceof Thrown)) throw x; err = x; }
    for (const [q, v] of open.reverse()) if (v !== null) {
      try { yield* this.invoke(q.close, v, []); } catch (x) {
        if (!(x instanceof Thrown)) throw x;
        if (err) yield* this.invoke(this.method(this.D("Throwable"), "addSuppressed", 1), err.o, [x.o]); else { err = x; r = undefined; }
      }
    }
    open = [];
    if (err) {
      const c = s.catches.find((q) => q.tys.some((t) => this.instance(err.o, t)));
      if (c) { const o = err.o; err = null; fr.vars.set(c.v, o); fr.line = c.line; try { if (fr.user && this.ticking) yield TICK; r = yield* this.st(c.body, fr); } catch (x) { if (!(x instanceof Thrown)) throw x; err = x; } }
    }
    if (s.fin) { const ret = fr.ret, q = yield* this.st(s.fin, fr); if (q) return q; fr.ret = ret; }
    if (err) throw err;
    return r;
  }

  // ---------------------------------------------------------------- monitors
  *enter(o) {
    const m = (o.mon ??= { owner: null, n: 0, queue: [], waiting: [] }), t = this.cur;
    let logged = false;
    while (m.owner && m.owner !== t) { if (!logged) { logged = true; this.log(t, "block", o); } m.queue.push(t); t.state = "BLOCKED"; t.on = o; yield WAIT; }
    t.on = null;
    if (!m.n) this.log(t, "lock", o);
    m.owner = t; m.n++;
  }
  leave(o) { const m = o.mon; if (--m.n > 0) return; this.log(m.owner, "unlock", o); m.owner = null; const t = m.queue.shift(); if (t) t.state = "RUNNABLE"; }
  log(t, what, o) { if (this.multi && this.events.length < 5000) this.events.push({ t: t.name, what, id: o?.id ?? null, cls: o ? this.nameOf(o) : null, at: this.count, clock: this.clock }); }
  *waitOn(o, ms) {
    const m = o.mon, t = this.cur;
    if (!m || m.owner !== t) this.throwEx("IllegalMonitorStateException", "current thread is not owner");
    if (t.interrupted) { t.interrupted = false; this.throwEx("InterruptedException"); }
    const { n } = m;
    this.log(t, "wait", o);
    m.n = 1; this.leave(o);
    m.waiting.push(t); t.state = ms ? "TIMED_WAITING" : "WAITING"; t.on = o; t.wake = ms ? this.clock + ms : null;
    yield WAIT;
    m.waiting = m.waiting.filter((x) => x !== t); t.wake = null;
    yield* this.enter(o);
    m.n = n;
    if (t.interrupted) { t.interrupted = false; this.throwEx("InterruptedException"); }
  }
  notify(o, all) {
    const m = o.mon;
    if (!m || m.owner !== this.cur) this.throwEx("IllegalMonitorStateException", "current thread is not owner");
    this.log(this.cur, all ? "notifyAll" : "notify", o);
    for (const t of all ? m.waiting.splice(0) : m.waiting.splice(0, 1)) { t.state = "RUNNABLE"; t.wake = null; }
  }
  *sleep(ms) {
    const t = this.cur;
    if (t.interrupted) { t.interrupted = false; this.throwEx("InterruptedException", "sleep interrupted"); }
    t.state = "TIMED_WAITING"; t.wake = this.clock + ms; this.log(t, "sleep", null);
    yield WAIT;
    t.wake = null;
    if (t.interrupted) { t.interrupted = false; this.throwEx("InterruptedException", "sleep interrupted"); }
  }

  // ---------------------------------------------------------------- threads and the main loop
  newThread(obj, name) { return { obj, name, n: this.threads.length, state: "NEW", frames: [], send: undefined, fail: null, wake: null, interrupted: false, joiners: [], used: 0 }; }
  ready(t) { t.state = "RUNNABLE"; this.threads.push(t); if (this.threads.length > 1) this.multi = true; }
  /** Runs one more call after main has ended, as the event thread of a window does. */
  fire(cls, name, self, args = []) {
    const d = this.D(cls), m = this.method(d, name, args.length), t = this.newThread(null, "AWT-EventQueue-0"), impl = self ? this.lib.implementation.call(d.checker, this.classOf(self), m) : m;
    t.n = this.threads.length; t.gen0 = () => this.start(impl, self, args); t.state = "RUNNABLE";
    this.threads = this.threads.filter((x) => x.state !== "TERMINATED" || x === this.main); this.threads.push(t);
    if (this.alive.length > 1) this.multi = true;
    return this.run(this.count + (this.opts.limit ?? 3e6));
  }
  threadOf(obj) { return this.threads.find((t) => t.obj === obj); }
  get alive() { return this.threads.filter((t) => t.state !== "TERMINATED"); }
  daemon(t) { return Boolean(t.obj?.f.get(this.field(this.D("Thread"), "daemon"))); }

  /** Runs until the program ends or the limit is reached: "done", "exit", "deadlock" or "limit"; with the option realtime also "asleep" (until wakeAt). */
  run(limit = this.limit) {
    this.limit = limit;
    this.status = "running"; this.wakeAt = null;
    try {
      for (;;) {
        const t = this.next();
        if (!t) break;
        this.cur = t;
        if (this.slice(t) === "stop") { this.count--; this.status = "limit"; return this.status; }
      }
    } catch (x) { if (!(x instanceof Exit)) throw x; this.exitCode = x.code; this.status = "exit"; return this.status; }
    this.status = this.alive.some((t) => !this.daemon(t)) ? (this.wakeAt === null ? "deadlock" : "asleep") : "done";
    return this.status;
  }
  next() {
    const live = this.alive;
    if (this.opts.realtime) for (const t of live) if (t.wake !== null && t.wake <= this.clock) { t.wake = null; t.state = "RUNNABLE"; t.used = ++this.turns; }
    if (!live.some((t) => !this.daemon(t))) return null;
    let can = live.filter((t) => t.state === "RUNNABLE");
    if (!can.length) {
      const asleep = live.filter((t) => t.wake !== null);
      if (!asleep.length) return null;
      if (this.opts.realtime) { this.wakeAt = Math.min(...asleep.map((t) => t.wake)); return null; }
      this.clock = Math.max(this.clock, Math.min(...asleep.map((t) => t.wake)));
      for (const t of asleep) if (t.wake <= this.clock) { t.wake = null; t.state = "RUNNABLE"; t.used = ++this.turns; }
      can = live.filter((t) => t.state === "RUNNABLE");
    }
    if (this.opts.pick) return this.opts.pick(this, can) ?? can[0];
    if (this.rnd) return can[Math.floor(this.rnd() * can.length)];
    if (this.cur && can.includes(this.cur) && !this.cur.yielding) return this.cur;
    if (this.cur) this.cur.yielding = false;
    return can.reduce((a, b) => (b.used < a.used ? b : a));
  }
  turns = 0;
  slice(t) {
    t.used = ++this.turns;
    let quantum = this.rnd ? 1 + Math.floor(this.rnd() * (this.opts.every ?? 12)) : this.opts.pick ? 1 : 4000;
    if (t.gen0) { t.frames.push(t.gen0()); t.gen0 = null; }
    const { frames } = t;
    for (;;) {
      const fr = frames.at(-1);
      let r;
      try {
        if (t.fail) { const x = t.fail; t.fail = null; r = fr.gen.throw(x); } else r = fr.gen.next(t.send);
      } catch (x) {
        if (x instanceof RangeError && /call stack/i.test(x.message)) { t.fail = new Thrown(this.makeEx("StackOverflowError")); frames.pop(); if (!frames.length) { this.finish(t); return "end"; } continue; }
        if (!(x instanceof Thrown)) throw x;
        frames.pop();
        if (frames.length) { t.fail = x; continue; }
        if (t.dying) { this.finish(t); return "end"; }
        t.dying = true; // the exception was never caught
        t.fail = null; t.send = undefined;
        if (t === this.main) this.exitCode = 1;
        t.uncaught = x.o;
        frames.push({ m: null, cls: this.object, self: null, vars: new Map(), up: null, user: false, line: 0, gen: this.report(t, x.o) });
        continue;
      }
      if (r.done) {
        frames.pop();
        t.send = r.value;
        if (fr.user && this.opts.onReturn) this.opts.onReturn(this, fr, r.value);
        if (!frames.length) { this.finish(t); return "end"; }
        continue;
      }
      const q = r.value;
      t.send = undefined;
      if (q === TICK) { if (this.opts.onTick) { this.opts.onTick(this, fr); if (this.halted) return "stop"; } if (this.multi && --quantum <= 0) { t.yielding = true; return "turn"; } continue; }
      if (q === STOP) return "stop";
      if (q === WAIT) { if (t.state === "RUNNABLE") t.yielding = true; return "wait"; }
      if (frames.length >= 6000) { t.fail = new Thrown(this.makeEx("StackOverflowError")); continue; }
      try { frames.push(q.lam ? this.startLambda(q.lam, q.args) : q.inits ? this.startInits(q) : this.start(q.m, q.self, q.args)); } catch (x) { if (!(x instanceof Thrown)) throw x; t.fail = x; }
    }
  }
  *report(t, o) { this.print(2, `Exception in thread "${t.obj ? t.obj.f.get(this.field(this.D("Thread"), "name")).s : t.name}" ${yield* this.traceText(o)}`); }
  finish(t) { t.state = "TERMINATED"; this.log(t, "end", null); for (const j of t.joiners) { j.state = "RUNNABLE"; j.wake = null; } if (t.obj?.mon?.waiting) for (const w of t.obj.mon.waiting.splice(0)) w.state = "RUNNABLE"; }
  print(fd, s) { if (this.outSize > 200000) return; this.outSize += s.length; const l = this.out.at(-1); if (l && l.fd === fd && l.t === this.cur?.name) l.s += s; else this.out.push({ fd, s, t: this.cur?.name }); }
  get stdout() { return this.out.filter((o) => o.fd === 1).map((o) => o.s).join(""); }
  get stderr() { return this.out.filter((o) => o.fd === 2).map((o) => o.s).join(""); }

  /** The elements a library collection holds, for display. */
  items(o) {
    const get = (d, n) => o.f.get(this.field(this.D(d), n)), out = [];
    if (o.f.has(this.field(this.D("ArrayList"), "data"))) return get("ArrayList", "data").a.slice(0, get("ArrayList", "size"));
    if (o.f.has(this.field(this.D("LinkedList"), "first"))) { const N = this.D("LinkedList").inner.get("Node"); for (let n = get("LinkedList", "first"); n; n = n.f.get(this.field(N, "next"))) out.push(n.f.get(this.field(N, "item"))); return out; }
    if (o.f.has(this.field(this.D("ArrayDeque"), "l"))) return this.items(get("ArrayDeque", "l"));
    if (o.f.has(this.field(this.D("PriorityQueue"), "q"))) return this.items(get("PriorityQueue", "q"));
    if (o.f.has(this.field(this.D("Fixed"), "a"))) return get("Fixed", "a").a;
    if (o.f.has(this.field(this.D("HashSet"), "m"))) return this.entries(get("HashSet", "m")).map((e) => e[0]);
    return null;
  }
  entries(o) {
    const H = this.D("HashMap"), Pr = this.D("Pair"), pair = (n) => [n.f.get(this.field(Pr, "key")), n.f.get(this.field(Pr, "value"))];
    if (o.f.has(this.field(H, "table"))) {
      const N = H.inner.get("Node"), out = [];
      if (o.cls.name === "LinkedHashMap") { for (let n = o.f.get(this.field(H, "head")); n; n = n.f.get(this.field(N, "after"))) out.push(pair(n)); return out; }
      for (let n of o.f.get(this.field(H, "table"))?.a ?? []) for (; n; n = n.f.get(this.field(N, "next"))) out.push(pair(n));
      return out;
    }
    if (o.f.has(this.field(this.D("TreeMap"), "l"))) return this.items(o.f.get(this.field(this.D("TreeMap"), "l"))).map(pair);
    return null;
  }
}
export { TICK, WAIT };
