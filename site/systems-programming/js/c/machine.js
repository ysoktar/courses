// A running C program: threads with frames over one memory. Its run(n) is what the kernel calls when the process has its turn.
import { SysError } from "../sys/fs.js";
import { isAgg, isPtr } from "./types.js";
import { FRESH, FREED, Fault, Memory, NONE, STACK, STACK_TOP, SET, THREADS, cell } from "./memory.js";
import { LIB, Files, OUT } from "./lib.js";

const GEN = Object.getPrototypeOf(function* () { /* */ }).constructor;
/** Puts a new frame on the stack of a thread. how: { slot, off (where a struct is returned to), tys, at, done(value) } */
export function enter(t, f, args, how = {}) {
  const va = f.va && args.length > f.params.length ? (args.length - f.params.length) * 8 : 0, size = Math.ceil((f.size + 16) / 16) * 16 + Math.ceil(va / 16) * 16, fp = t.sp - 16 - size, { mem } = t.m;
  if (fp < t.seg.base + 256) throw new Fault(11, "stack");
  t.frames.push({ f: t.f, pc: t.pc, fp: t.fp, sp: t.sp, tmp: t.tmp, how, va: t.va, held: t.gen, args: t.args });
  t.f = f; t.pc = f.pc; t.fp = fp; t.sp = fp; t.tmp = []; t.gen = null; t.seg.ok.fill(FRESH, fp - t.seg.base, fp - t.seg.base + size); t.depth = Math.max(t.depth ?? 0, t.frames.length);
  f.params.forEach((p, i) => { if (i >= args.length) return; if (isAgg(p.ty)) mem.move(fp + p.off, args[i], p.ty.size); else mem.set(fp + p.off, p.ty, args[i]); });
  if (va) { t.va = fp + size - Math.ceil(va / 16) * 16; for (let i = f.params.length; i < args.length; i++) { const ty = how.tys?.[i]; mem.set(t.va + (i - f.params.length) * 8, isPtr(ty) ? ty : typeof args[i] === "bigint" ? { name: "long int" } : ty.k === "float" ? { name: "double" } : { name: "long int" }, isPtr(ty) || typeof args[i] === "bigint" || ty.k === "float" ? args[i] : BigInt(args[i])); } }
  t.m.kernel?.oncall?.(t, f, args);
}
export function leave(t, v, agg = false) {
  const b = t.frames.pop(), { how } = b;
  if (agg && how.off >= 0) { const { size } = t.f.ty.ret.self ?? t.f.ty.ret, d = b.fp + how.off; t.m.mem.move(d, v, size); v = d; }
  if (t.noValue) { t.noValue = false; if (how.used) t.m.note("novalue", t); }
  t.f = b.f; t.pc = b.pc; t.fp = b.fp; t.sp = b.sp; t.tmp = b.tmp; t.va = b.va; t.gen = b.held; t.args = b.args;
  if (how.done) return how.done(t, v);
  if (how.slot !== undefined) t.tmp[how.slot] = v;
  return undefined;
}
export const lib = {
  at: new Map(), has: (n) => n in LIB,
  /** Calls a function of the library. One that has to wait is a generator: the instruction is repeated until it ends. */
  call(t, name, args, how) {
    const f = LIB[name], { m } = t;
    if (f instanceof GEN) {
      const g = t.gen ?? (t.gen = f({ m, t, how, k: m.k, p: m.p, mem: m.mem, at: how.at, tys: how.tys }, ...args)); let r;
      try { r = g.next(t.answer); } catch (e) { t.gen = null; if (!(e instanceof SysError)) throw e; m.errno(e.errno); r = { done: true, value: how.ret && isPtr(how.ret) ? 0 : -1 }; }
      t.answer = undefined;
      if (!r.done) { if (r.value?.call) { const c = r.value.call; t.pc--; const b = m.prog.fns.find((x) => x.addr === c.f); if (!b) throw new Fault(11, "badcall", { a: c.f }); enter(t, b, c.args, { tys: [], done: (u, v) => { u.answer = v; } }); return undefined; } t.pc--; return r.value ?? undefined; }
      t.gen = null; if (t.over) return undefined; result(t, how, r.value); return undefined;
    }
    let v; try { v = f({ m, t, how, k: m.k, p: m.p, mem: m.mem, at: how.at, tys: how.tys }, ...args); } catch (e) { if (!(e instanceof SysError)) throw e; m.errno(e.errno); v = isPtr(how.ret) ? 0 : -1; }
    result(t, how, v); return undefined;
  },
};
function result(t, how, v) { if (how.slot === undefined) return; const { ret } = how; t.tmp[how.slot] = ret?.k === "int" && ret.size === 8 ? BigInt[ret.signed ? "asIntN" : "asUintN"](64, typeof v === "bigint" ? v : BigInt(Math.trunc(v ?? 0))) : v === undefined ? 0 : typeof v === "bigint" && ret?.k !== "int" ? Number(v) : v; }

export class Machine {
  constructor(prog, k, p, argv = ["./a.out"], env = {}) {
    Object.assign(this, { prog, k, p, mem: new Memory(Uint8Array.from(prog.ro), prog.data), notes: [], threads: [], steps: 0, nextTid: 1, exits: [], turn: 0, seedr: 1, waiters: 0 });
    const seg = this.mem.stack(STACK, STACK_TOP + 0x1000 - STACK); this.garbage(seg);
    const t = this.main = this.thread(seg, STACK_TOP - 0x100), { mem } = this;
    // argv and environment above the stack, as Linux puts them
    let sp = STACK_TOP; const text = (s) => { sp -= s.length + 1; mem.store(sp, s); return sp; }, ps = argv.map(text), es = Object.entries(env).map(([n, v]) => text(`${n}=${v}`)); sp = Math.floor(sp / 16) * 16 - (ps.length + es.length + 3) * 8 - 16; sp = Math.floor(sp / 16) * 16;
    const argp = sp, P = { k: "ptr" }; ps.forEach((a, i) => mem.set(argp + i * 8, P, a)); mem.set(argp + ps.length * 8, P, 0); const envp = argp + (ps.length + 1) * 8; es.forEach((a, i) => mem.set(envp + i * 8, P, a)); mem.set(envp + es.length * 8, P, 0); this.envp = envp; Object.assign(this, { argp, argc: argv.length, argText: Math.min(...ps) });
    t.sp = sp - 32; this.files = new Files(this);
    for (const g of prog.globals) if (["stdin", "stdout", "stderr"].includes(g.name)) mem.set(g.addr, g.ty, this.files.std[g.name]); else if (g.name === "optind") mem.set(g.addr, g.ty, 1);
    enter(t, prog.main, prog.main.params.map((_, i) => [argv.length, argp, envp][i]), { done: (u, v) => { u.m.code = Number(v) & 255; u.m.finish(u); } }); // u.m: after a fork it is another machine
    enter(t, prog.init, [], {});
  }
  garbage(seg) { let x = 2463534242; const w = new Int32Array(seg.u8.buffer, seg.u8.length - 65536, 16384); for (let i = 0; i < w.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; w[i] = i % 3 ? (i % 5 === 0 ? 32767 : x >> 8) : 0; } }
  thread(seg, sp) { const t = { m: this, id: this.nextTid++, seg, pc: 0, fp: sp, sp, tmp: [], frames: [], f: null, gen: null, wait: null, args: null }; this.threads.push(t); return t; }
  /** fork: the same program at the same place, with memory of its own. */
  copy(p, t) {
    const m = Object.create(Machine.prototype); Object.assign(m, this, { p, notes: [], waiters: 0, parentNotes: this.notes, began: this.steps });
    m.mem = this.mem.copy(new Map(this.threads.map((x) => [x.seg, x.sp - 4096]))); const u = { ...t, m, seg: m.mem.stacks[this.mem.stacks.indexOf(t.seg)], tmp: t.tmp.slice(), frames: t.frames.map((f) => ({ ...f, tmp: f.tmp.slice() })), gen: null, wait: null };
    m.threads = [u]; m.main = this.main === t ? u : null; m.files = this.files.copy(m); m.exits = this.exits.slice(); return [m, u];
  }
  errno(n) { if (n === undefined) return this.err ?? 0; this.err = n; if (this.errAt) this.mem.set(this.errAt, { name: "int" }, n); return n; }
  // ------------------------------------------------------------ what a careful tool would report
  where(t) { for (let pc = t.pc - 1; pc >= 0; pc--) if (this.prog.marks[pc]) return this.prog.marks[pc]; return null; }
  note(kind, t, info = {}, at = null) { const w = at ?? this.where(t), key = `${kind}:${w?.line}:${w?.file}`; const old = this.notes.find((n) => n.key === key); if (old) { old.times++; return; } if (this.notes.length < 50) this.notes.push({ key, kind, line: w?.line ?? 0, file: w?.file, times: 1, pid: this.p?.pid, fn: t.f?.name, ...info }); }
  /** Called when the shadow of a byte that is read or written is not “written before”. */
  look(k, s, a, t, at, write = false) {
    if (k === FREED) this.note(write ? "writefreed" : "readfreed", t, this.block(a), at); else if (k === NONE && s === this.mem.heap) this.note(write ? "writeoutside" : "readoutside", t, this.block(a), at); else if (k === FRESH && !write) this.note("uninit", t, { name: this.nameOf(a, t) }, at);
  }
  block(a) { let best = null; for (const b of this.mem.blocks.values()) if (b.a <= a && (!best || b.a > best.a)) best = b; return best ? { size: best.size, off: a - best.a, made: best.line } : {}; }
  nameOf(a, t) { for (const v of t.f?.vars ?? []) if (!v.hidden && a >= t.fp + v.off && a < t.fp + v.off + Math.max(1, v.ty.size)) return v.name; return null; }
  // ------------------------------------------------------------ running
  start(f, arg) { const seg = this.mem.stack(262144, THREADS - this.mem.stacks.length * 0x801000), t = this.thread(seg, seg.end - 64); enter(t, f, [arg], { done: (u, v) => u.m.endThread(u, v) }); return t; }
  endThread(t, v) { t.value = v; t.dead = true; t.wait = null; this.threads = this.threads.filter((x) => x !== t); (this.ended ??= new Map()).set(t.id, t); this.k?.log("thread-exit", this.p, { tid: t.id }); return { again: true }; }
  /** The end of main or exit(): atexit functions, then the buffers go out, then the process is over. */
  finish(t) { const f = this.exits.pop(); if (f) { enter(t, this.prog.fns.find((x) => x.addr === f), [], { done: (u) => { u.m.finish(u); } }); return; } t.over = true; t.gen = OUT(this, t); this.threads = [t]; }
  run(n) {
    const { code } = this.prog, { p } = this;
    try {
      while (n > 0) {
        if (p.pending.length) this.signal();
        const live = this.threads.filter((t) => !t.wait || t.wait.until()); if (!live.length) { if (!this.threads.length) { this.over(); return "end"; } const w = this.threads.map((t) => t.wait), at = w.map((x) => x.at).filter((x) => x != null); return { until: () => w.some((x) => x.until()), at: at.length ? Math.min(...at) : undefined, why: w[0].why, fd: w[0].fd, pid: w[0].pid, line: this.where(this.threads[0])?.line }; }
        const { seed } = this.k; const t = this.threads.length === 1 ? live[0] : live[(seed ? this.k.rand(live.length) : this.turn++) % live.length]; t.wait = null; this.cur = t;
        let q = this.threads.length === 1 ? n : Math.min(n, seed ? 1 + this.k.rand(40) : 47 + (this.turn % 5) * 3);
        while (q-- > 0) {
          n--; this.steps++;
          if (t.over) { const r = t.gen.next(); if (r.done) { this.over(); return "end"; } if (r.value) { t.wait = r.value; break; } continue; }
          const r = code[t.pc++](t);
          if (r !== undefined && r !== null) { if (r.until) { t.wait = r; break; } if (r === "exec") return null; if (r.again) break; }
          if (p.pending.length || p.state !== "run") break;
          if (this.watch && this.prog.marks[t.pc] && !t.gen) { this.stopped = true; return null; }
        }
      }
      return null;
    } catch (e) { return this.crash(e); }
  }
  over() { this.p.code = this.code ?? 0; this.p.machine = this; }
  crash(e) {
    const { p } = this; if (e instanceof RangeError && /memory|allocation/i.test(e.message)) e = new Fault(9, "memory"); if (!(e instanceof Fault)) { if (e instanceof SysError) { p.code = 1; return "end"; } throw e; }
    const t = this.cur, at = e.at ?? this.where(t); this.notes.push({ kind: e.kind, line: at?.line ?? 0, file: at?.file, fatal: true, sig: e.sig, pid: p.pid, fn: t.f?.name, times: 1, ...e.info }); this.dead = e;
    const h = p.handlers.get(e.sig); if (typeof h === "object" && !t.failing) { t.failing = true; p.pending.push(e.sig); t.pc--; return null; }
    p.machine = this; this.k.log("signal", p, { sig: e.sig, from: 0 }); this.k.exit(p, e.sig); return null;
  }
  signal() {
    const { p } = this, s = p.pending.shift(), h = p.handlers.get(s); if (typeof h !== "object") return;
    const f = this.prog.fns.find((x) => x.addr === h.addr), t = this.threads[0]; if (!f || !t) return; this.k.log("handler", p, { sig: s });
    const was = t.wait, mine = !p.mask?.has(s); (p.mask ??= new Set()).add(s); t.wait = null; enter(t, f, [s], { tys: [], signal: s, done: (u) => { if (mine) u.m.k.unmask(u.m.p, [s]); if (!was) return; if (was.interrupt) u.answer = "signal"; else u.wait = was.until() ? null : was; } });
  }
  // ------------------------------------------------------------ for looking inside
  /** Frames from the newest to the oldest: { name, line, vars: [{ name, ty, addr }] } */
  stack(t = this.threads[0]) {
    if (!t) return []; const out = []; let { f, pc, fp } = t;
    for (let i = t.frames.length; ; i--) { if (f && f.name !== "<init>") out.push({ name: f.name, line: this.line(pc)?.line ?? 0, fp, vars: f.vars.filter((v) => !v.hidden && !v.name.startsWith("<") && (v.param || (pc >= (v.at0 ?? v.from ?? 0) && pc < (v.to ?? Infinity)))).map((v) => ({ name: v.name, ty: v.ty, addr: fp + v.off, param: v.param, sym: v })) }); if (i <= 0) break; ({ f, pc, fp } = t.frames[i - 1]); if (!f) break; }
    return out;
  }
  line(pc) { for (let i = pc; i >= 0; i--) if (this.prog.marks[i]) return this.prog.marks[i]; return null; }
  /** Reading without leaving traces: { v } or { bad: "fresh" | "freed" | "none" } */
  peek(a, ty) { let s; try { s = this.mem.seg(a, Math.max(1, ty.size)); } catch { return { bad: "none" }; } const k = s.ok[a - s.base]; if (k !== SET) return { bad: { [FRESH]: "fresh", [FREED]: "freed", [NONE]: "none" }[k] }; const [, r] = cell(ty); return { v: r(s.dv, a - s.base) }; }
}
