// Heap, binary search tree, AVL tree and red-black tree: operations as steps, next to the Java methods they follow.
import { placeBinary, toneOf } from "../../../shared/stage/record.js";

let uid = 0;
const LIST = `
  public String toString() { java.util.List<Integer> l = new java.util.ArrayList<>(); fill(root, l); return l.toString(); }
  private void fill(Node n, java.util.List<Integer> l) { if (n != null) { fill(n.left, l); l.add(n.key); fill(n.right, l); } }
}`;
const inorder = (n) => (n ? [...inorder(n.l), n.key, ...inorder(n.r)] : []);
export const height = (n) => (n ? 1 + Math.max(height(n.l), height(n.r)) : -1);
/** The picture of a binary tree; extra(n) adds to a node. */
export function treeScene(root, m = {}, extra = () => ({}), opts = {}) {
  const at = placeBinary(root, opts), nodes = [], edges = [];
  for (const [n, p] of at) {
    nodes.push({ id: n.id, ...p, shape: "circle", text: n.key, tone: toneOf(n.id, m), ...extra(n) });
    for (const c of [n.l, n.r]) if (c) edges.push({ a: n.id, b: c.id, id: `e${c.id}`, tone: m.link?.includes(c.id) ? "new" : m.path?.includes(c.id) ? "on" : undefined });
  }
  if (!root) nodes.push({ id: "empty", x: 60, y: 10, shape: "text", text: "∅" });
  return { nodes, edges };
}
const node = (key) => ({ id: `t${++uid}`, key, l: null, r: null });
const EMPTY = ["Boş ağaç.", "Empty tree."];

/** Walks down from the root and records every comparison → the path, the found node last (or null at its end). */
function descend(root, k, rec) {
  const path = [];
  let n = root;
  while (n) {
    path.push(n); rec.count("compares");
    const ids = path.map((x) => x.id);
    if (k === n.key) { rec.step([`${k} = ${n.key}: bulundu.`, `${k} = ${n.key}: found.`], { focus: n.id, hit: [n.id], path: ids }, "found"); return { path, n }; }
    rec.step(k < n.key ? [`${k} < ${n.key}: sola in.`, `${k} < ${n.key}: go left.`] : [`${k} > ${n.key}: sağa in.`, `${k} > ${n.key}: go right.`], { focus: n.id, path: ids }, k < n.key ? "left" : "right");
    n = k < n.key ? n.l : n.r;
  }
  return { path, n: null };
}

export const heap = {
  name: ["Yığın (heap)", "Heap"], start: [["add", 5], ["add", 9], ["add", 7], ["add", 15], ["add", 12], ["add", 20], ["add", 11]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [6] }, removeMin: { name: ["En küçüğü al", "Remove min"], args: [] } },
  show: { add: ["add", "up"], removeMin: ["removeMin", "down"] },
  java: `class IntHeap {
  private int[] a = new int[16];
  private int n;

  void add(int k) {
    if (n == a.length) a = java.util.Arrays.copyOf(a, 2 * n);
    a[n] = k;                                  //@put
    up(n++);
  }
  private void up(int i) {
    while (i > 0) {
      int p = (i - 1) / 2;                     // ‹ebeveyn¦parent›
      if (a[p] <= a[i]) return;                //@stop
      swap(i, p);                              //@up
      i = p;
    }                                          //@top
  }
  Integer removeMin() {
    if (n == 0) return null;                   //@none
    int min = a[0];                            //@min
    a[0] = a[--n];                             //@move
    down(0);
    return min;                                //@done
  }
  private void down(int i) {
    while (2 * i + 1 < n) {
      int c = 2 * i + 1;                       // ‹sol çocuk¦left child›
      if (c + 1 < n && a[c + 1] < a[c]) c++;   //@pick
      if (a[i] <= a[c]) return;                //@rest
      swap(i, c);                              //@down
      i = c;
    }                                          //@leaf
  }
  private void swap(int i, int j) { int x = a[i]; a[i] = a[j]; a[j] = x; }
  public String toString() { return java.util.Arrays.toString(java.util.Arrays.copyOf(a, n)); }
}`,
  make() {
    const a = [];
    const view = (m) => {
      const tree = (i) => (a[i] ? { ...a[i], i, l: tree(2 * i + 1), r: tree(2 * i + 2) } : null), root = tree(0), s = treeScene(root, m, () => ({}), { dx: 40, dy: 54 });
      const deep = Math.max(0, Math.floor(Math.log2(a.length || 1))), y = deep * 54 + 70, W = 38, x0 = Math.max(0, ((a.length - 1) * 40) / 2 - ((a.length - 1) * W) / 2);
      a.forEach((it, i) => { s.nodes.push({ id: `c${i}`, x: x0 + i * W, y, w: W, h: 34, shape: "cell", text: "", sub: String(i), tone: "slot" }); });
      a.forEach((it, i) => { s.nodes.push({ id: `a${it.id}`, x: x0 + i * W, y, w: W - 7, h: 27, shape: "cell", text: it.key, tone: toneOf(it.id, m) ?? "chip" }); });
      return s;
    };
    const swap = (i, j, rec) => { [a[i], a[j]] = [a[j], a[i]]; rec.count("swaps"); };
    return {
      values: () => a.map((x) => x.key), view,
      ok: () => a.every((x, i) => !i || a[(i - 1) >> 1].key <= x.key),
      load(keys) { a.length = 0; a.push(...keys.map(node)); },
      down(i, rec) {
        for (;;) {
          let c = 2 * i + 1;
          if (c >= a.length) { rec.step(["Yaprağa indi. Bitti.", "It has reached a leaf. Done."], { hit: [a[i].id] }, "leaf"); return; }
          if (c + 1 < a.length) { rec.count("compares"); if (a[c + 1].key < a[c].key) c++; }
          rec.count("compares");
          rec.step([`Küçük olan çocuk: ${a[c].key}`, `The smaller child: ${a[c].key}`], { focus: a[c].id, fresh: [a[i].id] }, "pick");
          if (a[i].key <= a[c].key) { rec.step([`${a[i].key} ≤ ${a[c].key}: yerinde kalır.`, `${a[i].key} ≤ ${a[c].key}: it stays.`], { hit: [a[i].id] }, "rest"); return; }
          swap(i, c, rec); rec.step([`${a[c].key} > ${a[i].key}: yer değiştirirler, aşağı iner.`, `${a[c].key} > ${a[i].key}: they swap, it sinks.`], { fresh: [a[c].id] }, "down"); i = c;
        }
      },
      run(op, [k], rec) {
        if (op === "add") {
          const it = node(k); a.push(it); let i = a.length - 1;
          rec.step([`${k} ilk boş yere konur: ${i} numaralı hücre. Biçim korundu, sıra bozulmuş olabilir.`, `${k} goes to the first free place: cell ${i}. The shape is kept, the order may be broken.`], { fresh: [it.id] }, "put");
          while (i > 0) {
            const p = (i - 1) >> 1; rec.count("compares");
            if (a[p].key <= k) { rec.step([`Ebeveyn ${a[p].key} ≤ ${k}: dur.`, `Parent ${a[p].key} ≤ ${k}: stop.`], { focus: a[p].id, hit: [it.id] }, "stop"); return; }
            const old = a[p]; rec.step([`Ebeveyn ${old.key} > ${k}`, `Parent ${old.key} > ${k}`], { focus: old.id, fresh: [it.id] }, "stop");
            swap(i, p, rec); rec.step(["Yer değiştirirler, yukarı çıkar.", "They swap, it moves up."], { fresh: [it.id] }, "up"); i = p;
          }
          rec.step(["Köke ulaştı: yeni en küçük.", "It has reached the root: the new minimum."], { hit: [it.id] }, "top");
          return;
        }
        if (!a.length) { rec.step(["Boş: null döner.", "Empty: null is returned."], {}, "none"); return; }
        rec.step([`En küçük hep köktedir: ${a[0].key}`, `The minimum is always at the root: ${a[0].key}`], { gone: [a[0].id] }, "min");
        const last = a.pop();
        if (!a.length) { rec.step(["Yığın boşaldı.", "The heap is empty now."], {}, "move"); return; }
        a[0] = last; rec.step([`Son öğe (${last.key}) köke taşınır: biçim korunur.`, `The last item (${last.key}) moves to the root: the shape is kept.`], { fresh: [last.id] }, "move");
        this.down(0, rec);
      },
    };
  },
};

export const bst = {
  name: ["İkili arama ağacı", "Binary search tree"], start: [["add", 44], ["add", 17], ["add", 78], ["add", 32], ["add", 50], ["add", 88], ["add", 48], ["add", 62]],
  ops: { find: { name: ["Ara", "Find"], args: ["k"], hint: [62] }, add: { name: ["Ekle", "Insert"], args: ["k"], hint: [54] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [44] } },
  show: { remove: ["remove"] },
  java: `class IntTree {
  private static class Node { int key; Node left, right; Node(int key) { this.key = key; } }
  private Node root;

  boolean find(int k) {
    Node n = root;
    while (n != null) {
      if (k == n.key) return true;             //@found
      n = k < n.key ? n.left : n.right;        //@left,right
    }
    return false;                              //@none
  }
  void add(int k) {
    if (root == null) { root = new Node(k); return; }                          //@root
    Node n = root;
    while (k != n.key) {                                                       //@found
      if (k < n.key) {
        if (n.left == null) n.left = new Node(k);                              //@newleft
        n = n.left;                                                            //@left
      } else {
        if (n.right == null) n.right = new Node(k);                            //@newright
        n = n.right;                                                           //@right
      }
    }
  }
  void remove(int k) {
    Node up = null, n = root;
    while (n != null && n.key != k) {
      up = n;
      n = k < n.key ? n.left : n.right;        //@left,right
    }
    if (n == null) return;                     //@none
    if (n.left != null && n.right != null) {   //@found
      Node s = n.right;                        // ‹ardıl: sağdakinin en solu¦successor: leftmost on the right›
      up = n;                                  //@succ
      while (s.left != null) { up = s; s = s.left; }   //@succleft
      n.key = s.key;                           //@copy
      n = s;
    }
    Node child = n.left != null ? n.left : n.right;    //@child
    if (up == null) root = child;              //@cut
    else if (up.left == n) up.left = child;
    else up.right = child;
  }
${LIST.slice(1)}`,
  make() {
    let root = null;
    return {
      values: () => inorder(root), view: (m) => treeScene(root, m), root: () => root,
      run(op, [k], rec) {
        const none = () => rec.step([`${k} ağaçta yok.`, `${k} is not in the tree.`], {}, "none");
        if (op === "add" && !root) { root = node(k); rec.step(["Ağaç boştu: kök oldu.", "The tree was empty: it becomes the root."], { fresh: [root.id] }, "root"); return; }
        if (!root) { rec.step(EMPTY, {}, "none"); return; }
        const { path, n } = descend(root, k, rec);
        if (op === "find") { if (!n) none(); return; }
        if (op === "add") {
          if (n) return;
          const p = path.at(-1), it = node(k);
          if (k < p.key) p.l = it; else p.r = it;
          rec.step([`Arama burada bitti, yeni düğüm buraya asılır: ${p.key} düğümünün ${k < p.key ? "solu" : "sağı"}.`, `The search ended here, so the new node hangs here: to the ${k < p.key ? "left" : "right"} of ${p.key}.`], { fresh: [it.id], link: [it.id] }, k < p.key ? "newleft" : "newright");
          return;
        }
        if (!n) { none(); return; }
        let target = n, up = path.at(-2) ?? null;
        if (n.l && n.r) {
          let s = n.r; up = n;
          rec.step([`İki çocuğu var. Ardılını buluruz: bir kez sağa…`, "It has two children. Find its successor: once to the right…"], { focus: s.id, gone: [n.id] }, "succ");
          while (s.l) { up = s; s = s.l; rec.step(["…sonra hep sola.", "…then left as far as it goes."], { focus: s.id, gone: [n.id] }, "succleft"); }
          n.key = s.key; target = s;
          rec.step([`${s.key} yukarı kopyalanır. Şimdi silinecek olan, en çok bir çocuğu olan eski düğüm.`, `${s.key} is copied up. Now the old node has to go, and it has at most one child.`], { hit: [n.id], gone: [s.id] }, "copy");
        }
        const child = target.l ?? target.r;
        rec.step(child ? [`Tek çocuğu var: ${child.key} onun yerine geçer.`, `It has one child: ${child.key} takes its place.`] : ["Çocuğu yok: koparılır.", "It has no children: cut it off."], { gone: [target.id], ...(child ? { on: [child.id] } : {}) }, "child");
        if (!up) root = child; else if (up.l === target) up.l = child; else up.r = child;
        rec.step([`Bitti. Yükseklik ${height(root)}.`, `Done. The height is ${height(root)}.`], child ? { hit: [child.id] } : {}, "cut");
      },
    };
  },
};

export const avl = {
  name: ["AVL ağacı", "AVL tree"], start: [["add", 44], ["add", 17], ["add", 78], ["add", 32], ["add", 50], ["add", 88], ["add", 48], ["add", 62]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [54] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [32] } },
  show: { add: ["insert", "balance"], remove: ["delete", "balance"] },
  java: `class IntAvl {
  private static class Node { int key, h; Node left, right; Node(int key) { this.key = key; } }
  private Node root;
  void add(int k) { root = insert(root, k); }
  void remove(int k) { root = delete(root, k); }

  private Node insert(Node n, int k) {
    if (n == null) return new Node(k);                         //@new
    if (k < n.key) n.left = insert(n.left, k);                 //@left
    else if (k > n.key) n.right = insert(n.right, k);          //@right,found
    return balance(n);
  }
  private Node balance(Node n) {
    if (h(n.left) - h(n.right) > 1) {                          //@heavyleft
      if (h(n.left.left) < h(n.left.right)) n.left = rotateLeft(n.left);       //@firstleft
      return rotateRight(n);                                   //@turnright
    }
    if (h(n.right) - h(n.left) > 1) {                          //@heavyright
      if (h(n.right.right) < h(n.right.left)) n.right = rotateRight(n.right);  //@firstright
      return rotateLeft(n);                                    //@turnleft
    }
    n.h = 1 + Math.max(h(n.left), h(n.right));                 //@height
    return n;
  }
  private static int h(Node n) { return n == null ? -1 : n.h; }
  private Node rotateRight(Node z) {
    Node y = z.left;
    z.left = y.right;
    y.right = balance(z);
    return balance(y);
  }
  private Node rotateLeft(Node z) {
    Node y = z.right;
    z.right = y.left;
    y.left = balance(z);
    return balance(y);
  }
  private Node delete(Node n, int k) {
    if (n == null) return null;                                //@none
    if (k < n.key) n.left = delete(n.left, k);                 //@left
    else if (k > n.key) n.right = delete(n.right, k);          //@right
    else if (n.left == null) return n.right;                   //@found,cut
    else if (n.right == null) return n.left;
    else {
      Node s = n.right;
      while (s.left != null) s = s.left;                       //@succ
      n.key = s.key;                                           //@copy
      n.right = delete(n.right, s.key);
    }
    return balance(n);
  }
${LIST.slice(1)}`,
  make() {
    let root = null;
    const upd = (n) => { n.h = height(n); };
    const swapIn = (up, old, now) => { if (!up) root = now; else if (up.l === old) up.l = now; else up.r = now; };
    const right = (z, up) => { const y = z.l; z.l = y.r; y.r = z; swapIn(up, z, y); upd(z); upd(y); return y; }, left = (z, up) => { const y = z.r; z.r = y.l; y.l = z; swapIn(up, z, y); upd(z); upd(y); return y; };
    /** From the bottom of the path up to the root. */
    const climb = (path, rec) => {
      for (let i = path.length - 1; i >= 0; i--) {
        const z = path[i], up = path[i - 1] ?? null, d = height(z.l) - height(z.r);
        rec.count("checks");
        if (Math.abs(d) < 2) { const old = z.h; upd(z); rec.step([`${z.key}: sol yükseklik ${height(z.l)}, sağ ${height(z.r)}. Dengeli.${old !== z.h ? ` Yüksekliği ${z.h} oldu.` : ""}`, `${z.key}: left height ${height(z.l)}, right ${height(z.r)}. Balanced.${old !== z.h ? ` Its height is now ${z.h}.` : ""}`], { focus: z.id }, "height"); continue; }
        const L = d > 0, y = L ? z.l : z.r, inner = L ? y.r : y.l, outer = L ? y.l : y.r;
        rec.step([`${z.key} dengesiz: sol yükseklik ${height(z.l)}, sağ ${height(z.r)}.`, `${z.key} is out of balance: left height ${height(z.l)}, right ${height(z.r)}.`], { gone: [z.id], focus: z.id, on: [y.id] }, L ? "heavyleft" : "heavyright");
        if (height(outer) < height(inner)) {
          if (L) left(y, z); else right(y, z);
          rec.count("rotations");
          rec.step([`Ağır taraf içeride (zikzak): önce ${y.key} çevresinde bir dönüş, ${inner.key} yukarı.`, `The heavy side is inside (zigzag): first a rotation at ${y.key}, ${inner.key} moves up.`], { on: [z.id, y.id, inner.id] }, L ? "firstleft" : "firstright");
        }
        const top = L ? right(z, up) : left(z, up);
        rec.count("rotations");
        rec.step([`${z.key} çevresinde dönüş: ${top.key} yukarı çıkar, ${z.key} iner. Sıra bozulmaz.`, `A rotation at ${z.key}: ${top.key} moves up, ${z.key} moves down. The order is kept.`], { hit: [top.id], on: [top.l?.id, top.r?.id] }, L ? "turnright" : "turnleft");
      }
    };
    return {
      values: () => inorder(root), view: (m) => treeScene(root, m, (n) => ({ sub: `h=${n.h ?? 0}` }), { dx: 46, dy: 64 }), root: () => root,
      ok: () => { const go = (n) => !n || (Math.abs(height(n.l) - height(n.r)) < 2 && n.h === height(n) && go(n.l) && go(n.r)); return go(root); },
      run(op, [k], rec) {
        const { path, n } = root ? descend(root, k, rec) : { path: [], n: null };
        if (op === "add") {
          if (n) return;
          const it = Object.assign(node(k), { h: 0 }), p = path.at(-1);
          if (!p) root = it; else if (k < p.key) p.l = it; else p.r = it;
          rec.step([`Önce sıradan bir ekleme: ${k}`, `First an ordinary insertion: ${k}`], { fresh: [it.id], link: [it.id] }, "new");
          climb(path, rec);
          return;
        }
        if (!n) { rec.step([`${k} ağaçta yok.`, `${k} is not in the tree.`], {}, "none"); return; }
        let target = n, way = path;
        if (n.l && n.r) {
          let s = n.r; way = [...path]; while (s.l) { way.push(s); s = s.l; }
          rec.step([`İki çocuğu var; ardılı ${s.key}.`, `It has two children; its successor is ${s.key}.`], { gone: [n.id], focus: s.id }, "succ");
          n.key = s.key; target = s; way.push(s);
          rec.step([`${s.key} yukarı kopyalanır, eski düğüm silinir.`, `${s.key} is copied up, the old node goes.`], { hit: [n.id], gone: [s.id] }, "copy");
        }
        const up = way.at(-2) ?? null; swapIn(up, target, target.l ?? target.r);
        rec.step(["Düğüm çıktı. Şimdi yukarı doğru denge denetlenir.", "The node is out. Now check the balance on the way up."], {}, "cut");
        climb(way.slice(0, -1), rec);
      },
    };
  },
};

export const redblack = {
  name: ["Kırmızı–siyah ağaç", "Red-black tree"], start: [["add", 4], ["add", 7], ["add", 12], ["add", 15], ["add", 3], ["add", 5], ["add", 14], ["add", 18]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["k"], hint: [16] }, remove: { name: ["Sil", "Remove"], args: ["k"], hint: [3] } },
  show: { add: ["add", "fixRed"], remove: ["remove", "fixBlack"] },
  java: `class IntRedBlack {
  private static class Node { int key; boolean red = true; Node up, left, right; Node(int key, Node up) { this.key = key; this.up = up; } }
  private Node root;

  void add(int k) {
    Node p = null, n = root;
    while (n != null && n.key != k) { p = n; n = k < n.key ? n.left : n.right; }   //@left,right
    if (n != null) return;                                     //@found
    Node z = new Node(k, p);                                   //@new
    if (p == null) root = z; else if (k < p.key) p.left = z; else p.right = z;
    fixRed(z);
  }
  private void fixRed(Node z) {
    while (red(z.up)) {
      Node p = z.up, g = p.up, u = p == g.left ? g.right : g.left;
      if (red(u)) {                                            //@double
        p.red = u.red = false;                                 //@recolor
        g.red = true;
        z = g;                                                 // ‹sorun yukarı taşındı¦the problem moved up›
      } else {
        if ((z == p.left) != (p == g.left)) { rotate(z); p = z; }              //@inner
        rotate(p);                                             //@outer
        p.red = false;
        g.red = true;
        break;
      }
    }
    root.red = false;                                          //@root
  }
  private static boolean red(Node n) { return n != null && n.red; }
  /** ‹x, ebeveyninin yerine çıkar¦x moves up into the place of its parent› */
  private void rotate(Node x) {
    Node p = x.up, g = p.up;
    if (x == p.left) { p.left = x.right; if (x.right != null) x.right.up = p; x.right = p; }
    else { p.right = x.left; if (x.left != null) x.left.up = p; x.left = p; }
    p.up = x; x.up = g;
    if (g == null) root = x; else if (g.left == p) g.left = x; else g.right = x;
  }
  void remove(int k) {
    Node n = root;
    while (n != null && n.key != k) n = k < n.key ? n.left : n.right;             //@left,right
    if (n == null) return;                                     //@none
    if (n.left != null && n.right != null) {                   //@found
      Node s = n.right;
      while (s.left != null) s = s.left;                       //@succ
      n.key = s.key; n = s;                                    //@copy
    }
    Node c = n.left != null ? n.left : n.right, p = n.up;
    if (c != null) c.up = p;
    if (p == null) root = c; else if (p.left == n) p.left = c; else p.right = c;  //@cut
    if (n.red) return;                                         //@wasred
    if (red(c)) c.red = false;                                 //@childred
    else if (p != null) fixBlack(c, p);
  }
  private void fixBlack(Node x, Node p) {
    while (p != null && !red(x)) {
      Node s = x == p.left ? p.right : p.left;                 // ‹kardeş¦sibling›
      if (red(s)) {                                            //@case3
        rotate(s); s.red = false; p.red = true;
      } else if (!red(s.left) && !red(s.right)) {              //@case2
        s.red = true;
        x = p; p = p.up;
      } else {                                                 //@case1
        boolean l = s == p.left;
        Node r = l ? (red(s.left) ? s.left : s.right) : (red(s.right) ? s.right : s.left);
        Node m = (r == s.left) == l ? s : r;                   // ‹ortadaki¦the middle one›
        if (m == r) rotate(r);
        rotate(m);
        m.red = p.red; p.red = false; (m == r ? s : r).red = false;
        return;
      }
    }
    if (x != null) x.red = false;                              //@absorb
  }
${LIST.slice(1)}`,
  make() {
    let root = null;
    const red = (n) => !!n?.red, up = new Map();
    const set = (c, p) => { if (c) up.set(c, p); };
    const rotate = (x, rec) => {
      const p = up.get(x), g = up.get(p) ?? null; rec.count("rotations");
      if (x === p.l) { p.l = x.r; set(x.r, p); x.r = p; } else { p.r = x.l; set(x.l, p); x.l = p; }
      up.set(p, x); up.set(x, g);
      if (!g) root = x; else if (g.l === p) g.l = x; else g.r = x;
    };
    const view = (m) => treeScene(root, m, (n) => ({ tone: `${n.red ? "red" : "black"} ${toneOf(n.id, m) ?? ""}`, ...(m.twice === n.id ? { sub: "×2" } : {}) }));
    return {
      values: () => inorder(root), view, root: () => root,
      ok: () => { let good = !red(root); const go = (n) => { if (!n) return 0; if (n.red && (red(n.l) || red(n.r))) good = false; const a = go(n.l), b = go(n.r); if (a !== b) good = false; return a + (n.red ? 0 : 1); }; go(root); return good; },
      run(op, [k], rec) {
        const { path, n } = root ? descend(root, k, rec) : { path: [], n: null };
        if (op === "add") {
          if (n) return;
          let z = Object.assign(node(k), { red: true }); const p0 = path.at(-1) ?? null;
          up.set(z, p0); if (!p0) root = z; else if (k < p0.key) p0.l = z; else p0.r = z;
          rec.step([`${k} kırmızı olarak eklenir: siyah derinlikler değişmez.`, `${k} is added red: no black depth changes.`], { fresh: [z.id] }, "new");
          while (red(up.get(z))) {
            const p = up.get(z), g = up.get(p), u = p === g.l ? g.r : g.l;
            if (red(u)) {
              rec.step([`Çift kırmızı: ${p.key} ve ${z.key}. Amca ${u.key} de kırmızı.`, `Double red: ${p.key} and ${z.key}. The uncle ${u.key} is red too.`], { on: [z.id, p.id, u.id], focus: u.id }, "double");
              p.red = u.red = false; g.red = true; rec.count("recolorings");
              rec.step([`Yeniden boyama: ${p.key} ile ${u.key} siyah, ${g.key} kırmızı. (2,4) ağacında bir bölünme. Sorun ${g.key} düğümüne taşınabilir.`, `Recolour: ${p.key} and ${u.key} black, ${g.key} red. A split in the (2,4) tree. The problem may move up to ${g.key}.`], { on: [g.id, p.id, u.id] }, "recolor");
              z = g; continue;
            }
            rec.step([`Çift kırmızı: ${p.key} ve ${z.key}. Amca ${u ? `${u.key} ` : ""}siyah: yeniden yapılandırma.`, `Double red: ${p.key} and ${z.key}. The uncle ${u ? `${u.key} ` : ""}is black: restructure.`], { on: [z.id, p.id, g.id], focus: z.id }, "double");
            let top = p;
            if ((z === p.l) !== (p === g.l)) { rotate(z, rec); top = z; rec.step([`Zikzak: önce ${z.key}, ${p.key} üzerine çıkar.`, `Zigzag: first ${z.key} moves above ${p.key}.`], { on: [z.id, p.id, g.id] }, "inner"); }
            rotate(top, rec); top.red = false; g.red = true; rec.count("recolorings");
            rec.step([`Üçünün ortancası ${top.key} yukarı çıkar ve siyah olur; ötekiler kırmızı. Bitti.`, `${top.key}, the middle one of the three, moves up and turns black; the others are red. Done.`], { hit: [top.id], on: [top.l.id, top.r.id] }, "outer");
            break;
          }
          if (root.red) { root.red = false; rec.step(["Kök hep siyahtır.", "The root is always black."], { hit: [root.id] }, "root"); }
          return;
        }
        if (!n) { rec.step([`${k} ağaçta yok.`, `${k} is not in the tree.`], {}, "none"); return; }
        let d = n;
        if (n.l && n.r) {
          let s = n.r; while (s.l) s = s.l;
          rec.step([`İki çocuğu var; ardılı ${s.key}.`, `It has two children; its successor is ${s.key}.`], { gone: [n.id], focus: s.id }, "succ");
          n.key = s.key; d = s;
          rec.step([`${s.key} yukarı kopyalanır (renk yerinde kalır), eski düğüm silinir.`, `${s.key} is copied up (the colour stays), the old node goes.`], { hit: [n.id], gone: [s.id] }, "copy");
        }
        const c = d.l ?? d.r; let p = up.get(d) ?? null, x = c;
        set(c, p); if (!p) root = c; else if (p.l === d) p.l = c; else p.r = c;
        rec.step(d.red ? ["Silinen düğüm kırmızıydı: hiçbir kural bozulmadı.", "The removed node was red: no rule is broken."] : ["Silinen düğüm siyahtı: bu yolda bir siyah eksildi.", "The removed node was black: this path lost one black."], {}, "cut");
        if (d.red) return;
        if (red(c)) { c.red = false; rec.step([`Yerine geçen ${c.key} kırmızıydı: siyaha boyanır, eksik kapanır.`, `Its replacement ${c.key} was red: paint it black and the gap is closed.`], { hit: [c.id] }, "childred"); return; }
        while (p && !red(x)) {
          const s = x === p.l ? p.r : p.l, side = [`${p.key} düğümünün ${x === p.l ? "solunda" : "sağında"} bir siyah eksik.`, `One black is missing to the ${x === p.l ? "left" : "right"} of ${p.key}.`];
          if (red(s)) {
            rec.step([`${side[0]} Kardeş ${s.key} kırmızı.`, `${side[1]} The sibling ${s.key} is red.`], { on: [p.id], focus: s.id }, "case3");
            rotate(s, rec); s.red = false; p.red = true; rec.count("recolorings");
            rec.step([`Düzeltme: ${s.key} yukarı çıkar, renkler değişir. Artık kardeş siyah; öteki durumlardan biriyle sürer.`, `Adjust: ${s.key} moves up, colours swap. Now the sibling is black; go on with one of the other cases.`], { on: [s.id, p.id] }, "case3");
            continue;
          }
          if (!red(s.l) && !red(s.r)) {
            rec.step([`${side[0]} Kardeş ${s.key} siyah, çocuklarında kırmızı yok.`, `${side[1]} The sibling ${s.key} is black, with no red child.`], { on: [p.id], focus: s.id }, "case2");
            s.red = true; rec.count("recolorings");
            rec.step([`${s.key} kırmızı olur: iki taraf eşitlendi, eksik ${p.key} düğümüne taşındı. (2,4) ağacında birleşme.`, `${s.key} turns red: both sides are even, the gap moved up to ${p.key}. A fusion in the (2,4) tree.`], { on: [p.id, s.id] }, "case2");
            x = p; p = up.get(p) ?? null; continue;
          }
          const l = s === p.l, r = l ? (red(s.l) ? s.l : s.r) : (red(s.r) ? s.r : s.l);
          rec.step([`${side[0]} Kardeş ${s.key} siyah ve kırmızı çocuğu var: ${r.key}. Ödünç alınabilir.`, `${side[1]} The sibling ${s.key} is black and has a red child: ${r.key}. We can borrow.`], { on: [p.id, s.id], focus: r.id }, "case1");
          const mid = (r === s.l) === l ? s : r;
          if (mid === r) rotate(r, rec);
          rotate(mid, rec); mid.red = p.red; p.red = false; (mid === r ? s : r).red = false; rec.count("recolorings");
          rec.step([`${mid.key} yukarı çıkar ve ${p.key} düğümünün eski rengini alır; iki çocuğu siyah. (2,4) ağacında aktarma. Bitti.`, `${mid.key} moves up and takes the old colour of ${p.key}; its two children are black. A transfer in the (2,4) tree. Done.`], { hit: [mid.id], on: [mid.l.id, mid.r.id] }, "case1");
          return;
        }
        if (x) { const was = x.red; x.red = false; rec.step(was ? [`${x.key} kırmızıydı, siyah olur: eksik kapandı.`, `${x.key} was red and turns black: the gap is closed.`] : ["Eksik köke ulaştı: bütün yollar bir siyah kısaldı, kural sağlanıyor.", "The gap reached the root: every path is one black shorter, and the rules hold."], { hit: [x.id] }, "absorb"); }
      },
    };
  },
};
