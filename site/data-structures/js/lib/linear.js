// Arrays, linked lists, stack and queue: each operation as steps, next to the Java method it follows line by line.
import { toneOf } from "../../../shared/stage/record.js";

let uid = 0;
const item = (v) => ({ v, id: `v${++uid}` });
const W = 48;
const frame = (n, { x = 0, y = 0, id = "c", index = true } = {}) => Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, x: x + i * W, y, w: W, h: 40, shape: "cell", text: "", sub: index ? String(i) : null, tone: "slot" }));
const chip = (it, i, marks, { x = 0, y = 0 } = {}) => ({ id: it.id, x: x + i * W, y, w: W - 8, h: 32, shape: "cell", text: it.v, tone: toneOf(it.id, marks) ?? "chip" });
const pointer = (id, text, x, y) => ({ id, x, y, shape: "text", text });

export const array = {
  name: ["Dizi", "Array"], capacity: 9, start: [["add", 0, 12], ["add", 1, 25], ["add", 2, 31], ["add", 3, 48], ["add", 4, 60]],
  ops: { add: { name: ["Ekle", "Insert"], args: ["i", "e"], hint: [1, 20] }, remove: { name: ["Sil", "Remove"], args: ["i"], hint: [1] } },
  java: `class IntArray {
  private final int[] a = new int[9];
  private int n;                       // ‹dolu hücre sayısı¦number of cells in use›

  void add(int i, int e) {
    if (i < 0 || i > n || n == a.length)
      throw new IllegalArgumentException("" + i);  //@bad
    for (int k = n - 1; k >= i; k--)
      a[k + 1] = a[k];                 //@shift
    a[i] = e;                          //@put
    n++;                               //@size
  }
  int remove(int i) {
    if (i < 0 || i >= n)
      throw new IllegalArgumentException("" + i);  //@bad
    int e = a[i];                      //@take
    for (int k = i; k < n - 1; k++)
      a[k] = a[k + 1];                 //@shift
    n--;                               //@size
    return e;
  }
  public String toString() { return java.util.Arrays.toString(java.util.Arrays.copyOf(a, n)); }
}`,
  make() {
    const a = [], N = 9;
    let held = null;
    return {
      values: () => a.filter(Boolean).map((x) => x.v),
      view: (m) => ({ nodes: [...frame(N), ...a.flatMap((it, i) => (it ? [chip(it, i, m)] : [])), ...(held ? [{ ...chip(held.it, held.i, m, { y: -56 }) }] : [])], edges: [] }),
      run(op, [i, v], rec) {
        const n = a.length;
        if (op === "add") {
          if (i < 0 || i > n || n === N) { rec.step([n === N ? "Dizi dolu." : `Sıra numarası 0 ile ${n} arasında olmalı.`, n === N ? "The array is full." : `The index must be between 0 and ${n}.`], {}, "bad"); return; }
          held = { it: item(v), i };
          rec.step([`${v}, ${i} numaralı hücreye girecek. Önce sağındakiler yer açmalı.`, `${v} will go into cell ${i}. First the ones to its right must make room.`], { fresh: [held.it.id] });
          for (let k = n - 1; k >= i; k--) { const it = a[k]; a[k + 1] = it; a[k] = null; rec.count("moves"); rec.step([`${it.v} bir sağa kopyalandı: a[${k + 1}] = a[${k}]`, `${it.v} copied one to the right: a[${k + 1}] = a[${k}]`], { focus: it.id, fresh: [held.it.id] }, "shift"); }
          a[i] = held.it; held = null; rec.count("moves");
          rec.step([`Boşalan yere ${v} yazıldı.`, `${v} is written into the gap.`], { fresh: [a[i].id] }, "put");
          rec.step([`n = ${a.length}. ${n - i} öğe kaydı.`, `n = ${a.length}. ${n - i} items were shifted.`], {}, "size");
          return;
        }
        if (i < 0 || i >= n) { rec.step([`Bu sırada öğe yok.`, "There is no item at that index."], {}, "bad"); return; }
        const gone = a[i];
        rec.step([`${gone.v} çıkarılacak.`, `${gone.v} will be removed.`], { gone: [gone.id] }, "take");
        a[i] = null; held = { it: gone, i };
        for (let k = i; k < n - 1; k++) { const it = a[k + 1]; a[k] = it; a[k + 1] = null; rec.count("moves"); rec.step([`${it.v} bir sola kopyalandı: a[${k}] = a[${k + 1}]`, `${it.v} copied one to the left: a[${k}] = a[${k + 1}]`], { focus: it.id, gone: [gone.id] }, "shift"); }
        a.length = n - 1; held = null;
        rec.step([`n = ${a.length}. ${n - 1 - i} öğe kaydı.`, `n = ${a.length}. ${n - 1 - i} items were shifted.`], {}, "size");
      },
    };
  },
};

export const dynamic = {
  name: ["Büyüyen dizi", "Growing array"], start: [["push", 7], ["push", 3], ["push", 9]],
  ops: { push: { name: ["Sona ekle", "Add at the end"], args: ["e"], hint: [5] }, pop: { name: ["Sondan sil", "Remove last"], args: [] } },
  java: `class IntList {
  private int[] a = new int[1];
  private int n;

  void push(int e) {
    if (n == a.length) {
      int[] b = new int[2 * a.length];             //@new
      for (int i = 0; i < n; i++) b[i] = a[i];     //@copy
      a = b;                                       //@swap
    }
    a[n++] = e;                                    //@put
  }
  int pop() {
    if (n == 0) throw new IllegalStateException(); //@bad
    return a[--n];                                 //@take
  }
  public String toString() { return java.util.Arrays.toString(java.util.Arrays.copyOf(a, n)); }
}`,
  make() {
    let a = [], cap = 1, b = null, bcap = 0;
    return {
      values: () => a.map((x) => x.v), capacity: () => cap,
      view: (m) => ({ nodes: [...frame(cap), ...a.flatMap((it, i) => (it ? [chip(it, i, m)] : [])), ...(b ? [...frame(bcap, { y: 84, id: "b" }), ...b.map((it, i) => chip(it, i, m, { y: 84 }))] : []), pointer("a", "a", -44, 0), ...(b ? [pointer("b", "b", -44, 84)] : [])], edges: [] }),
      run(op, [v], rec) {
        if (op === "pop") {
          if (!a.length) { rec.step(["Dizi boş.", "The array is empty."], {}, "bad"); return; }
          rec.step([`Son öğe: ${a.at(-1).v}`, `The last item: ${a.at(-1).v}`], { gone: [a.at(-1).id] }, "take"); a.pop();
          rec.step([`n = ${a.length}. Kapasite ${cap} olarak kaldı.`, `n = ${a.length}. The capacity is still ${cap}.`], {}, "take");
          return;
        }
        if (a.length === cap) {
          b = []; bcap = 2 * cap;
          rec.step([`Yer yok (n = kapasite = ${cap}). İki kat büyük bir dizi açılır: ${bcap}`, `No room (n = capacity = ${cap}). Make an array twice as large: ${bcap}`], {}, "new");
          for (let i = 0; i < cap; i++) { const it = a[i]; a[i] = null; b.push(it); rec.count("copies"); rec.step([`b[${i}] = a[${i}]`, `b[${i}] = a[${i}]`], { focus: it.id }, "copy"); }
          a = b; cap = bcap; b = null;
          rec.step(["a artık yeni diziyi gösterir; eskisini çöp toplayıcı alır.", "a now refers to the new array; the garbage collector takes the old one."], {}, "swap");
        }
        a.push(item(v)); rec.count("writes");
        rec.step([`${v} yazıldı. n = ${a.length}, kapasite = ${cap}`, `${v} is written. n = ${a.length}, capacity = ${cap}`], { fresh: [a.at(-1).id] }, "put");
      },
    };
  },
};

const GAP = 98;
export const singly = {
  name: ["Tek bağlı liste", "Singly linked list"], start: [["addLast", 10], ["addLast", 20], ["addLast", 30]],
  ops: { addFirst: { name: ["Başa ekle", "Add first"], args: ["e"], hint: [5] }, addLast: { name: ["Sona ekle", "Add last"], args: ["e"], hint: [40] }, removeFirst: { name: ["Baştan sil", "Remove first"], args: [] }, removeLast: { name: ["Sondan sil", "Remove last"], args: [] } },
  java: `class IntChain {
  private static class Node {
    int item; Node next;
    Node(int item, Node next) { this.item = item; this.next = next; }
  }
  private Node head, tail;

  void addFirst(int e) {
    head = new Node(e, head);          //@new,link
    if (tail == null) tail = head;     //@fix
  }
  void addLast(int e) {
    Node x = new Node(e, null);        //@new
    if (head == null) head = x;        //@empty
    else tail.next = x;                //@link
    tail = x;                          //@fix
  }
  Integer removeFirst() {
    if (head == null) return null;     //@none
    int e = head.item;                 //@take
    head = head.next;                  //@link
    if (head == null) tail = null;     //@fix
    return e;
  }
  Integer removeLast() {
    if (head == null) return null;     //@none
    if (head == tail) return removeFirst();       //@one
    Node p = head;                     //@start
    while (p.next != tail) p = p.next; //@walk
    int e = tail.item;                 //@take
    p.next = null;                     //@link
    tail = p;                          //@fix
    return e;
  }
  public String toString() {
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (Node p = head; p != null; p = p.next) l.add(p.item);
    return l.toString();
  }
}`,
  make() {
    // list: the chain from head; loose: a node beside it; links override the picture while pointers change
    let list = [], tail = null, loose = null, headTo, cut = null, p = null;
    const view = (m) => {
      const nodes = [], edges = [], at = (it, i, y = 0) => ({ id: it.id, x: i * GAP, y, shape: "node", text: it.v, tone: toneOf(it.id, m) });
      list.forEach((it, i) => nodes.push(at(it, i)));
      if (loose) nodes.push(at(loose.it, loose.i, 74));
      nodes.push({ id: "nil", x: Math.max(1, list.length) * GAP - (list.length ? 22 : GAP - 26), y: 0, shape: "text", text: "null" });
      list.forEach((it, i) => { if (it !== cut) edges.push({ a: it.id, b: list[i + 1]?.id ?? "nil", arrow: true, tone: m.link?.includes(it.id) ? "new" : undefined }); });
      if (loose) for (const b of loose.to ?? []) edges.push({ a: loose.it.id, b, arrow: true, tone: "new" });
      if (loose?.from) edges.push({ a: loose.from, b: loose.it.id, arrow: true, tone: "new" });
      const h = headTo === undefined ? list[0]?.id ?? "nil" : headTo, tl = tail?.id ?? "nil", X = (id) => nodes.find((n) => n.id === id)?.x ?? 0, same = X(h) === X(tl);
      nodes.push(pointer("head", "head", X(h) - (same ? 24 : 0), -58), pointer("tail", "tail", X(tl) + (same ? 24 : 0), -58));
      edges.push({ a: "head", b: h, arrow: true, tone: m.link?.includes("head") ? "new" : undefined }, { a: "tail", b: tl, arrow: true, tone: m.link?.includes("tail") ? "new" : undefined });
      if (p) { nodes.push(pointer("p", "p", X(p.id), 52)); edges.push({ a: "p", b: p.id, arrow: true, tone: "on" }); }
      return { nodes, edges };
    };
    return {
      values: () => list.map((x) => x.v), view,
      run(op, [v], rec) {
        const none = () => rec.step(["Liste boş: null döner.", "The list is empty: null is returned."], {}, "none");
        if (op === "addFirst") {
          const it = item(v);
          loose = { it, i: 0, to: [] };
          rec.step([`Yeni düğüm: ${v}`, `A new node: ${v}`], { fresh: [it.id] }, "new");
          loose.to = [list[0]?.id ?? "nil"]; rec.count("links");
          rec.step(["Yeni düğümün next'i eski başı gösterir.", "Its next refers to the old head."], { fresh: [it.id] }, "link");
          headTo = it.id; rec.count("links");
          rec.step(["head yeni düğüme geçer. Sıra önemli: önce head'i değiştirseydik eski listeyi kaybederdik.", "head moves to the new node. The order matters: had we moved head first, the old list would be lost."], { fresh: [it.id], link: ["head"] }, "link");
          list.unshift(it); loose = null; headTo = undefined;
          if (!tail) { tail = it; rec.step(["Liste boştu: tail de bu düğümdür.", "The list was empty: tail is this node too."], { fresh: [it.id], link: ["tail"] }, "fix"); } else rec.step(["Bitti. Kaç düğüm olursa olsun aynı iş: O(1)", "Done. The same work for any number of nodes: O(1)"], { hit: [it.id] }, "fix");
        } else if (op === "addLast") {
          const it = item(v);
          loose = { it, i: list.length, to: [] };
          rec.step([`Yeni düğüm: ${v}, next = null`, `A new node: ${v}, next = null`], { fresh: [it.id] }, "new");
          if (list.length) { loose.from = tail.id; cut = tail; rec.count("links"); rec.step(["Eski son düğümün next'i yeni düğümü gösterir.", "The next of the old last node refers to the new one."], { fresh: [it.id] }, "link"); } else { headTo = it.id; rec.count("links"); rec.step(["Liste boştu: head yeni düğümdür.", "The list was empty: head is the new node."], { fresh: [it.id], link: ["head"] }, "empty"); }
          list.push(it); loose = null; cut = null; headTo = undefined; tail = it; rec.count("links");
          rec.step(["tail yeni düğüme geçer. tail olmasaydı sona yürümek gerekirdi: O(n)", "tail moves to the new node. Without tail we would have to walk to the end: O(n)"], { fresh: [it.id], link: ["tail"] }, "fix");
        } else if (op === "removeFirst") {
          if (!list.length) { none(); return; }
          const it = list[0];
          rec.step([`${it.v} döndürülecek.`, `${it.v} will be returned.`], { gone: [it.id] }, "take");
          headTo = list[1]?.id ?? "nil"; rec.count("links");
          rec.step(["head bir sonrakine geçer.", "head moves on to the next node."], { gone: [it.id], link: ["head"] }, "link");
          list.shift(); headTo = undefined;
          if (!list.length) tail = null;
          rec.step(list.length ? ["Eski düğümü artık kimse göstermiyor: çöp toplayıcı alır.", "Nothing refers to the old node any more: the garbage collector takes it."] : ["Liste boşaldı: tail = null", "The list is empty now: tail = null"], {}, "fix");
        } else {
          if (!list.length) { none(); return; }
          if (list.length === 1) { rec.step(["Tek düğüm var: baştan silmekle aynı.", "There is one node: the same as removing the first."], { gone: [list[0].id] }, "one"); rec.count("links"); list = []; tail = null; rec.step(["Liste boş.", "The list is empty."], {}, "one"); return; }
          p = list[0];
          rec.step(["Son düğümden geriye giden ok yok. Bir öncekini bulmak için baştan yürürüz.", "No arrow leads back from the last node. To find the one before it we walk from the front."], { focus: p.id }, "start");
          for (let i = 1; i < list.length - 1; i++) { p = list[i]; rec.count("moves"); rec.step(["p.next henüz tail değil: ilerle.", "p.next is not tail yet: move on."], { focus: p.id }, "walk"); }
          const gone = list.at(-1);
          rec.step([`p.next == tail. ${gone.v} silinecek.`, `p.next == tail. ${gone.v} will go.`], { on: [p.id], gone: [gone.id] }, "take");
          list.pop(); tail = p; rec.count("links", 2);
          rec.step([`p.next = null, tail = p. ${list.length - 1} adım yürüdük: O(n)`, `p.next = null, tail = p. We walked ${list.length - 1} steps: O(n)`], { hit: [p.id], link: ["tail"] }, "fix");
          p = null;
        }
      },
    };
  },
};

const D = 88;
export const doubly = {
  name: ["Çift bağlı liste", "Doubly linked list"], start: [["addLast", 10], ["addLast", 20], ["addLast", 30]],
  ops: { addFirst: { name: ["Başa ekle", "Add first"], args: ["e"], hint: [5] }, addLast: { name: ["Sona ekle", "Add last"], args: ["e"], hint: [40] }, addAfter: { name: ["y'den sonra ekle", "Add after y"], args: ["y", "e"], hint: [20, 25] }, remove: { name: ["Değeri sil", "Remove a value"], args: ["e"], hint: [20] } },
  java: `class IntDeque {
  private static class Node {
    int item; Node prev, next;
    Node(int item, Node prev, Node next) { this.item = item; this.prev = prev; this.next = next; }
  }
  private final Node header = new Node(0, null, null);
  private final Node trailer = new Node(0, header, null);
  IntDeque() { header.next = trailer; }

  private void addBetween(int e, Node p, Node q) {
    Node x = new Node(e, p, q);        //@new
    p.next = x;                        //@next
    q.prev = x;                        //@prev
  }
  void addFirst(int e) { addBetween(e, header, header.next); }
  void addLast(int e) { addBetween(e, trailer.prev, trailer); }
  void addAfter(int y, int e) { Node p = find(y); if (p != null) addBetween(e, p, p.next); }

  private Node find(int e) {
    for (Node p = header.next; p != trailer; p = p.next)
      if (p.item == e) return p;       //@walk
    return null;                       //@none
  }
  boolean remove(int e) {
    Node x = find(e);                  //@walk
    if (x == null) return false;       //@none
    x.prev.next = x.next;              //@next
    x.next.prev = x.prev;              //@prev
    return true;                       //@done
  }
  public String toString() {
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (Node p = header.next; p != trailer; p = p.next) l.add(p.item);
    return l.toString();
  }
}`,
  show: { addFirst: "addBetween", addLast: "addBetween", addAfter: ["find", "addBetween"] },
  make() {
    const H = { id: "H", v: "header" }, T = { id: "T", v: "trailer" };
    let list = [], loose = null, skipNext = null, skipPrev = null;
    const view = (m) => {
      const all = [H, ...list, T], nodes = all.map((it, i) => ({ id: it.id, x: i * D, y: 0, w: it === H || it === T ? 58 : 46, h: 34, shape: "cell", text: it.v, tone: toneOf(it.id, m) ?? (it === H || it === T ? "dim" : undefined) })), edges = [];
      all.slice(0, -1).forEach((it, i) => { const nx = all[i + 1];
        if (skipNext?.[0] !== it) { if (nx !== skipNext?.[1]) edges.push({ id: `n${it.id}`, a: it.id, b: nx.id, arrow: true, side: true }); }
        if (skipPrev?.[0] !== nx) { if (it !== skipPrev?.[1]) edges.push({ id: `p${nx.id}`, a: nx.id, b: it.id, arrow: true, side: true }); } });
      if (skipNext?.[2]) edges.push({ id: `n${skipNext[0].id}`, a: skipNext[0].id, b: skipNext[2].id, arrow: true, bend: 26, tone: "new" });
      if (skipPrev?.[2]) edges.push({ id: `p${skipPrev[0].id}`, a: skipPrev[0].id, b: skipPrev[2].id, arrow: true, bend: -26, tone: "new" });
      if (loose) { const i = all.indexOf(loose.p); nodes.push({ id: loose.it.id, x: (i + 0.5) * D, y: 76, w: 46, h: 34, shape: "cell", text: loose.it.v, tone: "new" }); edges.push({ id: `p${loose.it.id}`, a: loose.it.id, b: loose.p.id, arrow: true, tone: "new" }, { id: `n${loose.it.id}`, a: loose.it.id, b: loose.q.id, arrow: true, tone: "new" });
        if (loose.next) edges.push({ id: `n${loose.p.id}`, a: loose.p.id, b: loose.it.id, arrow: true, tone: "new", side: true });
        if (loose.prev) edges.push({ id: `p${loose.q.id}`, a: loose.q.id, b: loose.it.id, arrow: true, tone: "new", side: true }); }
      return { nodes, edges };
    };
    const find = (v, rec) => { for (const it of list) { rec.count("moves"); rec.step(it.v === v ? [`${v} bulundu.`, `${v} is found.`] : [`${it.v} ≠ ${v}: ilerle.`, `${it.v} ≠ ${v}: move on.`], it.v === v ? { hit: [it.id], focus: it.id } : { focus: it.id }, "walk"); if (it.v === v) return it; } rec.step([`${v} listede yok.`, `${v} is not in the list.`], {}, "none"); return null; };
    return {
      values: () => list.map((x) => x.v), view,
      run(op, args, rec) {
        if (op === "remove") {
          const x = find(args[0], rec);
          if (!x) return;
          const all = [H, ...list, T], i = all.indexOf(x), p = all[i - 1], q = all[i + 1];
          skipNext = [p, null, q]; rec.count("links");
          rec.step(["Öncekinin next'i, silinenin üzerinden atlar.", "The next of the node before jumps over it."], { gone: [x.id], on: [p.id] }, "next");
          skipPrev = [q, null, p]; rec.count("links");
          rec.step(["Sonrakinin prev'i de atlar. Baştan yürümedik: x öncekini zaten bilir.", "The prev of the node after jumps too. No walk from the front: x knows the node before it."], { gone: [x.id], on: [q.id] }, "prev");
          list = list.filter((y) => y !== x); skipNext = skipPrev = null;
          rec.step(["Bitti: iki bağ değişti.", "Done: two links changed."], {}, "done");
          return;
        }
        const v = args.at(-1), y = op === "addAfter" ? find(args[0], rec) : null;
        if (op === "addAfter" && !y) return;
        const all = [H, ...list, T], i = op === "addFirst" ? 0 : op === "addLast" ? list.length : all.indexOf(y), p = all[i], q = all[i + 1], it = item(v);
        loose = { it, p, q }; rec.count("links", 2);
        rec.step(["Yeni düğüm iki komşusunu gösterir; onlar henüz habersiz.", "The new node refers to both neighbours; they do not know it yet."], { fresh: [it.id], on: [p.id, q.id] }, "new");
        loose.next = true; skipNext = [p]; rec.count("links");
        rec.step(["Soldakinin next'i yeni düğüme döner.", "The next of the left one turns to the new node."], { fresh: [it.id], on: [p.id] }, "next");
        loose.prev = true; skipPrev = [q]; rec.count("links");
        rec.step(["Sağdakinin prev'i yeni düğüme döner.", "The prev of the right one turns to the new node."], { fresh: [it.id], on: [q.id] }, "prev");
        list.splice(i, 0, it); loose = skipNext = skipPrev = null;
        rec.step(["Bitti. Bekçi düğümler sayesinde başta, ortada ve sonda aynı kod çalışır.", "Done. Thanks to the sentinels the same code works at the front, in the middle and at the end."], { hit: [it.id] }, "prev");
      },
    };
  },
};

export const stack = {
  name: ["Yığıt (dizi)", "Stack (array)"], start: [["push", 5], ["push", 8], ["push", 2]],
  ops: { push: { name: ["push", "push"], args: ["e"], hint: [9] }, pop: { name: ["pop", "pop"], args: [] }, top: { name: ["top", "top"], args: [] } },
  java: `class IntStack {
  private final int[] s = new int[8];
  private int t = -1;                  // ‹üstteki öğenin yeri¦where the top item is›

  void push(int e) {
    if (t == s.length - 1)
      throw new IllegalStateException("full");  //@full
    s[++t] = e;                        //@put
  }
  Integer pop() {
    if (t < 0) return null;            //@empty
    return s[t--];                     //@take
  }
  Integer top() { return t < 0 ? null : s[t]; }  //@look
  public String toString() { return java.util.Arrays.toString(java.util.Arrays.copyOf(s, t + 1)); }
}`,
  make() {
    const a = [];
    return {
      values: () => a.map((x) => x.v),
      view: (m) => ({ nodes: [...frame(8), ...a.map((it, i) => chip(it, i, m)), pointer("t", `t = ${a.length - 1}`, (a.length - 1) * W, -54)], edges: a.length ? [{ a: "t", b: `c${a.length - 1}`, arrow: true }] : [] }),
      run(op, [v], rec) {
        if (op === "push") {
          if (a.length === 8) { rec.step(["Yığıt dolu.", "The stack is full."], {}, "full"); return; }
          a.push(item(v)); rec.step([`t bir artar, ${v} oraya yazılır.`, `t grows by one and ${v} is written there.`], { fresh: [a.at(-1).id] }, "put");
        } else if (!a.length) rec.step(["Yığıt boş: null döner.", "The stack is empty: null is returned."], {}, op === "pop" ? "empty" : "look");
        else if (op === "top") rec.step([`Üstteki öğe: ${a.at(-1).v}. Yığıt değişmez.`, `The top item: ${a.at(-1).v}. The stack does not change.`], { hit: [a.at(-1).id] }, "look");
        else { rec.step([`Son giren ilk çıkar: ${a.at(-1).v}`, `Last in, first out: ${a.at(-1).v}`], { gone: [a.at(-1).id] }, "take"); a.pop(); rec.step(["t bir azaldı.", "t went down by one."], {}, "take"); }
      },
    };
  },
};

export const queue = {
  name: ["Kuyruk (dairesel dizi)", "Queue (circular array)"], start: [["enqueue", 5], ["enqueue", 8], ["enqueue", 2], ["dequeue"], ["enqueue", 7]],
  ops: { enqueue: { name: ["enqueue", "enqueue"], args: ["e"], hint: [9] }, dequeue: { name: ["dequeue", "dequeue"], args: [] } },
  java: `class IntQueue {
  private final int[] q = new int[6];
  private int f, size;                 // ‹öndekinin yeri, öğe sayısı¦place of the front, number of items›

  void enqueue(int e) {
    if (size == q.length)
      throw new IllegalStateException("full");  //@full
    int r = (f + size) % q.length;     //@rear
    q[r] = e;                          //@put
    size++;                            //@size
  }
  Integer dequeue() {
    if (size == 0) return null;        //@empty
    int e = q[f];                      //@take
    f = (f + 1) % q.length;            //@front
    size--;                            //@size
    return e;
  }
  public String toString() {
    java.util.List<Integer> l = new java.util.ArrayList<>();
    for (int i = 0; i < size; i++) l.add(q[(f + i) % q.length]);
    return l.toString();
  }
}`,
  make() {
    const N = 6, a = Array(N).fill(null);
    let f = 0, size = 0, rear = false;
    // a ring: cell i at an angle, so that wrapping round is no special case
    const at = (i) => { const q = ((i - 1.5) / N) * 2 * Math.PI; return { x: 96 * Math.cos(q), y: 96 * Math.sin(q) }; }, far = (i, k) => { const p = at(i); return { x: p.x * k, y: p.y * k }; };
    return {
      values: () => Array.from({ length: size }, (_, i) => a[(f + i) % N].v), front: () => f,
      view: (m) => { const r = (f + size) % N; return { nodes: [...a.map((_, i) => ({ id: `c${i}`, ...at(i), w: 52, h: 42, shape: "cell", text: "", tone: "slot" })), ...a.map((_, i) => ({ id: `i${i}`, ...far(i, 0.52), shape: "text", text: String(i), tone: "dim" })), ...a.flatMap((it, i) => (it ? [{ id: it.id, ...at(i), w: 42, h: 32, shape: "cell", text: it.v, tone: toneOf(it.id, m) ?? "chip" }] : [])), { id: "f", ...far(f, 1.62), shape: "text", text: "f" }, ...(rear ? [{ id: "r", ...far(r, f === r ? 1.86 : 1.62), shape: "text", text: "r" }] : [])], edges: [{ a: "f", b: `c${f}`, arrow: true, tone: m.link?.includes("f") ? "new" : undefined }, ...(rear ? [{ a: "r", b: `c${r}`, arrow: true, tone: "on" }] : [])] }; },
      run(op, [v], rec) {
        if (op === "enqueue") {
          if (size === N) { rec.step(["Kuyruk dolu.", "The queue is full."], {}, "full"); return; }
          const r = (f + size) % N; rear = true;
          rec.step([`r = (f + size) % N = (${f} + ${size}) % ${N} = ${r}`, `r = (f + size) % N = (${f} + ${size}) % ${N} = ${r}`], { focus: `c${r}` }, "rear");
          rear = false; a[r] = item(v); size++;
          rec.step([`${v} oraya yazılır, size = ${size}`, `${v} is written there, size = ${size}`], { fresh: [a[r].id] }, "put");
        } else if (!size) rec.step(["Kuyruk boş: null döner.", "The queue is empty: null is returned."], {}, "empty");
        else {
          rec.step([`İlk giren ilk çıkar: ${a[f].v}`, `First in, first out: ${a[f].v}`], { gone: [a[f].id], focus: a[f].id }, "take");
          const old = f; a[f] = null; f = (f + 1) % N; size--;
          rec.step([`f = (${old} + 1) % ${N} = ${f}. Kimse kaymadı: O(1)`, `f = (${old} + 1) % ${N} = ${f}. Nobody was shifted: O(1)`], { link: ["f"] }, "front");
        }
      },
    };
  },
};
