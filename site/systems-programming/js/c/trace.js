// A program one statement at a time: after each, what every process has on its stack, in its globals and on its heap.
import { encode, decode } from "../sys/fs.js";
import { Kernel } from "../sys/kernel.js";
import { ENV, HOME, system } from "../sys/machine.js";
import { compile, image } from "./compile.js";
import { show } from "./types.js";
import { RODATA, DATA, HEAP, STACK_TOP } from "./memory.js";

const CELLS = 24, CHARS = 40;
const NAMES = { "\n": "\\n", "\t": "\\t", "\0": "\\0", "\r": "\\r", "\b": "\\b", "\x07": "\\a", "\\": "\\\\", "'": "\\'" };
export const charText = (v) => { const c = String.fromCharCode(v & 255); return NAMES[c] ?? (v >= 32 && v < 127 ? c : `\\x${(v & 255).toString(16)}`); };
const isChar = (ty) => ty.k === "int" && ty.size === 1 && ty.name !== "_Bool";
export const hex = (a) => `0x${a.toString(16)}`;
const num = (v) => { if (typeof v === "bigint" || Number.isInteger(v)) return String(v); if (!Number.isFinite(v)) return Number.isNaN(v) ? "nan" : v > 0 ? "inf" : "-inf"; const s = Number(v.toPrecision(7)); return String(s); };

/** What lies at an address, for drawing: { a, k: "val"|"ptr"|"arr"|"rec"|"raw", … } */
function look(m, a, ty, todo, depth = 0) {
  if (ty.k === "array") {
    const n = ty.n ?? 0, chars = isChar(ty.of), max = chars ? CHARS : ty.of.k === "array" ? 12 : CELLS, items = [];
    for (let i = 0; i < Math.min(n, max); i++) items.push(look(m, a + i * ty.of.size, ty.of, todo, depth + 1));
    return { a, k: "arr", chars, items, more: Math.max(0, n - max), end: a + n * ty.of.size };
  }
  if (ty.k === "struct" || ty.k === "union") return { a, k: "rec", union: ty.k === "union", rows: ((ty.self ?? ty).fields ?? []).map((f) => [f.name ?? "", f.bits != null ? { a, k: "val", s: "…" } : look(m, a + f.off, f.ty, todo, depth + 1)]) };
  if (ty.k === "func" || ty.k === "void") return { a, k: "val", s: "" };
  const r = m.peek(a, ty);
  if (r.bad) return { a, k: "val", bad: r.bad, s: r.bad === "fresh" ? "?" : "✗", ptr: ty.k === "ptr" };
  if (ty.k === "ptr") {
    if (!r.v) return { a, k: "val", s: "NULL", nul: true };
    if (ty.to.k === "func") return { a, k: "val", s: m.prog.fns.find((f) => f.addr === r.v)?.name ?? hex(r.v), fn: true };
    todo.push([r.v, ty.to]);
    const e = { a, k: "ptr", to: r.v, s: hex(r.v) };
    if (r.v >= RODATA && r.v < DATA) { try { e.text = m.mem.string(r.v); } catch { /* not a text */ } }
    else if (isChar(ty.to) && r.v >= m.argText && r.v < STACK_TOP) e.text = m.mem.string(r.v);
    if (ty.to.name === "FILE") { const f = m.files.list.get(r.v); e.text = f ? `FILE, fd ${f.fd}` : "FILE"; e.file = true; }
    return e;
  }
  if (isChar(ty)) return { a, k: "val", s: ty.name === "unsigned char" ? String(r.v) : `'${charText(r.v)}'`, c: charText(r.v), v: r.v };
  if (ty.enum) { const x = Object.entries(ty.enum.values ?? {}).find(([, v]) => v === r.v); return { a, k: "val", s: x ? x[0] : String(r.v) }; }
  return { a, k: "val", s: num(r.v) };
}
const OWN = (g) => !g.hidden && !["stdin", "stdout", "stderr", "optarg", "optind", "opterr", "environ"].includes(g.name) && !g.at?.sys && !g.name.startsWith("<");
/** One process as a picture. kinds: block → the type its pointers say it has, remembered between steps. */
export function picture(m, kinds = new WeakMap()) {
  const todo = [], { mem } = m, on = (l) => l.map((v) => ({ name: v.name, type: show(v.ty), param: v.param, node: look(m, v.addr, v.ty, todo) }));
  const threads = m.threads.map((t) => ({ id: t.id, name: t.name, wait: t.wait?.why, frames: t.over ? [] : m.stack(t).map((f) => ({ name: f.name, line: f.line, vars: on(f.vars) })) })), statics = m.prog.globals.filter((g) => OWN(g) && g.addr).map((g) => ({ name: g.name, fn: typeof g.static === "string" ? g.static : null, type: show(g.ty), node: look(m, g.addr, g.ty, todo) }));
  const blocks = [...mem.blocks.values()].filter((b) => !b.own), heap = [], seen = new Set();
  const find = (a) => blocks.find((b) => a >= b.a && a < b.a + Math.max(1, b.size));
  for (let i = 0; i < todo.length && i < 4000; i++) {
    const [a, ty] = todo[i]; if (a < HEAP) continue; const b = find(a); if (!b) continue; const old = kinds.get(b);
    if (ty.k !== "void" && ty.size > 0 && (a - b.a) % ty.size === 0 && (!old || (isChar(old) && b.size % ty.size === 0 && !isChar(ty)))) kinds.set(b, ty);
    if (seen.has(b)) continue; seen.add(b); const k = kinds.get(b); if (k) look(m, b.a, { k: "array", n: Math.min(200, Math.floor(b.size / k.size)), of: k }, todo);
  }
  for (const b of blocks) { const k = kinds.get(b), n = k ? Math.floor(b.size / k.size) : 0; heap.push({ a: b.a, size: b.size, line: b.line, freed: b.freed, reached: seen.has(b), type: k ? show(k) : null, node: k && !b.freed ? (n === 1 && !isChar(k) ? look(m, b.a, k, []) : look(m, b.a, { k: "array", n, of: k }, [])) : null }); }
  const argv = threads.some((x) => x.frames.some((f) => f.vars.some((v) => v.node.to === m.argp))) ? look(m, m.argp, { k: "array", n: m.argc + 1, of: { k: "ptr", to: { k: "int", name: "char", size: 1 }, size: 8 } }, []) : null;
  return { threads, statics, heap, argv };
}
/** The descriptors of a process, in words the page translates. */
export const descriptors = (k, p) => [...p.fds].sort((a, b) => a[0] - b[0]).map(([n, o]) => ({ n, kind: o.kind, way: o.read && o.write ? "rw" : o.read ? "r" : "w", pipe: o.pipe?.id, path: o.path?.replace(`${HOME}/`, ""), pos: o.kind === "file" ? o.pos : null }));

/** → { ok, text, list } when it does not compile, else { ok, steps, cut, kernel, machine }. A step: { pid, line, file, out, procs: [{ pid, ppid, state, wait, line, …picture }], pipes } */
export function trace(source, { input = "", args = [], files = {}, seed = 0, max = 500, more = [], name = "main.c", from = null } = {}) {
  const f = system(files), c = compile([[name, source], ...more], { wall: true, open: (n) => { try { return decode(f.read(n, HOME)); } catch { return null; } } });
  if (!c.ok) return { ok: false, text: c.text, list: c.list };
  const k = new Kernel({ fs: f, input: encode(input), seed }), p = k.spawn(null, "a.out", { cwd: HOME, env: { ...ENV, PWD: HOME } }); p.pgid = p.pid; k.tty.fg = p.pid; k.terminal(p);
  const argv = ["./a.out", ...args].map(encode); p.args = argv; p.body = image(c.prog).start(k, p, argv, p.env); const m = p.body, kinds = new WeakMap(), steps = [], keep = new Map(), pipes = new Map(); m.watch = true;
  const snap = (who, end) => {
    const procs = [];
    for (const q of k.procs.values()) { if (q === k.init) continue; const w = q.body?.prog ? q.body : null; if (w && (q === who || !keep.has(q.pid)) && q.state !== "zombie") keep.set(q.pid, picture(w, kinds)); const wait = q.wait ?? w?.threads?.[0]?.wait; procs.push({ pid: q.pid, ppid: q.ppid, name: q.name, state: q.state, status: q.status, wait: q.state === "run" && (q.wait || w?.threads.every((x) => x.wait)) ? wait?.why : null, line: w && q.state !== "zombie" ? w.line(w.threads[0]?.pc ?? 0)?.line : 0, fds: descriptors(k, q), tid: w?.cur?.id, ...(q.state === "zombie" ? { threads: [], statics: [], heap: [] } : keep.get(q.pid) ?? { threads: [], statics: [], heap: [] }) }); for (const o of q.fds.values()) if (o.pipe) pipes.set(o.pipe.id, o.pipe); }
    const w = who?.body, at = !end && w?.prog ? w.line(w.cur?.pc ?? 0) : null;
    steps.push({ pid: who?.pid, tid: w?.cur?.id, line: at?.line ?? 0, file: at?.file, out: k.out.length, last: k.out.at(-1)?.s.length ?? 0, ev: k.events.length, now: k.now, procs, pipes: [...pipes.values()].map((x) => ({ id: x.id, buf: x.buf.slice(0, 60), n: x.buf.length, r: x.r.refs, w: x.w.refs })), end });
  };
  let cut = false; const user = (l) => l && (!from || l.line >= from);
  for (let turns = 0; ; turns++) {
    const s = k.run(1, { quantum: 400 }); if (s === "done" || s === "input" || s === "stuck") break;
    const w = k.current?.body; if (w?.stopped) { w.stopped = false; if (user(w.line(w.cur.pc))) snap(k.current); }
    if (steps.length >= max || turns > 40000) { cut = true; break; }
  }
  snap(null, true); return { ok: true, text: c.text, list: c.list, steps, cut, kernel: k, machine: m, p };
}
/** What was on the screen at a step: [{ s, fd, pid }] */
export const screen = (k, s) => { const l = k.out.slice(0, s.out).map((o) => ({ ...o, s: decode(o.s) })); if (l.length) l[l.length - 1].s = decode(k.out[s.out - 1].s.slice(0, s.last)); return l; };
