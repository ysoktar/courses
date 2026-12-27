// The tree → a list of instructions. An instruction is a function over a thread; an expression without calls is one function that
// returns its value, calls are instructions of their own so that a process can wait, be copied or be interrupted in the middle.
import { big, cls, fit, isAgg, isInt, isPtr, isVla, T } from "./types.js";
import { DATA, FRESH, Fault, RODATA, SET, TEXT, cell } from "./memory.js";
import { enter, leave, lib } from "./machine.js";

const zero = (c) => (c === "l" || c === "q" ? 0n : 0), truth = (c, f) => (c === "l" || c === "q" ? (t) => f(t) !== 0n : (t) => f(t) !== 0);
const calls = (e) => Boolean(e) && typeof e === "object" && (e.k === "call" || (e.k === "literal" ? e.init?.list.some((x) => calls(x.e)) : ["e", "a", "b", "c"].some((n) => e[n]?.k && calls(e[n]))));
const crash = (at, sig, kind) => { const f = new Fault(sig, kind); f.at = at; throw f; };

/** Turns a value of one class into another. */
export function converter(from, to) {
  const a = cls(from), b = cls(to);
  if (b === "v") return () => 0;
  if (to.name === "_Bool") return (v) => (typeof v === "bigint" ? v !== 0n : v !== 0) ? 1 : 0;
  if (b === "p") return a === "p" ? null : a === "l" || a === "q" ? (v) => Number(BigInt.asIntN(64, v)) : (v) => v;
  if (b === "l" || b === "q") { if (a === "l" || a === "q") return a === b ? null : b === "l" ? (v) => BigInt.asIntN(64, v) : (v) => BigInt.asUintN(64, v); if (a === "f" || a === "d") return (v) => fit(big(v), to); return b === "l" ? (v) => BigInt(v) : (v) => BigInt.asUintN(64, BigInt(v)); }
  if (b === "f") return a === "f" ? null : (v) => Math.fround(Number(v));
  if (b === "d") return a === "l" || a === "q" ? (v) => Number(v) : null;
  // to 32 bits and fewer
  if (a === "l" || a === "q") return (v) => fit(BigInt.asIntN(32, v), to); if (a === "p") return (v) => fit(BigInt(v), to);
  if (a === "f" || a === "d") return (v) => { const n = Math.trunc(v); return Number.isNaN(n) || n < -2147483648 || n > 4294967295 ? (to.size === 4 ? fit(-2147483648, to) : 0) : fit(n, to); };
  if (to.size >= from.size && to.size === 4 && from.size < 4) return to.signed || !from.signed ? null : (v) => v >>> 0;
  return (v) => fit(v, to);
}

export class Gen {
  constructor(prog, diag) { this.prog = prog; this.diag = diag; this.code = []; this.marks = []; this.ro = []; this.data = 0; this.fns = []; this.missing = []; }
  build() {
    this.threads = this.prog.funcs.some((f) => f.name !== "main" && f.ty.ret?.k === "ptr" && f.ty.ret.to.k === "void" && f.params.length === 1);
    for (const s of this.prog.strings) { s.addr = RODATA + 8 + this.ro.length; this.ro.push(...s.bytes); }
    for (const g of this.prog.globals) { if (g.storage === "extern" && !g.init) { if (!["stdin", "stdout", "stderr", "optarg", "optind"].includes(g.name)) { if (g.wanted ?? g.used) this.missing.push(g); } } const al = Math.max(g.ty.align, g.ty.size >= 16 ? 16 : 1); this.data = Math.ceil(this.data / al) * al; g.addr = DATA + 0x10 + this.data; this.data += Math.max(1, g.ty.size); }
    for (const f of this.prog.funcs) { f.addr = TEXT + 0x149 + this.fns.length * 0x40; this.fns.push(f); }
    // the values globals start with
    const init = { name: "<init>", size: 0, ty: { ret: T.void }, vars: [], params: [], addr: 0 }; this.fn = init; init.pc = 0;
    for (const g of this.prog.globals) if (g.init) this.init(g, g.init, true);
    this.emit((t) => leave(t, 0)); init.end = this.code.length;
    for (const f of this.prog.funcs) this.func(f);
    return { code: this.code, marks: this.marks, ro: [0, 0, 0, 0, 0, 0, 0, 0, ...this.ro], data: this.data + 32, fns: this.fns, init, globals: this.prog.globals, missing: this.missing, main: this.fns.find((f) => f.name === "main") };
  }
  emit(f) { this.code.push(f); return this.code.length - 1; }
  mark(at) { this.marks[this.code.length] = at; }
  label() { return { pc: -1 }; }
  place(l) { l.pc = this.code.length; }
  jump(l) { this.emit((t) => { t.pc = l.pc; }); }
  unless(e, l) { const c = this.truth(e); this.emit((t) => { if (!c(t)) t.pc = l.pc; }); }
  when(e, l) { const c = this.truth(e); this.emit((t) => { if (c(t)) t.pc = l.pc; }); }
  room(ty) { const al = Math.max(ty.align, 1), { fn } = this, off = Math.ceil(fn.size / al) * al; fn.size = off + ty.size; return off; }
  slot() { return (this.fn.slots = (this.fn.slots ?? 0) + 1) - 1; }

  func(f) {
    this.fn = f; f.pc = this.code.length; f.slots = 0; this.labels = new Map(); this.stops = [];
    for (const v of f.params) { v.from = f.pc; v.to = Infinity; }
    for (const p of f.pre) this.set(p); f.body.syms.forEach((s) => { s.from = Infinity; }); for (const s of f.body.list) this.stmt(s);
    this.mark(f.body.end); f.last = this.code.length; const main = f.name === "main", void_ = f.ty.ret.k === "void", z = zero(cls(f.ty.ret));
    this.emit((t) => { if (!main && !void_) t.noValue = true; return leave(t, z); });
    f.end = this.code.length;
  }
  set({ sym, e }) { const v = this.x(e), st = this.store(sym.ty); this.emit((t) => { st(t, t.fp + sym.off, v(t)); }); }
  init(sym, init, global = false) {
    const at = global ? () => sym.addr : (t) => t.fp + sym.off, { size } = sym.ty;
    if (init.zero) this.emit((t) => { const a = at(t), s = t.m.mem.seg(a, size || 1, true), o = a - s.base; s.u8.fill(0, o, o + size); s.ok.fill(SET, o, o + size); });
    for (const x of init.list) {
      if (x.bytes) { const b = Uint8Array.from(x.bytes); this.emit((t) => { t.m.mem.write(at(t) + x.off, b); }); continue; }
      const v = this.x(x.e), st = isAgg(x.ty) ? this.copy(x.ty) : x.field?.width !== undefined ? this.bits(x.field)[1] : this.store(x.ty); this.emit((t) => { st(t, at(t) + x.off, v(t)); });
    }
  }
  // ------------------------------------------------------------ statements
  stmt(s) {
    switch (s.k) {
      case "empty": return;
      case "block": { const from = this.code.length; for (const x of s.list) this.stmt(x); for (const v of s.syms) { v.to = this.code.length; v.from ??= from; } return; }
      case "decls": for (const d of s.list) {
        if (d.init || d.pre.length) this.mark(d.at); for (const p of d.pre) this.set(p);
        if (isVla(d.sym.ty)) { const n = this.x(this.bytesOf(d.sym.ty)), { sym } = d; this.emit((t) => { const b = Math.ceil(Number(n(t)) / 16) * 16; if (b <= 0) t.m.note("vla", t); t.sp -= Math.max(16, b); if (t.sp < t.seg.base + 4096) throw new Fault(11, "stack"); t.m.mem.set(t.fp + sym.off, { k: "ptr" }, t.sp); t.seg.ok.fill(FRESH, t.sp - t.seg.base, t.sp - t.seg.base + b); }); }
        const at = this.code.length; if (d.init) this.init(d.sym, d.init); d.sym.from = this.code.length; d.sym.at0 = at; if (!d.init) this.fresh(d.sym);
      } return;
      case "expr": { this.mark(s.at); this.effect(s.e); return; }
      case "if": { const no = this.label(), end = this.label(); this.mark(s.at); this.unless(s.c, no); this.stmt(s.a); if (s.b) this.jump(end); this.place(no); if (s.b) { this.stmt(s.b); this.place(end); } return; }
      case "while": { const top = this.label(), end = this.label(); this.place(top); this.mark(s.at); this.unless(s.c, end); this.loop(s.body, end, top); this.jump(top); this.place(end); return; }
      case "do": { const top = this.label(), next = this.label(), end = this.label(); this.place(top); this.loop(s.body, end, next); this.place(next); this.mark(s.c.at ?? s.at); this.when(s.c, top); this.place(end); return; }
      case "for": { const top = this.label(), next = this.label(), end = this.label(); this.place(top); this.mark(s.at); if (s.c) this.unless(s.c, end); this.loop(s.body, end, next); this.place(next); if (s.step) { this.mark(s.at); this.effect(s.step); } this.jump(top); this.place(end); return; }
      case "switch": {
        const end = this.label(), v = (this.mark(s.at), this.x(s.c)), map = new Map(); for (const c of s.cases) { c.n.label = this.label(); map.set(c.v, c.n.label); } if (s.other) s.other.label = this.label(); const other = s.other?.label ?? end;
        this.emit((t) => { t.pc = (map.get(v(t)) ?? other).pc; }); this.stops.push({ end, next: this.stops.at(-1)?.next }); this.stmt(s.body); this.stops.pop(); this.place(end); return;
      }
      case "case": this.place(s.label ??= this.label()); this.stmt(s.body); return;
      case "label": this.place(this.named(s.name)); this.stmt(s.body); return; case "goto": this.mark(s.at); this.jump(this.named(s.name)); return;
      case "break": this.mark(s.at); this.jump(this.stops.at(-1).end); return; case "continue": this.mark(s.at); this.jump(this.stops.at(-1).next); return;
      case "return": { this.mark(s.at); if (!s.e) { this.emit((t) => leave(t, 0)); return; } const v = this.x(s.e), agg = isAgg(s.e.ty); this.emit((t) => leave(t, v(t), agg)); return; }
      default: throw new Error(`statement ${s.k}`);
    }
  }
  fresh(sym) { const { off } = sym, n = isVla(sym.ty) ? 0 : sym.ty.size; if (n && n <= 65536) this.emit((t) => { const o = t.fp + off - t.seg.base; t.seg.ok.fill(FRESH, o, o + n); }); }
  named(n) { if (!this.labels.has(n)) this.labels.set(n, this.label()); return this.labels.get(n); }
  loop(body, end, next) { this.stops.push({ end, next }); this.stmt(body); this.stops.pop(); }
  // ------------------------------------------------------------ places
  bytesOf(ty) { if (!isVla(ty)) return { k: "num", v: BigInt(ty.size), ty: T.ulong }; return { k: "bin", op: "*", a: ty.vla ? { k: "var", sym: ty.vla.sym, ty: T.ulong } : { k: "num", v: BigInt(ty.n), ty: T.ulong }, b: this.bytesOf(ty.of), ty: T.ulong }; }
  /** The address of something. soft: it is only pointed at (&a[n] is allowed). */
  addr(e, soft = false) {
    switch (e.k) {
      case "var": { const { sym } = e; if (sym.kind === "func") { const f = sym; return () => this.fnAddr(f); } if (sym.global) return () => sym.addr; const { off } = sym; if (isVla(sym.ty)) return (t) => t.m.mem.get(t.fp + off, { k: "ptr" }); return (t) => t.fp + off; }
      case "deref": if (e.limit != null) { const base = this.x(e.e.a), i = this.x(e.e.b), { limit, at } = e, n = soft ? limit : limit - 1, { size } = e.ty, name = e.of.k === "var" ? e.of.sym.name : e.of.k === "member" ? e.of.field.name : null; return (t) => { const k = Number(i(t)); if (k < 0 || k > n) t.m.note("bounds", t, { i: k, n: limit, name }, at); return base(t) + k * size; }; } return this.x(e.e);
      case "member": { const a = this.addr(e.e, true), { off } = e; return off ? (t) => a(t) + off : a; }
      case "str": { const { addr } = e; return () => addr; }
      case "literal": if (e.init) this.init(e.sym, e.init); return this.addr({ k: "var", sym: e.sym });
      case "decay": case "cast": return this.addr(e.e, soft);
      default: return this.x(e); // the value of a struct is its address
    }
  }
  fnAddr(sym) { if (sym.body) return sym.body.addr; if (!sym.libAddr) sym.libAddr = 0x7ffff7c00000 + [...sym.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 0x100000, 7) * 16; lib.at.set(sym.libAddr, sym.name); return sym.libAddr; }
  load(ty, at) {
    const [n, r] = cell(ty);
    return (t, a) => { const { mem } = t.m, s = mem.last !== null && a >= mem.last.base && a + n <= mem.last.end ? mem.last : mem.seg(a, n), o = a - s.base, k = s.ok[o]; if (k !== SET) t.m.look(k, s, a, t, at); return r(s.dv, o); };
  }
  store(ty, at) {
    const [n,, w] = cell(ty);
    return (t, a, v) => { const { mem } = t.m, s = mem.last !== mem.ro && a >= mem.last.base && a + n <= mem.last.end ? mem.last : mem.seg(a, n, true), o = a - s.base, k = s.ok[o]; if (k === 0 || k === 3) t.m.look(k, s, a, t, at, true); else if (n === 4) { s.ok[o] = s.ok[o + 1] = s.ok[o + 2] = s.ok[o + 3] = SET; } else s.ok.fill(SET, o, o + n); w(s.dv, o, v); return v; };
  }
  copy(ty) { const { size } = ty.self ?? ty; return (t, d, a) => { t.m.mem.move(d, a, size); return d; }; }
  bits(f) {
    const { ty, bit, width } = f, ld = this.load({ ...ty, signed: false, name: { 1: "unsigned char", 2: "short unsigned int", 4: "unsigned int", 8: "long unsigned int" }[ty.size], enum: false }), [n,, w] = cell({ k: "int", name: { 1: "unsigned char", 2: "short unsigned int", 4: "unsigned int", 8: "long unsigned int" }[ty.size] }), mask = (1n << BigInt(width)) - 1n, sh = BigInt(bit);
    const get = (t, a) => { const v = (BigInt(ld(t, a)) >> sh) & mask; return fit(ty.signed ? BigInt.asIntN(width, v) : v, ty); };
    return [get, (t, a, v) => { const s = t.m.mem.seg(a, n, true), o = a - s.base, old = BigInt.asUintN(ty.size * 8, BigInt(cell({ k: "int", name: "unsigned char" }) && (ty.size === 8 ? s.dv.getBigUint64(o, true) : ty.size === 4 ? s.dv.getUint32(o, true) : ty.size === 2 ? s.dv.getUint16(o, true) : s.u8[o]))), x = (old & ~(mask << sh)) | ((BigInt(v) & mask) << sh); w(s.dv, o, ty.size === 8 ? x : Number(x)); s.ok.fill(SET, o, o + n); return get(t, a); }];
  }
  /** An expression as a statement. With threads, a change of memory others can see takes two steps, so that another thread may come between reading and writing. */
  effect(e) {
    const to = e.k === "inc" ? e.e : e.k === "op" || e.k === "assign" ? e.a : null, apart = this.threads && to && !isAgg(e.ty) && !(to.k === "var" && to.sym.local);
    if (!apart) { const v = this.x(e, true); if (v) this.emit((t) => { v(t); }); return; }
    const s = this.slot(), st = this.access(to)[1]; this.apart = { to, s }; const v = this.x(e, true); this.apart = null; this.emit((t) => { v(t); }); this.emit((t) => { const [p, x] = t.tmp[s]; st(t, p, x); });
  }
  access(e) { if (e === this.apart?.to) { const { s } = this.apart; return [this.load(e.ty, e.at), (t, p, x) => { t.tmp[s] = [p, x]; return x; }]; } if (e.k === "member" && e.field.width !== undefined) return this.bits(e.field); return [this.load(e.ty, e.at), this.store(e.ty, e.at)]; }
  // ------------------------------------------------------------ values
  truth(e) { if (e.k === "logic" && !calls(e.b)) { const a = this.truth(e.a), b = this.truth(e.b); return e.op === "&&" ? (t) => a(t) && b(t) : (t) => a(t) || b(t); } if (e.k === "un" && e.op === "!") { const a = this.truth(e.e); return (t) => !a(t); } return truth(cls(e.ty), this.x(e)); }
  /** e → a function that gives its value; what has to happen before (calls) is emitted. drop: nobody wants the value */
  x(e, drop = false) {
    switch (e.k) {
      case "num": { const { v } = e; return drop ? null : () => v; }
      case "str": case "literal": case "decay": case "addr": { if (e.k === "literal" && !isAgg(e.ty) && e.ty.k !== "array") { const a = this.addr(e), ld = this.load(e.ty, e.at); return (t) => ld(t, a(t)); } return e.k === "decay" || e.k === "addr" ? this.addr(e.e, true) : this.addr(e); }
      case "var": case "deref": case "member": {
        if (isAgg(e.ty) || e.ty.k === "array" || e.ty.k === "func") return this.addr(e);
        if (e.k === "var" && e.sym.local) { const { off } = e.sym, [, r] = cell(e.ty), { at } = e; return (t) => { const o = t.fp + off - t.seg.base; if (t.seg.ok[o] !== SET) t.m.look(t.seg.ok[o], t.seg, t.fp + off, t, at); return r(t.seg.dv, o); }; }
        const a = this.addr(e), ld = this.access(e)[0]; return (t) => ld(t, a(t));
      }
      case "cast": { const v = this.x(e.e, drop && e.ty.k === "void"), c = v && converter(e.e.ty, e.ty); return c ? (t) => c(v(t)) : v; }
      case "un": { const v = this.x(e.e), c = cls(e.ty); if (e.op === "!") { const b = truth(cls(e.e.ty), v); return (t) => (b(t) ? 0 : 1); } if (e.op === "-") return c === "i" ? (t) => -v(t) | 0 : c === "u" ? (t) => -v(t) >>> 0 : c === "l" ? (t) => BigInt.asIntN(64, -v(t)) : c === "q" ? (t) => BigInt.asUintN(64, -v(t)) : (t) => -v(t); return c === "i" ? (t) => ~v(t) : c === "u" ? (t) => ~v(t) >>> 0 : (t) => fit(~v(t), e.ty); }
      case "bin": { const b = calls(e.b) && !calls(e.a) ? this.x(e.b) : null, a = this.x(e.a); return this.bin(e.op, e, a, b ?? this.x(e.b)); }
      case "logic": {
        if (!calls(e.b)) { const f = this.truth(e); return (t) => (f(t) ? 1 : 0); }
        const s = this.slot(), end = this.label(), a = this.truth(e.a), and = e.op === "&&"; this.emit((t) => { const r = a(t); t.tmp[s] = r ? 1 : 0; if (r !== and) t.pc = end.pc; }); const b = this.truth(e.b); this.emit((t) => { t.tmp[s] = b(t) ? 1 : 0; }); this.place(end); return (t) => t.tmp[s];
      }
      case "cond": {
        const c = this.truth(e.c); if (!calls(e.a) && !calls(e.b)) { const a = this.x(e.a), b = this.x(e.b); return (t) => (c(t) ? a(t) : b(t)); }
        const s = this.slot(), no = this.label(), end = this.label(); this.emit((t) => { if (!c(t)) t.pc = no.pc; }); const a = this.x(e.a); this.emit((t) => { t.tmp[s] = a(t); t.pc = end.pc; }); this.place(no); const b = this.x(e.b); this.emit((t) => { t.tmp[s] = b(t); }); this.place(end); return (t) => t.tmp[s];
      }
      case "comma": { const a = this.x(e.a, true); if (!calls(e.b)) { const b = this.x(e.b); return a ? (t) => { a(t); return b(t); } : b; } if (a) this.emit((t) => { a(t); }); return this.x(e.b, drop); }
      case "assign": {
        const v = this.x(e.b), a = this.addr(e.a); if (isAgg(e.ty)) { const cp = this.copy(e.ty); return (t) => cp(t, a(t), v(t)); }
        if (e.a.k === "var" && e.a.sym.local) { const { off } = e.a.sym, [n,, w] = cell(e.ty); return (t) => { const x = v(t), o = t.fp + off - t.seg.base; w(t.seg.dv, o, x); t.seg.ok.fill(SET, o, o + n); return x; }; }
        const st = this.access(e.a)[1]; return (t) => { const x = v(t); return st(t, a(t), x); };
      }
      case "op": {
        const v = this.x(e.b), a = this.addr(e.a), [ld, st] = this.access(e.a), up = converter(e.a.ty, e.calc), down = converter(e.calc, e.ty); let l; const f = this.bin(e.op, { a: { ty: e.calc }, b: e.b, ty: e.calc, at: e.at }, () => l, v);
        return (t) => { const p = a(t), o = ld(t, p); const x = up ? up(o) : o; l = x; const r = f(t); return st(t, p, down ? down(r) : r); };
      }
      case "inc": {
        const a = this.addr(e.e), [ld, st] = this.access(e.e), c = cls(e.ty), { by, post, ty } = e, size = isPtr(ty) ? ty.to : null;
        const add = size ? (v) => v + by * Math.max(1, (size.self ?? size).size) : c === "l" || c === "q" ? (v) => fit(v + BigInt(by), ty) : c === "f" ? (v) => Math.fround(v + by) : c === "d" ? (v) => v + by : (v) => fit(v + by, ty);
        if (size && isVla(size)) { const n = this.x(this.bytesOf(size)); return (t) => { const p = a(t), v = ld(t, p), r = st(t, p, v + by * Number(n(t))); return post ? v : r; }; }
        return post ? (t) => { const p = a(t), v = ld(t, p); st(t, p, add(v)); return v; } : (t) => { const p = a(t); return st(t, p, add(ld(t, p))); };
      }
      case "call": return this.call(e);
      default: throw new Error(`expression ${e.k}`);
    }
  }
  bin(op, e, a, b) {
    const c = cls(e.a.ty), { at } = e;
    if (isPtr(e.a.ty) && (op === "+" || op === "-")) {
      const { to } = e.a.ty; if (isVla(to)) { const n = this.x(this.bytesOf(to)); return op === "+" ? (t) => a(t) + Number(b(t)) * Number(n(t)) : (t) => a(t) - Number(b(t)) * Number(n(t)); }
      const size = Math.max(1, (to.self ?? to).size); return op === "+" ? (t) => a(t) + Number(b(t)) * size : (t) => a(t) - Number(b(t)) * size;
    }
    if (op === "pd") { const { to } = e.a.ty, size = Math.max(1, (to.self ?? to).size); return (t) => { const x = a(t); return BigInt(Math.trunc((x - b(t)) / size)); }; }
    switch (op) { case "<": return (t) => (a(t) < b(t) ? 1 : 0); case ">": return (t) => (a(t) > b(t) ? 1 : 0); case "<=": return (t) => (a(t) <= b(t) ? 1 : 0); case ">=": return (t) => (a(t) >= b(t) ? 1 : 0); case "==": return (t) => (a(t) === b(t) ? 1 : 0); case "!=": return (t) => (a(t) !== b(t) ? 1 : 0); }
    if (c === "d" || c === "f") { const r = c === "f" ? Math.fround : (x) => x; switch (op) { case "+": return (t) => r(a(t) + b(t)); case "-": return (t) => r(a(t) - b(t)); case "*": return (t) => r(a(t) * b(t)); default: return (t) => r(a(t) / b(t)); } }
    if (c === "l" || c === "q") {
      const w = c === "l" ? (v) => BigInt.asIntN(64, v) : (v) => BigInt.asUintN(64, v);
      switch (op) { case "+": return (t) => w(a(t) + b(t)); case "-": return (t) => w(a(t) - b(t)); case "*": return (t) => w(a(t) * b(t)); case "/": return (t) => { const x = a(t), y = b(t); if (y === 0n) crash(at, 8, "div0"); return w(x / y); }; case "%": return (t) => { const x = a(t), y = b(t); if (y === 0n) crash(at, 8, "div0"); return w(x % y); }; case "&": return (t) => a(t) & b(t); case "|": return (t) => a(t) | b(t); case "^": return (t) => a(t) ^ b(t); case "<<": return (t) => w(a(t) << BigInt(Number(b(t)) & 63)); default: return (t) => a(t) >> BigInt(Number(b(t)) & 63); }
    }
    const over = (t, r) => { if (r > 2147483647 || r < -2147483648) t.m.note("overflow", t, { op }, at); };
    if (c === "i") switch (op) {
      case "+": return (t) => { const r = a(t) + b(t), v = r | 0; if (r !== v) over(t, r); return v; }; case "-": return (t) => { const r = a(t) - b(t), v = r | 0; if (r !== v) over(t, r); return v; }; case "*": return (t) => { const x = a(t), y = b(t), v = Math.imul(x, y); if (v !== x * y) over(t, x * y); return v; };
      case "/": return (t) => { const x = a(t), y = b(t); if (y === 0) crash(at, 8, "div0"); if (x === -2147483648 && y === -1) crash(at, 8, "divover"); return (x / y) | 0; }; case "%": return (t) => { const x = a(t), y = b(t); if (y === 0) crash(at, 8, "div0"); return x % y | 0; };
      case "&": return (t) => a(t) & b(t); case "|": return (t) => a(t) | b(t); case "^": return (t) => a(t) ^ b(t); case "<<": return (t) => a(t) << b(t); default: return (t) => a(t) >> b(t);
    }
    switch (op) { case "+": return (t) => (a(t) + b(t)) >>> 0; case "-": return (t) => (a(t) - b(t)) >>> 0; case "*": return (t) => Math.imul(a(t), b(t)) >>> 0; case "/": return (t) => { const x = a(t), y = b(t); if (y === 0) crash(at, 8, "div0"); return Math.floor(x / y); }; case "%": return (t) => { const x = a(t), y = b(t); if (y === 0) crash(at, 8, "div0"); return x % y; }; case "&": return (t) => (a(t) & b(t)) >>> 0; case "|": return (t) => (a(t) | b(t)) >>> 0; case "^": return (t) => (a(t) ^ b(t)) >>> 0; case "<<": return (t) => (a(t) << b(t)) >>> 0; default: return (t) => a(t) >>> b(t); }
  }
  /** Arguments from right to left, as gcc does; then the call, whose value waits in a slot of the frame. */
  call(e) {
    const n = e.args.length, args = Array(n); for (let i = n - 1; i >= 0; i--) args[i] = this.x(e.args[i]);
    const s = this.slot(), { at } = e, direct = e.f.k === "var" && e.f.sym.kind === "func" ? e.f.sym : null, all = (t) => { const v = Array(n); for (let i = n - 1; i >= 0; i--) v[i] = args[i](t); return v; }, off = isAgg(e.ty) ? this.room(e.ty) : -1, tys = e.args.map((a) => a.ty);
    if (direct?.body) { const f = direct.body; this.emit((t) => { enter(t, f, all(t), { slot: s, off, tys, at }); }); } else if (direct) {
      if (!lib.has(direct.name)) this.missing.push({ name: direct.name, at, fn: this.fn.name });
      const { name } = direct, ret = e.ty; this.emit((t) => { t.args = all(t); }); this.emit((t) => lib.call(t, name, t.args, { slot: s, tys, ret, at, off }));
    } else {
      const f = this.x(e.f), ret = e.ty; let k; this.emit((t) => { k = f(t); t.args = all(t); t.target = k; });
      this.emit((t) => { const b = t.m.prog.fns.find((x) => x.addr === t.target); if (b) { enter(t, b, t.args, { slot: s, off, tys, at }); return undefined; } const l = lib.at.get(t.target); if (l) return lib.call(t, l, t.args, { slot: s, tys, ret, at, off }); throw new Fault(11, t.target === 0 ? "nullcall" : "badcall", { a: t.target }); });
    }
    return (t) => t.tmp[s];
  }
}
export { isInt };
