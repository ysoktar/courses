// What the shell makes of a line before a command starts: every word as typed and the arguments it becomes.
import { decode, encode } from "./fs.js";
import { Kernel, gen } from "./kernel.js";
import { ENV, HOME, system } from "./machine.js";
import { ShellSyntax, parse } from "./parse.js";
import { Shell } from "./shell.js";

const simples = (n) => (!n || typeof n !== "object" ? [] : n.k === "simple" ? [n] : [...(n.list ?? []), ...(n.items ?? []).map((i) => i.cmd), ...(n.k === "and" || n.k === "or" ? [n.a, n.b, n.left, n.right] : [])].flatMap(simples));
/** → { error } or { commands: [{ assigns, words: [[raw, [argument, …]], …], redirs: [[op, target], …] }], out } */
export function expand(setup, line) {
  const k = new Kernel({ fs: system({}) }), p = k.spawn(null, "bash", { cwd: HOME, env: { ...ENV, PWD: HOME } }), sh = new Shell(k, p, { name: "bash", env: p.env }), commands = []; let error = null, from = 0;
  p.pgid = p.pid; k.tty.fg = p.pid; k.terminal(p); k.plain = true;
  p.body = gen(sh.main(function* () {
    yield* sh.source(encode(setup)); from = k.out.length; let tree; try { tree = parse(encode(line)); } catch (e) { if (!(e instanceof ShellSyntax)) throw e; error = `bash: ${e.message}`; return 2; }
    for (const item of tree.items) {
      for (const n of simples(item.cmd)) { const c = { assigns: (n.assigns ?? []).map((a) => a.name), words: [], redirs: [] }; for (const w of n.words) c.words.push([decode(w.raw ?? ""), (yield* sh.words([w])).map(decode)]); for (const r of n.redirs ?? []) c.redirs.push([`${r.fd ?? ""}${r.op}`, r.word ? decode((yield* sh.words([r.word])).join(" ")) : ""]); commands.push(c); }
      yield* sh.exec({ k: "list", items: [item] });
    }
    return 0;
  }));
  k.run(4e5); return error ? { error } : { commands, out: k.out.slice(from).map((o) => ({ ...o, s: decode(o.s) })) };
}
