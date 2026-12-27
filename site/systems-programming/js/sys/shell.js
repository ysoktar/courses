// The shell: expands words, starts processes, keeps variables and jobs. Every method that may have to wait is a generator.
/* oxlint-disable require-yield -- all of them have one shape: a generator, even where nothing ever waits */
import { ERRNO, SysError, absolute, decode } from "./fs.js";
import { SIGNALS, SIGNAME, gen } from "./kernel.js";
import { ArithError, arith } from "./arith.js";
import { IO, UTILS, condition, testArgs } from "./commands.js";
import { ShellSyntax, parse, parseWord } from "./parse.js";
import { glob, globSource, magic, posix } from "./regex.js";
import { BUILTINS } from "./builtins.js";

export class Exit extends Error { constructor(code) { super("exit"); this.code = code & 255; } }
export class Return extends Error { constructor(code) { super("return"); this.code = code & 255; } }
export class Jump extends Error { constructor(kind, n) { super(kind); this.kind = kind; this.n = n; } }
export class Abort extends Error { constructor(text, code = 1) { super("abort"); this.text = text; this.code = code; } } // the command at hand is given up
class Discard extends Abort { } // … and with it the rest of the line; { fatal }: a script ends altogether

const SAY = { 4: "Illegal instruction", 6: "Aborted", 8: "Floating point exception", 9: "Killed", 11: "Segmentation fault", 14: "Alarm clock", 15: "Terminated", 1: "Hangup", 3: "Quit", 10: "User defined signal 1", 12: "User defined signal 2", 7: "Bus error" };
export const statusOf = (raw) => (raw & 255 ? 128 + (raw & 127) : raw >> 8);
const esc = (s) => s.replace(/[\\*?[\]]/g, "\\$&"); // quoted text in a pattern stands for itself

/** Puts a program into a process, as execve does: a command of the machine, a compiled C program or a script. */
export function exec(k, p, path, argv, env) {
  const node = k.fs.get(path, p.cwd);
  if (node.type === "dir") throw new SysError("EACCES");
  if (!k.fs.may(node, 1)) throw new SysError("EACCES");
  if (!node.util && !node.exe && !/^#!|^[\t\n\r\x20-\x7e\x80-\xff]*$/.test(node.data.slice(0, 200))) throw new SysError("ENOEXEC");
  p.name = path.split("/").pop(); p.args = argv; p.env = env; p.pending = [];
  for (const [s, h] of [...p.handlers]) if (h !== "ignore") p.handlers.delete(s);
  k.log("exec", p, { path: absolute(path, p.cwd), argv });
  if (node.util) p.body = gen(utility(k, p, node.util, argv));
  else if (node.exe) p.body = node.exe.start(k, p, argv, env);
  else {
    const bang = /^#!\s*(\S+)/.exec(node.data)?.[1];
    if (bang && !/\/(ba|da)?sh$|\/env$/.test(bang)) { if (!k.fs.find(bang.replace(/\r$/, "\r"))) throw new SysError("ENOENT"); }
    p.name = path.split("/").pop();
    const sh = new Shell(k, p, { name: path, args: argv.slice(1), env }); p.body = gen(sh.main(() => sh.source(node.data)));
  }
}
function* utility(k, p, name, argv) {
  const io = new IO(k, p, argv);
  try { p.code = (yield* UTILS[name](io)) ?? 0; } catch (e) { if (!(e instanceof SysError)) throw e; if (e.code !== "EPIPE") yield* io.err(`${argv[0].split("/").pop()}: ${e.message}\n`); p.code = 1; }
  try { yield* io.flush(); } catch (e) { if (!(e instanceof SysError)) throw e; }
}

export class Shell {
  constructor(k, p, { name = "bash", args = [], env = {}, interactive = false, from = null } = {}) {
    Object.assign(this, { k, p, name, args, interactive, vars: new Map(), locals: [], funcs: new Map(), aliases: new Map(), opts: new Set(), traps: new Map(), jobs: [], status: 0, last: "", line: 1, depth: 0, calm: 0, pid: p.pid, history: [], began: k.now, rand: p.pid });
    for (const [n, v] of Object.entries(env)) this.vars.set(n, { v, exp: true });
    if (from) { // a subshell starts as a copy
      for (const n of ["name", "args", "status", "last", "line", "depth", "pid", "calm", "began"]) this[n] = from[n];
      for (const [n, x] of from.vars) this.vars.set(n, { ...x, ...(x.arr ? { arr: new Map(x.arr) } : {}) });
      this.locals = from.locals.map((l) => new Map([...l].map(([n, x]) => [n, x && { ...x, ...(x.arr ? { arr: new Map(x.arr) } : {}) }])));
      this.funcs = new Map(from.funcs); this.aliases = new Map(from.aliases); this.opts = new Set(from.opts); this.sub = (from.sub ?? 0) + 1; this.prompted = from.interactive || from.prompted;
      for (const [s, t] of from.traps) if (t === "") this.traps.set(s, t);
      for (const [s, h] of [...p.handlers]) if (h !== "ignore" || (from.interactive && !this.traps.has(s))) p.handlers.delete(s); // what the shell at the prompt ignores for itself, its children do not
    } else { this.set("PWD", p.cwd); this.vars.get("PWD").exp = true; if (!this.vars.has("IFS")) this.vars.set("IFS", { v: " \t\n" }); }
  }

  // -------------------------------------------------------------- variables
  cell(n) { for (let i = this.locals.length - 1; i >= 0; i--) if (this.locals[i].has(n)) return this.locals[i].get(n); return this.vars.get(n); }
  home(n) { for (let i = this.locals.length - 1; i >= 0; i--) if (this.locals[i].has(n)) return this.locals[i]; return this.vars; }
  get(n, index = null) {
    if (/^\d+$/.test(n)) return n === "0" ? this.name : this.args[n - 1];
    switch (n) {
      case "#": return String(this.args.length); case "?": return String(this.status); case "$": return String(this.pid); case "!": return this.last || undefined; case "-": return `${this.interactive ? "himBHs" : "hB"}${[...this.opts].join("")}`;
      case "@": case "*": return this.args.join(n === "*" ? (this.get("IFS") ?? " ")[0] ?? "" : " ");
      case "RANDOM": this.rand = (this.rand * 1103515245 + 12345) % 2147483648; return String(Math.floor(this.rand / 65536) % 32768);
      case "SECONDS": return String(Math.floor((this.k.now - this.began) / 1000)); case "LINENO": return String(this.line); case "BASHPID": return String(this.p.pid); case "PPID": return String(this.p.ppid); case "UID": case "EUID": return String(this.k.fs.uid); case "FUNCNAME": return this.fn;
    }
    const c = this.cell(n);
    if (!c) return undefined;
    if (c.arr) return c.arr.get(index ?? (c.assoc ? "0" : 0));
    return index == null || Number(index) === 0 ? c.v : undefined;
  }
  set(n, v, index = null, append = false) {
    const c = this.cell(n);
    if (c?.ro) this.stop(`${n}: readonly variable`, "line");
    if (index != null && !(c?.arr)) { const x = { ...c, arr: new Map(c?.v != null ? [[0, c.v]] : []), v: undefined }; this.home(n).set(n, x); return this.set(n, v, index, append); }
    if (c?.int && !append) v = String(this.calc(v));
    if (c?.arr) { const i = index ?? (c.assoc ? "0" : 0); c.arr.set(i, append ? (c.arr.get(i) ?? "") + v : v); return undefined; }
    if (append) v = c?.int ? String(BigInt(c.v || 0) + this.calc(v)) : (c?.v ?? "") + v;
    if (c) c.v = v; else this.home(n).set(n, { v });
    if (this.opts.has("a")) this.cell(n).exp = true;
    return undefined;
  }
  key(n, index) { if (this.cell(n)?.assoc) return index; let i = Number(this.calc(index)); const { arr } = this.cell(n) ?? {}; if (i < 0) i += arr ? Math.max(-1, ...arr.keys()) + 1 : 1; return i; }
  list(n) { if (n === "@" || n === "*") return this.args; const c = this.cell(n); if (!c) return []; return c.arr ? this.keys(c).map((i) => c.arr.get(i)) : c.v != null ? [c.v] : []; }
  keys(c) { return c.assoc ? [...c.arr.keys()] : [...c.arr.keys()].sort((a, b) => a - b); }
  calc(s) {
    try { return arith(s, { get: (n, i) => { const v = this.get(n, i == null ? null : this.cell(n)?.assoc ? i : Number(i)); if (v === undefined && this.opts.has("u") && !this.cell(n)) this.stop(`${n}: unbound variable`, "fatal"); return v; }, set: (n, i, v) => this.set(n, v, i == null ? null : this.cell(n)?.assoc ? i : Number(i)) }); } catch (e) { if (e instanceof ArithError) this.stop(e.message, "line"); throw e; }
  }
  env(extra = {}) { const o = {}; for (const [n, c] of this.vars) if (c.exp && c.v != null) o[n] = c.v; for (const l of this.locals) for (const [n, c] of l) if (c?.exp && c.v != null) o[n] = c.v; return { ...o, ...extra }; }

  // -------------------------------------------------------------- messages
  where(line = this.line) { return this.interactive || this.prompted ? "bash: " : `${this.name}: line ${line}: `; }
  *say(text) { yield* this.k.write(this.p, 2, `${text}\n`); }
  *complain(text) { yield* this.say(this.where() + text); }
  stop(text, kind = null) { const e = kind ? new Discard(text) : new Abort(text); e.fatal = kind === "fatal" && !this.interactive; throw e; }

  // -------------------------------------------------------------- expansion
  *subst(body) {
    const [r, w] = this.k.pipe(), child = this.fork("bash", function* (sh) { return yield* sh.exec(body); });
    this.k.install(child, w, 1);
    const n = this.k.install(this.p, r, this.k.slot(this.p, 60));
    let s = "";
    for (;;) { const x = yield* this.k.read(this.p, n); if (!x) break; s += x; }
    this.k.close(this.p, n);
    this.status = yield* this.await(child); this.substed = true;
    return s.replace(/\0/g, "").replace(/\n+$/, "");
  }
  /** One parameter part → { list } for "$@" and arrays, or { s }. */
  *param(p) {
    let { name, index } = p;
    if (p.bad) this.stop(`\${${name}}: bad substitution`, "line");
    if (p.indirect) name = this.get(name) ?? "";
    if (p.op === "keys") { const c = this.cell(name); return { list: c?.arr ? this.keys(c).map(String) : c ? ["0"] : [], at: p.index }; }
    const many = name === "@" || name === "*" ? name : index === "@" || index === "*" ? index : null;
    if (!many && index != null) index = this.key(name, yield* this.text(parseWord(index, this.line)));
    if (p.op === "#len") return { s: String(many ? this.list(name).length : decode(this.get(name, index) ?? "").length) };
    const list = many ? this.list(name) : null, v = many ? (list.length ? list.join(" ") : undefined) : this.get(name, index), { op } = p;
    if (!op) { if (v === undefined && !many && this.opts.has("u")) this.stop(`${name}: unbound variable`, "fatal"); return many ? { list, at: many } : { s: v ?? "" }; }
    const missing = v === undefined || (op[0] === ":" && op.length === 2 && v === "");
    switch (op.at(-1)) {
      case "-": if (op.length > 2) break; return missing ? { word: p.a } : many ? { list, at: many } : { s: v };
      case "+": return missing ? { s: "" } : { word: p.a };
      case "=": if (missing) { const s = yield* this.text(p.a); this.set(name, s, index); return { s }; } return { s: v };
      case "?": if (missing) this.stop(`${name}: ${(yield* this.text(p.a)) || "parameter null or not set"}`, "fatal"); return many ? { list, at: many } : { s: v };
    }
    const each = function* (f) { return many ? { list: list.map(f), at: many } : { s: f(v ?? "") }; };
    if (op[0] === "#" || op[0] === "%") {
      const src = globSource(yield* this.pattern(p.a)), long = op.length === 2;
      return yield* each((s) => { const order = [...Array(s.length + 1).keys()], re = new RegExp(`^(?:${src})$`, "u"); if (long === (op[0] === "#")) order.reverse(); for (const i of order) if (re.test(op[0] === "#" ? s.slice(0, i) : s.slice(i))) return op[0] === "#" ? s.slice(i) : s.slice(0, i); return s; });
    }
    if (op[0] === "/") {
      const pat = yield* this.pattern(p.a), to = yield* this.text(p.b); if (!pat) return yield* each((s) => s);
      const src = globSource(pat), re = new RegExp(op === "/#" ? `^(?:${src})` : op === "/%" ? `(?:${src})$` : src, op === "//" ? "gu" : "u");
      return yield* each((s) => s.replace(re, () => to));
    }
    if (op[0] === "^" || op[0] === ",") { const up = op[0] === "^", re = p.a.length ? glob(yield* this.pattern(p.a)) : null, f = (c) => (re && !re.test(c) ? c : up ? c.toUpperCase() : c.toLowerCase()); return yield* each((s) => (op.length === 2 ? [...s].map(f).join("") : s ? f(s[0]) + s.slice(1) : s)); }
    if (op === ":") {
      const from = Number(this.calc((yield* this.text(p.a)) || "0")), n = p.b ? Number(this.calc((yield* this.text(p.b)) || "0")) : null, src = many ? (name === "@" || name === "*" ? [this.name, ...list] : list) : v ?? "", start = from < 0 ? Math.max(0, src.length + from) : many && (name === "@" || name === "*") && from === 0 ? 0 : from;
      if (from < 0 && -from > src.length) return many ? { list: [], at: many } : { s: "" };
      const end = n == null ? undefined : n < 0 ? src.length + n : start + n;
      if (n != null && n < 0 && end < start) this.stop(`${n}: substring expression < 0`);
      return many ? { list: src.slice(start, end), at: many } : { s: src.slice(start, end) };
    }
    if (op === "@Q") return yield* each((s) => `'${s.replaceAll("'", "'\\''")}'`); if (op === "@U") return yield* each((s) => s.toUpperCase()); return yield* each((s) => s.toLowerCase());
  }
  tilde(parts, assign = false) { // ~ and ~/x at the beginning; in assignments also after :
    const f = parts[0];
    if (!f || f.t !== "lit" || f.q || !f.v.includes("~")) return parts;
    const home = this.get("HOME") ?? "/", go = (s) => s.replace(/^~(?=\/|$)/, home).replace(/^~\+(?=\/|$)/, this.p.cwd).replace(/^~-(?=\/|$)/, this.get("OLDPWD") ?? "~-").replace(/^~root(?=\/|$)/, "/root").replace(/^~student(?=\/|$)/, "/home/student");
    const v = assign ? f.v.split(":").map(go).join(":") : parts.length > 1 && !f.v.includes("/") ? f.v : go(f.v);
    return v === f.v ? parts : [{ ...f, v, q: true }, ...parts.slice(1)];
  }
  /** Words → fields: lists of [text, quoted]. */
  *fields(parts, { split = true } = {}) {
    const out = [[]], ifs = this.get("IFS") ?? " \t\n", white = [...ifs].filter((c) => " \t\n".includes(c)).join(""), push = (s, q) => out.at(-1).push([s, q]);
    const cut = (s) => { // word splitting
      if (!split || !ifs) { push(s, false); return; }
      let i = 0; const isW = (c) => white.includes(c), isS = (c) => ifs.includes(c);
      if (i < s.length && isW(s[i])) { while (i < s.length && isW(s[i])) i++; if (out.at(-1).length) out.push([]); }
      while (i < s.length) {
        let j = i; while (j < s.length && !isS(s[j])) j++;
        push(s.slice(i, j), j === i); // an empty field between two separators counts
        if (j >= s.length) break;
        i = j; while (i < s.length && isW(s[i])) i++;
        if (i < s.length && isS(s[i]) && !isW(s[i])) { i++; while (i < s.length && isW(s[i])) i++; }
        out.push([]); if (i >= s.length) { this.open = true; break; }
      }
    };
    const many = (list, at, q) => {
      if (q && at === "*") { push(list.join(ifs[0] ?? ""), true); return; }
      if (q) { if (!list.length) { this.none = true; return; } list.forEach((s, i) => { if (i) out.push([]); push(s, true); }); return; }
      if (!split) { push(list.join(" "), false); return; }
      list.forEach((s, i) => { if (i && out.at(-1).length) out.push([]); cut(s); });
    };
    for (const p of parts) {
      if (p.t === "lit") push(p.v, p.q);
      else if (p.t === "arith") push(String(this.calc(yield* this.text(p.a))), p.q);
      else if (p.t === "cmd") { const s = yield* this.subst(p.body); if (p.q) push(s, true); else cut(s); } else {
        const r = yield* this.param(p);
        if (r.word) { if (p.q) push(yield* this.text(r.word), true); else for (const [i, f] of (yield* this.fields(r.word, { split })).entries()) { if (i) out.push([]); for (const c of f) out.at(-1).push(c); } } else if (r.list) many(r.list, r.at, p.q); else if (p.q) push(r.s, true); else cut(r.s);
      }
    }
    return out.filter((f) => f.some(([s, q]) => s || q));
  }
  /** Without splitting and wildcards: assignments, case, redirections. */
  *text(parts) { let s = ""; for (const p of parts ?? []) s += p.t === "lit" ? p.v : (yield* this.fields([{ ...p, q: true }], { split: false })).map((f) => f.map((x) => x[0]).join("")).join(" "); return s; }
  /** The same with quoted signs protected from being wildcards. */
  *pattern(parts, regex = false) { let s = ""; const guard = regex ? (x) => x.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&") : esc; for (const p of parts ?? []) { if (p.t === "lit") s += p.q ? guard(p.v) : p.v; else { const v = yield* this.text([p]); s += p.q ? guard(v) : v; } } return s; }
  *words(list) {
    const out = [];
    for (const w of list) for (const f of yield* this.fields(this.tilde(w))) {
      const plain = f.map((x) => x[0]).join(""), pat = f.map(([s, q]) => (q ? esc(s) : s)).join("");
      if (this.opts.has("f") || !magic(pat)) out.push(plain); else { const found = this.glob(pat); if (found.length) out.push(...found); else out.push(plain); }
    }
    return out;
  }
  glob(pattern) {
    const abs = pattern.startsWith("/"), parts = pattern.split("/").filter((x, i, a) => x || i === a.length - 1), { fs } = this.k;
    let paths = [abs ? "/" : ""];
    for (const [i, part] of parts.entries()) {
      const next = [], end = i === parts.length - 1;
      for (const at of paths) {
        if (!part) { next.push(at); continue; }
        if (!magic(part)) { const q = at + part.replace(/\\(.)/g, "$1"); let n = null; try { n = fs.find(q, this.p.cwd, { follow: !end }); } catch { /* no way there */ } if (n) next.push(end ? q : `${q}/`); continue; }
        let dir = null; try { dir = fs.find(at || ".", this.p.cwd); } catch { /* no way there */ }
        if (dir?.type !== "dir" || !fs.may(dir, 4)) continue;
        const re = glob(part);
        for (const n of fs.names(dir)) if (re.test(n) && (n[0] !== "." || part[0] === ".")) { if (end) next.push(at + n); else if (fs.find(at + n, this.p.cwd)?.type === "dir") next.push(`${at}${n}/`); }
      }
      paths = next;
    }
    return paths;
  }

  // -------------------------------------------------------------- redirections
  *redirect(list) {
    const undo = [], { k, p } = this, keep = (n) => { const old = p.fds.get(n) ?? null; if (old) old.refs++; undo.push([n, old]); };
    try {
      for (const r of list ?? []) {
        const { op } = r, fd = r.fd ?? (op[0] === "<" ? 0 : 1);
        if (op === "<<" || op === "<<-" || op === "<<<") { const data = (yield* this.text(r.word)) + (op === "<<<" ? "\n" : ""), [rd, wr] = k.pipe(); wr.pipe.buf = data; keep(fd); k.install(p, rd, fd); continue; }
        const f = yield* this.words([r.word]);
        if (f.length !== 1) this.stop(`${r.word.raw ?? (r.word.map((x) => (x.t === "param" ? `$${x.name}` : x.v ?? "")).join(""))}: ambiguous redirect`);
        const [name] = f;
        if ((op === ">&" || op === "<&") && (/^\d+-?$/.test(name) || name === "-")) { if (name === "-") { keep(fd); if (p.fds.has(fd)) k.close(p, fd); } else { if (!p.fds.has(parseInt(name))) this.stop(`${name}: Bad file descriptor`); keep(fd); k.dup2(p, parseInt(name), fd); } continue; }
        let o;
        try { o = yield* k.open(p, name, op === "<" ? { read: true } : op === "<>" ? { read: true, write: true, create: true } : { write: true, create: true, append: op.endsWith(">>"), trunc: !op.endsWith(">>") }); } catch (e) { if (e instanceof SysError) this.stop(`${name}: ${e.message}`); throw e; }
        keep(fd); k.install(p, o, fd);
        if (op.startsWith("&>") || op === ">&") { keep(2); k.dup2(p, 1, 2); }
      }
    } catch (e) { this.restore(undo); throw e; }
    return undo;
  }
  restore(undo) { for (const [n, old] of undo.reverse()) { if (this.p.fds.has(n)) this.k.close(this.p, n); if (old) { this.p.fds.set(n, old); } } }

  // -------------------------------------------------------------- processes
  /** Starts a copy of this shell that runs fn. */
  fork(name, fn, more = {}) {
    const c = this.k.spawn(this.p, name, more), sh = new Shell(this.k, c, { from: this });
    c.text = more.text; c.body = gen(sh.main(() => fn.call(sh, sh)));
    return c;
  }
  *main(fn) {
    let code;
    try { code = yield* fn(); } catch (e) { code = yield* this.caught(e); }
    try { const t = this.traps.get(0); if (t) { this.traps.delete(0); this.status = code; yield* this.source(t); } } catch (e) { code = yield* this.caught(e); }
    this.p.code = code ?? this.status;
  }
  *caught(e) {
    if (e instanceof Exit || e instanceof Return) return e.code;
    if (e instanceof Jump) return this.status;
    if (e instanceof Abort) { if (!e.said) yield* this.complain(e.text); return e.code; }
    if (e instanceof SysError) { if (e.code !== "EPIPE") yield* this.complain(e.message); return 1; }
    throw e;
  }
  /** Waits for a child → its exit status; says so when a signal ended it. */
  *await(c, { quiet = false } = {}) {
    yield { until: () => c.state === "zombie" || c.state === "dead" || (c.state === "stop" && !c.told), why: "wait", pid: c.pid, deaf: true };
    if (c.state === "stop") { c.told = true; const j = this.addJob([c], c.text ?? c.args.join(" "), "Stopped"); if (this.interactive) yield* this.say(`\n${this.jobLine(j)}`); return 148; }
    if (c.state === "zombie") this.k.reap(c);
    yield* this.ended(c, quiet);
    const sig = c.status & 127;
    if (sig === 2 && this.interactive) yield* this.say("");
    return statusOf(c.status);
  }
  /** Says that a signal ended a process. */
  *ended(c, quiet = false) {
    const sig = c.status & 127, core = [3, 4, 6, 7, 8, 11].includes(sig) ? " (core dumped)" : "";
    if (!sig || quiet || sig === 13 || sig === 2) return;
    if (this.interactive) yield* this.say((SAY[sig] ?? `Signal ${sig}`) + core); else if (sig !== 15) yield* this.say(`${this.where()}${String(c.pid).padStart(5)} ${(SAY[sig] ?? `Signal ${sig}`).padEnd(24)}${c.text ?? c.args.join(" ")}`);
  }
  addJob(procs, text, state = "Running") { const j = { id: Math.max(0, ...this.jobs.map((x) => x.id)) + 1, procs, text, state }; this.jobs.push(j); return j; }
  jobState(j) { const { procs } = j, end = procs.at(-1); if (procs.some((c) => c.state === "stop")) return "Stopped"; if (procs.some((c) => c.state !== "zombie" && c.state !== "dead")) return "Running"; const s = end.status; return s & 127 ? SAY[s & 127] ?? `Signal ${s & 127}` : s >> 8 ? `Exit ${s >> 8}` : "Done"; }
  jobLine(j, { l = false } = {}) { const s = this.jobState(j), at = this.jobs.indexOf(j), n = this.jobs.length, sign = at === n - 1 ? "+" : at === n - 2 ? "-" : " "; return `[${j.id}]${sign} ${l ? `${String(j.procs[0].pid).padStart(5)} ` : " "}${s.padEnd(l ? 24 : 24)}${j.text}${s === "Running" ? " &" : ""}`; }
  sweep() { for (const j of this.jobs) for (const c of j.procs) if (c.state === "zombie") this.k.reap(c); }
  findJob(a) { if (/^%?[+%]?$/.test(a ?? "")) return this.jobs.at(-1); if (a === "%-") return this.jobs.at(-2); if (/^%\d+$/.test(a)) return this.jobs.find((j) => j.id === Number(a.slice(1))); if (a[0] === "%") return this.jobs.find((j) => j.text.startsWith(a.slice(1))); return this.jobs.find((j) => j.procs.some((c) => c.pid === Number(a))); }
  *trapsDue() {
    while (this.p.pending.length) { const s = this.p.pending.shift(), t = this.traps.get(s); if (t) { const keep = this.status; yield* this.source(t); this.status = keep; } }
  }

  // -------------------------------------------------------------- running
  /** Runs text: a script, eval or a trap. */
  *source(text) {
    const src = text.replace(/^#![^\n]*/, "");
    let tree;
    try { tree = parse(src); } catch (e) {
      if (!(e instanceof ShellSyntax)) throw e;
      const before = e.before?.filter((x) => x.line < e.line); // the line with the mistake does not run at all
      if (before?.length) yield* this.exec({ k: "list", items: before });
      this.line = e.line; yield* this.complain(e.message);
      if (/unexpected token/.test(e.message)) yield* this.complain(`\`${src.split("\n")[e.line - 1] ?? ""}'`);
      this.status = /bad substitution/.test(e.message) ? 1 : 2; if (!this.interactive && !this.depth) throw new Exit(this.status);
      return this.status;
    }
    if (this.depth || this.sub || this.sourcing) return yield* this.exec(tree);
    for (let i = 0; i < tree.items.length;) { // a mistake in an expansion gives up its line, not the script
      const { line } = tree.items[i]; let n = i + 1; while (n < tree.items.length && tree.items[n].line === line) n++;
      try { yield* this.exec({ k: "list", items: tree.items.slice(i, n) }); } catch (e) { if (!(e instanceof Discard) || e.fatal) throw e; this.status = 1; }
      i = n;
    }
    return this.status;
  }
  /** One line (or a few) typed at the prompt. */
  *enter(text) {
    try { yield* this.source(text); } catch (e) { if (e instanceof Exit) throw e; this.status = yield* this.caught(e); }
    return this.status;
  }
  *exec(n) {
    try { return yield* this.go(n); } catch (e) { if (e instanceof Discard && !e.said) { yield* this.complain(e.text); e.said = true; } throw e; }
  }
  *go(n) {
    if (this.p.pending.length) yield* this.trapsDue();
    if (n.line) this.line = n.line;
    switch (n.k) {
      case "list": for (const it of n.items) { this.line = it.line ?? this.line; if (it.bg) yield* this.background(it); else { yield* this.exec(it.cmd); if (this.status && this.opts.has("e") && !this.calm && !["and", "or"].includes(it.cmd.k) && !it.cmd.not) throw new Exit(this.status); } yield null; } if (!n.items.length) this.status = 0; return this.status;
      case "and": case "or": { this.calm++; let s; try { s = yield* this.exec(n.a); } finally { this.calm--; } return (s === 0) === (n.k === "and") ? yield* this.exec(n.b) : s; }
      case "pipe": return yield* this.pipeline(n);
      case "simple": return yield* this.simple(n);
      case "func": this.funcs.set(n.name, n); return (this.status = 0);
    }
    const undo = yield* this.guarded(n.redirs);
    if (!undo) return this.status;
    try { return (this.status = yield* this.block(n)); } finally { this.restore(undo); }
  }
  *guarded(redirs) { if (!redirs) return []; try { return yield* this.redirect(redirs); } catch (e) { if (!(e instanceof Abort) || e instanceof Discard) throw e; yield* this.complain(e.text); this.status = 1; return null; } }
  *test(list) { this.calm++; try { return (yield* this.exec(list)) === 0; } finally { this.calm--; } }
  /** One turn of a loop: false when a break ends it. */
  *turn(body) { this.loops = (this.loops ?? 0) + 1; try { yield* this.exec(body); } catch (e) { if (!(e instanceof Jump)) throw e; if (e.n > 1 && this.loops > 1) { e.n--; throw e; } return e.kind !== "break"; } finally { this.loops--; } return true; }
  *block(n) {
    switch (n.k) {
      case "group": return yield* this.exec(n.body);
      case "sub": return yield* this.await(this.fork("bash", function* () { return yield* this.exec(n.body); }));
      case "if": for (const [c, b] of n.arms) if (yield* this.test(c)) return yield* this.exec(b); return n.other ? yield* this.exec(n.other) : 0;
      case "while": { let s = 0; while ((yield* this.test(n.c)) !== n.until) { if (!(yield* this.turn(n.body))) return 0; s = this.status; yield null; } return s; }
      case "for": case "select": { this.status = 0; for (const v of n.words ? yield* this.words(n.words) : [...this.args]) { if (this.opts.has("x")) yield* this.say(`+ for ${n.name} in ${n.words ? n.words.map((w) => w.raw).join(" ") : '"$@"'}`); this.set(n.name, v); if (!(yield* this.turn(n.body))) return 0; yield null; } return this.status; }
      case "cfor": {
        const go = function* (w) { return w ? this.calc(yield* this.text(w)) : 1n; }.bind(this);
        this.status = 0;
        for (yield* go(n.parts[0]); (yield* go(n.parts[1])) !== 0n; yield* go(n.parts[2])) { if (!(yield* this.turn(n.body))) return 0; yield null; }
        return this.status;
      }
      case "case": {         const v = yield* this.text(this.tilde(n.word)); let s = 0, on = false;
        for (const a of n.arms) {
          for (const p of on ? [] : a.pats) if (glob(yield* this.pattern(this.tilde(p))).test(v)) { on = true; break; }
          if (!on) continue;
          s = a.body.items.length ? yield* this.exec(a.body) : 0;
          if (a.next === ";&") continue; // straight on into the next one
          if (a.next !== ";;&") return s;
          on = false;
        }
        return s;
      }
      case "arith": try { return this.calc(yield* this.text(n.word)) !== 0n ? 0 : 1; } catch (e) { if (!(e instanceof Discard) || e.fatal) throw e; yield* this.complain(`((: ${e.text}`); return 1; }
      case "cond": return (yield* this.cond(n.e)) ? 0 : 1;
      default: throw new Error(n.k);
    }
  }
  *cond(e) {
    if (e.k === "and") return (yield* this.cond(e.a)) && (yield* this.cond(e.b));
    if (e.k === "or") return (yield* this.cond(e.a)) || (yield* this.cond(e.b));
    if (e.k === "not") return !(yield* this.cond(e.a));
    const a = yield* this.text(this.tilde(e.a));
    if (e.k === "un") return condition(this.k, this.p, e.op, a, null, this);
    if (e.op === "=~") {
      let m; try { m = new RegExp(posix(yield* this.pattern(e.b, true), true), "su").exec(a); } catch { this.status = 2; return false; }
      this.home("BASH_REMATCH").set("BASH_REMATCH", { arr: new Map((m ?? []).map((x, i) => [i, x ?? ""])) }); return Boolean(m);
    }
    if (["=", "==", "!="].includes(e.op)) return glob(yield* this.pattern(this.tilde(e.b))).test(a) === (e.op !== "!=");
    const b = yield* this.text(this.tilde(e.b));
    if (/^-(eq|ne|lt|le|gt|ge)$/.test(e.op)) { const x = this.calc(a), y = this.calc(b); return { "-eq": x === y, "-ne": x !== y, "-lt": x < y, "-le": x <= y, "-gt": x > y, "-ge": x >= y }[e.op]; }
    return condition(this.k, this.p, e.op, a, b, this);
  }
  *pipeline(n) {
    if (n.time) {
      const from = this.k.now, s = yield* this.pipeline({ ...n, time: false }), ms = Math.round(this.k.now - from), show = (t) => `${Math.floor(t / 60000)}m${Math.floor(t / 1000) % 60}.${String(t % 1000).padStart(3, "0")}s`;
      yield* this.say(`\nreal\t${show(ms)}\nuser\t${show(Math.min(ms, 1))}\nsys\t${show(0)}`); return s;
    }
    if (n.list.length === 1) { this.calm++; try { yield* this.exec(n.list[0]); } finally { this.calm--; } return (this.status = n.not ? Number(!this.status) : this.status); }
    const procs = this.chain(n.list), all = [];
    for (const [i, c] of procs.entries()) all.push(yield* this.await(c, { quiet: i < procs.length - 1 }));
    this.status = this.opts.has("pipefail") ? all.findLast((s) => s) ?? 0 : all.at(-1);
    this.home("PIPESTATUS").set("PIPESTATUS", { arr: new Map(all.map((s, i) => [i, String(s)])) });
    if (n.not) this.status = Number(!this.status);
    return this.status;
  }
  /** Starts the commands of a pipeline, each connected to the next. */
  chain(list, more = {}) {
    const { k } = this, procs = []; let from = null;
    list.forEach((cmd, i) => {
      const next = i < list.length - 1 ? k.pipe() : null, own = more.pgid === "own", c = this.fork("bash", function* (sh) { return yield* sh.last_(cmd); }, { ...more, ...(own && procs[0] ? { pgid: procs[0].pid } : {}) });
      if (own && !procs[0]) c.pgid = c.pid;
      if (from) k.install(c, from, 0);
      if (next) k.install(c, next[1], 1);
      from = next?.[0] ?? null; procs.push(c);
    });
    return procs;
  }
  /** The only command of a child: an external program takes the place of the shell instead of being its child. */
  *last_(cmd) { if (cmd.k === "simple") cmd = { ...cmd, tail: true }; return yield* this.exec(cmd); }
  *background(it) {
    const { cmd } = it, own = this.interactive ? { pgid: "own" } : {}, text = it.text;
    let procs;
    if (cmd.k === "pipe" && cmd.list.length > 1) procs = this.chain(cmd.list, { ...own, text }); else { const c = this.fork("bash", function* (sh) { return yield* sh.last_(cmd); }, { text }); if (this.interactive) c.pgid = c.pid; else { c.handlers.set(2, "ignore"); this.k.install(c, this.k.openFile(c, "/dev/null", { read: true }), 0); } procs = [c]; }
    this.sweep();
    const j = this.addJob(procs, text); this.last = String(procs.at(-1).pid); this.status = 0;
    if (this.interactive) yield* this.say(`[${j.id}] ${this.last}`);
  }
  *assign(a, into = null) {
    const { name } = a, cell = this.cell(name);
    if (cell?.ro) this.stop(`${name}: readonly variable`, "line");
    if (a.array) {
      const arr = a.append && cell?.arr ? cell.arr : new Map(a.append && cell?.v != null ? [[0, cell.v]] : []), x = { ...cell, arr, v: undefined };
      let i = arr.size && !cell?.assoc ? Math.max(...arr.keys()) + 1 : 0; const fill = [];
      for (const e of a.array) { if (e.index) { const key = yield* this.text(e.index); i = cell?.assoc ? key : Number(this.calc(key)); fill.push([i, yield* this.text(e.word)]); if (!cell?.assoc) i++; } else for (const w of yield* this.words([e.word])) fill.push([i++, w]); }
      for (const [key, v] of fill) arr.set(key, v);
      (into ?? this.home(name)).set(name, x); return;
    }
    const v = yield* this.text(this.tilde(a.word, true));
    if (into && !into.has(name)) into.set(name, { v: undefined });
    const index = a.index ? this.key(name, yield* this.text(a.index)) : null;
    this.set(name, v, index, a.append);
  }
  *simple(n) {
    this.substed = false;
    let argv;
    try {
      const plain = n.words.filter((w) => !w.assign); argv = yield* this.words(plain);
      if (this.interactive && plain.length && this.aliases.has(plain[0].raw) && !n.aliased) {
        const t = parse(this.aliases.get(plain[0].raw)).items[0]?.cmd;
        if (t?.k === "simple") return yield* this.simple({ ...n, aliased: true, words: [...t.words, ...n.words.slice(1)], redirs: [...(t.redirs ?? []), ...(n.redirs ?? [])] });
      }
      if (!argv.length) {
        const undo = yield* this.redirect(n.redirs); this.restore(undo);
        for (const a of n.assigns) { yield* this.assign(a); if (this.opts.has("x")) yield* this.say(`+ ${a.name}=${this.get(a.name)}`); }
        return (this.status = this.substed ? this.status : 0);
      }
      if (this.opts.has("x")) yield* this.say(`+ ${argv.map((s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`)).join(" ")}`);
      const [cmd] = argv, fn = this.funcs.get(cmd), built = BUILTINS[cmd];
      if (fn || built) {
        const undo = yield* this.redirect(n.redirs), saved = [];
        try {
          for (const a of n.assigns) { saved.push([a.name, this.cell(a.name) && { ...this.cell(a.name) }]); yield* this.assign(a); this.cell(a.name).exp = true; }
          if (fn) return (this.status = yield* this.call(fn, argv));
          const io = new IO(this.k, this.p, argv, this);
          try { return (this.status = (yield* built(this, io, n)) ?? 0); } finally { if (io.buf) yield* io.flush(); }
        } finally { for (const [name, c] of saved) if (c) this.home(name).set(name, c); else this.home(name).delete(name); if (cmd !== "exec" || argv.length > 1) this.restore(undo); }
      }
      const extra = {}; for (const a of n.assigns) extra[a.name] = yield* this.text(this.tilde(a.word, true));
      const go = function* (sh) {
        try { for (const [, old] of yield* sh.redirect(n.redirs)) if (old) old.refs--; } catch (e) { if (!(e instanceof Abort) || e instanceof Discard) throw e; yield* sh.complain(e.text); return 1; }
        return yield* sh.become(argv, sh.env(extra));
      };
      if (n.tail) return (this.status = yield* go(this));
      const c = this.k.spawn(this.p, argv[0]), sh = new Shell(this.k, c, { from: this }); c.args = argv; c.text = n.words.map((w) => w.raw).join(" "); if (this.interactive) { c.pgid = c.pid; this.k.tty.fg = c.pid; }
      c.body = gen(sh.main(() => go(sh)));
      const s = yield* this.await(c); if (this.interactive) this.k.tty.fg = this.p.pgid;
      return (this.status = s);
    } catch (e) {
      if (!(e instanceof Abort) || e instanceof Discard) throw e;
      yield* this.complain(e.text); return (this.status = e.code);
    }
  }
  /** Finds a program by its name: the path, or null. */
  which(name) {
    const { fs } = this.k;
    if (name.includes("/")) return name;
    for (const d of (this.get("PATH") ?? "").split(":")) { let n = null; const path = `${d || "."}/${name}`; try { n = fs.find(path, this.p.cwd); } catch { /* no way there */ } if (n && n.type === "file" && fs.may(n, 1)) return path; }
    return null;
  }
  *become(argv, env) {
    const path = this.which(argv[0]);
    if (!path) { yield* this.complain(`${argv[0]}: command not found`); return 127; }
    try { exec(this.k, this.p, path, argv, env); } catch (e) {
      if (!(e instanceof SysError)) throw e;
      const dir = e.code === "EACCES" && this.k.fs.find(path, this.p.cwd)?.type === "dir";
      yield* this.complain(`${argv[0]}: ${dir ? "Is a directory" : e.code === "ENOEXEC" ? "cannot execute binary file: Exec format error" : ERRNO[e.code][1]}`); return e.code === "ENOENT" ? 127 : 126;
    }
    yield { until: () => true, why: "exec" }; // the new body goes on from here
    return 0;
  }
  *call(fn, argv) {
    if (this.depth > 400) this.stop(`${fn.name}: maximum function nesting level exceeded (400)`);
    const args = this.args, name = this.fn; this.args = argv.slice(1); this.fn = fn.name; this.locals.push(new Map()); this.depth++;
    try { return yield* this.exec(fn.body); } catch (e) { if (e instanceof Return) return e.code; throw e; } finally { this.args = args; this.fn = name; this.locals.pop(); this.depth--; }
  }
}
export { testArgs, SIGNALS, SIGNAME };
