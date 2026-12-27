// The tree of calls of a recursive algorithm, as a picture.
import { placeTree } from "../../../shared/stage/record.js";
import { Arr, load, write } from "../lang/run.js";
import { MAKERS } from "./count.js";

const short = (v) => (v instanceof Arr ? null : write(v));
/** The table of a memoised algorithm before the first call: every answer NIL. */
const blank = () => { const T = Arr.make([[0, 200]]); T.a.fill(null); return T; };
/** memo: the name of its table. → { scene, calls, distinct, depth, value, cut }. The algorithm of the call is drawn; arrays among its arguments are left out. */
export function callTree(code, call, { most = 120, memo } = {}) {
  const name = /^\s*([\wığüşöçİĞÜŞÖÇ]+)\s*\(/.exec(call)?.[1], all = [], stack = [];
  const api = load(`${code}\nRun__()\n  return ${call}`, { limit: 300000, given: memo ? { [memo]: blank() } : {}, watch: (e) => {
    if (e.func !== name) return;
    if (e.kind === "call") { const n = { id: `n${all.length}`, args: e.args.map(short).filter((x) => x !== null && x.length < 14).join(","), kids: [] }; stack.at(-1)?.kids.push(n); stack.push(n); all.push(n); } else if (e.kind === "back") { const n = stack.pop(); n.value = e.value === undefined ? "" : write(e.value); n.depth = stack.length; }
  } });
  Object.assign(api.natives, MAKERS);
  const value = write(api.call("Run__")), seen = new Set(), shown = new Set(all.slice(0, most)), kids = (n) => n.kids.filter((k) => shown.has(k)), wide = (n) => Math.max(26, n.args.length * 7.2 + 12);
  for (const n of all) { n.again = seen.has(n.args); seen.add(n.args); }
  const at = placeTree(all[0], kids, { dy: 54, gap: 7, width: wide }), nodes = [], edges = [];
  for (const [n, p] of at) { nodes.push({ id: n.id, ...p, w: wide(n), h: 25, shape: "cell", text: n.args, sub: n.value.length < 9 ? n.value : "", tone: n.again ? "on" : n.kids.length ? undefined : "hit" }); for (const k of kids(n)) edges.push({ a: n.id, b: k.id }); }
  return { scene: { nodes, edges }, calls: all.length, distinct: seen.size, depth: Math.max(...all.map((n) => n.depth)) + 1, value, cut: all.length > most };
}
