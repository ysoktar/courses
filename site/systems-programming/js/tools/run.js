// Running programs and scripts for the tools of the pages, in pieces so that the page stays alive.
import { decode } from "../sys/fs.js";
import { HOME, runScript, system } from "../sys/machine.js";
import { compile, runC } from "../c/compile.js";

const pause = () => new Promise((r) => { setTimeout(r); });
/** “a.txt=line 1|line 2;;b.txt=…” → { name: text } */
export const readFiles = (s) => Object.fromEntries((s ?? "").split(";;").filter(Boolean).map((f) => [f.slice(0, f.indexOf("=")).trim(), `${f.slice(f.indexOf("=") + 1).split("|").join("\n")}\n`]));
export const lines = (s) => (s == null || s === "" ? "" : `${s.split("|").join("\n")}\n`);
/** "a 'b c'" → ["a", "b c"] */
export const words = (s) => [...(s ?? "").matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
/** Many programs in one text: “--- name.c” begins the next file. → [[name, text], …] */
export function parts(src, first = "main.c") { const out = []; let name = first; for (const [i, p] of src.split(/^--- ?(\S+)\n/m).entries()) if (i % 2) name = p; else if (p.trim() || i > 0 || !/^---/.test(src)) out.push([name, p.replace(/\s+$/, "\n")]); return out; }

/** Compiles and runs a C program. files: [[name, text], …] with the .c files first → as runC(), and limit: true when it was stopped */
export async function launch(files, opts = {}, { total = 2.5e7, alive = () => true } = {}) {
  const [main, ...rest] = files, heads = Object.fromEntries(rest.filter(([n]) => n.endsWith(".h"))), r = runC(main[1], { ...opts, name: main[0], more: rest.filter(([n]) => n.endsWith(".c")), files: { ...heads, ...opts.files }, limit: 2e5 });
  if (!r.ok) return r;
  let { status } = r;
  for (let n = 2e5; status === "limit" && n < total && alive(); n += 2e5) { await pause(); status = r.kernel.run(2e5); }
  const s = r.p.status; return { ...r, status, out: decode(r.kernel.text), code: s & 127 ? 128 + (s & 127) : s >> 8, sig: s & 127, screen: r.kernel.out.map((o) => ({ ...o, s: decode(o.s) })), limit: status === "limit" };
}
export async function script(text, opts = {}, { total = 1.2e7, alive = () => true } = {}) {
  const k = runScript(text, { ...opts, limit: 2e5 });
  for (let n = 2e5; k.status === "limit" && n < total && alive(); n += 2e5) { await pause(); k.run(2e5); }
  k.code = k.first.status & 127 ? 128 + (k.first.status & 127) : k.first.status >> 8; k.limit = k.status === "limit"; k.screen = k.out.map((o) => ({ ...o, s: decode(o.s) })); return k;
}
/** Every file below the home directory: path → { type, text, mode } */
export function tree(fs, root = HOME, { skip = () => false } = {}) {
  const out = new Map();
  const go = (dir, path) => { for (const [n, x] of [...dir.kids].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { const p = `${path}${n}`; if (skip(p)) continue; out.set(p, { type: x.type, text: x.type === "file" ? decode(x.data) : x.type === "link" ? `→ ${x.target}` : "", mode: x.mode, node: x }); if (x.type === "dir") go(x, `${p}/`); } };
  go(fs.get(root), ""); return out;
}
/** The different outputs a program can have when its processes or threads take turns in other orders: [[text, count], …] */
export async function orders(files, opts = {}, { runs = 60, alive = () => true, step = () => {} } = {}) {
  const seen = new Map();
  for (let i = 1; i <= runs && alive(); i++) { const r = await launch(files, { ...opts, seed: i * 7919 }, { total: 3e6, alive }), key = r.status === "stuck" || r.limit ? `${r.out}\u0001` : r.out; seen.set(key, (seen.get(key) ?? 0) + 1); step(i, seen); await pause(); }
  return [...seen].sort((a, b) => b[1] - a[1]);
}
export { compile, system };
