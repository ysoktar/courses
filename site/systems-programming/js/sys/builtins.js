// Commands the shell carries out itself: they change its own state (cd, read, export …) or save a process (echo, test).
/* oxlint-disable require-yield -- all of them have one shape: a generator, even where nothing ever waits */
import { SysError, absolute, decode, newMode } from "./fs.js";
import { SIGNALS, SIGNAME, gen } from "./kernel.js";
import { UTILS, kill } from "./commands.js";
import { Abort, Exit, Jump, Return, exec, statusOf } from "./shell.js";

const quote = (s) => `"${s.replace(/[\\"$`]/g, "\\$&")}"`, valid = (n) => /^[A-Za-z_]\w*$/.test(n);
const numberArg = function* (sh, io, d) { const a = io.args[0]; if (a === undefined) return d; if (!/^\s*[-+]?\d+\s*$/.test(a)) { yield* io.fail(`${a}: numeric argument required`, 2); return null; } return Number(a); };
/** export, readonly, declare and local: words of the form name=value arrive as assignments. */
function* declare(sh, io, n) {
  const flags = new Set(), names = []; let off = false;
  for (const w of n.words.slice(1)) {
    if (w.assign) { names.push(w.assign); continue; }
    for (const s of yield* sh.words([w])) { if (/^[-+][a-zA-Z]+$/.test(s)) { for (const c of s.slice(1)) flags.add(c); off = s[0] === "+" || (s === "-n" && io.name === "export"); } else { const at = s.indexOf("="); names.push(at > 0 ? { name: s.slice(0, at), word: [{ t: "lit", v: s.slice(at + 1), q: true }] } : { name: s }); } }
  }
  const local = io.name === "local" || (["declare", "typeset"].includes(io.name) && sh.locals.length > 0 && !flags.has("g"));
  if (io.name === "local" && !sh.locals.length) return yield* io.fail("can only be used in a function");
  if (io.name === "export") flags.add("x"); if (io.name === "readonly") flags.add("r");
  if (!names.length) { const show = (name, c) => `declare -${`${c.assoc ? "A" : c.arr ? "a" : ""}${c.int ? "i" : ""}${c.ro ? "r" : ""}${c.exp ? "x" : ""}` || "-"} ${name}${c.arr ? `=(${sh.keys(c).map((k) => `[${k}]=${quote(c.arr.get(k))}`).join(" ")})` : c.v != null ? `=${quote(c.v)}` : ""}`; if (flags.has("f") || flags.has("F")) { for (const [f, x] of sh.funcs) yield* io.out(flags.has("F") ? `declare -f ${f}\n` : `${f} () \n${x.text}\n`); return 0; } for (const [name, c] of [...sh.vars].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if ((!flags.has("x") || c.exp) && (!flags.has("r") || c.ro) && (!flags.has("a") || c.arr)) yield* io.out(`${show(name, c)}\n`); return 0; }
  if (flags.has("p")) { for (const { name } of names) { const c = sh.cell(name); if (!c) { yield* io.fail(`${name}: not found`); continue; } yield* io.out(`declare -${`${c.assoc ? "A" : c.arr ? "a" : ""}${c.int ? "i" : ""}${c.ro ? "r" : ""}${c.exp ? "x" : ""}` || "-"} ${name}${c.arr ? `=(${sh.keys(c).map((k) => `[${k}]=${quote(c.arr.get(k))}`).join(" ")}${c.assoc && c.arr.size ? " " : ""})` : c.v != null ? `=${quote(c.v)}` : ""}\n`); } return io.code; }
  let code = 0;
  for (const a of names) {
    if (!valid(a.name)) { yield* io.fail(`\`${a.name}${a.word ? `=${yield* sh.text(a.word)}` : ""}': not a valid identifier`); code = 1; continue; }
    let into = null;
    if (local) { into = sh.locals.at(-1); if (!into.has(a.name)) into.set(a.name, { v: undefined }); }
    if (flags.has("A") || flags.has("a")) { const home = into ?? sh.home(a.name), c = home.get(a.name); if (!c?.arr) home.set(a.name, { ...c, v: undefined, arr: new Map(), assoc: flags.has("A") }); }
    if (flags.has("i") && !off) { const home = into ?? sh.home(a.name); if (!home.has(a.name)) home.set(a.name, { v: undefined }); home.get(a.name).int = true; }
    if (a.word || a.array) yield* sh.assign(a, into);
    const c = sh.cell(a.name) ?? (() => { const x = { v: undefined }; sh.home(a.name).set(a.name, x); return x; })();
    if (flags.has("x")) c.exp = !off; if (flags.has("r") && !off) c.ro = true; if (flags.has("i") && off) c.int = false;
  }
  return code || io.code;
}
function* cd(sh, io) {
  let [to] = io.args; if (io.args.length > 1) return yield* io.fail("too many arguments");
  if (to === undefined) { to = sh.get("HOME"); if (!to) return yield* io.fail("HOME not set"); }
  const back = to === "-"; if (back) { to = sh.get("OLDPWD"); if (!to) return yield* io.fail("OLDPWD not set"); }
  if (to === "") return 0;
  const { fs } = sh.k; let n;
  try { n = fs.get(to, sh.p.cwd); if (n.type !== "dir") throw new SysError("ENOTDIR"); if (!fs.may(n, 1)) throw new SysError("EACCES"); } catch (e) { if (!(e instanceof SysError)) throw e; return yield* io.fail(`${to}: ${e.message}`); }
  sh.set("OLDPWD", sh.p.cwd); sh.cell("OLDPWD").exp = true; sh.p.cwd = absolute(to, sh.p.cwd); sh.set("PWD", sh.p.cwd);
  if (back) yield* io.out(`${sh.p.cwd}\n`);
  return 0;
}
function* read(sh, io) {
  const a = [...io.args]; let raw = false, prompt = "", arr = null, count = null, delim = "\n", fd = 0, time = null;
  while (/^-./.test(a[0] ?? "")) { const o = a.shift(); if (o === "--") break; for (let i = 1; i < o.length; i++) { const c = o[i], val = () => { const v = o.slice(i + 1) || a.shift(); i = o.length; return v ?? ""; }; if (c === "r") raw = true; else if (c === "s") continue; else if (c === "p") prompt = val(); else if (c === "a") arr = val(); else if (c === "n" || c === "N") count = Number(val()); else if (c === "d") delim = val()[0] ?? "\0"; else if (c === "u") fd = Number(val()); else if (c === "t") time = Number(val()); else return yield* io.fail(`-${c}: invalid option`, 2); } }
  for (const n of a) if (!valid(n.replace(/\[.*\]$/, ""))) return yield* io.fail(`\`${n}': not a valid identifier`);
  if (prompt && sh.p.fds.get(fd)?.kind === "tty") yield* io.err(prompt);
  if (time != null && !sh.k.canRead(sh.p, fd)) { const until = sh.k.now + time * 1000; yield { until: () => sh.k.canRead(sh.p, fd) || sh.k.now >= until, at: until, why: "read", fd }; if (!sh.k.canRead(sh.p, fd)) return 142; }
  let s = "", end = false, quoted = [];
  if (delim === "\n" && count === null) { for (;;) { const l = yield* io.line(fd); if (!l.endsWith("\n")) { s += l; end = true; break; } s += l.slice(0, -1); const tail = /\\*$/.exec(s)[0].length; if (!raw && tail % 2) { s = s.slice(0, -1); continue; } break; } } else for (;;) { if (count !== null && s.length >= count) break; const c = yield* sh.k.read(sh.p, fd, 1); if (!c) { end = true; break; } if (c === delim && count === null || c === "\n" && count !== null && delim === "\n") break; s += c; }
  if (!raw) { let t = ""; const q = []; for (let i = 0; i < s.length; i++) { if (s[i] === "\\") { i++; if (i < s.length) { q.push(t.length); t += s[i]; } } else t += s[i]; } s = t; quoted = q; }
  const ifs = sh.get("IFS") ?? " \t\n", held = new Set(quoted), isS = (i) => ifs.includes(s[i]) && !held.has(i), isW = (i) => isS(i) && " \t\n".includes(s[i]), names = a.length ? a : arr ? [] : ["REPLY"];
  if (!a.length && !arr) { sh.set("REPLY", s); return end ? 1 : 0; }
  const parts = []; let i = 0, stop = s.length; while (i < stop && isW(i)) i++; while (stop > i && isW(stop - 1)) stop--;
  while (i < stop) { if (!arr && parts.length === names.length - 1) { let rest = s.slice(i, stop); const j = rest.split("").findIndex((_, k) => isS(i + k)); if (j >= 0 && !isW(i + j) && i + j === stop - 1) rest = rest.slice(0, -1); parts.push(rest); break; } let j = i; while (j < stop && !isS(j)) j++; parts.push(s.slice(i, j)); i = j; while (i < stop && isW(i)) i++; if (i < stop && isS(i) && !isW(i)) { i++; while (i < stop && isW(i)) i++; } }
  if (arr) sh.home(arr).set(arr, { arr: new Map(parts.map((x, k) => [k, x])) }); else names.forEach((n, k) => { const m = /^(\w+)\[(.*)\]$/.exec(n); if (m) sh.set(m[1], parts[k] ?? "", sh.key(m[1], m[2])); else sh.set(n, parts[k] ?? ""); });
  return end ? 1 : 0;
}
function* set(sh, io) {
  const a = [...io.args], NAMES = { errexit: "e", nounset: "u", xtrace: "x", noglob: "f", pipefail: "pipefail", allexport: "a" };
  if (!a.length) { for (const [n, c] of [...sh.vars].sort((x, y) => (x[0] < y[0] ? -1 : 1))) if (c.v != null) yield* io.out(`${n}=${/^[\w./:@%+=,-]*$/.test(c.v) ? c.v : `'${c.v}'`}\n`); return 0; }
  while (a.length) {
    const o = a[0]; if (o === "--") { a.shift(); sh.args = a; return 0; }
    if (!/^[-+]./.test(o)) { sh.args = a; return 0; }
    a.shift(); const on = o[0] === "-";
    for (const c of o.slice(1)) { if (c === "o") { const n = a.shift(); if (!NAMES[n]) return yield* io.fail(`${n}: invalid option name`, 2); if (on) sh.opts.add(NAMES[n]); else sh.opts.delete(NAMES[n]); } else if (on) sh.opts.add(c); else sh.opts.delete(c); }
  }
  return 0;
}
function* trap(sh, io) {
  const a = [...io.args]; if (a[0] === "--") a.shift();
  if (!a.length || a[0] === "-p") { for (const [s, t] of sh.traps) yield* io.out(`trap -- '${t.replaceAll("'", "'\\''")}' ${s ? `SIG${SIGNAME[s]}` : "EXIT"}\n`); return 0; }
  if (a[0] === "-l") return yield* kill(Object.assign(io, { args: ["-l"] }));
  const text = a.length === 1 ? "-" : a.shift();
  for (const n of a) {
    const s = /^\d+$/.test(n) ? Number(n) : n.toUpperCase() === "EXIT" ? 0 : SIGNALS[n.toUpperCase().replace(/^SIG/, "")];
    if (s === undefined || (s && !SIGNAME[s])) { yield* io.fail(`${n}: invalid signal specification`); continue; }
    if (text === "-") { sh.traps.delete(s); sh.p.handlers.delete(s); } else { sh.traps.set(s, text); if (s) sh.p.handlers.set(s, text === "" ? "ignore" : { trap: true }); }
  }
  return io.code;
}
function* wait(sh, io) {
  const done = (c) => c.state === "zombie" || c.state === "dead";
  const one = function* (list) { while (!list.every(done)) { yield { until: () => list.every(done), why: "wait", pid: list.find((c) => !done(c)).pid }; if (sh.p.pending.length) { const s = sh.p.pending[0]; yield* sh.trapsDue(); return 128 + s; } } for (const c of list) if (c.state === "zombie") sh.k.reap(c); if (!sh.interactive) yield* sh.ended(list.at(-1)); return statusOf(list.at(-1).status); };
  if (!io.args.length) { while (sh.jobs.length) { const j = sh.jobs[0], s = yield* one(j.procs); if (s > 128 && !j.procs.every(done)) return s; sh.jobs.shift(); } return 0; }
  let code = 0;
  if (io.args[0] === "-n") { if (!sh.jobs.length) return 127; yield { until: () => sh.jobs.some((j) => j.procs.every(done)), why: "wait" }; const j = sh.jobs.find((x) => x.procs.every(done)); code = yield* one(j.procs); sh.jobs = sh.jobs.filter((x) => x !== j); return code; }
  for (const a of io.args) { const j = sh.findJob(a); if (!j) { yield* io.fail(a[0] === "%" ? `${a}: no such job` : `pid ${a} is not a child of this shell`, 127); code = 127; continue; } code = yield* one(j.procs); sh.gone = [...(sh.gone ?? []), j]; if (j.procs.every(done)) sh.jobs = sh.jobs.filter((x) => x !== j); }
  return code;
}
const resume = (front) => function* (sh, io) {
  if (!sh.interactive) return yield* io.fail("no job control");
  const j = sh.findJob(io.args[0]); if (!j) return yield* io.fail(`${io.args[0] ?? "current"}: no such job`);
  yield* io.out(front ? `${j.text}\n` : `[${j.id}]+ ${j.text} &\n`); yield* io.flush();
  for (const c of j.procs) if (c.state !== "zombie" && c.state !== "dead") { c.told = false; sh.k.kill(c, 18); }
  if (!front) return 0;
  sh.jobs = sh.jobs.filter((x) => x !== j); sh.k.tty.fg = j.procs[0].pgid; let s = 0; for (const c of j.procs) { c.text = j.text; s = yield* sh.await(c); } sh.k.tty.fg = sh.p.pgid; return s;
};
const ESSENTIAL = ["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "in", "function", "[[", "]]", "{", "}", "!", "time", "select"];
export const BUILTINS = {
  *":"() { return 0; }, *true() { return 0; }, *false() { return 1; },
  echo: (sh, io) => UTILS.echo(io), printf: (sh, io) => UTILS.printf(io), test: (sh, io) => UTILS.test(io), "[": (sh, io) => UTILS.test(io), *pwd(sh, io) { yield* io.out(`${sh.p.cwd}\n`); return 0; }, kill: (sh, io) => kill(io),
  cd, read, set, trap, wait, export: declare, readonly: declare, declare, typeset: declare, local: declare, fg: resume(true), bg: resume(false),
  *exit(sh, io) { const n = yield* numberArg(sh, io, sh.status); throw new Exit(n ?? 2); },
  *logout(sh, io) { const n = yield* numberArg(sh, io, sh.status); throw new Exit(n ?? 2); },
  *return(sh, io) { const n = yield* numberArg(sh, io, sh.status); if (!sh.depth && !sh.sourcing) return yield* io.fail("can only `return' from a function or sourced script", 2); throw new Return(n ?? 2); },
  *break(sh, io) { if (!sh.loops) return yield* io.fail("only meaningful in a `for', `while', or `until' loop", 0); throw new Jump("break", (yield* numberArg(sh, io, 1)) ?? 1); },
  *continue(sh, io) { if (!sh.loops) return yield* io.fail("only meaningful in a `for', `while', or `until' loop", 0); throw new Jump("continue", (yield* numberArg(sh, io, 1)) ?? 1); },
  *shift(sh, io) { const n = yield* numberArg(sh, io, 1); if (n === null || n > sh.args.length || n < 0) return 1; sh.args = sh.args.slice(n); return 0; },
  *unset(sh, io) { let fn = false; for (const a of io.args) { if (a === "-f") { fn = true; continue; } if (a === "-v") continue; const m = /^(\w+)\[(.+)\]$/.exec(a); if (m) { sh.cell(m[1])?.arr?.delete(sh.key(m[1], m[2])); continue; } if (sh.cell(a)?.ro) { yield* io.fail(`${a}: cannot unset: readonly variable`); continue; } if (!fn && sh.cell(a)) sh.home(a).delete(a); else sh.funcs.delete(a); } return io.code; },
  *let(sh, io) { let v = 0n; try { for (const a of io.args) v = sh.calc(a); } catch (e) { if (!(e instanceof Abort) || e.fatal) throw e; return yield* io.fail(e.text); } return v !== 0n ? 0 : 1; },
  *eval(sh, io) { return yield* sh.source(io.args.join(" ")); },
  *source(sh, io) {
    const [name, ...args] = io.args; if (!name) return yield* io.fail("filename argument required\nsource: usage: source filename [arguments]", 2);
    let text; try { text = sh.k.fs.read(name.includes("/") ? name : sh.which(name) ?? name, sh.p.cwd); } catch (e) { if (!(e instanceof SysError)) throw e; yield* sh.complain(`${name}: ${e.message}`); return 1; }
    const old = sh.args, was = sh.name, inter = sh.interactive; if (args.length) sh.args = args; sh.sourcing = (sh.sourcing ?? 0) + 1; sh.interactive = false; if (inter) sh.name = name;
    try { return yield* sh.source(text); } catch (e) { if (e instanceof Return) return e.code; throw e; } finally { if (args.length) sh.args = old; sh.sourcing--; sh.interactive = inter; sh.name = was; }
  },
  *exec(sh, io) { if (!io.args.length) return 0; const path = sh.which(io.args[0]); if (!path) { yield* io.fail(`${io.args[0]}: not found`, 127); throw new Exit(127); } try { exec(sh.k, sh.p, path, io.args, sh.env()); } catch (e) { if (!(e instanceof SysError)) throw e; yield* io.fail(`${io.args[0]}: ${e.message}`); throw new Exit(126); } yield { until: () => true }; return 0; },
  *alias(sh, io) { if (!io.args.length) { for (const [n, v] of sh.aliases) yield* io.out(`alias ${n}='${v}'\n`); return 0; } for (const a of io.args) { const i = a.indexOf("="); if (i < 0) { if (sh.aliases.has(a)) yield* io.out(`alias ${a}='${sh.aliases.get(a)}'\n`); else yield* io.fail(`${a}: not found`); } else sh.aliases.set(a.slice(0, i), a.slice(i + 1)); } return io.code; },
  *unalias(sh, io) { if (io.args[0] === "-a") { sh.aliases.clear(); return 0; } for (const a of io.args) if (!sh.aliases.delete(a)) yield* io.fail(`${a}: not found`); return io.code; },
  *type(sh, io) { const short = io.args[0] === "-t"; for (const a of short ? io.args.slice(1) : io.args) { const p = sh.which(a), k = sh.aliases.has(a) ? ["alias", `is aliased to \`${sh.aliases.get(a)}'`] : ESSENTIAL.includes(a) ? ["keyword", "is a shell keyword"] : sh.funcs.has(a) ? ["function", `is a function\n${sh.funcs.get(a).text ?? ""}`] : BUILTINS[a] ? ["builtin", "is a shell builtin"] : p ? ["file", `is ${p}`] : null; if (k) yield* io.out(short ? `${k[0]}\n` : `${a} ${k[1]}\n`); else if (!short) yield* io.fail(`${a}: not found`); else io.code = 1; } return io.code; },
  *command(sh, io) { const a = io.args; if (a[0] === "-v" || a[0] === "-V") { let code = 1; for (const n of a.slice(1)) { const p = sh.funcs.has(n) || BUILTINS[n] || ESSENTIAL.includes(n) ? n : sh.which(n); if (p) { yield* io.out(`${p}\n`); code = 0; } } return code; } if (!a.length) return 0; const f = sh.funcs.get(a[0]); sh.funcs.delete(a[0]); try { return yield* sh.simple({ k: "simple", assigns: [], line: sh.line, words: a.map((v) => Object.assign([{ t: "lit", v, q: true }], { raw: "" })) }); } finally { if (f) sh.funcs.set(a[0], f); } },
  *which(sh, io) { let code = 0; for (const a of io.args) { const p = sh.which(a); if (p) yield* io.out(`${p}\n`); else code = 1; } return code; },
  *jobs(sh, io) { const o = io.args.join(""), keep = []; for (const j of [...sh.jobs]) { yield* io.out(o.includes("p") ? `${j.procs[0].pid}\n` : `${sh.jobLine(j, { l: o.includes("l") })}\n`); if (["Running", "Stopped"].includes(sh.jobState(j))) keep.push(j); } if (!o.includes("p")) { sh.sweep(); sh.jobs = keep; } return 0; },
  *disown(sh, io) { const j = sh.findJob(io.args[0]); if (!j) return yield* io.fail("current: no such job"); sh.jobs = sh.jobs.filter((x) => x !== j); return 0; },
  *history(sh, io) { if (io.args[0] === "-c") { sh.history.length = 0; return 0; } for (const [i, l] of sh.history.entries()) yield* io.out(`${String(i + 1).padStart(5)}  ${l}\n`); return 0; },
  *mapfile(sh, io) { const trim = io.args.includes("-t"), n = io.args.find((a) => a[0] !== "-") ?? "MAPFILE", s = yield* io.all(); sh.home(n).set(n, { arr: new Map((s.match(/[^\n]*\n|[^\n]+$/g) ?? []).map((l, i) => [i, trim ? l.replace(/\n$/, "") : l])) }); return 0; },
  *umask(sh, io) {
    const letters = io.args[0] === "-S", a = io.args[letters ? 1 : 0], { p } = sh; if (a == null) { yield* io.out(letters ? `${["u", "g", "o"].map((w, i) => `${w}=${[..."rwx"].filter((_, k) => !(p.umask & (0o400 >> (3 * i + k)))).join("")}`).join(",")}\n` : `${p.umask.toString(8).padStart(4, "0")}\n`); return 0; }
    const m = /^[0-9]/.test(a) ? newMode(0, a) : newMode(0o777 & ~p.umask, a); if (m == null) return yield* io.fail(/^[0-9]/.test(a) ? `${a}: octal number out of range` : `\`${a[0]}': invalid symbolic mode operator`);
    p.umask = /^[0-9]/.test(a) ? m & 0o777 : 0o777 & ~m; sh.k.fs.umask = p.umask; return 0;
  },
  *getopts(sh, io) {
    const [spec, name, ...rest] = io.args, args = rest.length ? rest : sh.args, quiet = spec[0] === ":"; let i = Number(sh.get("OPTIND") ?? 1); const a = args[i - 1]; sh.optAt ??= 1; if (sh.optFor !== i) { sh.optAt = 1; sh.optFor = i; }
    const end = () => { sh.set(name, "?"); sh.set("OPTIND", String(i)); return 1; }; if (!a || a[0] !== "-" || a === "-") return end(); if (a === "--") { i++; return end(); }
    const c = a[sh.optAt++], at = spec.indexOf(c); let move = sh.optAt >= a.length; sh.home("OPTARG").delete("OPTARG");
    if (at < 0 || c === ":") { sh.set(name, "?"); if (quiet) sh.set("OPTARG", c); else yield* sh.say(`${sh.name}: illegal option -- ${c}`); } else { sh.set(name, c); if (spec[at + 1] === ":") { let v = a.slice(sh.optAt); if (!v) { v = args[i]; i++; } if (v === undefined) { sh.set(name, quiet ? ":" : "?"); if (quiet) sh.set("OPTARG", c); else yield* sh.say(`${sh.name}: option requires an argument -- ${c}`); } else sh.set("OPTARG", v); move = true; } }
    if (move) { i++; sh.optAt = 1; } sh.optFor = i; sh.set("OPTIND", String(i)); return 0;
  },
};
BUILTINS["."] = BUILTINS.source; BUILTINS.readarray = BUILTINS.mapfile; delete BUILTINS.which;
export { decode, gen };
