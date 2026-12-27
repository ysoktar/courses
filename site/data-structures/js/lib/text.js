// Compressed and suffix tries, and Huffman's code.
import { Recorder, placeTree, toneOf } from "../../../shared/stage/record.js";

/** Words → a standard trie { c, kids, word }, or with compress: chains of single children joined into one node. */
export function buildTrie(words, compress = false) {
  const mk = (c) => ({ c, kids: [], word: false }), root = mk("");
  for (const w of words) { let n = root; for (const c of w) { let k = n.kids.find((x) => x.c === c); if (!k) { k = mk(c); n.kids.push(k); } n = k; } n.word = true; }
  const tidy = (n) => { n.kids.sort((a, b) => (a.c < b.c ? -1 : 1)); if (compress) while (n !== root && !n.word && n.kids.length === 1) { const k = n.kids[0]; n.c += k.c; n.kids = k.kids; n.word = k.word; n.kids.sort((a, b) => (a.c < b.c ? -1 : 1)); } n.kids.forEach(tidy); };
  tidy(root);
  return root;
}
export const trieSize = (n) => 1 + n.kids.reduce((a, k) => a + trieSize(k), 0);
/** The nodes a search passes: { path: [node…], ok, rest } (ok: the pattern is a prefix of some word). */
export function followTrie(root, p) {
  const path = [root]; let n = root, rest = p;
  while (rest) { const k = n.kids.find((x) => x.c.startsWith(rest) || rest.startsWith(x.c)); if (!k) return { path, ok: false, rest }; path.push(k); rest = rest.slice(k.c.length); n = k; }
  return { path, ok: true, rest: "" };
}
export function trieScene(root, on = []) {
  const wide = (n) => Math.max(28, n.c.length * 9 + 14), at = placeTree(root, (n) => n.kids, { dy: 52, gap: 10, width: wide }), nodes = [], edges = [], ids = new Map(); let i = 0;
  const name = (n) => { if (!ids.has(n)) ids.set(n, `x${i++}`); return ids.get(n); };
  for (const [n, p] of at) { nodes.push({ id: name(n), ...p, w: wide(n), h: 28, shape: "cell", text: n.c || "·", tone: `${on.includes(n) ? "on " : ""}${n.word ? "word" : ""}`.trim() || undefined }); for (const c of n.kids) edges.push({ a: name(n), b: name(c), tone: on.includes(c) ? "on" : undefined }); }
  return { nodes, edges };
}

export const HUFFMAN_JAVA = `class Huffman {
  record Node(int count, String chars, Node left, Node right) { }

  static java.util.Map<Character, String> codes(String text) {
    java.util.Map<Character, Integer> counts = new java.util.TreeMap<>();
    for (char c : text.toCharArray()) counts.merge(c, 1, Integer::sum);       //@count
    java.util.PriorityQueue<Node> q = new java.util.PriorityQueue<>(
        java.util.Comparator.comparingInt(Node::count).thenComparing(Node::chars));
    for (var e : counts.entrySet()) q.add(new Node(e.getValue(), "" + e.getKey(), null, null));   //@leaves
    while (q.size() > 1) {
      Node a = q.remove(), b = q.remove();                                    //@two
      q.add(new Node(a.count() + b.count(), a.chars() + b.chars(), a, b));    //@join
    }
    java.util.Map<Character, String> codes = new java.util.TreeMap<>();
    write(q.remove(), "", codes);                                             //@codes
    return codes;
  }
  static void write(Node n, String code, java.util.Map<Character, String> codes) {
    if (n.left() == null) codes.put(n.chars().charAt(0), code.isEmpty() ? "0" : code);
    else { write(n.left(), code + "0", codes); write(n.right(), code + "1", codes); }
  }
}`;
/** → { frames, codes: Map char → bits, bits } */
export function huffman(text) {
  const counts = new Map(); for (const c of [...text].sort()) counts.set(c, (counts.get(c) ?? 0) + 1);
  let q = [...counts].map(([c, n], i) => ({ id: `h${i}`, n, s: c, kids: [] })), uid = q.length, bitsOn = false;
  const less = (a, b) => a.n - b.n || (a.s < b.s ? -1 : 1), sort = () => q.sort(less), show = (s) => (s === " " ? "␣" : s);
  sort();
  const view = (m) => { const nodes = [], edges = []; let x = 0; for (const r of q) { const at = placeTree(r, (n) => n.kids, { dy: 56, gap: 12, width: () => 34 }); let end = 0; for (const [n, p] of at) { nodes.push({ id: n.id, x: x + p.x, y: p.y, w: 34, shape: "circle", text: n.n, sub: n.kids.length ? null : show(n.s), tone: toneOf(n.id, m) }); end = Math.max(end, p.x + 17); n.kids.forEach((c, i) => edges.push({ a: n.id, b: c.id, id: `e${c.id}`, label: bitsOn ? String(i) : null, away: 9 })); } x += end + 26; } return { nodes, edges }; };
  const rec = new Recorder(view);
  rec.step(["Her harf, kaç kez geçtiğiyle birlikte tek düğümlü bir ağaç olur.", "Each letter becomes a tree of one node with the number of times it occurs."], {}, "leaves");
  while (q.length > 1) {
    const [a, b] = q; rec.step([`En seyrek ikisi: ${a.n} ve ${b.n}`, `The two rarest: ${a.n} and ${b.n}`], { on: [a.id, b.id] }, "two");
    const j = { id: `h${uid++}`, n: a.n + b.n, s: a.s + b.s, kids: [a, b] }; q = [j, ...q.slice(2)]; sort();
    rec.step([`Birleşirler: ${a.n} + ${b.n} = ${j.n}`, `They are joined: ${a.n} + ${b.n} = ${j.n}`], { fresh: [j.id] }, "join");
  }
  const codes = new Map(), go = (n, c) => { if (!n.kids.length) codes.set(n.s, c || "0"); else n.kids.forEach((k, i) => go(k, c + i)); };
  go(q[0], ""); bitsOn = true;
  rec.step(["Sola 0, sağa 1. Bir harfin kodu, kökten yaprağına giden yoldur; hiçbiri ötekinin öneki değildir.", "Left is 0, right is 1. The code of a letter is the path from the root to its leaf; none is a prefix of another."], { hit: [...codes].map(([c]) => { let n = q[0]; while (n.kids.length) n = n.kids.find((k) => k.s.includes(c)); return n.id; }) }, "codes");
  return { frames: rec.frames, codes, bits: [...text].reduce((s, c) => s + codes.get(c).length, 0) };
}
