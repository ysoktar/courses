// The data structures the tools draw: String.hashCode, a chained hash table like java.util.HashMap, a binary search tree, Fibonacci calls.
export const hashText = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (Math.imul(31, x) + s.charCodeAt(i)) | 0; return x; };
export const HASHES = { java: hashText, length: (s) => s.length, first: (s) => (s.length ? s.charCodeAt(0) : 0), one: () => 1 };
/** Index of a bucket: the upper bits are mixed in first, as HashMap does; n is a power of two. */
export const bucketOf = (h, n) => (h ^ (h >>> 16)) & (n - 1);

export class Table {
  constructor(hash = hashText, n = 8, load = 0.75) { this.hash = hash; this.b = Array.from({ length: n }, () => []); this.load = load; this.size = 0; }
  find(key) { const h = this.hash(key), i = bucketOf(h, this.b.length), at = this.b[i].findIndex((e) => e.key === key); return { h, i, at, compared: at < 0 ? this.b[i].length : at + 1 }; }
  /** Adds a key; { h, i, at, compared, grew } */
  put(key) {
    const r = this.find(key);
    if (r.at >= 0) return { ...r, old: true, grew: false };
    this.b[r.i].push({ key, h: r.h }); this.size++;
    const grew = this.size > this.load * this.b.length;
    if (grew) this.grow();
    return { ...r, old: false, grew };
  }
  remove(key) { const r = this.find(key); if (r.at >= 0) { this.b[r.i].splice(r.at, 1); this.size--; } return r; }
  grow() { const all = this.b.flat(), n = this.b.length * 2; this.b = Array.from({ length: n }, () => []); for (const e of all) this.b[bucketOf(e.h, n)].push(e); }
  /** Average number of equals() calls to find a key that is there. */
  get mean() { return this.size ? this.b.reduce((s, b) => s + (b.length * (b.length + 1)) / 2, 0) / this.size : 0; }
}

export const bst = {
  add(t, k) { const path = []; if (!t) return { tree: { k, l: null, r: null }, path, added: true }; let n = t; for (;;) { path.push(n.k); if (k === n.k) return { tree: t, path, added: false }; const s = k < n.k ? "l" : "r"; if (!n[s]) { n[s] = { k, l: null, r: null }; return { tree: t, path, added: true }; } n = n[s]; } },
  find(t, k) { const path = []; let n = t; while (n) { path.push(n.k); if (n.k === k) return { path, found: true }; n = k < n.k ? n.l : n.r; } return { path, found: false }; },
  remove(t, k) {
    if (!t) return null;
    if (k < t.k) return { ...t, l: bst.remove(t.l, k) };
    if (k > t.k) return { ...t, r: bst.remove(t.r, k) };
    if (!t.l) return t.r;
    if (!t.r) return t.l;
    let m = t.r; while (m.l) m = m.l;
    return { k: m.k, l: t.l, r: bst.remove(t.r, m.k) };
  },
  height: (t) => (t ? 1 + Math.max(bst.height(t.l), bst.height(t.r)) : 0),
  walk: { in: (t) => (t ? [...bst.walk.in(t.l), t.k, ...bst.walk.in(t.r)] : []), pre: (t) => (t ? [t.k, ...bst.walk.pre(t.l), ...bst.walk.pre(t.r)] : []), post: (t) => (t ? [...bst.walk.post(t.l), ...bst.walk.post(t.r), t.k] : []) },
  size: (t) => (t ? 1 + bst.size(t.l) + bst.size(t.r) : 0),
};

/** The calls of fib(n) in the order they are made: { n, kids, order, hit } */
export function fibCalls(n, memo) {
  const seen = new Map();
  let order = 0;
  const go = (k) => { const c = { n: k, order: ++order, kids: [], hit: false }; if (k < 2) { c.v = k; return c; } if (memo && seen.has(k)) { c.hit = true; c.v = seen.get(k); return c; } c.kids = [go(k - 1), go(k - 2)]; c.v = c.kids[0].v + c.kids[1].v; seen.set(k, c.v); return c; };
  const root = go(n);
  return { root, calls: order };
}
