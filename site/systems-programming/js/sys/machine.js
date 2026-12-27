// A machine ready to use: directories, commands, a user with a home, and a shell.
import { FileSystem, encode, decode } from "./fs.js";
import { Kernel, gen } from "./kernel.js";
import { UTILS } from "./commands.js";
import { Shell, Exit, exec } from "./shell.js";

export const HOME = "/home/student";
export const ENV = { HOME, LOGNAME: "student", USER: "student", SHELL: "/bin/bash", PATH: "/usr/local/bin:/usr/bin:/bin", TERM: "xterm-256color", LANG: "C.UTF-8", HOSTNAME: "machine" };
/** Commands added by other parts (gcc); name → generator over an IO. */
export const extra = {};
export function system(files = {}, { home = HOME } = {}) {
  const fs = new FileSystem(); fs.uid = 0; fs.clock = () => Date.UTC(2025, 9, 6, 8, 0);
  for (const d of ["bin", "dev", "etc", "home", "root", "tmp", "usr/bin", "usr/local/bin", "var/log"]) fs.mkdirs(`/${d}`);
  fs.get("/tmp").mode = 0o777; fs.get("/root").mode = 0o700;
  for (const n of [...Object.keys(UTILS), ...Object.keys(extra)]) for (const dir of ["/bin", "/usr/bin"]) { const x = fs.make("file", 0o755, 0); x.util = n; x.data = "\x7fELF\x02\x01\x01"; fs.put(fs.get(dir), n, x); }
  fs.write("/etc/shells", "# /etc/shells: valid login shells\n/bin/sh\n/bin/bash\n"); fs.write("/etc/hostname", "machine\n");
  fs.write("/etc/passwd", "root:x:0:0:root:/root:/bin/bash\nstudent:x:1000:1000::/home/student:/bin/bash\n");
  for (const n of ["null", "zero", "tty"]) fs.write(`/dev/${n}`, "", "/", 0o666);
  fs.uid = 1000; const h = (() => { fs.uid = 0; const x = fs.mkdirs(home); x.uid = 1000; fs.uid = 1000; return x; })(); h.mode = 0o755;
  for (const [n, s] of Object.entries(files)) { if (n.endsWith("/")) fs.mkdirs(n, home); else fs.write(n, encode(s), home, /^#!/.test(s) ? 0o755 : 0o644); }
  return fs;
}
UTILS.bash = UTILS.sh = function* (io) { // bash script args…, bash -c text
  const a = [...io.args], sh = new Shell(io.k, io.p, { name: "bash", env: io.p.env });
  while (/^[-+][a-z]+$/.test(a[0] ?? "") && a[0] !== "-c") for (const c of a.shift().slice(1)) sh.opts.add(c);
  let text;
  if (a[0] === "-c") { a.shift(); text = a.shift() ?? ""; if (a.length) sh.name = a.shift(); } else if (a.length) { try { text = io.k.fs.read(a[0], io.p.cwd); } catch (e) { yield* io.err(`bash: ${a[0]}: ${e.message}\n`); return e.code === "ENOENT" ? 127 : 126; } sh.name = a.shift(); } else text = yield* io.all();
  sh.args = a; yield* sh.main(() => sh.source(text)); return io.p.code;
};
/** Runs a script from beginning to end. → the kernel, with out, status and the shell's exit code */
export function runScript(text, { files = {}, args = [], input = "", name = "./script.sh", seed = 0, limit = 3e6, fs = null, cwd = HOME, plain = true } = {}) {
  const k = new Kernel({ fs: fs ?? system(files), input: encode(input), seed }), p = k.spawn(null, "bash", { cwd, env: { ...ENV, PWD: cwd } }); p.pgid = p.pid; k.tty.fg = p.pid;
  k.terminal(p); k.plain = plain; // ls writes one name per line, as into a file
  const sh = new Shell(k, p, { name, args: args.map(encode), env: p.env }); p.body = gen(sh.main(() => sh.source(encode(text)))); k.shell = sh; k.first = p;
  k.run(limit); k.code = p.status & 127 ? 128 + (p.status & 127) : p.status >> 8;
  return k;
}
/** An interactive shell: enter(line) runs a line; busy tells whether something still runs in the foreground. */
export class Terminal {
  constructor({ files = {}, fs = null, onout = null, seed = 0, cwd = HOME, echo = null } = {}) {
    this.k = new Kernel({ fs: fs ?? system(files), input: null, seed, onout }); this.echo = echo;
    const p = this.p = this.k.spawn(null, "bash", { cwd, env: { ...ENV, PWD: cwd } }); p.pgid = p.pid; this.k.tty.fg = p.pid; p.handlers.set(2, "ignore"); p.handlers.set(20, "ignore"); p.handlers.set(15, "ignore");
    this.k.terminal(p); this.sh = new Shell(this.k, p, { name: "bash", env: p.env, interactive: true }); this.queue = []; this.busy = false; this.left = false;
    const self = this, { sh } = this;
    p.body = gen((function* () {
      for (;;) {
        yield { until: () => self.queue.length > 0, why: "prompt", deaf: true };
        self.busy = true; const line = self.queue.shift();
        try { yield* sh.enter(encode(line)); } catch (e) { if (!(e instanceof Exit)) throw e; self.left = true; self.busy = false; p.code = e.code; return; }
        const done = sh.jobs.filter((j) => !["Running", "Stopped"].includes(sh.jobState(j)));
        for (const j of done) yield* sh.say(sh.jobLine(j)); sh.sweep(); sh.jobs = sh.jobs.filter((j) => !done.includes(j));
        self.busy = false;
      }
    })());
  }
  get over() { return this.left || this.p.state === "zombie" || this.p.state === "dead"; }
  get cwd() { return this.p.cwd; }
  get prompt() { return `student@machine:${this.p.cwd === HOME ? "~" : this.p.cwd.startsWith(`${HOME}/`) ? `~${this.p.cwd.slice(HOME.length)}` : this.p.cwd}$ `; }
  enter(line) { if (line.trim() && this.sh.history.at(-1) !== line) this.sh.history.push(line); this.queue.push(line); }
  /** Ctrl-C (2) and Ctrl-Z (20) go to the group in the foreground. */
  signal(sig) { for (const q of [...this.k.procs.values()]) if (q.pgid === this.k.tty.fg && q !== this.p) this.k.kill(q, sig); }
  run(n = 2e5, opts) { return this.k.run(n, opts); }
}
export { decode, encode, exec };
