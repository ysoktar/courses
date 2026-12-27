// Hash tables, skip list, B-tree and trie: operations as steps, next to the Java methods they follow.
import { placeTree, row, toneOf } from "../../../shared/stage/record.js";

let uid = 0;
const id = (p) => `${p}${++uid}`;

export const chaining = {
  name: ["Hash tablosu (zincirleme)", "Hash table (chaining)"], start: [["add", 41], ["add", 28], ["add", 54], ["add", 18], ["add", 15]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [36] }, find: { name: ["Ara", "Find"], args: ["k"], hint: [54] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [28] } },
  show: { add: ["add"], find: ["find"], remove: ["remove"] },
  java: `class ChainTable {
  private static class Node { int key; Node next; Node(int key, Node next) { this.key = key; this.next = next; } }
  private final Node[] table = new Node[13];

  private int h(int k) { return Math.floorMod(k, table.length); }

  boolean find(int k) {
    for (Node p = table[h(k)]; p != null; p = p.next)   //@hash,walk
      if (p.key == k) return true;                      //@found
    return false;                                       //@none
  }
  void add(int k) {
    int i = h(k);                                       //@hash
    for (Node p = table[i]; p != null; p = p.next)      //@walk
      if (p.key == k) return;                           //@found
    table[i] = new Node(k, table[i]);                   //@put
  }
  void remove(int k) {
    int i = h(k);                                       //@hash
    Node before = null, p = table[i];
    while (p != null && p.key != k) { before = p; p = p.next; }   //@walk
    if (p == null) return;                              //@none
    if (before == null) table[i] = p.next;              //@found
    else before.next = p.next;                          //@cut
  }
  public String toString() {
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (Node b : table) for (Node p = b; p != null; p = p.next) l.add(p.key);
    return l.toString();
  }
}`,
  make() {
    const N = 13, table = Array.from({ length: N }, () => []);
    const view = (m) => {
      const nodes = row(Array(N).fill(""), { w: 44, marks: m }).map((n) => ({ ...n, top: n.sub, sub: null, tone: n.tone === "dim" ? undefined : n.tone })), edges = [];
      table.forEach((b, i) => b.forEach((e, j) => { nodes.push({ id: e.id, x: i * 44, y: 60 + j * 48, w: 36, h: 28, shape: "cell", text: e.k, tone: toneOf(e.id, m) }); edges.push({ a: j ? b[j - 1].id : `c${i}`, b: e.id, arrow: true, tone: m.link?.includes(e.id) ? "new" : undefined }); }));
      return { nodes, edges };
    };
    return {
      values: () => table.flat().map((e) => e.k), view, table: () => table.map((b) => b.map((e) => e.k)),
      run(op, [k], rec) {
        const i = ((k % N) + N) % N, b = table[i];
        rec.step([`h(${k}) = ${k} mod ${N} = ${i}`, `h(${k}) = ${k} mod ${N} = ${i}`], { focus: `c${i}` }, "hash");
        const at = b.findIndex((e) => { rec.count("compares"); rec.step(e.k === k ? [`${k} bulundu.`, `${k} is found.`] : [`${e.k} ≠ ${k}: zincirde ilerle.`, `${e.k} ≠ ${k}: on along the chain.`], e.k === k ? { focus: e.id, hit: [e.id], on: [`c${i}`] } : { focus: e.id, on: [`c${i}`] }, e.k === k ? "found" : "walk"); return e.k === k; });
        if (op === "add" && at < 0) { b.unshift({ k, id: id("h") }); rec.step([b.length > 1 ? `Çakışma: ${i} numaralı kovada başka anahtar var. Zincirin başına eklenir.` : "Kova boştu, buraya konur.", b.length > 1 ? `A collision: bucket ${i} holds other keys. It is added to the front of the chain.` : "The bucket was empty, it goes here."], { fresh: [b[0].id], link: [b[0].id], on: [`c${i}`] }, "put"); return; }
        if (op !== "add" && at < 0) { rec.step([`Zincir bitti: ${k} tabloda yok. Öteki kovalara bakmak gerekmez.`, `End of the chain: ${k} is not in the table. No need to look in other buckets.`], { on: [`c${i}`] }, "none"); return; }
        if (op === "remove") { b.splice(at, 1); rec.step(["Zincirden çıkarıldı.", "Taken out of the chain."], { on: [`c${i}`] }, at ? "cut" : "found"); }
      },
    };
  },
};

const DEAD = "✕";
export const probing = {
  name: ["Hash tablosu (açık adresleme)", "Hash table (open addressing)"], start: [["add", 18], ["add", 41], ["add", 22], ["add", 44], ["add", 59]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [31] }, find: { name: ["Ara", "Find"], args: ["k"], hint: [59] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [44] } },
  options: { step: [["linear", ["doğrusal: +1", "linear: +1"]], ["double", ["çift hash: +(7 − k mod 7)", "double hashing: +(7 − k mod 7)"]]] },
  java: `class ProbeTable {
  private static final Integer DEAD = Integer.MIN_VALUE;  // ‹silinmiş hücre¦a deleted cell›
  private final Integer[] table = new Integer[13];
  private int step(int k) { return 1; }

  boolean find(int k) {
    int i = Math.floorMod(k, table.length);               //@hash
    for (int j = 0; j < table.length && table[i] != null; j++) {   //@none
      if (table[i] == k) return true;                     //@found
      i = (i + step(k)) % table.length;                   //@next
    }
    return false;                                         //@none
  }
  void add(int k) {
    int i = Math.floorMod(k, table.length), free = -1;    //@hash
    for (int j = 0; j < table.length && table[i] != null; j++) {
      if (table[i] == k) return;                          //@found
      if (table[i].equals(DEAD) && free < 0) free = i;    //@dead
      i = (i + step(k)) % table.length;                   //@next
    }
    if (free < 0 && table[i] != null) throw new IllegalStateException("full");   //@full
    table[free < 0 ? i : free] = k;                       //@put
  }
  void remove(int k) {
    int i = Math.floorMod(k, table.length);               //@hash
    for (int j = 0; j < table.length && table[i] != null; j++) {   //@none
      if (table[i] == k) { table[i] = DEAD; return; }     //@found,mark
      i = (i + step(k)) % table.length;                   //@next
    }
  }
  public String toString() {
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (Integer x : table) if (x != null && !x.equals(DEAD)) l.add(x);
    return l.toString();
  }
}`,
  make({ step = "linear" } = {}) {
    const N = 13, t = Array(N).fill(null), by = (k) => (step === "linear" ? 1 : 7 - (k % 7));
    const view = (m) => ({ nodes: [...row(t.map((e) => (e ? "" : e)), { w: 46, marks: m }).map((n, i) => ({ ...n, tone: n.tone === "dim" && t[i] ? undefined : n.tone })), ...t.flatMap((e, i) => (e ? [{ id: e.id, x: i * 46, y: 0, w: 38, h: 30, shape: "cell", text: e.k, tone: toneOf(e.id, m) ?? (e.k === DEAD ? "dim" : "chip") }] : [])), ...(m.come != null ? [{ id: "come", x: m.at * 46, y: -54, w: 38, h: 30, shape: "cell", text: m.come, tone: "new" }] : [])], edges: m.come != null ? [{ a: "come", b: `c${m.at}`, arrow: true, tone: "new" }] : [] });
    return {
      values: () => t.filter((e) => e && e.k !== DEAD).map((e) => e.k), view, table: () => t.map((e) => e?.k ?? null),
      run(op, [k], rec) {
        let i = ((k % N) + N) % N, free = -1, j = 0;
        rec.step([`h(${k}) = ${k} mod ${N} = ${i}${step === "double" ? `, adım d(${k}) = 7 − ${k} mod 7 = ${by(k)}` : ""}`, `h(${k}) = ${k} mod ${N} = ${i}${step === "double" ? `, step d(${k}) = 7 − ${k} mod 7 = ${by(k)}` : ""}`], { come: k, at: i, focus: `c${i}` }, "hash");
        for (; j < N && t[i]; j++) {
          const e = t[i]; rec.count("probes");
          if (e.k === k) { rec.step([`${i} numaralı hücrede ${k} var: bulundu.`, `Cell ${i} holds ${k}: found.`], { come: k, at: i, hit: [e.id] }, "found"); if (op === "remove") { t[i] = { k: DEAD, id: id("p") }; rec.step(["Hücre boşaltılmaz, “silinmiş” diye işaretlenir: boş bıraksaydık arkasındakileri arama bulamazdı.", "The cell is not emptied but marked as deleted: left empty, a search would no longer reach those behind it."], {}, "mark"); } return; }
          const next = (i + by(k)) % N;
          if (e.k === DEAD) { if (free < 0) free = i; rec.step([`${i}: silinmiş. ${op === "add" ? "Yeri aklımızda tutarız ama arama sürer." : "Durmayız, arama sürer."} Sıradaki: ${next}`, `${i}: deleted. ${op === "add" ? "We remember the place, but the search goes on." : "We do not stop, the search goes on."} Next: ${next}`], { come: k, at: next, focus: `c${next}` }, op === "add" ? "dead" : "next"); } else rec.step([`${i} dolu (${e.k} ≠ ${k}). Sıradaki: (${i} + ${by(k)}) mod ${N} = ${next}`, `${i} is taken (${e.k} ≠ ${k}). Next: (${i} + ${by(k)}) mod ${N} = ${next}`], { come: k, at: next, focus: `c${next}` }, "next");
          i = next;
        }
        if (op !== "add") { rec.step(j < N ? [`${i} boş: ${k} tabloda yok.`, `${i} is empty: ${k} is not in the table.`] : ["Bütün tabloya bakıldı: yok.", "The whole table has been searched: it is not there."], { come: k, at: i }, "none"); return; }
        if (free < 0 && t[i]) { rec.step(["Tablo dolu. Gerçek bir tablo buraya gelmeden büyürdü.", "The table is full. A real one would have grown long before."], {}, "full"); return; }
        const to = free < 0 ? i : free; t[to] = { k, id: id("p") };
        rec.step([`${to} numaralı hücreye yazılır. Doluluk: ${t.filter((e) => e && e.k !== DEAD).length}/${N}`, `It is written into cell ${to}. Load: ${t.filter((e) => e && e.k !== DEAD).length}/${N}`], { fresh: [t[to].id] }, "put");
      },
    };
  },
};

export const skiplist = {
  name: ["Atlama listesi (skip list)", "Skip list"], start: [["add", 12], ["add", 23], ["add", 31], ["add", 44], ["add", 55]],
  ops: { find: { name: ["Ara", "Find"], args: ["k"], hint: [44] }, add: { name: ["Ekle", "Insert"], args: ["k"], hint: [35] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [31] } },
  show: { find: ["find"], add: ["add"], remove: ["remove"] },
  java: `class SkipList {
  private static class Node {
    final int key; Node next, down;
    Node(int key, Node next, Node down) { this.key = key; this.next = next; this.down = down; }
  }
  private static Node level(Node down) {          // ‹−∞ ve +∞ olan boş düzey¦an empty level with −∞ and +∞›
    return new Node(Integer.MIN_VALUE, new Node(Integer.MAX_VALUE, null, null), down);
  }
  private Node top = level(level(null));
  private final java.util.Random coin = new java.util.Random();

  boolean find(int k) {
    Node p = top;                                 //@start
    while (true) {
      while (p.next.key <= k) p = p.next;         //@right
      if (p.key == k) return true;                //@found
      if (p.down == null) return false;           //@none
      p = p.down;                                 //@down
    }
  }
  void add(int k) {
    java.util.Deque<Node> before = new java.util.ArrayDeque<>();
    for (Node p = top; p != null; p = p.down) {   //@start,down
      while (p.next.key < k) p = p.next;          //@right
      if (p.next.key == k) return;                //@found
      before.push(p);                             //@push
    }
    Node below = null;
    do {
      if (before.size() == 1) { top = level(top); before.addLast(top); }   //@grow
      Node p = before.pop();
      p.next = new Node(k, p.next, below);        //@put
      below = p.next;
    } while (coin.nextBoolean());                 //@coin
  }
  void remove(int k) {
    for (Node p = top; p != null; p = p.down) {   //@start,down
      while (p.next.key < k) p = p.next;          //@right
      if (p.next.key == k) p.next = p.next.next;  //@cut
    }                                             //@none
    while (top.down != null && top.down.next.next == null) top = top.down;   //@shrink
  }
  public String toString() {
    Node p = top;
    while (p.down != null) p = p.down;
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (p = p.next; p.next != null; p = p.next) l.add(p.key);
    return l.toString();
  }
}`,
  make({ random = Math.random } = {}) {
    // levels[0] is the bottom list; every level is an ascending array of keys; the top one is empty
    let levels = [[], []], tosses = null;
    const nid = (k, l) => `${k}@${l}`, MIN = "-∞", MAX = "+∞";
    const view = (m) => {
      const nodes = [], edges = [], xs = new Map([MIN, ...levels[0], MAX].map((k, i) => [k, i * 58])), H = levels.length;
      levels.forEach((lv, l) => { const all = [MIN, ...lv, MAX]; all.forEach((k, i) => { const x = nid(k, l); nodes.push({ id: x, x: xs.get(k), y: (H - 1 - l) * 50, w: 40, h: 28, shape: "cell", text: String(k).replace("-", "−"), tone: toneOf(x, m) ?? (typeof k === "string" ? "dim" : undefined) }); if (i) edges.push({ a: nid(all[i - 1], l), b: x, arrow: true, tone: m.path?.includes(x) ? "on" : undefined }); if (l) edges.push({ a: x, b: nid(k, l - 1), tone: m.path?.includes(nid(k, l - 1)) && m.path.includes(x) ? "on" : undefined }); }); });
      if (tosses) nodes.push({ id: "coin", x: 20, y: H * 50 - 4, shape: "text", text: tosses });
      return { nodes, edges };
    };
    /** From the top left: right while the next key is smaller, then down. → the last key before k on every level */
    const descend = (k, rec, stop) => {
      const before = []; let at = MIN, path = [nid(MIN, levels.length - 1)];
      rec.step(["En üst düzeyin solundan başlanır.", "Start at the left end of the top level."], { focus: path[0], path }, "start");
      for (let l = levels.length - 1; l >= 0; l--) {
        const all = [MIN, ...levels[l], MAX]; let i = all.indexOf(at);
        for (;;) {
          const nx = all[i + 1]; rec.count("compares");
          if (nx === MAX || nx > k || (nx === k && stop !== "find")) break;
          at = nx; i++; path = [...path, nid(at, l)];
          rec.step(nx === k ? [`${k} bulundu.`, `${k} is found.`] : [`${nx} < ${k}: sağa ilerle.`, `${nx} < ${k}: move right.`], { focus: nid(at, l), path, ...(nx === k ? { hit: [nid(at, l)] } : {}) }, nx === k ? "found" : "right");
          if (nx === k) return { found: true };
        }
        const nx = all[i + 1];
        before[l] = at;
        if (nx === k && stop === "add") { rec.step([`${k} zaten var.`, `${k} is already there.`], { focus: nid(k, l), hit: [nid(k, l)], path }, "found"); return { found: true }; }
        if (stop === "remove" && nx === k) { rec.step([`${k} bu düzeyde. Atlanıp çıkarılır.`, `${k} is on this level. Skip it to take it out.`], { on: [nid(at, l)], gone: [nid(k, l)], path }, "cut"); levels[l] = levels[l].filter((x) => x !== k); }
        if (l) { path = [...path, nid(at, l - 1)]; rec.step(nx === MAX || nx > k ? [`Sağdaki ${nx} > ${k}: aşağı in.`, `The next one, ${nx} > ${k}: go down.`] : ["Bir düzey aşağı.", "One level down."], { focus: nid(at, l - 1), path }, "down"); }
      }
      return { found: false, before, path };
    };
    return {
      values: () => [...levels[0]], view, levels: () => levels,
      ok: () => levels.length > 1 && levels.at(-1).length === 0 && levels.every((l, i) => l.every((k, j) => (!j || l[j - 1] < k) && (!i || levels[i - 1].includes(k)))),
      run(op, [k], rec) {
        tosses = null;
        const had = levels[0].includes(k), r = descend(k, rec, op);
        if (op === "find") { if (!r.found) rec.step([`En alt düzeydeyiz ve sıradaki daha büyük: ${k} yok.`, `We are on the bottom level and the next key is larger: ${k} is not there.`], { path: r.path }, "none"); return; }
        if (op === "remove") {
          if (!had) { rec.step([`${k} listede yok.`, `${k} is not in the list.`], {}, "none"); return; }
          while (levels.length > 2 && !levels.at(-2).length) levels.pop();
          rec.step(["Bütün kule çıktı. Üstte tek boş düzey kalır.", "The whole tower is out. One empty level stays on top."], {}, "shrink");
          return;
        }
        if (r.found) return;
        tosses = "";
        for (let l = 0; ; l++) {
          if (l === levels.length - 1) { levels.push([]); rec.step(["Kule en üst düzeye ulaştı: üstüne boş bir düzey eklenir.", "The tower has reached the top level: a new empty level goes above it."], {}, "grow"); }
          const lv = levels[l], at = lv.findIndex((x) => x > k); lv.splice(at < 0 ? lv.length : at, 0, k); rec.count("links");
          rec.step(l ? [`Yazı geldi: ${k} bir üst düzeye de girer.`, `Heads: ${k} goes into the next level too.`] : [`${k}, en alt düzeyde ${String(r.before[0]).replace("-", "−")} ile sonrakinin arasına girer.`, `On the bottom level ${k} goes between ${String(r.before[0]).replace("-", "−")} and the next one.`], { fresh: [nid(k, l)] }, "put");
          const heads = random() < 0.5 && l < 5; tosses += heads ? "● " : "○";
          if (!heads) { rec.step(["Tura geldi: kule burada biter.", "Tails: the tower ends here."], { hit: Array.from({ length: l + 1 }, (_, i) => nid(k, i)) }, "coin"); break; }
        }
        tosses = null;
      },
    };
  },
};

export const btree = {
  name: ["B ağacı", "B-tree"], start: [["add", 4], ["add", 6], ["add", 12], ["add", 15], ["add", 3], ["add", 5], ["add", 10], ["add", 8]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [11] }, find: { name: ["Ara", "Find"], args: ["k"], hint: [8] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [4] } },
  options: { order: [["4", ["(2,4) ağacı", "(2,4) tree"]], ["3", ["(2,3) ağacı", "(2,3) tree"]], ["5", ["5. dereceden", "order 5"]], ["6", ["6. dereceden", "order 6"]]] },
  show: { find: ["find"], add: ["insert", "split"], remove: ["delete", "repair"] },
  java: `class IntBTree {
  private static final int B = 4, A = (B + 1) / 2;      // ‹bir düğümün en çok ve en az çocuk sayısı¦most and fewest children of a node›
  private static class Node {
    java.util.List<Integer> keys = new java.util.ArrayList<>();
    java.util.List<Node> kids = new java.util.ArrayList<>();         // ‹yaprakta boş¦empty in a leaf›
    int place(int k) { int i = 0; while (i < keys.size() && keys.get(i) < k) i++; return i; }
    boolean at(int i, int k) { return i < keys.size() && keys.get(i) == k; }
  }
  private Node root = new Node();

  boolean find(int k) {
    Node n = root;
    while (true) {
      int i = n.place(k);
      if (n.at(i, k)) return true;                      //@found
      if (n.kids.isEmpty()) return false;               //@none
      n = n.kids.get(i);                                //@down
    }
  }
  void add(int k) {
    insert(root, k);
    if (root.keys.size() == B) { Node r = new Node(); r.kids.add(root); root = r; split(r, 0); }
  }
  private void insert(Node n, int k) {
    int i = n.place(k);
    if (n.at(i, k)) return;                             //@found
    if (n.kids.isEmpty()) { n.keys.add(i, k); return; } //@put
    insert(n.kids.get(i), k);                           //@down
    if (n.kids.get(i).keys.size() == B) split(n, i);    //@over
  }
  private void split(Node p, int i) {
    Node w = p.kids.get(i), right = new Node();
    int m = B / 2;                                      // ‹yukarı çıkan anahtar¦the key that moves up›
    right.keys.addAll(w.keys.subList(m + 1, B));
    if (!w.kids.isEmpty()) right.kids.addAll(w.kids.subList(m + 1, B + 1));
    p.keys.add(i, w.keys.get(m));                       //@split
    p.kids.add(i + 1, right);
    w.keys.subList(m, B).clear();
    if (!w.kids.isEmpty()) w.kids.subList(m + 1, B + 1).clear();
  }
  void remove(int k) {
    delete(root, k);
    if (root.keys.isEmpty() && !root.kids.isEmpty()) root = root.kids.get(0);
  }
  private void delete(Node n, int k) {
    int i = n.place(k);
    if (n.kids.isEmpty()) { if (n.at(i, k)) n.keys.remove(i); return; }   //@cut,none
    if (n.at(i, k)) {                                   //@found
      Node s = n.kids.get(i + 1);
      while (!s.kids.isEmpty()) s = s.kids.get(0);      //@succ
      k = s.keys.get(0);
      n.keys.set(i++, k);                               //@copy
    }
    delete(n.kids.get(i), k);                           //@down
    if (n.kids.get(i).keys.size() < A - 1) repair(n, i);  //@under
  }
  private void repair(Node p, int i) {
    Node w = p.kids.get(i), l = i > 0 ? p.kids.get(i - 1) : null, r = i + 1 < p.kids.size() ? p.kids.get(i + 1) : null;
    if (l != null && l.keys.size() >= A) {              //@fromleft
      w.keys.add(0, p.keys.get(i - 1));
      p.keys.set(i - 1, l.keys.remove(l.keys.size() - 1));
      if (!l.kids.isEmpty()) w.kids.add(0, l.kids.remove(l.kids.size() - 1));
    } else if (r != null && r.keys.size() >= A) {       //@fromright
      w.keys.add(p.keys.get(i));
      p.keys.set(i, r.keys.remove(0));
      if (!r.kids.isEmpty()) w.kids.add(r.kids.remove(0));
    } else {                                            //@fuse
      if (l != null) i--; else l = w;
      Node b = p.kids.remove(i + 1);
      l.keys.add(p.keys.remove(i));
      l.keys.addAll(b.keys);
      l.kids.addAll(b.kids);
    }
  }
  public String toString() { java.util.List<Integer> l = new java.util.ArrayList<>(); fill(root, l); return l.toString(); }
  private void fill(Node n, java.util.List<Integer> l) {
    for (int i = 0; i <= n.keys.size(); i++) {
      if (!n.kids.isEmpty()) fill(n.kids.get(i), l);
      if (i < n.keys.size()) l.add(n.keys.get(i));
    }
  }
}`,
  make({ order = "4" } = {}) {
    const B = Number(order), A = Math.ceil(B / 2), K = 32, mk = (keys = [], kids = []) => ({ id: id("b"), keys, kids }), key = (k) => ({ k, id: id("k") });
    let root = mk();
    const wide = (n) => Math.max(1, n.keys.length) * K + 8;
    const view = (m) => {
      const at = placeTree(root, (n) => n.kids, { width: wide, gap: 18, dy: 66 }), nodes = [], edges = [], keys = [];
      for (const [n, p] of at) {
        nodes.push({ id: n.id, ...p, w: wide(n), h: 34, shape: "cell", text: n.keys.length ? "" : "∅", tone: toneOf(n.id, m) ?? "box" });
        n.keys.forEach((x, i) => keys.push({ id: x.id, x: p.x + (i - (n.keys.length - 1) / 2) * K, y: p.y, w: K - 4, h: 26, shape: "cell", text: x.k, tone: toneOf(x.id, m) ?? "chip" }));
        n.kids.forEach((c, i) => edges.push({ a: n.id, b: c.id, id: `e${c.id}`, dx: (i - n.keys.length / 2) * K, tone: m.path?.includes(c.id) ? "on" : undefined }));
      }
      return { nodes: [...nodes, ...keys], edges };
    };
    const place = (n, k) => { let i = 0; while (i < n.keys.length && n.keys[i].k < k) i++; return i; };
    const descend = (k, rec) => {
      const way = [], path = []; let n = root;
      for (;;) {
        const i = place(n, k); path.push(n.id); rec.count("nodes");
        if (n.keys[i]?.k === k) { rec.step([`${k} bu düğümde.`, `${k} is in this node.`], { focus: n.id, hit: [n.keys[i].id], path }, "found"); return { way, n, i, found: true }; }
        if (!n.kids.length) return { way, n, i, found: false, path };
        const lo = n.keys[i - 1]?.k, hi = n.keys[i]?.k;
        rec.step([`${lo == null ? "" : `${lo} < `}${k}${hi == null ? "" : ` < ${hi}`}: ${i + 1}. çocuğa in.`, `${lo == null ? "" : `${lo} < `}${k}${hi == null ? "" : ` < ${hi}`}: down to child ${i + 1}.`], { focus: n.id, path }, "down");
        way.push([n, i]); n = n.kids[i];
      }
    };
    return {
      values: () => { const go = (n) => (n.kids.length ? n.kids.flatMap((c, i) => [...go(c), ...(n.keys[i] ? [n.keys[i].k] : [])]) : n.keys.map((x) => x.k)); return go(root); }, view, root: () => root,
      ok: () => { const depths = new Set(); let good = true; const go = (n, d) => { if (n !== root && (n.keys.length < A - 1 || n.keys.length > B - 1)) good = false; if (n.kids.length && n.kids.length !== n.keys.length + 1) good = false; if (!n.kids.length) depths.add(d); n.kids.forEach((c) => go(c, d + 1)); }; go(root, 0); return good && depths.size === 1; },
      run(op, [k], rec) {
        const { way, n, i, found, path } = descend(k, rec);
        if (op === "find") { if (!found) rec.step([`Yaprağa geldik, ${k} yok.`, `We are at a leaf and ${k} is not there.`], { focus: n.id, path }, "none"); return; }
        if (op === "add") {
          if (found) return;
          const x = key(k); n.keys.splice(i, 0, x);
          rec.step([`Yeni anahtar hep bir yaprağa girer: ${k}`, `A new key always goes into a leaf: ${k}`], { focus: n.id, fresh: [x.id], path }, "put");
          let w = n;
          while (w.keys.length === B) {
            rec.step([`Taştı: ${B} anahtar var, en çok ${B - 1} olabilir.`, `Overflow: ${B} keys, but at most ${B - 1} are allowed.`], { gone: [w.id] }, "over");
            const [p, at] = way.pop() ?? [mk([], [w]), 0], mid = Math.floor(B / 2), x = w.keys[mid], r = mk(w.keys.slice(mid + 1), w.kids.length ? w.kids.slice(mid + 1) : []);
            if (w === root) root = p;
            w.keys = w.keys.slice(0, mid); if (w.kids.length) w.kids = w.kids.slice(0, mid + 1);
            p.keys.splice(at, 0, x); p.kids.splice(at + 1, 0, r); rec.count("splits");
            rec.step([`Bölünme: ${x.k} yukarı çıkar, kalanlar iki düğüm olur.${p.keys.length === 1 ? " Yeni kök: ağaç bir kat yükseldi." : ""}`, `Split: ${x.k} moves up and the rest become two nodes.${p.keys.length === 1 ? " A new root: the tree has grown one level." : ""}`], { hit: [x.id], on: [w.id, r.id] }, "split");
            w = p;
          }
          return;
        }
        if (!found) { rec.step([`${k} ağaçta yok.`, `${k} is not in the tree.`], { focus: n.id }, "none"); return; }
        let w = n, at = i;
        if (n.kids.length) {
          way.push([n, i + 1]); let s = n.kids[i + 1]; while (s.kids.length) { way.push([s, 0]); s = s.kids[0]; }
          rec.step([`${k} yaprakta değil. Ardılı, sağdaki alt ağacın en küçüğü: ${s.keys[0].k}`, `${k} is not in a leaf. Its successor is the smallest key of the subtree to its right: ${s.keys[0].k}`], { gone: [n.keys[i].id], focus: s.id, on: [s.keys[0].id] }, "succ");
          n.keys[i] = { ...s.keys[0], id: n.keys[i].id }; w = s; at = 0;
          rec.step([`${n.keys[i].k} yukarı kopyalanır; silinecek olan artık yaprakta.`, `${n.keys[i].k} is copied up; what must go is now in a leaf.`], { hit: [n.keys[i].id], gone: [s.keys[0].id] }, "copy");
        }
        w.keys.splice(at, 1); rec.step(["Yapraktan çıkarıldı.", "Taken out of the leaf."], { focus: w.id }, "cut");
        while (w !== root && w.keys.length < A - 1) {
          const [p, j] = way.pop(), l = p.kids[j - 1], r = p.kids[j + 1];
          rec.step([`Eksik kaldı: ${w.keys.length} anahtar var, en az ${A - 1} gerek.`, `Underflow: ${w.keys.length} keys, at least ${A - 1} needed.`], { gone: [w.id], on: [l?.id, r?.id] }, "under");
          if (l && l.keys.length >= A) { const down = p.keys[j - 1], up = l.keys.pop(); p.keys[j - 1] = up; w.keys.unshift(down); if (l.kids.length) w.kids.unshift(l.kids.pop()); rec.count("transfers"); rec.step([`Aktarma: soldaki kardeşten ${up.k} yukarı, ${down.k} aşağı.`, `Transfer: from the left sibling ${up.k} goes up, ${down.k} comes down.`], { hit: [up.id, down.id], on: [l.id, w.id] }, "fromleft"); return; }
          if (r && r.keys.length >= A) { const down = p.keys[j], up = r.keys.shift(); p.keys[j] = up; w.keys.push(down); if (r.kids.length) w.kids.push(r.kids.shift()); rec.count("transfers"); rec.step([`Aktarma: sağdaki kardeşten ${up.k} yukarı, ${down.k} aşağı.`, `Transfer: from the right sibling ${up.k} goes up, ${down.k} comes down.`], { hit: [up.id, down.id], on: [r.id, w.id] }, "fromright"); return; }
          const at = l ? j - 1 : j, a = p.kids[at], [b] = p.kids.splice(at + 1, 1), [down] = p.keys.splice(at, 1);
          a.keys.push(down, ...b.keys); a.kids.push(...b.kids); rec.count("fusions");
          if (p === root && !p.keys.length) root = a;
          rec.step([`Birleşme: iki kardeş ve aralarındaki ${down.k} tek düğüm olur.${root === a ? " Kök boşaldı: ağaç bir kat alçaldı." : ""}`, `Fusion: the two siblings and the ${down.k} between them become one node.${root === a ? " The root is empty: the tree lost a level." : ""}`], { hit: [down.id], on: [a.id] }, "fuse");
          w = root === a ? a : p;
        }
      },
    };
  },
};

export const trie = {
  name: ["Trie", "Trie"], start: [["add", "bear"], ["add", "bell"], ["add", "bid"], ["add", "sell"], ["add", "stop"]],
  ops: { add: { name: ["Sözcük ekle", "Add a word"], args: ["w"], hint: ["stock"] }, find: { name: ["Ara", "Find"], args: ["w"], hint: ["bell"] }, remove: { name: ["Sil", "Remove"], args: ["w"], hint: ["bid"] } },
  show: { remove: ["delete"] },
  java: `class Trie {
  private static class Node {
    boolean word;                                        // ‹burada bir sözcük biter¦a word ends here›
    java.util.TreeMap<Character, Node> kids = new java.util.TreeMap<>();
  }
  private final Node root = new Node();

  void add(String w) {
    Node n = root;
    for (char c : w.toCharArray()) {
      if (!n.kids.containsKey(c)) n.kids.put(c, new Node());  //@new
      n = n.kids.get(c);                                 //@down
    }
    n.word = true;                                       //@mark
  }
  boolean find(String w) {
    Node n = root;
    for (char c : w.toCharArray()) {
      n = n.kids.get(c);                                 //@down
      if (n == null) return false;                       //@none
    }
    return n.word;                                       //@end
  }
  void remove(String w) { delete(root, w, 0); }
  /** ‹n artık gereksizse true¦true when n is no longer needed› */
  private boolean delete(Node n, String w, int i) {
    if (i == w.length()) n.word = false;                 //@unmark
    else {
      Node c = n.kids.get(w.charAt(i));                  //@down
      if (c == null) return false;                       //@none
      if (delete(c, w, i + 1)) n.kids.remove(w.charAt(i));    //@prune
    }
    return !n.word && n.kids.isEmpty();                  //@done
  }
  public String toString() { java.util.List<String> l = new java.util.ArrayList<>(); fill(root, "", l); return l.toString(); }
  private void fill(Node n, String s, java.util.List<String> l) {
    if (n.word) l.add(s);
    for (var e : n.kids.entrySet()) fill(e.getValue(), s + e.getKey(), l);
  }
}`,
  make() {
    const mk = (c = "") => ({ id: id("r"), c, word: false, kids: [] }), root = mk();
    const view = (m) => { const at = placeTree(root, (n) => n.kids, { dy: 46, gap: 12, width: () => 30 }), nodes = [], edges = []; for (const [n, p] of at) { nodes.push({ id: n.id, ...p, w: 30, h: 30, shape: "circle", text: n.c || "·", tone: `${toneOf(n.id, m) ?? ""}${n.word ? " word" : ""}`.trim() || undefined }); for (const c of n.kids) edges.push({ a: n.id, b: c.id, id: `e${c.id}`, tone: m.path?.includes(c.id) ? "on" : undefined }); } return { nodes, edges }; };
    const words = (n, s) => [...(n.word ? [s] : []), ...n.kids.flatMap((c) => words(c, s + c.c))];
    return {
      values: () => words(root, ""), view, root: () => root,
      run(op, [w], rec) {
        let n = root; const path = [root.id], way = [];
        for (const c of w) {
          let k = n.kids.find((x) => x.c === c); rec.count("letters");
          if (!k) {
            if (op !== "add") { rec.step([`“${c}” adında çocuk yok: “${w}” burada değil.`, `There is no child “${c}”: “${w}” is not here.`], { on: [n.id], path }, "none"); return; }
            k = mk(c); n.kids.push(k); n.kids.sort((a, b) => (a.c < b.c ? -1 : 1)); path.push(k.id); rec.count("nodes");
            rec.step([`“${c}” için yeni düğüm.`, `A new node for “${c}”.`], { fresh: [k.id], path }, "new");
          } else { path.push(k.id); rec.step([`“${c}” ile in.`, `Go down along “${c}”.`], { focus: k.id, path }, "down"); }
          way.push([n, k]); n = k;
        }
        if (op === "add") { n.word = true; rec.step([`Sözcük burada biter: “${w}”`, `The word ends here: “${w}”`], { hit: [n.id], path }, "mark"); return; }
        if (op === "find") { rec.step(n.word ? [`“${w}” trie'de var.`, `“${w}” is in the trie.`] : [`Yol var ama burada sözcük bitmiyor: “${w}” yalnızca bir önek.`, `The path exists but no word ends here: “${w}” is only a prefix.`], n.word ? { hit: [n.id], path } : { on: [n.id], path }, "end"); return; }
        const was = n.word; n.word = false;
        rec.step(was ? ["Sözcük işareti kalkar.", "The word mark goes."] : ["Burada sözcük bitmiyordu.", "No word ended here."], { on: [n.id], path }, "unmark");
        if (!was) return;
        while (way.length && !n.word && !n.kids.length) { const [p, k] = way.pop(); rec.step([`“${k.c}” artık hiçbir sözcüğe gerekmez.`, `“${k.c}” is no longer needed by any word.`], { gone: [k.id] }, "prune"); p.kids = p.kids.filter((x) => x !== k); n = p; }
        rec.step(["Bitti.", "Done."], {}, "done");
      },
    };
  },
};
