// Processes, descriptors, pipes, signals and time. A process has a body with run(n) → null (goes on), { until, why } (blocked
// until that function says true) or "end". The shell and its commands are generators; C programs are machines (../c/vm.js).
import { FileSystem, SysError, absolute, fail } from "./fs.js";

export const SIGNALS = { HUP: 1, INT: 2, QUIT: 3, ILL: 4, TRAP: 5, ABRT: 6, BUS: 7, FPE: 8, KILL: 9, USR1: 10, SEGV: 11, USR2: 12, PIPE: 13, ALRM: 14, TERM: 15, CHLD: 17, CONT: 18, STOP: 19, TSTP: 20, TTIN: 21, TTOU: 22 };
export const SIGNAME = Object.fromEntries(Object.entries(SIGNALS).map(([n, v]) => [v, n]));
const IGNORED = new Set([17, 18]), STOPS = new Set([19, 20, 21, 22]);
export const PIPE_SIZE = 65536;

/** What an open() made: shared by the descriptors that dup() and fork() copy from it. */
class Open {
  constructor(o) { Object.assign(this, { refs: 0, pos: 0, read: true, write: true }, o); }
}
/** A generator as the body of a process. */
export const gen = (g) => ({ run(n) { for (; n > 0; n--) { const { done, value } = g.next(); if (done) return "end"; if (value) return value; } return null; }, stop() { try { g.return(); } catch { /* it is over */ } } });

export class Kernel {
  /**
   * @param {{ input?: string|null, seed?: number, onout?: (s: string, fd: number, pid: number) => void }} opts
   *   input: what is typed at the keyboard; null leaves the keyboard open (a person types)
   */
  constructor({ fs = new FileSystem(), input = "", seed = 0, onout = null, start = Date.UTC(2025, 9, 6, 9, 0) } = {}) {
    Object.assign(this, { fs, seed, onout, start, now: 0, procs: new Map(), nextPid: 4200, out: [], events: [], steps: 0, tty: { buf: input ?? "", eof: input !== null, fg: 0 }, programs: {} });
    this.rand = (n) => { this.seed = (this.seed * 48271 + 11) % 2147483647; return this.seed % n; };
    fs.clock = () => this.start + Math.floor(this.now);
    this.init = { pid: 1, ppid: 0, pgid: 1, name: "init", state: "sleep", fds: new Map(), kids: true }; this.procs.set(1, this.init);
  }
  log(kind, p, more = {}) { this.events.push({ kind, pid: p.pid, at: this.now, n: this.out.length, step: this.steps, ...more }); }

  // -------------------------------------------------------------- processes
  spawn(parent, name, more = {}) {
    const p = { pid: ++this.nextPid, ppid: parent?.pid ?? 1, name, args: [name], state: "run", fds: new Map(), cwd: parent?.cwd ?? "/", umask: parent?.umask ?? 0o022, env: parent?.env ?? {}, handlers: new Map(parent?.handlers ?? []), pending: [], status: 0, born: this.now, alarm: null, used: 0, ...(parent?.mask ? { mask: new Set(parent.mask) } : {}), ...more };
    p.pgid = more.pgid ?? parent?.pgid ?? p.pid;
    for (const [n, o] of parent?.fds ?? []) { p.fds.set(n, o); o.refs++; }
    this.procs.set(p.pid, p);
    this.log("fork", p, { ppid: p.ppid, name });
    return p;
  }
  exit(p, status) { // status as wait() gives it: code << 8, or the number of the signal
    if (p.state === "zombie" || p.state === "dead") return;
    p.body?.stop?.();
    for (const n of [...p.fds.keys()]) this.close(p, n);
    p.state = "zombie"; p.status = status; p.wait = null; p.ended = this.now;
    this.log("exit", p, { status });
    for (const c of this.procs.values()) if (c.ppid === p.pid && c.pid !== 1) { c.ppid = 1; if (c.state === "zombie") this.reap(c); else this.log("orphan", c); }
    const up = this.procs.get(p.ppid);
    if (!up || up === this.init) this.reap(p); else { this.kill(up, 17, p.pid); up.woke = true; }
  }
  reap(p) { p.state = "dead"; this.procs.delete(p.pid); this.log("reap", p); }
  children(p) { return [...this.procs.values()].filter((c) => c.ppid === p.pid && c !== this.init); }
  /** One finished child that fits, or undefined; throws ECHILD when there is none to wait for. */
  waitFor(p, which = -1, { stopped = false } = {}) {
    const kids = this.children(p).filter((c) => which === -1 || (which > 0 ? c.pid === which : c.pgid === (which === 0 ? p.pgid : -which)));
    if (!kids.length) fail("ECHILD");
    const z = kids.filter((c) => c.state === "zombie").sort((a, b) => a.ended - b.ended)[0];
    if (z) { this.reap(z); return z; }
    return stopped ? kids.find((c) => c.state === "stop" && !c.told && (c.told = true)) : undefined;
  }

  // -------------------------------------------------------------- signals
  kill(p, sig, from = 0) {
    if (!sig || p.state === "zombie" || p.state === "dead" || p === this.init) return;
    const h = p.handlers.get(sig) ?? "default";
    if (sig !== 17 || typeof h === "object") this.log("signal", p, { sig, from });
    if (sig === 9) { this.exit(p, 9); return; }
    if (sig === 19) { p.was = p.state === "stop" ? p.was : p.state; p.state = "stop"; p.told = false; return; }
    if (sig === 18 && p.state === "stop") { p.state = p.was; this.log("cont", p); }
    if (h === "ignore") return;
    if (p.mask?.has(sig)) { (p.held ??= new Set()).add(sig); return; } // blocked: it waits
    if (h === "default") {
      if (IGNORED.has(sig)) return;
      if (STOPS.has(sig)) { if (p.state !== "stop") p.was = p.state; p.state = "stop"; p.told = false; return; }
      this.exit(p, sig); return;
    }
    if (!p.pending.includes(sig)) p.pending.push(sig); // signals of one kind do not queue up
  }
  /** What was blocked and is not any more arrives now. */
  unmask(p, sigs) { for (const s of sigs) { p.mask?.delete(s); if (p.held?.delete(s)) this.kill(p, s, 0); } }
  /** kill(2): one process, a group (0 or −n) or everybody (−1). */
  send(p, pid, sig) {
    const all = [...this.procs.values()].filter((q) => q !== this.init && q.state !== "dead" && (pid > 0 ? q.pid === pid : pid === 0 ? q.pgid === p.pgid : pid === -1 ? q !== p : q.pgid === -pid));
    if (!all.length) fail("ESRCH");
    if (sig < 0 || sig > 64) fail("EINVAL");
    for (const q of all.sort((a, b) => (a === p) - (b === p))) this.kill(q, sig, p.pid);
  }

  // -------------------------------------------------------------- descriptors
  slot(p, from = 0) { let n = from; while (p.fds.has(n)) n++; if (n > 1023) fail("EMFILE"); return n; }
  install(p, open, at = this.slot(p)) { if (p.fds.has(at)) this.close(p, at); p.fds.set(at, open); if (open.held) open.held--; else open.refs++; return at; }
  fd(p, n) { return p.fds.get(n) ?? fail("EBADF"); }
  terminal(p) { const o = new Open({ kind: "tty" }); for (const n of [0, 1, 2]) this.install(p, o, n); }
  /** flags: r, w, a, + as in fopen; or { read, write, create, trunc, append, excl } */
  openFile(p, path, flags, mode = 0o666) {
    const abs = absolute(path, p.cwd);
    if (abs === "/dev/null" || abs === "/dev/zero") return new Open({ kind: "null", zero: abs.endsWith("zero") });
    if (abs === "/dev/tty") return new Open({ kind: "tty" });
    let node = this.fs.find(path, p.cwd);
    if (node && flags.excl && flags.create) fail("EEXIST");
    if (!node) { if (!flags.create) fail("ENOENT"); node = this.fs.create(path, p.cwd, mode & ~this.fs.umask); }
    else if (node.type === "dir" && flags.write) fail("EISDIR");
    else if (node.type === "fifo") fail("EINVAL");
    else if ((flags.read && !this.fs.may(node, 4)) || (flags.write && !this.fs.may(node, 2))) fail("EACCES");
    if (flags.trunc) { node.data = ""; node.mtime = this.fs.clock(); delete node.exe; }
    return new Open({ kind: "file", node, path: abs, read: Boolean(flags.read), write: Boolean(flags.write), append: Boolean(flags.append) });
  }
  /** open(2) as a process sees it: a named pipe waits until its other end is open too. */
  *open(p, path, flags, mode) {
    const node = this.fs.find(path, p.cwd); if (node?.type !== "fifo") return this.openFile(p, path, flags, mode);
    if ((flags.read && !this.fs.may(node, 4)) || (flags.write && !this.fs.may(node, 2))) fail("EACCES");
    const f = node.fifo ??= (([r, w]) => ({ r, w, nr: 0, nw: 0 }))(this.pipe()), [me, other] = flags.write ? ["w", "r"] : ["r", "w"], seen = f[`n${other}`]; f[`n${me}`]++; f[me].refs++; f[me].held = (f[me].held ?? 0) + 1;
    if (!f[other].refs) yield { until: () => f[other].refs > 0 || f[`n${other}`] > seen, why: "open", path };
    return f[me];
  }
  pipe() { const pipe = { buf: "", id: this.pipes = (this.pipes ?? 0) + 1, total: 0 }, r = new Open({ kind: "pipe", pipe, write: false }), w = new Open({ kind: "pipe", pipe, read: false }); pipe.r = r; pipe.w = w; return [r, w]; }
  close(p, n) { const o = this.fd(p, n); p.fds.delete(n); o.refs--; }
  dup2(p, from, to) { const o = this.fd(p, from); if (from !== to) this.install(p, o, to); return to; }
  /** Bytes, "" at the end of the input, or null when the process has to wait. */
  tryRead(p, n, count) {
    const o = this.fd(p, n);
    if (!o.read) fail("EBADF");
    if (o.kind === "null") return o.zero ? "\0".repeat(count) : "";
    if (o.kind === "tty") {
      const { tty } = this, nl = tty.buf.indexOf("\n");
      if (!tty.buf) { if (!tty.eof && !tty.end) return null; tty.end = false; return ""; }
      if (nl < 0 && !tty.eof && !tty.end) return null;
      const s = tty.buf.slice(0, Math.min(count, nl < 0 ? tty.buf.length : nl + 1));
      tty.buf = tty.buf.slice(s.length); return s;
    }
    if (o.kind === "pipe") {
      const { pipe } = o;
      if (!pipe.buf) return pipe.w.refs ? null : "";
      const s = pipe.buf.slice(0, count); pipe.buf = pipe.buf.slice(s.length); this.log("read", p, { pipe: pipe.id, s }); return s;
    }
    if (o.node.type === "dir") fail("EISDIR");
    const s = o.node.data.slice(o.pos, o.pos + count); o.pos += s.length; return s;
  }
  /** How many bytes went out, or null when a full pipe makes the process wait. */
  tryWrite(p, n, s) {
    const o = this.fd(p, n);
    if (!o.write) fail("EBADF");
    if (o.kind === "null") return s.length;
    if (o.kind === "tty") { const last = this.out.at(-1); if (last && last.pid === p.pid && last.fd === n && last.at === this.now && !this.onout) last.s += s; else this.out.push({ s, fd: n, pid: p.pid, at: this.now }); this.onout?.(s, n, p.pid); return s.length; }
    if (o.kind === "pipe") {
      const { pipe } = o;
      if (!pipe.r.refs) { this.kill(p, 13); if (p.state === "zombie") return null; fail("EPIPE"); }
      const room = PIPE_SIZE - pipe.buf.length;
      if (room < Math.min(s.length, 4096)) return null;
      const part = s.slice(0, room); pipe.buf += part; pipe.total += part.length; this.log("write", p, { pipe: pipe.id, s: part }); return part.length;
    }
    const { node } = o;
    if (o.append) o.pos = node.data.length;
    if (o.pos > node.data.length) node.data += "\0".repeat(o.pos - node.data.length);
    node.data = node.data.slice(0, o.pos) + s + node.data.slice(o.pos + s.length); o.pos += s.length; node.mtime = this.fs.clock();
    return s.length;
  }
  canRead(p, n) { const o = p.fds.get(n); if (!o) return true; if (o.kind === "tty") return this.tty.eof || this.tty.end || this.tty.buf.includes("\n"); return o.kind !== "pipe" || Boolean(o.pipe.buf) || !o.pipe.w.refs; }
  canWrite(p, n) { const o = p.fds.get(n); return !o || o.kind !== "pipe" || !o.pipe.r.refs || o.pipe.buf.length <= PIPE_SIZE - 4096; }
  // the same as generators, for commands written in JavaScript
  *read(p, n, count = PIPE_SIZE) { for (;;) { const s = this.tryRead(p, n, count); if (s !== null) return s; yield { until: () => this.canRead(p, n), why: "read", fd: n }; } }
  *write(p, n, s) { while (s) { const k = this.tryWrite(p, n, s); if (k === null) yield { until: () => this.canWrite(p, n), why: "write", fd: n }; else s = s.slice(k); } }
  *sleep(ms) { const t = this.now + ms; yield { until: () => this.now >= t, at: t, why: "sleep" }; }

  // -------------------------------------------------------------- running
  /** Lets processes run for about n steps. → "done", "limit", "input" (somebody waits for the keyboard), "stuck" */
  run(n = 1e6, { quantum = 400, sleepy = true } = {}) {
    let last = this.last ?? 0;
    for (const end = this.steps + n; this.steps < end;) {
      for (const p of this.procs.values()) if (p.alarm != null && this.now >= p.alarm) { p.alarm = null; this.kill(p, 14); }
      const all = [...this.procs.values()], ready = all.filter((p) => p.state === "run" && (!p.wait || p.pending.length || p.wait.until()));
      if (!ready.length) {
        const live = all.filter((p) => p !== this.init && p.state !== "zombie");
        if (!live.length) return (this.status = "done");
        const times = live.flatMap((p) => [p.wait?.at, p.alarm]).filter((t) => t != null && t > this.now);
        if (!times.length || !sleepy) return (this.status = live.some((p) => p.wait?.why === "read" && p.fds.get(p.wait.fd)?.kind === "tty") ? "input" : times.length ? "sleep" : "stuck");
        this.now = Math.min(...times); continue;
      }
      let p = ready.find((x) => x.pid > last) ?? ready[0];
      if (this.seed) p = ready[this.rand(ready.length)];
      const k = this.seed ? 1 + this.rand(quantum) : quantum;
      last = p.pid; p.wait = null; this.current = p; this.fs.umask = p.umask;
      let r;
      try { r = p.body.run(k); } catch (e) { if (!(e instanceof SysError)) throw e; r = "end"; p.code ??= 1; }
      this.steps += k; p.used += k; this.now += k / 1000;
      if (p.state !== "run") continue;
      if (r === "end") this.exit(p, (p.code ?? 0) << 8);
      else if (r) p.wait = r;
    }
    this.last = last;
    return (this.status = "limit");
  }
  type(s) { this.tty.buf += s; }
  /** Ctrl-D: the reader sees the end of the input, once. */
  end() { this.tty.end = true; }
  get stdout() { return this.out.filter((o) => o.fd !== 2).map((o) => o.s).join(""); }
  get text() { return this.out.map((o) => o.s).join(""); }
}
