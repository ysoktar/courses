// Runs a program and writes down what a reader wants to see before every line: the call stack, the objects, the output.
import { Arr, Box, Machine, Obj, pooled, Str } from "./run.js";
import { isPrim } from "./types.js";
import { text } from "./values.js";

const quote = (s) => `"${(s.length > 40 ? `${s.slice(0, 39)}…` : s).replace(/\n/g, "\\n")}"`;
/**
 * @returns {{ steps: object[], machine: Machine, cut: boolean }}  a step: { line, thread, frames: [{ name, line, vars, on }], statics, heap, out, ret }
 *   a value: { text, kind } or { ref: number }; an object of the heap: { id, title, kind, rows: [[name, value]], cells: [value] }
 */
export function trace(program, { max = 400, strings = false, ...opts } = {}) {
  const steps = [], ids = new Map(), numbers = { n: 0 };
  let cut = false, ret = null, outer = null;
  const idOf = (o) => { if (!ids.has(o)) ids.set(o, ++numbers.n); return ids.get(o); };
  const m = new Machine(program, {
    ...opts, trace: true,
    onTick: (vm, fr) => { if (steps.length >= max) { cut = true; vm.halted = true; return; } steps.push(snap(vm, fr)); ret = null; },
    onReturn: (vm, fr, v) => { if (fr.m && !fr.m.isCtor && fr.m.ret && fr.m.ret.n !== "void") ret = { name: fr.m.name, value: value(v, fr.m.ret) }; },
  });
  function value(v, type) {
    if (type && isPrim(type)) return { text: type.n === "char" ? `'${text(v, "char")}'` : text(v, type.n), kind: "p" };
    if (v === null || v === undefined) return { text: "null", kind: "null" };
    if (v instanceof Str && !strings) return { text: quote(v.s), kind: "s" };
    if (v instanceof Box) return { text: v.type === "char" ? `'${text(v.v, "char")}'` : text(v.v, v.type), kind: "b" };
    if (v instanceof Obj && v.name !== undefined) return { text: v.name, kind: "e" };
    outer.push(v);
    return { ref: idOf(v) };
  }
  function card(vm, o) {
    const id = idOf(o);
    if (o instanceof Str) return { id, title: "String", kind: pooled(o) ? "pool" : "obj", rows: [["", { text: quote(o.s), kind: "s" }]] };
    if (o instanceof Arr) return { id, title: `${vm.T.show(o.e)}[${o.a.length}]`, kind: "arr", cells: o.a.slice(0, 24).map((x) => value(x, o.e)), more: Math.max(0, o.a.length - 24) };
    if (o.lam) return { id, title: `λ ${o.face.name}`, kind: "lam", rows: [], line: o.lam.line };
    if (o.cls.lib) {
      const e = vm.entries(o), l = e ? null : vm.items(o);
      if (e) return { id, title: o.cls.name, kind: "map", rows: e.slice(0, 16).map(([k, v]) => [value(k), value(v)]) };
      if (l) return { id, title: o.cls.name, kind: "list", cells: l.slice(0, 24).map((x) => value(x)), more: Math.max(0, l.length - 24) };
      const D = (n) => vm.D(n), get = (d, n) => o.f.get(vm.field(D(d), n));
      if (vm.instance(o, { k: "c", d: D("Throwable"), a: [] })) return { id, title: o.cls.name, kind: "obj", rows: [["message", value(get("Throwable", "message"))]] };
      if (o.cls.name === "StringBuilder") return { id, title: "StringBuilder", kind: "obj", rows: [["", value(get("StringBuilder", "s"))]] };
      if (o.cls.name === "Class") return { id, title: `Class ${vm.T.show(o.of)}`, kind: "obj", rows: [] };
      return { id, title: o.cls.name, kind: "obj", rows: [] };
    }
    const rows = [];
    for (const [f, v] of o.f) if (!f.owner.lib) rows.push([f.name, value(v, f.type), f.owner === o.cls ? null : f.owner.name]);
      else if (f.owner.name === "Throwable" && f.name === "message") rows.push([f.name, value(v, f.type), "Throwable"]);
    const out = !o.cls.isStatic && !o.cls.local && !o.cls.anon && o.env?.get(o.cls)?.outer;
    if (out) rows.push([`${o.cls.outer.name}.this`, value(out)]);
    const cells = vm.instance(o, { k: "c", d: vm.D("Collection"), a: [] }) ? vm.items(o)?.map((x) => value(x)) : null;
    return { id, title: o.cls.anon ? `${o.cls.anonOf.d.name} {…}` : o.cls.name, kind: "obj", rows, cells };
  }
  function snap(vm, fr) {
    outer = [];
    const frames = vm.cur.frames.filter((f) => f.user && f.m && f.m.name !== "<clinit>").map((f) => ({
      name: f.m.lambda ? "λ" : f.m.isCtor ? `new ${f.cls.name || f.cls.anonOf?.d.name}` : `${f.cls.anon ? "" : `${f.cls.name}.`}${f.m.name}`, line: f.line, on: f === fr,
      vars: [...(f.self && !f.m.lambda ? [["this", value(f.self)]] : []), ...[...f.vars].filter(([v, x]) => !v.name.startsWith("$") && !(v.name === "args" && x?.a?.length === 0)).map(([v, x]) => [v.name, value(x, v.type)])],
    }));
    const statics = [];
    for (const [d, s] of vm.statics) if (!d.lib) for (const [f, v] of s.f) if (!f.constant && f.const === undefined) statics.push([`${d.name}.${f.name}`, value(v, f.type)]);
    const heap = [], seen = new Set();
    let q = outer;
    while (q.length && heap.length < 40) { outer = []; for (const o of q) if (!seen.has(o) && heap.length < 40) { seen.add(o); heap.push(card(vm, o)); } q = outer; }
    heap.sort((a, b) => a.id - b.id);
    return { line: fr?.line ?? 0, thread: vm.cur.name, frames, statics, heap, out: vm.out.map((o) => ({ fd: o.fd, s: o.s })), ret };
  }
  m.run();
  if (!cut) { m.cur.frames.length = 0; steps.push({ ...snap(m, null), frames: [], end: true }); }
  return { steps, machine: m, cut };
}
