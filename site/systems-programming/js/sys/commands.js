// The commands of the machine. Each is a generator over an IO: it reads, writes and returns its exit status.
/* oxlint-disable require-yield -- all of them have one shape: a generator, even where nothing ever waits */
import { SysError, USERS, absolute, base, byName, decode, encode, modeText, newMode, parent } from "./fs.js";
import { SIGNALS, SIGNAME, gen } from "./kernel.js";
import { SPEC, double, flagsOf, integer } from "./format.js";
import { unescape } from "./parse.js";
import { bracket, glob, posix } from "./regex.js";
import { exec } from "./shell.js";

export class IO {
  constructor(k, p, argv, sh = null) { Object.assign(this, { k, p, name: argv[0].split("/").pop(), args: argv.slice(1), sh, buf: "", code: 0, rest: "" }); }
  *flush() { const s = this.buf; this.buf = ""; if (s) yield* this.k.write(this.p, 1, s); }
  *out(s) { this.buf += s; if (this.buf.length > 4096 || this.p.fds.get(1)?.kind === "tty") yield* this.flush(); }
  *err(s) { if (this.buf) yield* this.flush(); yield* this.k.write(this.p, 2, s); }
  /** An error message and the exit status to end with. */
  *fail(text, code = 1) { this.code = code; yield* this.err(`${this.sh ? this.sh.where() : ""}${this.name}: ${text}\n`); return code; }
  *all(fd = 0) { let s = ""; for (;;) { const x = yield* this.k.read(this.p, fd); if (!x) return s; s += x; } }
  /** One line with its newline; "" at the end. Not more than the line is taken from the input. */
  *line(fd = 0) { let s = ""; const o = this.p.fds.get(fd); for (;;) { if (o?.kind === "file") { const { data } = o.node, e = data.indexOf("\n", o.pos); s = data.slice(o.pos, e < 0 ? data.length : e + 1); o.pos += s.length; return s; } if (o?.kind === "pipe" && o.pipe.buf) { const e = o.pipe.buf.indexOf("\n"), n = e < 0 ? o.pipe.buf.length : e + 1; s += yield* this.k.read(this.p, fd, n); if (e >= 0) return s; continue; } const x = yield* this.k.read(this.p, fd, o?.kind === "tty" ? 65536 : 1); if (!x) return s; s += x; if (s.endsWith("\n")) return s; } }
  read(path) { return this.k.fs.read(path, this.p.cwd); }
  /** The contents of the files named, or of the standard input. verb: how the command complains. */
  *inputs(names, say = (n, m) => `${n}: ${m}`) { const list = []; for (const n of names.length ? names : ["-"]) { if (n === "-") { list.push([n, yield* this.all()]); continue; } try { list.push([n, this.read(n)]); } catch (e) { if (!(e instanceof SysError)) throw e; yield* this.fail(say(n, e.message)); } } return list; }
  /** Splits options from arguments. spec: letters, with ":" after those that take a value. */
  *options(spec, long = {}) {
    const o = {}, rest = [], { args } = this;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "--") { rest.push(...args.slice(i + 1)); break; }
      if (a.startsWith("--")) { const [n, v] = [a.slice(2).split("=")[0], a.includes("=") ? a.slice(a.indexOf("=") + 1) : null]; const to = long[n]; if (!to) { yield* this.fail(`unrecognized option '${a}'\nTry '${this.name} --help' for more information.`, 2); return null; } o[to] = v ?? (spec[spec.indexOf(to) + 1] === ":" ? args[++i] : true); continue; }
      if (a[0] !== "-" || a === "-" || (this.numbers && /^-\d+$/.test(a))) { if (this.numbers && /^-\d+$/.test(a)) o.n = a.slice(1); else rest.push(a); continue; }
      for (let j = 1; j < a.length; j++) {
        const c = a[j], at = spec.indexOf(c);
        if (at < 0 || c === ":") { yield* this.fail(`invalid option -- '${c}'\nTry '${this.name} --help' for more information.`, 2); return null; }
        if (spec[at + 1] === ":") { const v = a.slice(j + 1) || args[++i]; if (v === undefined) { yield* this.fail(`option requires an argument -- '${c}'`, 2); return null; } o[c] = v; if (c === "e" || c === "k") (o.many ??= []).push(v); break; }
        o[c] = true;
      }
    }
    return [o, rest];
  }
}
const linesOf = (s) => { const l = s.split("\n"); if (l.at(-1) === "") l.pop(); return l; };
const attempt = function* (io, text, f) { try { yield* (function* () { f(); })(); return true; } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(text(e.message)); return false; } };
const plural = (s) => s;

// -------------------------------------------------------------- test and [
export function condition(k, p, op, a, b, sh) {
  const { fs } = k, node = (x, follow = true) => { try { return fs.find(x, p.cwd, { follow }); } catch { return null; } };
  switch (op) {
    case "-n": return a !== ""; case "-z": return a === "";
    case "-e": return Boolean(node(a)); case "-f": return node(a)?.type === "file"; case "-d": return node(a)?.type === "dir"; case "-L": case "-h": return node(a, false)?.type === "link";
    case "-s": { const n = node(a); return Boolean(n) && (n.type === "dir" || n.data.length > 0); }
    case "-r": case "-w": case "-x": { const n = node(a); return Boolean(n) && fs.may(n, { r: 4, w: 2, x: 1 }[op[1]]); }
    case "-O": return node(a)?.uid === fs.uid; case "-t": return p.fds.get(Number(a))?.kind === "tty"; case "-v": return sh ? sh.get(a) !== undefined : false; case "-p": return node(a)?.type === "fifo"; case "-S": case "-b": case "-c": return a === "/dev/null" && op === "-c";
    case "=": case "==": return a === b; case "!=": return a !== b; case "<": return a < b; case ">": return a > b;
    case "-nt": return (node(a)?.mtime ?? -1) > (node(b)?.mtime ?? -1); case "-ot": return (node(a)?.mtime ?? -1) < (node(b)?.mtime ?? -1); case "-ef": return Boolean(node(a)) && node(a) === node(b);
  }
  if (/^-(eq|ne|lt|le|gt|ge)$/.test(op)) {
    for (const x of [a, b]) if (!/^\s*[-+]?\d+\s*$/.test(x)) throw new TestError(`${x}: integer expression expected`);
    const x = BigInt(a.trim().replace(/^\+/, "")), y = BigInt(b.trim().replace(/^\+/, "")); return { eq: x === y, ne: x !== y, lt: x < y, le: x <= y, gt: x > y, ge: x >= y }[op.slice(1)];
  }
  return null;
}
class TestError extends Error { }
const UNARY = /^-[nzefdLhsrwxOtvpSbcgukG]$/, BINARY = /^(=|==|!=|<|>|-(eq|ne|lt|le|gt|ge|nt|ot|ef))$/;
/** The rules of test: how many arguments there are decides what they mean. */
export function testArgs(k, p, a, sh) {
  const n = a.length;
  if (n === 0) return false;
  if (n === 1) return a[0] !== "";
  if (n === 2) { if (a[0] === "!") return a[1] === ""; if (UNARY.test(a[0])) return condition(k, p, a[0], a[1], null, sh); throw new TestError(`${a[0]}: unary operator expected`); }
  if (n === 3) { if (BINARY.test(a[1])) return condition(k, p, a[1], a[0], a[2], sh); if (a[1] === "-a") return a[0] !== "" && a[2] !== ""; if (a[1] === "-o") return a[0] !== "" || a[2] !== ""; if (a[0] === "!") return !testArgs(k, p, a.slice(1), sh); if (a[0] === "(" && a[2] === ")") return a[1] !== ""; throw new TestError(`${a[1]}: binary operator expected`); }
  if (n === 4 && a[0] === "!") return !testArgs(k, p, a.slice(1), sh);
  let i = 0;
  const or = () => { let v = and(); while (a[i] === "-o") { i++; const w = and(); v = v || w; } return v; }, and = () => { let v = not(); while (a[i] === "-a") { i++; const w = not(); v = v && w; } return v; }, not = () => (a[i] === "!" ? (i++, !not()) : prim());
  const prim = () => { if (a[i] === "(") { i++; const v = or(); if (a[i++] !== ")") throw new TestError("`)' expected"); return v; } if (BINARY.test(a[i + 1] ?? "") && i + 2 < n) { i += 3; return condition(k, p, a[i - 2], a[i - 3], a[i - 1], sh); } if (UNARY.test(a[i] ?? "") && i + 1 < n) { i += 2; return condition(k, p, a[i - 2], a[i - 1], null, sh); } if (i >= n) throw new TestError("argument expected"); return a[i++] !== ""; };
  const v = or();
  if (i < n) throw new TestError("too many arguments");
  return v;
}
function* test(io) {
  const a = [...io.args];
  if (io.name === "[" && a.pop() !== "]") return yield* io.fail("missing `]'", 2);
  try { return testArgs(io.k, io.p, a, io.sh) ? 0 : 1; } catch (e) { if (!(e instanceof TestError)) throw e; return yield* io.fail(e.message, 2); }
}

// -------------------------------------------------------------- printf and echo
function* printf(io) {
  let { args } = io;
  if (args[0] === "--") args = args.slice(1);
  let to = null; if (io.sh && args[0] === "-v") { [, to] = args; args = args.slice(2); }
  if (!args.length) return yield* io.err(`${io.sh ? io.sh.where() : ""}printf: usage: printf [-v var] format [arguments]\n`) ?? 2;
  const [f, ...vals] = args; let out = "", used = 0, code = 0; const errors = [];
  const number = (s, int) => {
    if (s === undefined || s === "") return int ? 0n : 0;
    if (/^['"]/.test(s)) { const c = decode(s.slice(1)).codePointAt(0) ?? 0; return int ? BigInt(c) : c; }
    const m = (int ? /^\s*[-+]?(0[xX][0-9a-fA-F]+|0[0-7]*(?![0-9])|\d+)/ : /^\s*[-+]?(0[xX][0-9a-fA-F]+|(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?)/).exec(s);
    if (!m || m[0].length < s.length) { errors.push(`${s}: ${m || int ? "invalid number" : "invalid number"}`); code = 1; }
    if (!m) return int ? 0n : 0;
    const t = m[0].trim(), neg = t[0] === "-", d = t.replace(/^[-+]/, "");
    if (!int) return (neg ? -1 : 1) * Number(d);
    const v = /^0\d/.test(d) ? BigInt(`0o${d.slice(1)}`) : BigInt(d); return neg ? -v : v;
  };
  do {
    const before = used;
    for (let i = 0; i < f.length;) {
      if (f[i] === "\\") { const m = /^\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|[^])/.exec(f.slice(i)); if (!m) { out += "\\"; i++; continue; } if (m[1] === "c") { yield* io.out(out); return code; } out += unescape(m[0]); i += m[0].length; continue; }
      if (f[i] !== "%") { out += f[i++]; continue; }
      SPEC.lastIndex = i; const m = SPEC.exec(f);
      if (!m) { errors.push(`\`${f.slice(i)}': missing format character`); code = 1; i = f.length; continue; }
      i = SPEC.lastIndex; const [, fl, w, pr, , c] = m;
      if (c === "%") { out += "%"; continue; }
      const flags = flagsOf(fl); let width = w === "*" ? Number(number(vals[used++], true)) : Number(w ?? 0); if (width < 0) { flags.minus = true; width = -width; }
      const prec = pr === undefined ? null : pr === "*" ? Number(number(vals[used++], true)) : Number(pr || 0), v = vals[used++];
      if ("di".includes(c)) out += integer(BigInt.asIntN(64, number(v, true)), c, { prec, width, flags });
      else if ("uxXo".includes(c)) out += integer(BigInt.asUintN(64, number(v, true)), c, { prec, width, flags });
      else if ("feEgGF".includes(c)) out += double(number(v, false), c, { prec, width, flags });
      else if (c === "s" || c === "b" || c === "c" || c === "q") { let s = v ?? ""; if (c === "b") s = unescape(s, { zero: true }); if (c === "c") s = s.slice(0, 1); if (c === "q" && !/^[\w@%+=:,./-]+$/.test(s)) s = s ? s.replace(/[^\w@%+=:,./-]/g, "\\$&") : "''"; if (prec != null && c === "s") s = s.slice(0, prec); out += flags.minus ? s.padEnd(width) : s.padStart(width); } else { errors.push(`\`${c}': invalid format character`); code = 1; yield* io.out(out); out = ""; i = f.length; used = vals.length; }
    }
    if (used === before) break;
  } while (used < vals.length);
  for (const e of errors) yield* io.fail(e);
  if (to) io.sh.set(to, out); else yield* io.out(out);
  return code;
}
function* echo(io) {
  let nl = true, esc = false; const a = [...io.args];
  while (/^-[neE]+$/.test(a[0] ?? "")) for (const c of a.shift().slice(1)) { if (c === "n") nl = false; else esc = c === "e"; }
  let s = a.join(" ");
  if (esc) { const cut = /(?:^|[^\\])(?:\\\\)*\\c/.exec(s); if (cut) { s = s.slice(0, cut.index + cut[0].length - 2); nl = false; } s = unescape(s, { zero: true }); }
  yield* io.out(s + (nl ? "\n" : ""));
  return 0;
}

// -------------------------------------------------------------- files
const MONTH = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), DAY = "Sun Mon Tue Wed Thu Fri Sat".split(" "), two = (n) => String(n).padStart(2, "0");
const when = (t) => { const d = new Date(t); return `${MONTH[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
const sizeOf = (n) => (n.type === "dir" ? 4096 : n.util ? 35000 + (n.ino * 7919) % 90000 : n.data.length);
export const longLine = (n, name) => `${{ dir: "d", link: "l", file: "-", fifo: "p" }[n.type]}${modeText(n.mode)} ${n.nlink} ${USERS[n.uid]} ${USERS[n.uid]} ${sizeOf(n)} ${when(n.mtime)} ${name}${n.type === "link" ? ` -> ${n.target}` : ""}`;
function* ls(io) {
  const o = yield* io.options("laARi1dhrtSFC", { all: "a", recursive: "R", inode: "i", directory: "d" }); if (!o) return 2;
  const [f, names] = o, { fs } = io.k, { cwd } = io.p, files = [], dirs = [];
  for (const n of names.length ? names : ["."]) {
    try { let node = fs.get(n, cwd, { follow: !(f.l || f.d) || n.endsWith("/") }); if (node.type === "link" && !f.d && !f.l) node = fs.get(n, cwd); (node.type === "dir" && !f.d ? dirs : files).push([n, node]); } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(`cannot access '${n}': ${e.message}`, 2); }
  }
  const order = (l) => { const s = l.sort(([a, x], [b, y]) => (f.t ? y.mtime - x.mtime : f.S ? sizeOf(y) - sizeOf(x) : 0) || byName(a, b)); return f.r ? s.reverse() : s; };
  const show = function* (list, total) {
    if (f.l) {
      const w = (g) => Math.max(0, ...list.map(([, n]) => String(g(n)).length)), a = w((n) => n.nlink), b = w(sizeOf), u = w((n) => USERS[n.uid]), k = w((n) => n.ino);
      if (total) yield* io.out(`total ${list.reduce((s, [, n]) => s + (n.type === "link" ? 0 : Math.ceil(sizeOf(n) / 4096) * 4), 0)}\n`);
      for (const [n, x] of list) { const p = longLine(x, n).split(" "); yield* io.out(`${f.i ? `${String(x.ino).padStart(k)} ` : ""}${p[0]} ${String(x.nlink).padStart(a)} ${USERS[x.uid].padEnd(u)} ${USERS[x.uid].padEnd(u)} ${(f.h && sizeOf(x) >= 1024 ? `${(sizeOf(x) / 1024).toFixed(1)}K` : String(sizeOf(x))).padStart(b)} ${p.slice(5).join(" ")}\n`); }
      return;
    }
    const k = Math.max(0, ...list.map(([, n]) => String(n.ino).length)), text = list.map(([n, x]) => (f.i ? `${String(x.ino).padStart(k)} ` : "") + n + (f.F ? (x.type === "dir" ? "/" : x.type === "link" ? "@" : x.mode & 0o111 ? "*" : "") : ""));
    if (!text.length) return;
    if (io.p.fds.get(1)?.kind !== "tty" || io.k.plain || f["1"]) { yield* io.out(`${text.join("\n")}\n`); return; }
    // columns, as on a terminal
    const W = io.k.columns ?? 80; let rows = 1, widths;
    for (; ; rows++) { widths = []; for (let i = 0; i < text.length; i += rows) widths.push(Math.max(...text.slice(i, i + rows).map((s) => decode(s).length))); if (widths.reduce((s, x) => s + x + 2, -2) <= W || rows >= text.length) break; }
    for (let r = 0; r < rows; r++) { let l = ""; for (let c = 0; c * rows + r < text.length; c++) { const s = text[c * rows + r]; l += (c + 1) * rows + r < text.length ? s + " ".repeat(widths[c] + 2 - decode(s).length) : s; } yield* io.out(`${l}\n`); }
  };
  yield* show(order(files));
  const walk = function* (path, node, first) {
    if (!first) yield* io.out("\n");
    if (dirs.length + files.length > 1 || f.R || names.length > 1) yield* io.out(`${path}:\n`);
    if (!fs.may(node, 4)) { yield* io.fail(`cannot open directory '${path}': Permission denied`, 2); return; }
    const list = [...node.kids].filter(([n]) => f.a || f.A || n[0] !== "."); order(list);
    if (f.a) list.unshift([".", node], ["..", node.up]);
    yield* show(list, true);
    if (f.R) for (const [n, x] of list) if (x.type === "dir" && n !== "." && n !== "..") yield* walk(`${path.replace(/\/$/, "")}/${n}`, x, false);
  };
  for (const [i, [n, x]] of order(dirs).entries()) yield* walk(n, x, i === 0 && !files.length);
  return io.code;
}
function* cat(io) {
  const o = yield* io.options("nbsAE", { number: "n" }); if (!o) return 1;
  const [f, names] = o; let n = 0, open = false;
  const show = function* (s) {
    if (!(f.n || f.b || f.E || f.A)) { yield* io.out(s); return; }
    for (const m of s.matchAll(/([^\n]*)(\n|$)/g)) { if (!m[0]) continue; let l = m[1]; if (f.A) l = l.replace(/\t/g, "^I").replace(/\r/g, "^M"); const num = !open && (f.n || (f.b && m[1])) ? `${String(++n).padStart(6)}\t` : ""; yield* io.out(`${num}${l}${(f.E || f.A) && m[2] ? "$" : ""}${m[2]}`); open = !m[2]; }
  };
  for (const a of names.length ? names : ["-"]) {
    if (a === "-") { for (;;) { const s = yield* io.k.read(io.p, 0); if (!s) break; yield* show(s); yield* io.flush(); } continue; }
    try { yield* show(io.read(a)); } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(`${a}: ${e.message}`); }
  }
  return io.code;
}
/** Where cp and mv put a file: into the directory when the last argument is one. */
function* target(io, names) {
  if (!names.length) { yield* io.fail(`missing file operand\nTry '${io.name} --help' for more information.`); return null; }
  if (names.length === 1) { yield* io.fail(`missing destination file operand after '${names[0]}'\nTry '${io.name} --help' for more information.`); return null; }
  const to = names.at(-1), from = names.slice(0, -1); let node = null; try { node = io.k.fs.find(to, io.p.cwd); } catch { /* checked below */ }
  if (from.length > 1 && node?.type !== "dir") { yield* io.fail(`target '${to}'${node ? " is not a directory" : ": No such file or directory"}`); return null; }
  return from.map((f) => [f, node?.type === "dir" ? `${to.replace(/\/$/, "")}/${base(f)}` : to]);
}
function* ask(io, q) { yield* io.err(q); return /^y/i.test(yield* io.line()); }
function* cp(io) {
  const o = yield* io.options("rRaipvfn", { recursive: "r" }); if (!o) return 1;
  const [f, names] = o, list = yield* target(io, names), { fs } = io.k, { cwd } = io.p; if (!list) return 1;
  const copy = function* (a, b) {
    let node; try { node = fs.get(a, cwd); } catch (e) { yield* io.fail(`cannot stat '${a}': ${e.message}`); return; }
    if (node.type === "dir") {
      if (!f.r && !f.R && !f.a) { yield* io.fail(`-r not specified; omitting directory '${a}'`); return; }
      if (`${absolute(b, cwd)}/`.startsWith(`${absolute(a, cwd)}/`)) { yield* io.fail(`cannot copy a directory, '${a}', into itself, '${b}'`); return; }
      if (!fs.find(b, cwd)) fs.mkdir(b, cwd, node.mode);
      for (const n of fs.names(node)) yield* copy(`${a}/${n}`, `${b}/${n}`);
      return;
    }
    const old = fs.find(b, cwd);
    if (old === node) { yield* io.fail(`'${a}' and '${b}' are the same file`); return; }
    if (old && f.n) return;
    if (old && f.i && !(yield* ask(io, `cp: overwrite '${b}'? `))) return;
    if (!fs.may(node, 4)) { yield* io.fail(`cannot open '${a}' for reading: Permission denied`); return; }
    try { const n = old ?? fs.create(b, cwd, node.mode); if (old && !fs.may(old, 2)) throw new SysError("EACCES"); n.data = node.data; n.mtime = fs.clock(); if (node.exe) n.exe = node.exe; else delete n.exe; if (node.util) n.util = node.util; if (f.v) yield* io.out(`'${a}' -> '${b}'\n`); } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(`cannot create regular file '${b}': ${e.message}`); }
  };
  for (const [a, b] of list) yield* copy(a, b);
  return io.code;
}
function* mv(io) {
  const o = yield* io.options("ifnv"); if (!o) return 1;
  const [f, names] = o, list = yield* target(io, names), { fs } = io.k, { cwd } = io.p; if (!list) return 1;
  for (const [a, b] of list) {
    let from = null; try { from = fs.find(a, cwd, { follow: false }); } catch { /* reported */ }
    if (!from) { yield* io.fail(`cannot stat '${a}': No such file or directory`); continue; }
    const old = fs.find(b, cwd, { follow: false });
    if (old === from) { yield* io.fail(`'${a}' and '${b}' are the same file`); continue; }
    if (old && f.n) continue;
    if (old && f.i && !(yield* ask(io, `mv: overwrite '${b}'? `))) continue;
    if (yield* attempt(io, (m) => (m === "Invalid argument" ? `cannot move '${a}' to a subdirectory of itself, '${b}'` : `cannot move '${a}' to '${b}': ${m}`), () => fs.rename(a, b, cwd))) if (f.v) yield* io.out(`renamed '${a}' -> '${b}'\n`);
  }
  return io.code;
}
function* rm(io) {
  const o = yield* io.options("rRfivd", { recursive: "r", force: "f" }); if (!o) return 1;
  const [f, names] = o, { fs } = io.k, { cwd } = io.p, deep = f.r || f.R;
  if (!names.length && !f.f) return yield* io.fail("missing operand\nTry 'rm --help' for more information.");
  const wipe = function* (path) {
    const node = fs.get(path, cwd, { follow: false });
    if (node.type === "dir") { for (const n of fs.names(node)) yield* wipe(`${path.replace(/\/$/, "")}/${n}`); if (node.kids.size) return; if (yield* attempt(io, (m) => `cannot remove '${path}': ${m}`, () => fs.rmdir(path, cwd))) if (f.v) yield* io.out(`removed directory '${path}'\n`); return; }
    if (f.i && !(yield* ask(io, `rm: remove regular ${node.data ? "" : "empty "}file '${path}'? `))) return;
    if (yield* attempt(io, (m) => `cannot remove '${path}': ${m}`, () => fs.unlink(path, cwd))) if (f.v) yield* io.out(`removed '${path}'\n`);
  };
  for (const a of names) {
    if (/^(.*\/)?\.\.?\/?$/.test(a)) { yield* io.fail(`refusing to remove '.' or '..' directory: skipping '${a}'`); continue; }
    if (absolute(a, cwd) === "/") { yield* io.fail("it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe"); continue; }
    let node = null; try { node = fs.find(a, cwd, { follow: false }); } catch (e) { if (f.f) continue; yield* io.fail(`cannot remove '${a}': ${e.message}`); continue; }
    if (!node) { if (!f.f) yield* io.fail(`cannot remove '${a}': No such file or directory`); continue; }
    if (node.type === "dir" && !deep) { yield* io.fail(`cannot remove '${a}': Is a directory`); continue; }
    yield* wipe(a);
  }
  return io.code;
}
function* find(io) {
  const { args } = io, { fs } = io.k, { cwd } = io.p; let i = 0; const starts = [];
  while (i < args.length && !/^[-(!)]/.test(args[i])) starts.push(args[i++]);
  let max = Infinity, min = 0, acts = false;
  const need = (n) => { if (i >= args.length) throw new TestError(`missing argument to \`${n}'`); return args[i++]; };
  const or = () => { let a = and(); while (args[i] === "-o" || args[i] === "-or") { i++; const l = a, r = and(); a = function* (x) { return (yield* l(x)) || (yield* r(x)); }; } return a; };
  const and = () => { let a = not(); while (i < args.length && args[i] !== ")" && args[i] !== "-o" && args[i] !== "-or") { if (args[i] === "-a" || args[i] === "-and") i++; const l = a, r = not(); a = function* (x) { return (yield* l(x)) && (yield* r(x)); }; } return a; };
  const not = () => { if (args[i] === "!" || args[i] === "-not") { i++; const a = not(); return function* (x) { return !(yield* a(x)); }; } return prim(); };
  const prim = () => {
    const n = args[i++];
    if (n === "(") { const a = or(); if (args[i++] !== ")") throw new TestError("invalid expression; I was expecting to find a ')' somewhere but did not see one."); return a; }
    const is = (f) => function* (x) { return f(x); };
    switch (n) {
      case "-name": case "-iname": { const p = need(n), re = glob(n === "-iname" ? p.toLowerCase() : p); return is((x) => re.test(n === "-iname" ? base(x.path).toLowerCase() : base(x.path))); }
      case "-path": case "-wholename": { const re = glob(need(n)); return is((x) => re.test(x.path)); }
      case "-regex": { const re = new RegExp(`^(?:${posix(need(n))})$`); return is((x) => re.test(x.path)); }
      case "-type": { const t = need(n), want = { f: "file", d: "dir", l: "link", p: "fifo" }[t]; if (!want) throw new TestError(`Unknown argument to -type: ${t}`); return is((x) => x.node.type === want); }
      case "-empty": return is((x) => (x.node.type === "dir" ? !x.node.kids.size : x.node.type === "file" && !x.node.data));
      case "-size": { const m = /^([-+]?)(\d+)([ckMb]?)$/.exec(need(n)); if (!m) throw new TestError("Invalid argument to -size"); const u = { c: 1, k: 1024, M: 1048576, b: 512, "": 512 }[m[3]]; return is((x) => { const s = Math.ceil(sizeOf(x.node) / u), w = Number(m[2]); return m[1] === "+" ? s > w : m[1] === "-" ? s < w : s === w; }); }
      case "-perm": { const t = need(n), m = parseInt(t.replace(/^[-/]/, ""), 8); return is((x) => (t[0] === "-" ? (x.node.mode & m) === m : t[0] === "/" ? Boolean(x.node.mode & m) : x.node.mode === m)); }
      case "-newer": { const r = fs.get(need(n), cwd); return is((x) => x.node.mtime > r.mtime); }
      case "-user": { const u = need(n); return is((x) => USERS[x.node.uid] === u); }
      case "-inum": { const u = Number(need(n)); return is((x) => x.node.ino === u); }
      case "-maxdepth": max = Number(need(n)); return is(() => true);
      case "-mindepth": min = Number(need(n)); return is(() => true);
      case "-print": acts = true; return function* (x) { yield* io.out(`${x.path}\n`); return true; };
      case "-print0": acts = true; return function* (x) { yield* io.out(`${x.path}\0`); return true; };
      case "-prune": return is((x) => { x.prune = true; return true; });
      case "-delete": acts = true; return function* (x) { try { if (x.node.type === "dir") fs.rmdir(x.path, cwd); else fs.unlink(x.path, cwd); return true; } catch (e) { yield* io.fail(`cannot delete '${x.path}': ${e.message}`); return false; } };
      case "-exec": case "-ok": { acts = true; const cmd = []; while (i < args.length && args[i] !== ";" && args[i] !== "+") cmd.push(args[i++]); if (i++ >= args.length) throw new TestError(`missing argument to \`${n}'`); return function* (x) { yield* io.flush(); return (yield* start(io, cmd.map((c) => c.replaceAll("{}", x.path)))) === 0; }; }
      default: throw new TestError(n[0] === "-" ? `unknown predicate \`${n}'` : `paths must precede expression: \`${n}'${/[*?]/.test(args.join("")) ? "" : `\nfind: possible unquoted pattern after predicate \`${args[args.indexOf(n) - 2] ?? "-name"}'?`}`);
    }
  };
  let run;
  try { run = i < args.length ? or() : function* () { return true; }; if (i < args.length) throw new TestError(`paths must precede expression: \`${args[i]}'`); } catch (e) { if (e instanceof TestError || e instanceof SysError) return yield* io.fail(e.message); throw e; }
  const walk = function* (path, node, d) {
    const x = { path, node }, delay = args.includes("-delete");
    const visit = function* () { if (d >= min && (yield* run(x)) && !acts) yield* io.out(`${path}\n`); };
    if (!delay) yield* visit();
    if (node.type === "dir" && d < max && !x.prune) { if (!fs.may(node, 4)) yield* io.fail(`‘${path}’: Permission denied`); else for (const [n, c] of [...node.kids]) yield* walk(`${path === "/" ? "" : path.replace(/\/$/, "")}/${n}`, c, d + 1); }
    if (delay) yield* visit();
    yield null;
  };
  for (const s of starts.length ? starts : ["."]) { let n = null; try { n = fs.find(s, cwd, { follow: s.endsWith("/") }); } catch { /* reported */ } if (n) yield* walk(s, n, 0); else yield* io.fail(`‘${s}’: No such file or directory`); }
  return io.code;
}
/** Runs a program as a child and waits for it: xargs, find -exec, nohup, time. */
export function* start(io, argv) {
  const { k, p } = io, c = k.spawn(p, argv[0]);
  c.body = gen((function* () {
    let path = argv[0].includes("/") ? argv[0] : null;
    for (const d of (p.env.PATH ?? "/bin:/usr/bin").split(":")) if (!path && k.fs.find(`${d}/${argv[0]}`, p.cwd)) path = `${d}/${argv[0]}`;
    try { if (!path) throw new SysError("ENOENT"); exec(k, c, path, argv, p.env); } catch (e) { if (!(e instanceof SysError)) throw e; yield* k.write(c, 2, `${io.name}: ${argv[0]}: ${e.message}\n`); c.code = e.code === "ENOENT" ? 127 : 126; return; }
    yield { until: () => true };
  })());
  yield { until: () => c.state === "zombie" || c.state === "dead", why: "wait", pid: c.pid };
  if (c.state === "zombie") k.reap(c);
  return c.status & 127 ? 128 + (c.status & 127) : c.status >> 8;
}
function* xargs(io) {
  const a = [...io.args]; let n = Infinity, I = null, zero = false, trace = false, delim = null, none = false;
  while (a[0]?.startsWith("-")) { const o = a.shift(); if (/^-n/.test(o)) n = Number(o.slice(2) || a.shift()); else if (/^-I/.test(o)) I = o.slice(2) || a.shift(); else if (o === "-0") zero = true; else if (o === "-t") trace = true; else if (o === "-r") none = true; else if (/^-d/.test(o)) delim = unescape(o.slice(2) || a.shift()); else if (/^-L/.test(o)) n = Number(o.slice(2) || a.shift()); else return yield* io.fail(`invalid option -- '${o.slice(1)}'`); }
  const text = yield* io.all(), cmd = a.length ? a : ["echo"]; let items;
  if (zero) items = text.split("\0").filter(Boolean); else if (delim) items = text.split(delim).filter((s, i, l) => i < l.length - 1 || s); else if (I) items = linesOf(text).map((s) => s.trim()).filter(Boolean); else items = [...text.matchAll(/(?:\\[^]|"[^"\n]*"|'[^'\n]*'|[^\s"'\\])+/g)].map((m) => m[0].replace(/\\([^])|"([^"\n]*)"|'([^'\n]*)'/g, "$1$2$3"));
  if (!items.length && none) return 0;
  const groups = I ? items.map((x) => cmd.map((c) => c.replaceAll(I, x))) : []; if (!I) for (let i = 0; i < Math.max(1, items.length); i += n) groups.push([...cmd, ...items.slice(i, i + n)]);
  let code = 0;
  const none0 = io.p.fds.get(0); if (none0) io.k.install(io.p, io.k.openFile(io.p, "/dev/null", { read: true }), 0);
  for (const g of groups) { if (trace) yield* io.err(`${g.join(" ")}\n`); const s = yield* start(io, g); if (s === 127 || s === 126) return s; if (s) code = 123; }
  return code;
}

// -------------------------------------------------------------- text
function* grep(io) {
  const o = yield* io.options("EFGivcnlLowxqrRhHse:m:A:B:C:", { "ignore-case": "i", count: "c", invert: "v", "invert-match": "v", "line-number": "n", "word-regexp": "w", "line-regexp": "x", "only-matching": "o", quiet: "q", recursive: "r", "extended-regexp": "E" }); if (!o) return 2;
  const [f, names] = o, ext = io.name === "egrep" || f.E, pats = f.many ?? (names.length ? [names.shift()] : null);
  if (!pats) { yield* io.err("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n"); return 2; }
  let re, one;
  try { const src = pats.flatMap((p) => p.split("\n")).map((p) => (f.F || io.name === "fgrep" ? decode(p).replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&") : posix(decode(p), ext))).map((s) => `(?:${s})`).join("|"), whole = f.x ? `^(?:${src})$` : f.w ? `(?<![\\p{L}\\p{N}_])(?:${src})(?![\\p{L}\\p{N}_])` : src; re = new RegExp(whole, `u${f.i ? "i" : ""}`); one = new RegExp(whole, `gu${f.i ? "i" : ""}`); } catch (e) { return yield* io.fail(/Invalid regular|\[, \[/.test(e.message) ? "Invalid regular expression" : e.message, 2); }
  const list = []; const { fs } = io.k;
  if ((f.r || f.R) && !names.length) names.push(".");
  for (const n of names) { let x = null; if (f.r || f.R) { try { x = fs.find(n, io.p.cwd); } catch { /* reported below */ } } if (x?.type === "dir") { const go = (path, d) => { for (const k of [...d.kids.keys()]) { const c = d.kids.get(k); if (c.type === "dir") go(`${path}/${k}`, c); else if (c.type === "file") list.push(`${path}/${k}`); } }; go(n.replace(/\/$/, ""), x); } else list.push(n); }
  const many = !f.h && (f.H || list.length > 1 || ((f.r || f.R) && names.some((n) => fs.find(n, io.p.cwd)?.type === "dir"))), around = [Number(f.B ?? f.C ?? 0), Number(f.A ?? f.C ?? 0)]; let hit = false, bad = false;
  for (const n of list.length ? list : ["-"]) {
    let text; if (n === "-") text = yield* io.all(); else try { if (fs.find(n, io.p.cwd)?.type === "dir") { yield* io.err(`${io.name}: ${n}: Is a directory\n`); bad = true; continue; } text = io.read(n); } catch (e) { if (!(e instanceof SysError)) throw e; if (!f.s) yield* io.err(`${io.name}: ${n}: ${e.message}\n`); bad = true; continue; }
    const lines = linesOf(text).map(decode), tag = many ? `${n === "-" ? "(standard input)" : n}` : ""; let count = 0, last = -1;
    for (const [i, l] of lines.entries()) {
      if (re.test(l) === Boolean(f.v)) continue;
      hit = true; count++;
      if (f.q) return 0;
      if (f.c || f.l || f.L) { if (f.l) break; } else if (f.o) { if (!f.v) for (const m of l.matchAll(one)) if (m[0]) yield* io.out(encode(`${tag ? `${tag}:` : ""}${f.n ? `${i + 1}:` : ""}${m[0]}\n`)); } else {
        const from = Math.max(last + 1, i - around[0]), to = Math.min(lines.length - 1, i + around[1]);
        if ((around[0] || around[1]) && last >= 0 && from > last + 1) yield* io.out("--\n");
        for (let j = from; j <= to; j++) { if (j > i && re.test(lines[j]) !== Boolean(f.v)) break; const s = j === i ? ":" : "-"; yield* io.out(encode(`${tag ? tag + s : ""}${f.n ? `${j + 1}${s}` : ""}${lines[j]}\n`)); last = j; }
      }
      if (f.m && count >= Number(f.m)) break;
    }
    if (f.c) yield* io.out(`${tag ? `${tag}:` : ""}${count}\n`);
    if ((f.l && count) || (f.L && !count)) yield* io.out(`${n === "-" ? "(standard input)" : n}\n`);
  }
  return bad ? 2 : hit ? 0 : 1;
}
/** The characters a SET of tr stands for. */
export function trSet(s, other = 0) {
  let out = []; const cls = { digit: /[0-9]/, upper: /[A-Z]/, lower: /[a-z]/, alpha: /[A-Za-z]/, alnum: /[A-Za-z0-9]/, punct: /[!-/:-@[-`{-~]/, space: /[ \t\n\r\f\v]/, blank: /[ \t]/, cntrl: /[\0-\x1f\x7f]/, print: /[ -~]/, graph: /[!-~]/, xdigit: /[0-9A-Fa-f]/ };
  for (let i = 0; i < s.length;) {
    const c = /^\[:(\w+):\]/.exec(s.slice(i)); if (c && cls[c[1]]) { for (let b = 0; b < 256; b++) if (cls[c[1]].test(String.fromCharCode(b)) && b < 128) out.push(String.fromCharCode(b)); i += c[0].length; continue; }
    const r = /^\[([^])\*(\d*)\]/.exec(s.slice(i)); if (r) { const n = r[2] ? Number(r[2]) : Math.max(0, other - out.length); out = out.concat(Array(n).fill(r[1])); i += r[0].length; continue; }
    let ch = s[i++]; if (ch === "\\" && i < s.length) { const e = /^([0-7]{1,3}|[^])/.exec(s.slice(i))[0]; ch = unescape(`\\${e}`); if (ch.length > 1) ch = e; i += e.length; }
    if (s[i] === "-" && i + 1 < s.length) { let to = s[i + 1], n = 2; if (to === "\\" && i + 2 < s.length) { to = unescape(s.slice(i + 1, i + 3)); n = 3; } if (to < ch) throw new TestError(`range-endpoints of '${ch}-${to}' are in reverse collating sequence order`); for (let b = ch.charCodeAt(0); b <= to.charCodeAt(0); b++) out.push(String.fromCharCode(b)); i += n; } else out.push(ch);
  }
  return out;
}
function* tr(io) {
  const o = yield* io.options("dscCt", { delete: "d", "squeeze-repeats": "s", complement: "c" }); if (!o) return 1;
  const [f, sets] = o; if (!sets.length) return yield* io.fail("missing operand\nTry 'tr --help' for more information.");
  if (!f.d && !f.s && sets.length < 2) return yield* io.fail(`missing operand after ‘${sets[0]}’\nTwo strings must be given when translating.\nTry 'tr --help' for more information.`);
  if (sets.length > 2 || (f.d && !f.s && sets.length > 1)) return yield* io.fail(`extra operand ‘${sets[f.d ? 1 : 2]}’`);
  let a, b; try { a = trSet(sets[0]); if (f.c || f.C) { const has = new Set(a); a = []; for (let i = 0; i < 256; i++) if (!has.has(String.fromCharCode(i))) a.push(String.fromCharCode(i)); } b = sets[1] != null ? trSet(sets[1], a.length) : null; } catch (e) { return yield* io.fail(e.message); }
  const map = new Map(); if (b && !f.d) { if (!b.length) return yield* io.fail("when not truncating set1, string2 must be non-empty"); a.forEach((c, i) => map.set(c, b[Math.min(i, b.length - 1)])); }
  const cut = new Set(f.d ? a : []), squeeze = new Set(f.s ? (b ?? a) : []); let last = "";
  for (;;) { const s = yield* io.k.read(io.p, 0); if (!s) break; let out = ""; for (const c of s) { if (cut.has(c)) continue; const d = map.get(c) ?? c; if (d === last && squeeze.has(d)) continue; out += d; last = d; } yield* io.out(out); yield* io.flush(); }
  return 0;
}
function* wc(io) {
  const o = yield* io.options("lwcmL", { lines: "l", words: "w", bytes: "c", chars: "m" }); if (!o) return 1;
  const [f, names] = o, any = f.l || f.w || f.c || f.m || f.L, list = yield* io.inputs(names), rows = list.map(([n, s]) => [n, [(any ? f.l : true) && (s.match(/\n/g) ?? []).length, (any ? f.w : true) && (s.match(/[^\s]+/g) ?? []).length, f.m && decode(s).length, (any ? f.c : true) && s.length, f.L && Math.max(0, ...linesOf(s).map((l) => l.length))].filter((x) => typeof x === "number")]);
  if (rows.length > 1) rows.push(["total", rows[0][1].map((_, i) => rows.reduce((s, r) => s + r[1][i], 0))]);
  const wide = rows.length === 1 && rows[0][1].length === 1 ? 0 : names.length === 0 || names.includes("-") ? 7 : String(rows.at(-1)?.[1].at(-1) ? rows.reduce((s, r, i) => (i < list.length ? s + list[i][1].length : s), 0) : 0).length;
  for (const [n, v] of rows) yield* io.out(`${v.map((x) => String(x).padStart(wide)).join(" ")}${n === "-" && !names.length ? "" : ` ${n}`}\n`);
  return io.code;
}
function* headTail(io) {
  io.numbers = true; const o = yield* io.options("n:c:qvf"); if (!o) return 1;
  const [f, names] = o, head = io.name === "head", n = f.n ?? "10";
  if (head && !names.length && /^\+?\d+$/.test(n) && !f.c) { for (let i = 0; i < Number(n); i++) { const l = yield* io.line(); if (!l) break; yield* io.out(l); } return 0; }
  const list = yield* io.inputs(names, (a, m) => (m === "Is a directory" ? `error reading '${a}': ${m}` : `cannot open '${a}' for reading: ${m}`));
  if (!/^[-+]?\d+$/.test(n)) return yield* io.fail(`invalid number of lines: ‘${n}’`);
  for (const [i, [name, s]] of list.entries()) {
    if (list.length > 1 && !f.q) yield* io.out(`${i ? "\n" : ""}==> ${name === "-" ? "standard input" : name} <==\n`);
    if (f.c) { const k = Number(f.c); yield* io.out(head ? s.slice(0, k) : String(f.c)[0] === "+" ? s.slice(k - 1) : k ? s.slice(-k) : ""); continue; }
    const l = s.match(/[^\n]*\n|[^\n]+$/g) ?? [], k = Math.abs(Number(n)); yield* io.out((head ? (n[0] === "-" ? l.slice(0, Math.max(0, l.length - k)) : l.slice(0, k)) : n[0] === "+" ? l.slice(Math.max(0, k - 1)) : k ? l.slice(-k) : []).join(""));
  }
  return io.code;
}
const leading = (s) => { const m = /^\s*(-?\d*\.?\d*)/.exec(s); return Number(m[1]) || 0; };
function* sort(io) {
  const o = yield* io.options("nrufbo:t:k:sch", { numeric: "n", "numeric-sort": "n", reverse: "r", unique: "u" }); if (!o) return 2;
  const [f, names] = o, list = yield* io.inputs(names, (n, m) => (m === "Is a directory" ? `read failed: ${n}: ${m}` : `cannot read: ${n}: ${m}`)); if (io.code) return 2;
  const keys = []; for (const x of f.many ?? []) { const k = /^(\d+)(?:\.(\d+))?([nrfb]*)(?:,(\d+)(?:\.(\d+))?([nrfb]*))?$/.exec(x); if (!k) return yield* io.fail(`invalid number at field start: invalid count at start of ‘${x}’`, 2); if (k[1] === "0") return yield* io.fail(`-: invalid field specification ‘${x}’`, 2); keys.push({ from: Number(k[1]), at: Number(k[2] ?? 1), to: Number(k[4] ?? 0), upto: Number(k[5] ?? 0), own: k[3] + (k[6] ?? "") }); }
  const lines = list.flatMap(([, s]) => linesOf(s)), sep = f.t && unescape(f.t), all = ["n", "r", "f", "b"].filter((c) => f[c]).join("");
  /** Where the fields of a line begin and end. */
  const fields = (s) => { const out = []; if (sep) { let i = 0; for (const x of s.split(sep)) { out.push([i, i + x.length]); i += x.length + 1; } } else for (const m of s.matchAll(/\s*\S+/g)) out.push([m.index, m.index + m[0].length]); return out; };
  const part = (s, k, mods) => { const w = fields(s), a = w[k.from - 1], b = k.to ? w[k.to - 1] : null; if (!a) return ""; let i = a[0]; if (mods.includes("b")) while (/\s/.test(s[i] ?? "")) i++; return s.slice(i + k.at - 1, b ? (k.upto ? Math.min(b[1], b[0] + k.upto) : b[1]) : s.length); };
  const one = (x, y, mods) => { if (mods.includes("f")) { x = x.toUpperCase(); y = y.toUpperCase(); } const d = mods.includes("n") ? leading(x) - leading(y) : byName(x, y); return mods.includes("r") ? -d : d; };
  const cmp = (a, b) => { if (!keys.length) return one(a, b, all); for (const k of keys) { const mods = k.own || all, d = one(part(a, k, mods), part(b, k, mods), mods); if (d) return d; } return 0; };
  let out = lines.map((l) => l).sort((a, b) => cmp(a, b) || (f.u || f.s ? 0 : f.r ? -byName(a, b) : byName(a, b)));
  if (f.c) { const at = lines.findIndex((l, i) => i && cmp(lines[i - 1], l) > 0); return at < 0 ? 0 : yield* io.fail(`${names[0] ?? "-"}:${at + 1}: disorder: ${lines[at]}`); }
  if (f.u) out = out.filter((l, i) => !i || cmp(out[i - 1], l) !== 0);
  const text = out.map((l) => `${l}\n`).join(""); if (f.o) io.k.fs.write(f.o, text, io.p.cwd); else yield* io.out(text);
  return 0;
}
function* uniq(io) {
  const o = yield* io.options("cdui"); if (!o) return 1;
  const [f, names] = o, list = yield* io.inputs(names.slice(0, 1)); if (io.code) return 1;
  const runs = []; for (const l of linesOf(list[0][1])) { const p = runs.at(-1); if (p && (f.i ? p[0].toLowerCase() === l.toLowerCase() : p[0] === l)) p[1]++; else runs.push([l, 1]); }
  for (const [l, n] of runs) if ((!f.d || n > 1) && (!f.u || n === 1)) yield* io.out(`${f.c ? `${String(n).padStart(7)} ` : ""}${l}\n`);
  return 0;
}
function* cut(io) {
  const o = yield* io.options("d:f:c:b:s"); if (!o) return 1;
  const [f, names] = o, spec = f.f ?? f.c ?? f.b; if (!spec) return yield* io.fail("you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.");
  const ranges = spec.split(",").map((x) => { const m = /^(\d*)(-?)(\d*)$/.exec(x); return [Number(m?.[1] || 1), m?.[2] ? Number(m[3] || Infinity) : Number(m?.[1])]; }), keep = (i) => ranges.some(([a, b]) => i + 1 >= a && i + 1 <= b);
  for (const [, s] of yield* io.inputs(names)) for (const l of linesOf(s)) { if (f.f) { const d = f.d ?? "\t"; if (!l.includes(d)) { if (!f.s) yield* io.out(`${l}\n`); } else yield* io.out(`${l.split(d).filter((_, i) => keep(i)).join(d)}\n`); } else yield* io.out(`${encode([...decode(l)].filter((_, i) => keep(i)).join(""))}\n`); }
  return io.code;
}
function* sed(io) {
  const o = yield* io.options("nEre:i"); if (!o) return 1;
  const [f, names] = o, script = (f.many ?? [names.shift()]).join("\n"), ext = f.E || f.r, cmds = []; let i = 0;
  if (script === "undefined") { yield* io.err("Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n"); return 1; }
  const bad = (m) => { throw new TestError(`-e expression #1, char ${i}: ${m}`); };
  const until = (d) => { let s = ""; for (;;) { if (i >= script.length) return null; const c = script[i++]; if (c === "\\" && script[i] === d) { s += d; i++; } else if (c === "\\") { s += c + (script[i++] ?? ""); } else if (c === "[") { const b = bracket(script, i - 1); if (b && !script.slice(i - 1, b[1]).includes("\n") && d !== "[") { s += script.slice(i - 1, b[1]); [, i] = b; } else s += c; } else if (c === d) return s; else s += c; } };
  const addr = () => { const m = /^\d+/.exec(script.slice(i)); if (m) { i += m[0].length; return { n: Number(m[0]) }; } if (script[i] === "$") { i++; return { last: true }; } if (script[i] === "/") { i++; const s = until("/"); if (s == null) bad("unterminated address regex"); return { re: new RegExp(posix(s, ext)) }; } return null; };
  const block = (stop) => { const list = []; for (;;) {
    while (/[\s;]/.test(script[i] ?? "")) i++;
    if (i >= script.length) { if (stop) bad("unmatched `{'"); return list; }
    if (script[i] === "}") { if (!stop) bad("unexpected `}'"); i++; return list; }
    const c = { a: addr() }; if (c.a && script[i] === ",") { i++; c.b = addr(); if (!c.b) bad("unexpected `,'"); } while (script[i] === " ") i++; if (script[i] === "!") { c.not = true; i++; }
    c.k = script[i++];
    if (c.k === "{") c.list = block(true); else if (c.k === "s") { const d = script[i++], a = until(d), b = until(d); if (a == null || b == null) bad("unterminated `s' command"); const fl = /^[gpIiE0-9]*/.exec(script.slice(i))[0]; i += fl.length; const nth = /\d+/.exec(fl)?.[0]; c.re = new RegExp(posix(a, ext), `g${/i/i.test(fl) ? "i" : ""}`); c.to = b; c.g = fl.includes("g"); c.p = fl.includes("p"); c.nth = Number(nth ?? 1); } else if (c.k === "y") { const d = script[i++], a = unescape(until(d) ?? bad("unterminated `y' command")), b = unescape(until(d) ?? bad("unterminated `y' command")); if (a.length !== b.length) bad("strings for `y' command are different lengths"); c.map = new Map([...a].map((x, j) => [x, b[j]])); } else if ("aic".includes(c.k)) { const m = /^\s*\\?\n?([^\n]*)/.exec(script.slice(i)); i += m[0].length; c.text = m[1]; } else if (!"dpqNP=".includes(c.k ?? "")) bad(c.k ? `unknown command: \`${c.k}'` : "missing command");
    list.push(c);
  } };
  try { cmds.push(...block(false)); } catch (e) { return yield* io.fail(e.message); }
  const replace = (m, to) => { let out = "", mode = ""; const put = (s) => { if (mode === "u1") { s = s && s[0].toUpperCase() + s.slice(1); mode = ""; } else if (mode === "l1") { s = s && s[0].toLowerCase() + s.slice(1); mode = ""; } out += mode === "U" ? s.toUpperCase() : mode === "L" ? s.toLowerCase() : s; }; for (let j = 0; j < to.length; j++) { const c = to[j]; if (c === "&") put(m[0]); else if (c === "\\") { const d = to[++j]; if (/\d/.test(d)) put(m[Number(d)] ?? ""); else if (d === "n") out += "\n"; else if (d === "t") out += "\t"; else if ("ULEul".includes(d)) mode = { U: "U", L: "L", E: "", u: "u1", l: "l1" }[d]; else put(d ?? ""); } else put(c); } return out; };
  const edit = function* (text, put) {
    const l = linesOf(text), ends = text.endsWith("\n") || !text; let n = 0;
    while (n < l.length) {
      let s = l[n++], gone = false, quit = false; const after = [];
      const match = (a) => (a.n ? n === a.n : a.last ? n === l.length : a.re.test(s));
      const hit = (c) => { if (!c.a) return true; if (!c.b) return match(c.a); if (c.on) { if (c.b.n ? n >= c.b.n : match(c.b)) c.on = false; return true; } if (match(c.a)) { c.on = !(c.b.n && c.b.n <= n); return true; } return false; };
      const run = function* (list) { for (const c of list) {
        if (hit(c) === Boolean(c.not)) continue;
        if (c.k === "{") { yield* run(c.list); if (gone || quit) return; } else if (c.k === "s") { let k = 0, did = false; s = s.replace(c.re, (...m) => { k++; if (k < c.nth || (!c.g && k > c.nth)) return m[0]; did = true; return replace(m, c.to); }); if (did && c.p) yield* put(`${s}\n`); } else if (c.k === "y") s = [...s].map((x) => c.map.get(x) ?? x).join(""); else if (c.k === "d") { gone = true; return; } else if (c.k === "p") yield* put(`${s}\n`); else if (c.k === "=") yield* put(`${n}\n`); else if (c.k === "q") { quit = true; return; } else if (c.k === "a") after.push(c.text); else if (c.k === "i") yield* put(`${c.text}\n`); else if (c.k === "c") { yield* put(`${c.text}\n`); gone = true; return; } else if (c.k === "N" && n < l.length) s += `\n${l[n++]}`;
      } };
      yield* run(cmds);
      if (!gone && !f.n) yield* put(s + (n === l.length && !ends ? "" : "\n"));
      for (const a of after) yield* put(`${a}\n`);
      if (quit) return;
    }
  };
  const list = yield* io.inputs(names, (n, m) => (m === "Is a directory" ? `couldn't edit ${n}: not a regular file` : `can't read ${n}: ${m}`));
  if (f.i) for (const [n, s] of list) { let out = ""; yield* edit(s, function* (x) { out += x; }); io.k.fs.write(n, out, io.p.cwd); } else yield* edit(list.map((x) => x[1]).join(""), (x) => io.out(x));
  return io.code ? 2 : 0;
}
function* diff(io) {
  const [a, b] = io.args.filter((x) => x[0] !== "-" || x === "-"), quiet = io.args.includes("-q"); if (!b) return yield* io.fail(`missing operand after '${a ?? "diff"}'`, 2);
  const list = yield* io.inputs([a, b]); if (io.code) return 2; if (list[0][1] === list[1][1]) return 0;
  if (quiet) { yield* io.out(`Files ${a} and ${b} differ\n`); return 1; }
  const x = linesOf(list[0][1]), y = linesOf(list[1][1]), L = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const at = (s, e) => (e - s <= 1 ? `${e > s ? s + 1 : s}` : `${s + 1},${e}`);
  for (let i = 0, j = 0; i < x.length || j < y.length;) {
    if (i < x.length && j < y.length && x[i] === y[j]) { i++; j++; continue; }
    const p = i, q = j; while ((i < x.length || j < y.length) && !(i < x.length && j < y.length && x[i] === y[j])) { if (j >= y.length || (i < x.length && L[i + 1][j] >= L[i][j + 1])) i++; else j++; }
    yield* io.out(`${at(p, i)}${i === p ? "a" : j === q ? "d" : "c"}${at(q, j)}\n${x.slice(p, i).map((l) => `< ${l}\n`).join("")}${i > p && j > q ? "---\n" : ""}${y.slice(q, j).map((l) => `> ${l}\n`).join("")}`);
  }
  return 1;
}
function* expr(io) {
  const a = io.args; let i = 0; const LEV = [["|"], ["&"], ["<", "<=", "=", "==", "!=", ">=", ">"], ["+", "-"], ["*", "/", "%"], [":"]];
  const isNum = (s) => /^-?\d+$/.test(s), int = (s) => { if (!isNum(s)) throw new TestError("non-integer argument"); return BigInt(s); }, nil = (s) => s === "" || /^-?0+$/.test(s);
  const go = (l) => {
    if (l === LEV.length) {
      const t = a[i++]; if (t === undefined) throw new TestError(`syntax error: missing argument after ‘${a.at(-1)}’`);
      if (t === "(") { const v = go(0); if (a[i++] !== ")") throw new TestError(a[i - 1] === undefined ? `syntax error: expecting ')' after ‘${a[i - 2]}’` : `syntax error: expecting ')' instead of ‘${a[i - 1]}’`); return v; }
      if (t === "length" && a[i] !== undefined) return String(decode(go(l)).length); if (t === "substr" && a.length > i + 2) { const s = go(l), p = Number(go(l)), n = Number(go(l)); return p > 0 && n > 0 ? s.slice(p - 1, p - 1 + n) : ""; } if (t === "index" && a.length > i + 1) { const s = go(l), c = go(l), at = [...s].findIndex((x) => c.includes(x)); return String(at + 1); }
      return t;
    }
    let v = go(l + 1);
    while (LEV[l].includes(a[i])) {
      const op = a[i++], w = go(l + 1);
      if (op === "|") v = !nil(v) ? v : !nil(w) ? w : "0"; else if (op === "&") v = !nil(v) && !nil(w) ? v : "0"; else if (op === ":") { const m = new RegExp(`^(?:${posix(w)})`).exec(v), g = /\\\(/.test(w); v = g ? m?.[1] ?? "" : String(m?.[0].length ?? 0); } else if (l === 2) { const c = isNum(v) && isNum(w) ? (int(v) < int(w) ? -1 : int(v) > int(w) ? 1 : 0) : byName(v, w); v = String(Number({ "<": c < 0, "<=": c <= 0, "=": c === 0, "==": c === 0, "!=": c !== 0, ">=": c >= 0, ">": c > 0 }[op])); } else { const x = int(v), y = int(w); if ("/%".includes(op) && y === 0n) throw new TestError("division by zero"); v = String({ "+": () => x + y, "-": () => x - y, "*": () => x * y, "/": () => x / y, "%": () => x % y }[op]()); }
    }
    return v;
  };
  if (!a.length) return yield* io.fail("missing operand\nTry 'expr --help' for more information.", 2);
  try { const v = go(0); if (i < a.length) throw new TestError(`syntax error: unexpected argument ‘${a[i]}’`); yield* io.out(`${v}\n`); return nil(v) ? 1 : 0; } catch (e) { if (!(e instanceof TestError)) throw e; return yield* io.fail(e.message, 2); }
}
const strftime = (d, f) => f.replace(/%([-0]?)([a-zA-Z%])/g, (all, m, c) => { const h = d.getUTCHours(), v = { Y: d.getUTCFullYear(), m: two(d.getUTCMonth() + 1), d: two(d.getUTCDate()), H: two(h), M: two(d.getUTCMinutes()), S: two(d.getUTCSeconds()), y: two(d.getUTCFullYear() % 100), b: MONTH[d.getUTCMonth()], a: DAY[d.getUTCDay()], j: String(Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5)).padStart(3, "0"), s: Math.floor(d / 1000), N: "000000000", n: "\n", "%": "%", u: d.getUTCDay() || 7, I: two(h % 12 || 12), p: h < 12 ? "AM" : "PM", e: String(d.getUTCDate()).padStart(2) }; v.F = `${v.Y}-${v.m}-${v.d}`; v.T = `${v.H}:${v.M}:${v.S}`; v.R = `${v.H}:${v.M}`; return v[c] === undefined ? all : m === "-" ? String(v[c]).replace(/^0(?=.)/, "") : String(v[c]); });

const STAT = { run: "R", sleep: "S", stop: "T", zombie: "Z" };
export const UTILS = {
  test, "[": test, printf, echo, ls, cat, cp, mv, rm, find, xargs, grep, egrep: grep, fgrep: grep, tr, wc, head: headTail, tail: headTail, sort, uniq, cut, sed, diff, expr,
  *true() { return 0; }, *false() { return 1; },
  *mkfifo(io) { if (!io.args.length) return yield* io.fail("missing operand"); for (const n of io.args) yield* attempt(io, (m) => `cannot create fifo '${n}': ${m}`, () => io.k.fs.mkfifo(n, io.p.cwd)); return io.code; },
  *mkdir(io) { const o = yield* io.options("pvm:", { parents: "p" }); if (!o) return 1; const [f, names] = o; if (!names.length) return yield* io.fail("missing operand\nTry 'mkdir --help' for more information."); for (const n of names) yield* attempt(io, (m) => `cannot create directory ‘${n}’: ${m}`, () => { if (f.p) { const old = io.k.fs.find(n, io.p.cwd); if (old && old.type !== "dir") throw new SysError("EEXIST"); io.k.fs.mkdirs(n, io.p.cwd); } else io.k.fs.mkdir(n, io.p.cwd, f.m ? newMode(0o755, f.m) : undefined); }); return io.code; },
  *rmdir(io) { const o = yield* io.options("pv"); if (!o) return 1; if (!o[1].length) return yield* io.fail("missing operand\nTry 'rmdir --help' for more information."); for (const n of o[1]) yield* attempt(io, (m) => `failed to remove '${n}': ${m}`, () => io.k.fs.rmdir(n, io.p.cwd)); return io.code; },
  *touch(io) { const o = yield* io.options("acm"); if (!o) return 1; if (!o[1].length) return yield* io.fail("missing file operand\nTry 'touch --help' for more information."); for (const n of o[1]) yield* attempt(io, (m) => `cannot touch '${n}': ${m}`, () => { const { fs } = io.k, x = fs.find(n, io.p.cwd); if (x) x.mtime = fs.clock(); else if (!o[0].c) fs.create(n, io.p.cwd); }); return io.code; },
  *ln(io) { const o = yield* io.options("sfv", { symbolic: "s" }); if (!o) return 1; const [f, names] = o; if (names.length === 1) names.push(base(names[0])); const list = yield* target(io, names); if (!list) return 1; for (const [a, b] of list) yield* attempt(io, (m) => (m === "Operation not permitted" ? `${a}: hard link not allowed for directory` : m === "No such file or directory" && !f.s ? `failed to access '${a}': ${m}` : `failed to create ${f.s ? "symbolic" : "hard"} link '${b}': ${m}`), () => { if (f.f && io.k.fs.find(b, io.p.cwd, { follow: false })) io.k.fs.unlink(b, io.p.cwd); if (f.s) io.k.fs.symlink(a, b, io.p.cwd); else io.k.fs.link(a, b, io.p.cwd); }); return io.code; },
  *chmod(io) { const deep = io.args.includes("-R"), a = io.args.filter((x) => x !== "-R"), [mode, ...names] = a; if (!names.length) return yield* io.fail(mode ? `missing operand after ‘${mode}’` : "missing operand"); const { fs } = io.k; const set = function* (n) { const x = fs.find(n, io.p.cwd); if (!x) { yield* io.fail(`cannot access '${n}': No such file or directory`); return; } const m = newMode(x.mode, mode); if (m === null) { yield* io.fail(`invalid mode: ‘${mode}’\nTry 'chmod --help' for more information.`); return; } if (x.uid !== fs.uid && fs.uid) { yield* io.fail(`changing permissions of '${n}': Operation not permitted`); return; } x.mode = m; if (deep && x.type === "dir") for (const c of fs.names(x)) yield* set(`${n}/${c}`); }; for (const n of names) { yield* set(n); if (io.code && newMode(0, mode) === null) break; } return io.code; },
  *pwd(io) { yield* io.out(`${io.p.cwd}\n`); return 0; },
  *tee(io) { const add = io.args[0] === "-a", names = add ? io.args.slice(1) : io.args, fds = []; for (const n of names) { try { fds.push(io.k.install(io.p, io.k.openFile(io.p, n, { write: true, create: true, append: add, trunc: !add }))); } catch (e) { yield* io.fail(`${n}: ${e.message}`); } } for (;;) { const s = yield* io.k.read(io.p, 0); if (!s) break; yield* io.out(s); yield* io.flush(); for (const d of fds) yield* io.k.write(io.p, d, s); } return io.code; },
  *seq(io) { const a = io.args; let w = false, sep = "\n"; while (a[0] === "-w" || /^-s/.test(a[0] ?? "")) { if (a[0] === "-w") w = true; else sep = a[0].slice(2) || a.splice(1, 1)[0]; a.shift(); } for (const x of a) if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(x)) return yield* io.fail(`invalid floating point argument: ‘${x}’\nTry 'seq --help' for more information.`); if (!a.length) return yield* io.fail("missing operand\nTry 'seq --help' for more information."); const n = a.map(Number), [from, by, to] = n.length === 1 ? [1, 1, n[0]] : n.length === 2 ? [n[0], 1, n[1]] : n, d = Math.max(...a.map((x) => (x.split(".")[1] ?? "").length)), out = []; if (!by) return yield* io.fail("invalid Zero increment value: ‘0’"); for (let i = 0; by > 0 ? from + i * by <= to + 1e-9 : from + i * by >= to - 1e-9; i++) out.push((from + i * by).toFixed(d)); const wide = w ? Math.max(...out.map((s) => s.length)) : 0; if (out.length) yield* io.out(`${out.map((s) => (s[0] === "-" ? `-${s.slice(1).padStart(wide - 1, "0")}` : s.padStart(wide, "0"))).join(sep)}\n`); return 0; },
  *basename(io) { const [p, suf] = io.args; if (!p) return yield* io.fail("missing operand"); const b = base(p); yield* io.out(`${suf && b !== suf && b.endsWith(suf) ? b.slice(0, -suf.length) : b}\n`); return 0; },
  *dirname(io) { if (!io.args.length) return yield* io.fail("missing operand"); for (const p of io.args) { const q = p.replace(/\/+$/, ""), at = q.lastIndexOf("/"); yield* io.out(`${at < 0 ? "." : q.slice(0, at).replace(/\/+$/, "") || "/"}\n`); } return 0; },
  *realpath(io) { for (const a of io.args) yield* io.out(`${absolute(a, io.p.cwd)}\n`); return 0; },
  *sleep(io) { let ms = 0; for (const a of io.args) { const m = /^(\d*\.?\d+|\d+\.)([smhd]?)$/.exec(a); if (!m) return yield* io.fail(`invalid time interval ‘${a}’\nTry 'sleep --help' for more information.`); ms += Number(m[1]) * { "": 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2]] * 1000; } if (!io.args.length) return yield* io.fail("missing operand"); yield* io.k.sleep(ms); return 0; },
  *yes(io) { const s = `${io.args.join(" ") || "y"}\n`.repeat(200); for (;;) { yield* io.k.write(io.p, 1, s); yield null; } },
  *rev(io) { for (const [, s] of yield* io.inputs(io.args)) for (const l of linesOf(s)) yield* io.out(encode(`${[...decode(l)].reverse().join("")}\n`)); return io.code; },
  *tac(io) { for (const [, s] of yield* io.inputs(io.args)) yield* io.out(linesOf(s).reverse().map((l) => `${l}\n`).join("")); return io.code; },
  *nl(io) { let n = 0; for (const [, s] of yield* io.inputs(io.args)) for (const l of linesOf(s)) yield* io.out(l ? `${String(++n).padStart(6)}\t${l}\n` : "       \n"); return io.code; },
  *paste(io) { const o = yield* io.options("d:s"); if (!o) return 1; const [f, names] = o, d = unescape(f.d ?? "\t"), l = (yield* io.inputs(names)).map((x) => linesOf(x[1])); if (f.s) for (const x of l) yield* io.out(`${x.join(d)}\n`); else for (let i = 0; i < Math.max(...l.map((x) => x.length)); i++) yield* io.out(`${l.map((x) => x[i] ?? "").join(d)}\n`); return io.code; },
  *cmp(io) { const l = yield* io.inputs(io.args.filter((a) => a !== "-s")); if (io.code) return 2; const [[a, x], [b, y]] = l; if (x === y) return 0; let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; if (!io.args.includes("-s")) yield* (i === Math.min(x.length, y.length) ? io.err(`cmp: EOF on ${x.length < y.length ? a : b} after byte ${i}, line ${x.slice(0, i).split("\n").length}\n`) : io.out(`${a} ${b} differ: byte ${i + 1}, line ${x.slice(0, i).split("\n").length}\n`)); return 1; },
  *xxd(io) { for (const [, s] of yield* io.inputs(io.args.filter((a) => a[0] !== "-"))) for (let i = 0; i < s.length; i += 16) { const r = [...s.slice(i, i + 16)], x = r.map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")); let t = ""; for (let j = 0; j < 16; j += 2) t += `${x[j] ?? "  "}${x[j + 1] ?? "  "} `; yield* io.out(`${i.toString(16).padStart(8, "0")}: ${t} ${r.map((c) => (c >= " " && c <= "~" ? c : ".")).join("")}\n`); } return io.code; },
  *file(io) { for (const n of io.args) { let x = null; try { x = io.k.fs.find(n, io.p.cwd, { follow: false }); } catch { /* reported */ } const t = !x ? `cannot open \`${n}' (No such file or directory)` : x.type === "dir" ? "directory" : x.type === "link" ? `symbolic link to ${x.target}` : x.util || x.exe ? "ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked" : !x.data ? "empty" : /^#!.*sh/.test(x.data) ? "Bourne-Again shell script, ASCII text executable" : /[\0-\x08\x0e-\x1a]/.test(x.data) ? "data" : /#include/.test(x.data) ? "C source, ASCII text" : /[\x80-\xff]/.test(x.data) ? "Unicode text, UTF-8 text" : x.data.includes("\r\n") ? "ASCII text, with CRLF line terminators" : "ASCII text"; yield* io.out(`${n}: ${t}\n`); } return 0; },
  *readlink(io) { let code = 0; for (const n of io.args) { let x = null; try { x = io.k.fs.find(n, io.p.cwd, { follow: false }); } catch { /* reported by the status */ } if (x?.type === "link") yield* io.out(`${x.target}\n`); else code = 1; } return code; },
  *stat(io) { let f = null; const a = [...io.args]; if (a[0] === "-c") { f = a[1]; a.splice(0, 2); } for (const n of a) { let x; try { x = io.k.fs.get(n, io.p.cwd, { follow: false }); } catch (e) { yield* io.fail(`cannot statx '${n}': ${e.message}`); continue; } const v = { s: sizeOf(x), i: x.ino, h: x.nlink, a: x.mode.toString(8), A: longLine(x, "").slice(0, 10), n, U: USERS[x.uid], u: x.uid, F: { dir: "directory", file: x.data ? "regular file" : "regular empty file", link: "symbolic link" }[x.type], y: `${strftime(new Date(x.mtime), "%F %T")}.000000000 +0000`, Y: Math.floor(x.mtime / 1000) }; yield* io.out(f ? `${f.replace(/%(\w)/g, (all, c) => v[c] ?? all)}\n` : `  File: ${n}\n  Size: ${v.s}\tBlocks: ${Math.ceil(v.s / 4096) * 8}\tIO Block: 4096   ${v.F}\nDevice: 8,1\tInode: ${v.i}\tLinks: ${v.h}\nAccess: (0${v.a}/${v.A})  Uid: ( ${x.uid}/ ${v.U})   Gid: ( ${x.uid}/ ${v.U})\nModify: ${v.y}\n`); } return io.code; },
  *whoami(io) { yield* io.out(`${USERS[io.k.fs.uid]}\n`); return 0; }, *hostname(io) { yield* io.out("machine\n"); return 0; }, *uname(io) { yield* io.out(io.args.includes("-a") ? "Linux machine 6.8.0 #1 SMP x86_64 GNU/Linux\n" : io.args.includes("-r") ? "6.8.0\n" : "Linux\n"); return 0; },
  *id(io) { const u = io.k.fs.uid, n = USERS[u]; yield* io.out(io.args.includes("-u") ? `${u}\n` : `uid=${u}(${n}) gid=${u}(${n}) groups=${u}(${n})\n`); return 0; },
  *env(io) { const a = [...io.args], add = {}; while (/^\w+=/.test(a[0] ?? "")) { const x = a.shift(), i = x.indexOf("="); add[x.slice(0, i)] = x.slice(i + 1); } if (a.length) { io.p.env = { ...io.p.env, ...add }; return yield* start(io, a); } for (const [n, v] of Object.entries({ ...io.p.env, ...add })) yield* io.out(`${n}=${v}\n`); return 0; },
  *printenv(io) { if (!io.args.length) return yield* UTILS.env(io); let code = 0; for (const n of io.args) if (n in io.p.env) yield* io.out(`${io.p.env[n]}\n`); else code = 1; return code; },
  *date(io) { const f = io.args.find((a) => a[0] === "+"), d = new Date(io.k.fs.clock()); yield* io.out(`${strftime(d, f?.slice(1) ?? "%a %b %e %T UTC %Y")}\n`); return 0; },
  *clear(io) { yield* io.out("\x1b[H\x1b[2J"); return 0; },
  *ps(io) { const full = io.args.some((a) => /f/.test(a)), all = io.args.some((a) => /[eAax]/.test(a)), list = [...io.k.procs.values()].filter((p) => p.pid !== 1 || all); const t = (p) => { const s = Math.floor(p.used / 1e6); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; }; const cmd = (p) => (p.state === "zombie" ? `${full ? `[${p.name}]` : p.name} <defunct>` : full ? (p.args ?? [p.name]).join(" ") : p.name); yield* io.out(full ? "UID          PID    PPID  C STIME TTY          TIME CMD\n" : `    PID TTY      ${io.args.some((a) => /l/.test(a)) ? "STAT " : ""}    TIME CMD\n`); for (const p of list) yield* io.out(full ? `${USERS[p.pid === 1 ? 0 : 1000].padEnd(8)} ${String(p.pid).padStart(7)} ${String(p.ppid).padStart(7)}  0 09:00 ${p.pid === 1 ? "?    " : "pts/0"}    ${t({ used: p.used ?? 0 })} ${cmd(p)}\n` : `${String(p.pid).padStart(7)} pts/0    ${io.args.some((a) => /l/.test(a)) ? `${STAT[p.state === "run" && p.wait ? "sleep" : p.state].padEnd(5)}` : ""}${t({ used: p.used ?? 0 })} ${cmd(p)}\n`); return 0; },
  *pstree(io) { const go = function* (p, ind, last) { yield* io.out(`${ind}${ind || last !== null ? (last ? "└─" : "├─") : ""}${p.name}(${p.pid})\n`); const c = io.k.children(p); for (const [i, x] of c.entries()) yield* go(x, `${ind}${last === null ? "" : last ? "  " : "│ "}`, i === c.length - 1); }; for (const p of [...io.k.procs.values()].filter((x) => x.ppid === 1)) yield* go(p, "", null); return 0; },
  *kill(io) { return yield* kill(io); },
  *tree(io) { const root = io.args.find((a) => a[0] !== "-") ?? ".", hidden = io.args.includes("-a"), { fs } = io.k, node = fs.find(root, io.p.cwd); let d = 0, f = 0; if (!node || node.type !== "dir") { yield* io.out(`${root}  [error opening dir]\n\n0 directories, 0 files\n`); return 2; } yield* io.out(`${root}\n`); const go = function* (n, ind) { const l = fs.names(n).filter((x) => hidden || x[0] !== "."); for (const [i, x] of l.entries()) { const c = n.kids.get(x), last = i === l.length - 1; yield* io.out(encode(`${ind}${last ? "└── " : "├── "}`) + `${x}${c.type === "link" ? ` -> ${c.target}` : ""}\n`); if (c.type === "dir") { d++; yield* go(c, ind + (last ? "    " : "│   ")); } else f++; } }; yield* go(node, ""); yield* io.out(`\n${d + 1} director${d ? "ies" : "y"}, ${f} file${f === 1 ? "" : "s"}\n`); return 0; },
  *nohup(io) { if (!io.args.length) return yield* io.fail("missing operand", 125); io.p.handlers.set(1, "ignore"); if (io.p.fds.get(1)?.kind === "tty") { yield* io.err("nohup: ignoring input and appending output to 'nohup.out'\n"); io.k.install(io.p, io.k.openFile(io.p, "nohup.out", { write: true, create: true, append: true }), 1); if (io.p.fds.get(2)?.kind === "tty") io.k.dup2(io.p, 1, 2); } return yield* start(io, io.args); },
};
for (const n of ["bash", "sh"]) UTILS[n] = function* () { return 0; }; // replaced by a shell in machine.js
export function* kill(io) {
  let sig = 15; const a = [...io.args], known = (s) => (/^\d+$/.test(s) ? Number(s) : SIGNALS[s.toUpperCase().replace(/^SIG/, "")]);
  if (a[0] === "-l") { if (a[1]) { yield* io.out(`${SIGNAME[Number(a[1]) & 127] ?? known(a[1])}\n`); return 0; } yield* io.out(`${Object.entries(SIGNALS).map(([n, v]) => `${String(v).padStart(2)}) SIG${n}`).join("\t")}\n`); return 0; }
  if (a[0] === "-s") { sig = known(a[1] ?? ""); a.splice(0, 2); } else if (/^-/.test(a[0] ?? "") && a[0] !== "--") { sig = known(a[0].slice(1)); if (sig === undefined) return yield* io.fail(`${a[0].slice(1)}: invalid signal specification`); a.shift(); } if (a[0] === "--") a.shift();
  if (!a.length) { yield* io.err(`${io.sh?.where() ?? ""}kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n`); return 2; }
  for (const x of a) {
    const job = x[0] === "%" ? io.sh?.findJob(x) : null;
    if (x[0] === "%" && !job) { yield* io.fail(`${x}: no such job`); continue; }
    if (!job && !/^-?\d+$/.test(x)) { yield* io.fail(`${x}: arguments must be process or job IDs`); continue; }
    try { for (const pid of job ? job.procs.filter((c) => c.state !== "dead").map((c) => c.pid) : [Number(x)]) { io.k.send(io.p, pid, sig); if (sig === 0) continue; } } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(`(${x}) - ${e.message}`); }
  }
  return io.code;
}
export { TestError, plural, parent, strftime };
