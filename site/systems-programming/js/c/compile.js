// gcc: source files → a program the machine runs, with the messages of the compiler.
import { decode, encode, SysError } from "../sys/fs.js";
import { Kernel, gen } from "../sys/kernel.js";
import { ENV, HOME, extra, system } from "../sys/machine.js";
import { UTILS } from "../sys/commands.js";
import { Diagnostics, Preprocessor, Stop } from "./lex.js";
import { Parser } from "./parse.js";
import { Gen } from "./gen.js";
import { Machine } from "./machine.js";

/** files: [[name, text], …] · open(name) → text of a header → { prog, list, text, ok } */
export function compile(files, { open = () => null, wall = false, defines = {}, link = true, only = null } = {}) {
  const sources = new Map(files), diag = new Diagnostics(sources), units = [];
  for (const [name, text] of files) {
    diag.fn = null; const from = diag.list.length;
    try {
      const pre = new Preprocessor(diag, open, defines); pre.file(name, text); if (only === "pre") { units.push(pre.out); continue; }
      const p = new Parser(pre.out, diag, { wall }); units.push(p.program());
    } catch (e) { if (!(e instanceof Stop)) throw e; }
    diag.list.splice(from, Infinity, ...diag.list.slice(from).filter((d, i, l) => l.findIndex((x) => x.line === d.line && x.col === d.col && x.text === d.text) === i));
  }
  const res = { list: diag.list, get text() { return diag.print() + (this.linker ?? ""); }, ok: !diag.failed, prog: null, units }; if (!res.ok || only || !link) return res;
  // linking: names that several files share
  const syms = new Map(), errors = [], prog = { globals: [], funcs: [], strings: [] };
  for (const u of units) { for (const f of u.funcs) { const o = syms.get(f.name); if (o && f.sym.storage !== "static") errors.push(`/usr/bin/ld: ${f.at.file}: in function \`${f.name}':\n${f.at.file}:(.text+0x0): multiple definition of \`${f.name}'; ${o.at.file}: first defined here\n`); if (f.sym.storage !== "static") syms.set(f.name, f); } prog.funcs.push(...u.funcs); prog.strings.push(...u.strings); }
  for (const u of units) for (const g of u.globals) { if (g.static || g.storage === "static" || g.hidden) { prog.globals.push(g); continue; } const o = syms.get(g.name); if (o?.kind === "var") { if (g.storage === "extern") { Object.defineProperty(g, "addr", { get: () => o.addr, set() { /* the one that defines it has the place */ } }); continue; } if (o.storage === "extern") { prog.globals.splice(prog.globals.indexOf(o), 1); Object.defineProperty(o, "addr", { get: () => g.addr, set() { /* */ } }); } else { errors.push(`/usr/bin/ld: multiple definition of \`${g.name}'; ${o.at.file}: first defined here\n`); continue; } } syms.set(g.name, g); prog.globals.push(g); }
  for (const u of units) for (const x of collect(u)) if (!x.body && syms.get(x.name)?.body !== undefined) x.body = syms.get(x.name);
  const out = new Gen(prog, diag).build();
  for (const m of out.missing) errors.push(`/usr/bin/ld: ${m.at?.file ?? "main.c"}: in function \`${m.fn ?? "main"}':\n${m.at?.file ?? "main.c"}:(.text+0x${(m.at?.line ?? 1).toString(16)}): undefined reference to \`${m.name}'\n`);
  if (!out.main) errors.unshift("/usr/bin/ld: /usr/lib/gcc/x86_64-linux-gnu/13/../../../x86_64-linux-gnu/Scrt1.o: in function `_start':\n(.text+0x1b): undefined reference to `main'\n");
  if (errors.length) { res.ok = false; res.linker = `${[...new Set(errors)].join("")}collect2: error: ld returned 1 exit status\n`; return res; }
  res.prog = out; return res;
}
/** The function names a unit uses. */
function collect(u) { const out = new Set(), seen = new Set(); const go = (x) => { if (!x || typeof x !== "object" || seen.has(x)) return; seen.add(x); if (x.kind === "func") out.add(x); if (Array.isArray(x)) { for (const y of x) go(y); return; } for (const [n, y] of Object.entries(x)) if (n !== "ty" && n !== "at" && y && typeof y === "object" && !(y instanceof Map)) go(y); }; go(u.funcs); go(u.globals); return out; }

export const image = (prog) => ({ start: (k, p, argv, env) => { const m = new Machine(prog, k, p, argv, env); p.machine = m; (k.machines ??= []).push(m); return m; } });
/** Compiles and runs a program from beginning to end. → { ok, text (messages), out, code, kernel, machine } */
export function runC(source, { input = "", args = [], files = {}, seed = 0, limit = 2e7, wall = false, more = [], fs = null, name = "main.c", keyboard = false, onout = null, piped = false } = {}) {
  const f = fs ?? system(files), c = compile([[name, source], ...more], { wall, open: (n) => { try { return decode(f.read(n, HOME)); } catch { return null; } } }); if (!c.ok) return { ok: false, text: c.text, list: c.list, out: "", code: 1 };
  const k = new Kernel({ fs: f, input: keyboard ? null : encode(input), seed, onout }), p = k.spawn(null, "a.out", { cwd: HOME, env: { ...ENV, PWD: HOME } }); p.pgid = p.pid; k.tty.fg = p.pid; k.terminal(p); k.piped = piped; p.args = ["./a.out", ...args]; p.body = image(c.prog).start(k, p, ["./a.out", ...args].map(encode), p.env); const m = p.body;
  k.run(limit); return { ok: true, text: c.text, list: c.list, out: decode(k.text), code: p.status & 127 ? 128 + (p.status & 127) : p.status >> 8, sig: p.status & 127, kernel: k, machine: m, p, status: k.status, notes: k.machines ? collectNotes(k, m) : m.notes };
}
export const collectNotes = (k, m) => m.notes;

extra.gcc = true;
UTILS.gcc = function* (io) {
  const src = [], obj = []; let out = null, wall = false, stop = null; const defines = {}, a = io.args;
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === "-o") { out = a[++i]; if (!out) { yield* io.err("gcc: error: missing filename after ‘-o’\n"); return 1; } } else if (/^-W(all|extra)$/.test(x)) wall = true; else if (x === "-c" || x === "-E" || x === "-S") stop = x; else if (/^-D/.test(x)) { const [n, v] = (x.slice(2) || a[++i]).split("="); defines[n] = v ?? "1"; } else if (x === "--version") { yield* io.out("gcc 13.3.0\n"); return 0; } else if (x[0] === "-") continue; else if (/\.o$/.test(x)) obj.push(x); else src.push(x); }
  if (!src.length && !obj.length) { yield* io.err(encode("gcc: fatal error: no input files\ncompilation terminated.\n")); return 1; }
  const files = []; for (const n of src) { try { files.push([n, decode(io.read(n))]); } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.err(`/usr/bin/ld: cannot find ${n}: ${e.message}\ncollect2: error: ld returned 1 exit status\n`); return 1; } }
  for (const n of obj) { let node; try { node = io.k.fs.get(n, io.p.cwd); } catch { node = null; } if (!node?.obj) { yield* io.err(`/usr/bin/ld: cannot find ${n}: No such file or directory\ncollect2: error: ld returned 1 exit status\n`); return 1; } files.push(...node.obj); }
  const bad = files.find(([n]) => !/\.[ch]$/.test(n)); if (bad) { yield* io.err(`${bad[0]}: file not recognized: file format not recognized\ncollect2: error: ld returned 1 exit status\n`); return 1; }
  if (out && files.some(([n]) => n === out)) { yield* io.err(encode(`gcc: fatal error: input file ‘${out}’ is the same as output file\ncompilation terminated.\n`)); return 1; }
  const c = compile(files, { wall, defines, link: !stop, only: stop === "-E" ? "pre" : null, open: (n) => { try { return decode(io.read(n)); } catch { return null; } } });
  if (stop === "-E") { let l = 0; for (const t of c.units[0] ?? []) { if (t.sys) continue; if (l && t.line !== l) yield* io.out("\n"); else if (t.space && l) yield* io.out(" "); l = t.line; yield* io.out(encode(t.v)); } yield* io.out("\n"); }
  if (c.text) yield* io.err(encode(c.text)); if (!c.ok) return 1; if (stop === "-E") return 0;
  if (stop) { for (const f of files) { const n = out ?? f[0].split("/").pop().replace(/\.c$/, stop === "-c" ? ".o" : ".s"); io.k.fs.write(n, "\x7fELF\x02\x01\x01\x00\x01", io.p.cwd); io.k.fs.get(n, io.p.cwd).obj = [f]; } return 0; }
  const name = out ?? "a.out"; io.k.fs.write(name, "\x7fELF\x02\x01\x01\x00", io.p.cwd); const node = io.k.fs.get(name, io.p.cwd); node.mode |= 0o111; node.data += "\0".repeat(15952 + c.prog.code.length); node.exe = image(c.prog); return 0;
};
extra.cc = true; UTILS.cc = UTILS.gcc;
export { gen };
