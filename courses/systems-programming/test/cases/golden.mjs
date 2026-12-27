// Writes golden.json: what the real bash and the real gcc make of the cases in this folder. Run by hand on a Linux machine after a change of the cases.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";
const here = import.meta.dirname, T = fs.mkdtempSync(path.join(os.tmpdir(), "golden-")), root = process.getuid?.() === 0, who = root ? { uid: 1000, gid: 1000 } : {}; fs.chmodSync(T, 0o755);
const folder = (name) => { const d = path.join(T, name); fs.mkdirSync(d); if (root) fs.chownSync(d, 1000, 1000); return d; };
const cases = () => fs.readFileSync(path.join(here, "shell.sh"), "utf8").split(/^#### /m).slice(1).map((c) => { const nl = c.indexOf("\n"), head = c.slice(0, nl); return { name: head.split(" ")[0], args: (/args:(.*)/.exec(head)?.[1] ?? "").split("|").filter(Boolean).map((s) => s.trim()), text: c.slice(nl + 1).replace(/\n$/, "") }; });
const shell = {}, c = {}; let i = 0;
for (const x of cases()) {
  const d = folder(`s${i++}`), f = path.join(d, "script.sh"); fs.writeFileSync(f, x.text); fs.chmodSync(f, 0o755); if (root) fs.chownSync(f, 1000, 1000);
  const r = spawnSync("bash", ["-c", 'exec bash ./script.sh "$@" 2>&1', "x", ...x.args], { cwd: d, ...who, input: "one two three\n12\nlast line", encoding: "utf8", timeout: 8000, env: { PATH: "/usr/bin:/bin", HOME: d, LANG: "C.UTF-8", USER: "student" } });
  shell[x.name] = { out: r.stdout.replaceAll(d, "/home/student"), code: r.status };
}
for (const name of fs.readdirSync(path.join(here, "c")).sort()) {
  const d = folder(name), src = path.join(here, "c", name); fs.copyFileSync(src, path.join(d, name));
  const g = spawnSync("gcc", [...(name.startsWith("error") ? ["-Wall"] : []), "-o", "prog", name, "-lm", "-lpthread"], { cwd: d, encoding: "utf8", env: { ...process.env, LC_ALL: "C.UTF-8" } });
  c[name] = { messages: g.stderr.split("\n").filter((l) => /^\S+:\d+:\d+: /.test(l) && !l.includes(" note: ")) };
  if (!g.status && !name.startsWith("error")) { const r = spawnSync("./prog", [], { cwd: d, ...who, input: "hello world\n42\n", encoding: "utf8", timeout: 9000, env: { PATH: "/usr/bin:/bin", HOME: d } }); c[name].out = r.stdout; c[name].err = r.stderr; c[name].code = r.status ?? 128 + os.constants.signals[r.signal]; }
}
if (process.argv[2] === "write") { fs.writeFileSync(path.join(here, "golden.json"), `${JSON.stringify({ shell, c }, null, 1)}\n`); console.log(Object.keys(shell).length, "scripts,", Object.keys(c).length, "programs"); }
