// Numbers behind the analysis tools: growth, the growing array, load factors, tree heights, block transfers.
import { Recorder } from "../../../shared/stage/record.js";
import { STRUCTURES } from "./structures.js";
import { height } from "./trees.js";

export const GROWTH = [["1", () => 1], ["log n", (n) => Math.log2(n)], ["n", (n) => n], ["n log n", (n) => n * Math.log2(n)], ["n²", (n) => n * n], ["n³", (n) => n ** 3], ["2ⁿ", (n) => 2 ** n]];
/** f ≤ c·g from n0 on? The last whole n up to `far` where it fails, or 0. */
export function lastFailure(f, g, c, far = 2000) { for (let n = far; n >= 1; n--) if (f(n) > c * g(n) + 1e-9) return n; return 0; }
/** n pushes on a growing array: the work of each (1 + copies). plan: "double" | "step" with its size */
export function pushes(n, plan, size = 4) { let cap = 1; const out = []; for (let i = 0; i < n; i++) { let w = 1; if (i === cap) { w += i; cap = plan === "double" ? 2 * cap : cap + size; } out.push(w); } return out; }

const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** Average probes of a successful and an unsuccessful search in a table of N cells at load a, measured. */
export function measureLoad(kind, load, { N = 1009, seed = 7 } = {}) {
  const r = lcg(seed), n = Math.floor(load * N);
  if (kind === "chaining") { const t = Array.from({ length: N }, () => 0); let hit = 0; for (let i = 0; i < n; i++) { const h = Math.floor(r() * N); t[h]++; hit += t[h]; } return { hit: n ? hit / n : 0, miss: n / N }; }
  const t = Array(N).fill(false), put = (fill) => { let h = Math.floor(r() * N), c = 1; const d = kind === "linear" ? 1 : 1 + Math.floor(r() * (N - 1)); while (t[h]) { h = (h + d) % N; c++; } if (fill) t[h] = true; return c; };
  let hit = 0, miss = 0; for (let i = 0; i < n; i++) hit += put(true); for (let i = 0; i < 1500; i++) miss += put(false);
  return { hit: n ? hit / n : 0, miss: miss / 1500 };
}
const RAW = new Recorder(() => null);
/** Heights after inserting n keys in the given order. */
export function heights(n, order, seed = 3) {
  const r = lcg(seed), keys = Array.from({ length: n }, (_, i) => i + 1);
  if (order === "random") for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  if (order === "zigzag") keys.sort((a, b) => Math.min(a, n + 1 - a) - Math.min(b, n + 1 - b));
  const out = {};
  for (const k of ["bst", "avl", "redblack", "btree"]) { const s = STRUCTURES[k].make(); for (const x of keys) { RAW.frames.length = 0; s.run("add", [x], RAW); } const root = s.root(); let d = 0; if (k === "btree") for (let q = root; q.kids.length; q = q.kids[0]) d++; out[k] = k === "btree" ? d : height(root); }
  return out;
}
/** A B-tree on disk: the order a block allows, and the transfers of a search. */
export function disk({ n, block, key, ref }) {
  const order = Math.floor((block + key) / (key + ref)), a = Math.ceil(order / 2);
  return { order, worst: Math.floor(Math.log((n + 1) / 2) / Math.log(a)) + 1, best: Math.ceil(Math.log(n + 1) / Math.log(order)), binary: Math.ceil(Math.log2(n + 1)) };
}
