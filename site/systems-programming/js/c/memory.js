// The memory of a process: bytes in segments (text, data, heap, stacks). A shadow byte per byte knows whether it was ever written.
export const TEXT = 0x555555555000, RODATA = 0x555555556000, DATA = 0x555555558000, HEAP = 0x555555559000, STACK_TOP = 0x7ffffffde000, STACK = 8 << 20, THREADS = 0x7ffff7000000;
const NONE = 0, FRESH = 1, SET = 2, FREED = 3; // shadow: not yours, yours but never written, written, given back
export class Fault extends Error { constructor(sig, kind, info = {}) { super(kind); this.sig = sig; this.kind = kind; this.info = info; } }
export class Segment {
  constructor(name, base, size, ok = NONE) { this.name = name; this.base = base; this.u8 = new Uint8Array(size); this.dv = new DataView(this.u8.buffer); this.ok = new Uint8Array(size); if (ok) this.ok.fill(ok); this.end = base + size; }
  /** from: nothing below that address is in use, so it need not be copied */
  copy(from = this.base) { const s = Object.create(Segment.prototype); Object.assign(s, this); s.u8 = new Uint8Array(this.u8.length); s.ok = new Uint8Array(this.ok.length); const o = Math.max(0, from - this.base); s.u8.set(this.u8.subarray(o), o); s.ok.set(this.ok.subarray(o), o); s.dv = new DataView(s.u8.buffer); return s; }
  grow(size) { const u = new Uint8Array(size), k = new Uint8Array(size); u.set(this.u8); k.set(this.ok); this.u8 = u; this.ok = k; this.dv = new DataView(u.buffer); this.end = this.base + size; }
}
const HI = 4294967296;
/** How each kind of value is read and written: name → [size, read, write] */
export const CELL = {
  _Bool: [1, (d, o) => d.getUint8(o), (d, o, v) => d.setUint8(o, v)], char: [1, (d, o) => d.getInt8(o), (d, o, v) => d.setInt8(o, v)], "unsigned char": [1, (d, o) => d.getUint8(o), (d, o, v) => d.setUint8(o, v)],
  "short int": [2, (d, o) => d.getInt16(o, true), (d, o, v) => d.setInt16(o, v, true)], "short unsigned int": [2, (d, o) => d.getUint16(o, true), (d, o, v) => d.setUint16(o, v, true)],
  int: [4, (d, o) => d.getInt32(o, true), (d, o, v) => d.setInt32(o, v, true)], "unsigned int": [4, (d, o) => d.getUint32(o, true), (d, o, v) => d.setUint32(o, v, true)],
  "long int": [8, (d, o) => d.getBigInt64(o, true), (d, o, v) => d.setBigInt64(o, v, true)], "long unsigned int": [8, (d, o) => d.getBigUint64(o, true), (d, o, v) => d.setBigUint64(o, v, true)],
  float: [4, (d, o) => d.getFloat32(o, true), (d, o, v) => d.setFloat32(o, v, true)], double: [8, (d, o) => d.getFloat64(o, true), (d, o, v) => d.setFloat64(o, v, true)], "long double": [16, (d, o) => d.getFloat64(o, true), (d, o, v) => { d.setFloat64(o, v, true); d.setFloat64(o + 8, 0, true); }],
  ptr: [8, (d, o) => d.getInt32(o + 4, true) * HI + d.getUint32(o, true), (d, o, v) => { const h = Math.floor(v / HI); d.setInt32(o + 4, h, true); d.setUint32(o, v - h * HI, true); }],
};
CELL["signed char"] = CELL.char; CELL["long long int"] = CELL["long int"]; CELL["long long unsigned int"] = CELL["long unsigned int"];
export const cell = (t) => (t.k === "ptr" || t.k === "func" ? CELL.ptr : t.enum ? CELL["unsigned int"] : CELL[t.name]);

export class Memory {
  constructor(ro, dataSize) {
    this.ro = new Segment("rodata", RODATA, Math.max(16, ro.length), SET); this.ro.u8.set(ro); this.data = new Segment("data", DATA, Math.max(16, dataSize), SET); this.heap = new Segment("heap", HEAP, 65536); this.stacks = []; this.blocks = new Map(); this.free = []; this.top = HEAP + 0x2a0; this.last = this.data; this.used = 0; this.peak = 0; this.count = 0;
  }
  copy(low) {
    const m = Object.create(Memory.prototype); m.ro = this.ro; m.data = this.data.copy(); m.heap = this.heap.copy(); m.stacks = this.stacks.map((s) => s.copy(low.get(s) ?? s.base)); m.blocks = new Map([...this.blocks].map(([a, b]) => [a, { ...b }])); m.free = this.free.slice(); m.last = m.data;
    for (const n of ["top", "used", "peak", "count"]) m[n] = this[n]; return m;
  }
  stack(size, base) { const s = new Segment("stack", base, size, FRESH); this.stacks.push(s); return s; }
  /** The segment that holds n bytes at a; a crash when there is none. */
  seg(a, n, write = false) {
    const l = this.last; if (a >= l.base && a + n <= l.end) return l;
    for (const s of this.stacks) if (a >= s.base && a + n <= s.end) return (this.last = s);
    if (a >= HEAP && a + n <= this.heap.end) return (this.last = this.heap);
    if (a >= DATA && a + n <= this.data.end) return (this.last = this.data);
    if (a >= RODATA && a + n <= this.ro.end) { if (write) throw new Fault(11, "readonly", { a }); return this.ro; }
    throw new Fault(11, a === 0 || (a > -65536 && a < 65536) ? "null" : "segv", { a, write });
  }
  /** What is wrong with a place on the heap: "freed", "outside" or null. */
  bad(s, o) { const k = s.ok[o]; return s === this.heap ? (k === FREED ? "freed" : k === NONE ? "outside" : null) : null; }
  // ------------------------------------------------------------ malloc
  alloc(size, line = 0) {
    if (size > 0x10000000) return 0;
    const need = Math.max(32, Math.ceil((size + 8) / 16) * 16), i = this.free.findIndex((f) => f.need === need); let a;
    if (i >= 0) a = this.free.splice(i, 1)[0].a; else { a = this.top; this.top += need; if (this.top + 16 > this.heap.end) this.heap.grow(Math.max(this.heap.u8.length * 2, Math.ceil((this.top - HEAP + 65536) / 65536) * 65536)); }
    this.blocks.set(a, { a, size, need, line }); this.heap.ok.fill(FRESH, a - HEAP, a - HEAP + size); this.heap.ok.fill(NONE, a - HEAP + size, a - HEAP + need); this.used += size; this.peak = Math.max(this.peak, this.used); this.count++; return a;
  }
  release(a, line = 0) { const b = this.blocks.get(a); if (!b || b.freed) return b ? "double" : "invalid"; b.freed = line || true; this.free.unshift({ a, need: b.need }); this.heap.ok.fill(FREED, a - HEAP, a - HEAP + b.size); this.used -= b.size; return null; }
  live() { return [...this.blocks.values()].filter((b) => !b.freed && !b.own); }
  // ------------------------------------------------------------ bytes for the library
  byte(a) { const s = this.seg(a, 1); return s.u8[a - s.base]; }
  put(a, v) { const s = this.seg(a, 1, true), o = a - s.base; s.u8[o] = v; if (s.ok[o] === FRESH) s.ok[o] = SET; }
  bytes(a, n) { if (!n) return new Uint8Array(0); const s = this.seg(a, n); return s.u8.subarray(a - s.base, a - s.base + n); }
  write(a, b) { if (!b.length) return; const s = this.seg(a, b.length, true), o = a - s.base; s.u8.set(b, o); for (let i = 0; i < b.length; i++) if (s.ok[o + i] === FRESH) s.ok[o + i] = SET; }
  /** memmove, with what is known about the bytes */
  move(d, a, n) { if (!n) return; const s = this.seg(a, n), t = this.seg(d, n, true), k = s.ok.slice(a - s.base, a - s.base + n), o = d - t.base; t.u8.set(s.u8.slice(a - s.base, a - s.base + n), o); for (let i = 0; i < n; i++) if (t.ok[o + i] === FRESH || t.ok[o + i] === SET) t.ok[o + i] = k[i] === FRESH ? FRESH : SET; }
  string(a) { const s = this.seg(a, 1); let o = a - s.base, out = ""; const { u8 } = s; for (;;) { if (o >= u8.length) throw new Fault(11, "segv", { a: s.base + o }); const c = u8[o++]; if (!c) return out; out += String.fromCharCode(c); } }
  store(a, s) { const b = new Uint8Array(s.length + 1); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); this.write(a, b); }
  get(a, t) { const [n, r] = cell(t), s = this.seg(a, n); return r(s.dv, a - s.base); }
  set(a, t, v) { const [n,, w] = cell(t), s = this.seg(a, n, true), o = a - s.base; w(s.dv, o, v); for (let i = 0; i < n; i++) if (s.ok[o + i] === FRESH) s.ok[o + i] = SET; }
}
export { NONE, FRESH, SET, FREED };
