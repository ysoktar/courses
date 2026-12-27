// Algorithms that run once over an input: sorts, scans with a stack, recursion traces, traversals, merging. Each returns frames.
import { Recorder, placeTree, toneOf } from "../../../shared/stage/record.js";
import { height, treeScene } from "./trees.js";

const text = (id, x, y, s, tone) => ({ id, x, y, shape: "text", text: s, tone });

// ---------------------------------------------------------------- sorting
export const SORT_JAVA = `class Sorts {
  static void selection(int[] a) {
    for (int i = 0; i < a.length - 1; i++) {
      int min = i;                               //@start
      for (int j = i + 1; j < a.length; j++)
        if (a[j] < a[min]) min = j;              //@look
      swap(a, i, min);                           //@swap
    }                                            //@end
  }
  static void insertion(int[] a) {
    for (int i = 1; i < a.length; i++) {
      int x = a[i], j = i;                       //@start
      while (j > 0 && a[j - 1] > x) {            //@look
        a[j] = a[j - 1];                         //@shift
        j--;
      }
      a[j] = x;                                  //@put
    }                                            //@end
  }
  static void heap(int[] a) {                    // ‹max-heap, yerinde¦max-heap, in place›
    for (int i = a.length / 2 - 1; i >= 0; i--) down(a, i, a.length);
    for (int n = a.length - 1; n > 0; n--) {     //@built
      swap(a, 0, n);                             //@swap
      down(a, 0, n);
    }                                            //@end
  }
  static void down(int[] a, int i, int n) {
    while (2 * i + 1 < n) {
      int c = 2 * i + 1;
      if (c + 1 < n && a[c + 1] > a[c]) c++;     //@look
      if (a[i] >= a[c]) return;                  //@rest
      swap(a, i, c);                             //@down
      i = c;
    }
  }
  static void swap(int[] a, int i, int j) { int x = a[i]; a[i] = a[j]; a[j] = x; }
}`;
const W = 46;
export function sortFrames(kind, list) {
  const a = list.map((v, i) => ({ v, id: `s${i}` })), done = new Set(), n = a.length;
  let held = null, heapN = kind === "heap" ? n : 0;
  const view = (m) => {
    const y = heapN || kind === "heap" ? (Math.floor(Math.log2(n)) + 1) * 52 + 12 : 0, nodes = [], edges = [];
    if (kind === "heap") { a.slice(0, heapN).forEach((it, i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d, span = ((n - 1) * W + W) / 2 ** d; nodes.push({ id: `t${it.id}`, x: (k + 0.5) * span - W / 2, y: d * 52, w: 30, shape: "circle", text: it.v, tone: toneOf(it.id, m) }); if (i) edges.push({ a: `t${a[(i - 1) >> 1].id}`, b: `t${it.id}` }); }); }
    a.forEach((_, i) => nodes.push({ id: `c${i}`, x: i * W, y, w: W, h: 38, shape: "cell", text: "", sub: String(i), tone: "slot" }));
    a.forEach((it, i) => { if (it) nodes.push({ id: it.id, x: i * W, y, w: W - 8, h: 30, shape: "cell", text: it.v, tone: toneOf(it.id, m) ?? (done.has(it.id) ? "hit" : "chip") }); });
    if (held) nodes.push({ id: held.it.id, x: held.i * W, y: y - 52, w: W - 8, h: 30, shape: "cell", text: held.it.v, tone: "new" });
    return { nodes, edges };
  };
  const rec = new Recorder(view), swap = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; if (i !== j) rec.count("swaps"); };
  if (kind === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let min = i; rec.step([`${i}. yere, kalanların en küçüğü gelecek.`, `Place ${i} gets the smallest of the rest.`], { fresh: [a[min].id] }, "start");
      for (let j = i + 1; j < n; j++) { rec.count("compares"); const less = a[j].v < a[min].v; if (less) min = j; rec.step(less ? [`${a[j].v} daha küçük: yeni aday.`, `${a[j].v} is smaller: the new candidate.`] : [`${a[j].v} ≥ ${a[min].v}`, `${a[j].v} ≥ ${a[min].v}`], { focus: a[j].id, fresh: [a[min].id] }, "look"); }
      swap(i, min); done.add(a[i].id); rec.step([`${a[i].v} yerine oturdu.`, `${a[i].v} is in place.`], {}, "swap");
    }
  } else if (kind === "insertion") {
    done.add(a[0].id);
    for (let i = 1; i < n; i++) {
      const it = a[i]; let j = i; a[i] = null; held = { it, i };
      rec.step([`Sıradaki öğe ${it.v}. Solundakiler sıralı.`, `The next item is ${it.v}. Those to its left are sorted.`], {}, "start");
      while (j > 0) { rec.count("compares"); if (a[j - 1].v <= it.v) { rec.step([`${a[j - 1].v} ≤ ${it.v}: dur.`, `${a[j - 1].v} ≤ ${it.v}: stop.`], { focus: a[j - 1].id }, "look"); break; } a[j] = a[j - 1]; a[j - 1] = null; j--; held.i = j; rec.count("moves"); rec.step([`${a[j + 1].v} > ${it.v}: bir sağa kayar.`, `${a[j + 1].v} > ${it.v}: it moves one to the right.`], { focus: a[j + 1].id }, "shift"); }
      a[j] = it; held = null; done.add(it.id); rec.step([`${it.v} boşalan yere girer.`, `${it.v} goes into the gap.`], { fresh: [it.id] }, "put");
    }
  } else {
    const down = (i, end) => {
      while (2 * i + 1 < end) {
        let c = 2 * i + 1; if (c + 1 < end) { rec.count("compares"); if (a[c + 1].v > a[c].v) c++; } rec.count("compares");
        if (a[i].v >= a[c].v) { rec.step([`${a[i].v} ≥ ${a[c].v}: yerinde.`, `${a[i].v} ≥ ${a[c].v}: in place.`], { focus: a[c].id, fresh: [a[i].id] }, "rest"); return; }
        swap(i, c); rec.step([`${a[i].v} > ${a[c].v}: büyük çocuk yukarı.`, `${a[i].v} > ${a[c].v}: the larger child moves up.`], { focus: a[i].id, fresh: [a[c].id] }, "down"); i = c;
      }
    };
    for (let i = (n >> 1) - 1; i >= 0; i--) down(i, n);
    rec.step(["Yığın kuruldu: en büyük kökte.", "The heap is built: the largest is at the root."], { on: [a[0].id] }, "built");
    for (let k = n - 1; k > 0; k--) { swap(0, k); heapN = k; done.add(a[k].id); rec.step([`En büyük (${a[k].v}) sona gider, yığın bir küçülür.`, `The largest (${a[k].v}) goes to the end, the heap shrinks by one.`], { fresh: [a[0].id] }, "swap"); down(0, k); }
    heapN = 0;
  }
  for (const x of a) done.add(x.id);
  rec.step(["Sıralı.", "Sorted."], {}, "end");
  return rec.frames;
}

// ---------------------------------------------------------------- scanning with a stack
export const SCAN_JAVA = `class Scans {
  static boolean brackets(String s) {
    java.util.Deque<Character> st = new java.util.ArrayDeque<>();
    for (char c : s.toCharArray()) {
      if ("([{".indexOf(c) >= 0) st.push(c);           //@open
      else if (")]}".indexOf(c) >= 0) {
        if (st.isEmpty()) return false;                //@early
        if ("([{".indexOf(st.pop()) != ")]}".indexOf(c)) return false;   //@close
      }                                                //@other
    }
    return st.isEmpty();                               //@end
  }
  static int postfix(String s) {
    java.util.Deque<Integer> st = new java.util.ArrayDeque<>();
    for (String w : s.split(" ")) {
      if (Character.isDigit(w.charAt(0))) st.push(Integer.parseInt(w));  //@number
      else {
        int b = st.pop(), a = st.pop();                //@take
        st.push(switch (w) { case "+" -> a + b; case "-" -> a - b; case "*" -> a * b; default -> a / b; });   //@apply
      }
    }
    return st.pop();                                   //@end
  }
  static String infix(String s) {
    java.util.Deque<String> st = new java.util.ArrayDeque<>();
    StringBuilder out = new StringBuilder();
    for (String w : s.split(" ")) {
      if (Character.isDigit(w.charAt(0))) out.append(w).append(' ');     //@number
      else if (w.equals("(")) st.push(w);              //@open
      else if (w.equals(")")) {
        while (!st.peek().equals("(")) out.append(st.pop()).append(' '); //@popout
        st.pop();                                      //@drop
      } else {
        while (!st.isEmpty() && rank(st.peek()) >= rank(w)) out.append(st.pop()).append(' ');   //@stronger
        st.push(w);                                    //@push
      }
    }
    while (!st.isEmpty()) out.append(st.pop()).append(' ');              //@rest
    return out.toString().trim();                      //@end
  }
  static int rank(String op) { return op.equals("(") ? 0 : "+-".contains(op) ? 1 : 2; }
}`;
const RANK = (o) => (o === "(" ? 0 : "+-".includes(o) ? 1 : 2);
/** → { frames, result } */
export function scanFrames(kind, input) {
  const words = kind === "brackets" ? [...input.replace(/\s/g, "")] : input.trim().split(/\s+/), st = [], out = [];
  let at = -1, uid = 0;
  const w = kind === "brackets" ? 30 : 42;
  const view = (m) => ({ nodes: [...words.map((s, i) => ({ id: `w${i}`, x: i * w, y: 0, w, h: 34, shape: "cell", text: s, tone: m.gone?.includes(`w${i}`) ? "gone" : m.hit?.includes(`w${i}`) ? "hit" : i === at ? "on" : i < at ? "dim" : undefined })),
    ...st.map((x, i) => ({ id: x.id, x: 40 + i * 50, y: 84, w: 50, h: 36, shape: "cell", text: x.v, tone: toneOf(x.id, m) })), text("st", -24, 84, "st"), ...(st.length ? [] : [text("nil", 40, 84, "∅", "dim")]), ...(kind === "infix" ? [text("ol", -24, 146, "out"), ...out.map((x, i) => ({ id: x.id, x: 40 + i * 38, y: 146, w: 36, h: 30, shape: "cell", text: x.v, tone: toneOf(x.id, m) }))] : [])], edges: [] });
  const rec = new Recorder(view), put = (v) => { st.push({ v, id: `x${++uid}` }); return st.at(-1).id; }, finish = (note, marks, line, result) => { rec.step(note, marks, line); return { frames: rec.frames, result }; };
  if (kind === "brackets") {
    for (at = 0; at < words.length; at++) {
      const c = words[at], k = ")]}".indexOf(c);
      if ("([{".includes(c)) { const x = put(c); rec.step([`“${c}” açıldı: yığıta.`, `“${c}” opens: push it.`], { fresh: [x] }, "open"); } else if (k >= 0) {
        if (!st.length) return finish([`“${c}” kapanıyor ama yığıt boş: eşi yok.`, `“${c}” closes but the stack is empty: it has no partner.`], { gone: [`w${at}`] }, "early", false);
        const top = st.at(-1);
        if ("([{".indexOf(top.v) !== k) return finish([`“${c}”, en son açılan “${top.v}” ile eşleşmiyor.`, `“${c}” does not match “${top.v}”, the last one opened.`], { gone: [`w${at}`, top.id] }, "close", false);
        rec.step([`“${c}”, en son açılan “${top.v}” ile eşleşti: yığıttan çıkar.`, `“${c}” matches “${top.v}”, the last one opened: pop it.`], { hit: [top.id] }, "close"); st.pop();
      } else rec.step([`“${c}” ayraç değil: geç.`, `“${c}” is not a bracket: skip it.`], {}, "other");
    }
    return st.length ? finish([`Girdi bitti ama yığıtta ${st.length} açık ayraç kaldı.`, `The input has ended but ${st.length} open bracket${st.length > 1 ? "s are" : " is"} left on the stack.`], { gone: st.map((x) => x.id) }, "end", false) : finish(["Girdi bitti, yığıt boş: ayraçlar düzgün.", "The input has ended and the stack is empty: the brackets match."], { hit: words.map((_, i) => `w${i}`) }, "end", true);
  }
  if (kind === "postfix") {
    for (at = 0; at < words.length; at++) {
      const s = words[at];
      if (/^\d+$/.test(s)) { const x = put(Number(s)); rec.step([`${s} bir sayı: yığıta.`, `${s} is a number: push it.`], { fresh: [x] }, "number"); continue; }
      if (st.length < 2) return finish([`“${s}” iki sayı ister, yığıtta ${st.length} var.`, `“${s}” needs two numbers, the stack has ${st.length}.`], { gone: [`w${at}`] }, "take", null);
      const b = st.at(-1), a = st.at(-2); rec.step([`İkisini al: önce çıkan b = ${b.v}, sonra a = ${a.v}. Sıra çıkarma ve bölmede önemlidir.`, `Pop two: first b = ${b.v}, then a = ${a.v}. The order matters for − and /.`], { gone: [a.id, b.id] }, "take"); st.length -= 2;
      if (s === "/" && !b.v) return finish(["Sıfıra bölme.", "Division by zero."], {}, "apply", null);
      const v = s === "+" ? a.v + b.v : s === "-" ? a.v - b.v : s === "*" ? a.v * b.v : Math.trunc(a.v / b.v), x = put(v); rec.step([`${a.v} ${s} ${b.v} = ${v} yığıta konur.`, `${a.v} ${s} ${b.v} = ${v} is pushed.`], { fresh: [x] }, "apply");
    }
    return st.length === 1 ? finish([`Yığıtta tek sayı kaldı: sonuç ${st[0].v}.`, `One number is left on the stack: the result is ${st[0].v}.`], { hit: [st[0].id] }, "end", st[0].v) : finish([`Yığıtta ${st.length} sayı kaldı: ifade bozuk.`, `${st.length} numbers are left on the stack: the expression is malformed.`], { gone: st.map((x) => x.id) }, "end", null);
  }
  const move = () => { const x = st.pop(); out.push(x); return x.id; };
  for (at = 0; at < words.length; at++) {
    const s = words[at];
    if (/^\d+$/.test(s)) { out.push({ v: s, id: `x${++uid}` }); rec.step([`Sayı doğrudan çıktıya gider.`, `A number goes straight to the output.`], { fresh: [out.at(-1).id] }, "number"); } else if (s === "(") { const x = put(s); rec.step(["Aç ayraç yığıta: içi bitene dek bekler.", "An opening bracket is pushed: it waits until its inside is done."], { fresh: [x] }, "open"); } else if (s === ")") {
      while (st.length && st.at(-1).v !== "(") { const x = move(); rec.step(["Ayraç kapandı: “(” görünene dek işlemler çıktıya.", "The bracket closes: operators go to the output until “(” shows up."], { hit: [x] }, "popout"); }
      if (!st.length) return finish(["Eşi olmayan bir ayraç var.", "There is a bracket without a partner."], { gone: [`w${at}`] }, "popout", null);
      rec.step(["“(” atılır.", "“(” is dropped."], { gone: [st.at(-1).id] }, "drop"); st.pop();
    } else {
      while (st.length && RANK(st.at(-1).v) >= RANK(s)) { const top = st.at(-1).v, x = move(); rec.step([`Yığıttaki “${top}”, “${s}”den zayıf değil: önce o yapılır.`, `“${top}” on the stack is not weaker than “${s}”: it is done first.`], { hit: [x] }, "stronger"); }
      const x = put(s); rec.step([`“${s}” yığıtta ikinci sayısını bekler.`, `“${s}” waits on the stack for its second number.`], { fresh: [x] }, "push");
    }
  }
  while (st.length) { if (st.at(-1).v === "(") return finish(["Kapanmamış bir ayraç var.", "There is a bracket that never closes."], { gone: [st.at(-1).id] }, "rest", null); const x = move(); rec.step(["Girdi bitti: kalanlar çıktıya.", "The input has ended: the rest goes to the output."], { hit: [x] }, "rest"); }
  return finish(["Ayraçsız ve öncelik kuralı gerektirmeyen yazım.", "A notation without brackets and without rules of precedence."], { hit: out.map((x) => x.id) }, "end", out.map((x) => x.v).join(" "));
}

// ---------------------------------------------------------------- recursion traces
export const TRACE_JAVA = `class Traces {
  static int factorial(int n) {
    if (n == 0) return 1;                        //@base
    return n * factorial(n - 1);                 //@call,back
  }
  static int linearSum(int[] a, int n) {
    if (n == 0) return 0;                        //@base
    return linearSum(a, n - 1) + a[n - 1];       //@call,back
  }
  static int binarySum(int[] a, int lo, int hi) {
    if (lo > hi) return 0;
    if (lo == hi) return a[lo];                  //@base
    int mid = (lo + hi) / 2;
    return binarySum(a, lo, mid) + binarySum(a, mid + 1, hi);   //@call,back
  }
  static int power(int x, int n) {
    if (n == 0) return 1;                        //@base
    int y = power(x, n / 2);                     //@call
    return n % 2 == 0 ? y * y : x * y * y;       //@back
  }
  static int fib(int n) {
    if (n <= 1) return n;                        //@base
    return fib(n - 1) + fib(n - 2);              //@call,back
  }
}`;
const ARR = [4, 3, 6, 2, 8, 5, 1, 7];
export const TRACES = {
  factorial: { max: 7, call: (n) => `f(${n})`, arg: (n) => [n], kids: ([n]) => (n ? [[n - 1]] : []), value: ([n], [r]) => (n ? n * r : 1) },
  linearSum: { max: 8, call: (n) => `sum(${n})`, arg: (n) => [n], kids: ([n]) => (n ? [[n - 1]] : []), value: ([n], [r]) => (n ? r + ARR[n - 1] : 0) },
  binarySum: { max: 8, call: (a, b) => `${a}..${b}`, arg: (n) => [0, n - 1], kids: ([lo, hi]) => (lo >= hi ? [] : [[lo, (lo + hi) >> 1], [((lo + hi) >> 1) + 1, hi]]), value: ([lo], r) => (r.length ? r[0] + r[1] : ARR[lo]) },
  power: { max: 30, call: (n) => `p(${n})`, arg: (n) => [n], kids: ([n]) => (n ? [[n >> 1]] : []), value: ([n], [y]) => (n ? (n % 2 ? 2 * y * y : y * y) : 1) },
  fib: { max: 6, call: (n) => `fib(${n})`, arg: (n) => [n], kids: ([n]) => (n > 1 ? [[n - 1], [n - 2]] : []), value: ([n], r) => (n > 1 ? r[0] + r[1] : n) },
};
export function traceFrames(kind, n) {
  const T = TRACES[kind]; let uid = 0; const make = (a) => ({ id: `q${++uid}`, a, kids: T.kids(a).map(make) }), root = make(T.arg(n)), chain = kind !== "fib" && kind !== "binarySum";
  // a chain would be a thin column: it runs in a gentle staircase instead
  const at = chain ? (() => { const m = new Map(); let x = 0, node = root, y = 0; while (node) { m.set(node, { x, y }); x += 34; y += 46; node = node.kids[0]; } return m; })() : placeTree(root, (q) => q.kids, { width: () => 56, gap: 8, dy: 60 }), shown = new Set(), value = new Map();
  const view = (m) => { const nodes = [], edges = []; for (const [q, p] of at) if (shown.has(q)) { nodes.push({ id: q.id, ...p, w: 58, h: 28, shape: "cell", text: T.call(...q.a), tone: toneOf(q.id, m) ?? (value.has(q) ? "hit" : undefined), ...(value.has(q) ? { top: chain ? null : `= ${value.get(q)}` } : {}) }); if (chain && value.has(q)) nodes.push(text(`v${q.id}`, p.x + 66, p.y, `= ${value.get(q)}`)); for (const c of q.kids) if (shown.has(c)) edges.push({ a: q.id, b: c.id, tone: value.has(c) ? "hit" : undefined }); } return { nodes, edges }; };
  const rec = new Recorder(view); let depth = 0;
  const go = (q) => { shown.add(q); depth++; rec.count("calls"); rec.counts.depth = Math.max(rec.counts.depth ?? 0, depth); const base = !q.kids.length; rec.step(base ? [`${T.call(...q.a)}: taban durumu.`, `${T.call(...q.a)}: a base case.`] : [`${T.call(...q.a)} çağrıldı, sonucu için ${q.kids.map((k) => T.call(...k.a)).join(" ve ")} gerek.`, `${T.call(...q.a)} is called; it needs ${q.kids.map((k) => T.call(...k.a)).join(" and ")}.`], { focus: q.id }, base ? "base" : "call"); const r = q.kids.map(go), v = T.value(q.a, r); value.set(q, v); depth--; rec.step([`${T.call(...q.a)} = ${v} döner.`, `${T.call(...q.a)} = ${v} is returned.`], { hit: [q.id] }, base ? "base" : "back"); return v; };
  const result = go(root);
  return { frames: rec.frames, result, calls: uid };
}

// ---------------------------------------------------------------- traversals of a binary tree
export const WALK_JAVA = `class Walks {
  static class Node { String item; Node left, right; Node(String item, Node left, Node right) { this.item = item; this.left = left; this.right = right; } }
  static StringBuilder out = new StringBuilder();
  static void visit(Node n) { out.append(n.item).append(' '); }

  static void preorder(Node n) {
    if (n == null) return;
    visit(n);                          //@visit
    preorder(n.left);                  //@go
    preorder(n.right);
  }
  static void inorder(Node n) {
    if (n == null) return;
    inorder(n.left);                   //@go
    visit(n);                          //@visit
    inorder(n.right);
  }
  static void postorder(Node n) {
    if (n == null) return;
    postorder(n.left);                 //@go
    postorder(n.right);
    visit(n);                          //@visit
  }
  static void level(Node root) {
    java.util.Queue<Node> q = new java.util.ArrayDeque<>();
    q.add(root);
    while (!q.isEmpty()) {
      Node n = q.remove();
      visit(n);                        //@visit
      if (n.left != null) q.add(n.left);
      if (n.right != null) q.add(n.right);
    }
  }
}`;
let tid = 0;
export const leaf = (key) => ({ id: `n${++tid}`, key, l: null, r: null });
/** "(* (+ 3 1) (- 9 5))" or "(A (B D E) (C _ F))" → a binary tree */
export function parseTree(s) {
  const w = s.match(/[()]|[^\s()]+/g); let i = 0;
  const read = () => { const x = w[i++]; if (x === "_") return null; if (x !== "(") return leaf(x); const n = leaf(w[i++]); n.l = w[i] === ")" ? null : read(); n.r = w[i] === ")" ? null : read(); i++; return n; };
  return read();
}
export function walk(root, kind) {
  const out = [];
  if (kind === "level") { const q = [root]; while (q.length) { const n = q.shift(); out.push(n); if (n.l) q.push(n.l); if (n.r) q.push(n.r); } return out; }
  const go = (n) => { if (!n) return; if (kind === "preorder") out.push(n); go(n.l); if (kind === "inorder") out.push(n); go(n.r); if (kind === "postorder") out.push(n); };
  go(root);
  return out;
}
const WHY = { preorder: ["önce düğüm, sonra sol, sonra sağ", "the node first, then left, then right"], inorder: ["önce sol, sonra düğüm, sonra sağ", "left first, then the node, then right"], postorder: ["önce sol, sonra sağ, en son düğüm", "left first, then right, the node last"], level: ["kuyruktan sıradaki; çocukları kuyruğun sonuna", "the next from the queue; its children go to the end"] };
export function walkFrames(root, kind) {
  const list = walk(root, kind), seen = [], H = height(root);
  const rec = new Recorder((m) => { const s = treeScene(root, m, (n) => ({ tone: toneOf(n.id, m) ?? (seen.includes(n) ? "hit" : undefined) }), { dx: 42, dy: 54 }); seen.forEach((n, i) => s.nodes.push({ id: `o${n.id}`, x: i * 34, y: H * 54 + 62, w: 32, h: 28, shape: "cell", text: n.key })); return s; });
  rec.step([`Kural: ${WHY[kind][0]}.`, `The rule: ${WHY[kind][1]}.`], {}, "go");
  for (const n of list) { seen.push(n); rec.count("nodes"); rec.step([`Ziyaret: ${n.key}`, `Visit: ${n.key}`], { focus: n.id }, "visit"); }
  return rec.frames;
}

// ---------------------------------------------------------------- merging sorted lists
export const MERGE_JAVA = `class Merges {
  /** ‹ne: 0 birleşim, 1 kesişim, 2 fark¦what: 0 union, 1 intersection, 2 difference› */
  static java.util.List<Integer> merge(int[] a, int[] b, int what) {
    java.util.List<Integer> s = new java.util.ArrayList<>();
    int i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] < b[j]) { if (what != 1) s.add(a[i]); i++; }          //@less
      else if (a[i] > b[j]) { if (what == 0) s.add(b[j]); j++; }     //@more
      else { if (what != 2) s.add(a[i]); i++; j++; }                 //@same
    }
    while (i < a.length) { if (what != 1) s.add(a[i]); i++; }        //@resta
    while (j < b.length) { if (what == 0) s.add(b[j]); j++; }        //@restb
    return s;                                                        //@end
  }
}`;
export function mergeFrames(a, b, what) {
  let i = 0, j = 0; const s = [], w = 42;
  const line = (l, y, k, at, m) => l.map((v, q) => ({ id: `${k}${q}`, x: q * w, y, w, h: 34, shape: "cell", text: v, tone: toneOf(`${k}${q}`, m) ?? (q < at ? "dim" : undefined) }));
  const rec = new Recorder((m) => ({ nodes: [text("A", -38, 0, "A"), text("B", -38, 58, "B"), text("S", -38, 126, "S"), ...line(a, 0, "a", i, m), ...line(b, 58, "b", j, m), ...s.map((v, q) => ({ id: `s${q}`, x: q * w, y: 126, w, h: 34, shape: "cell", text: v, tone: toneOf(`s${q}`, m) })), ...(s.length ? [] : [text("none", 0, 126, "∅", "dim")])], edges: [] }));
  const put = (v, yes) => { if (yes) { s.push(v); return [`s${s.length - 1}`]; } return []; }, tail = (yes) => (yes ? ["alınır", "is taken"] : ["alınmaz", "is left out"]);
  while (i < a.length && j < b.length) {
    rec.count("compares"); const x = a[i], y = b[j], on = [`a${i}`, `b${j}`];
    if (x < y) { const yes = what !== 1, f = put(x, yes), z = tail(yes); i++; rec.step([`${x} < ${y}: ${x} yalnız A'da; ${z[0]}.`, `${x} < ${y}: ${x} is only in A; it ${z[1]}.`], { on, fresh: f }, "less"); } else if (x > y) { const yes = what === 0, f = put(y, yes), z = tail(yes); j++; rec.step([`${x} > ${y}: ${y} yalnız B'de; ${z[0]}.`, `${x} > ${y}: ${y} is only in B; it ${z[1]}.`], { on, fresh: f }, "more"); } else { const yes = what !== 2, f = put(x, yes), z = tail(yes); i++; j++; rec.step([`${x} = ${y}: ikisinde de var; ${z[0]}.`, `${x} = ${y}: it is in both; it ${z[1]}.`], { on, fresh: f }, "same"); }
  }
  while (i < a.length) { const f = put(a[i], what !== 1); i++; rec.step(["B bitti: A'nın kalanı.", "B has ended: the rest of A."], { on: [`a${i - 1}`], fresh: f }, "resta"); }
  while (j < b.length) { const f = put(b[j], what === 0); j++; rec.step(["A bitti: B'nin kalanı.", "A has ended: the rest of B."], { on: [`b${j - 1}`], fresh: f }, "restb"); }
  rec.step([`Bitti: her adımda en az bir öğe geçildi, ${a.length} + ${b.length} öğe için O(nA + nB).`, `Done: every step passed at least one item; for ${a.length} + ${b.length} items that is O(nA + nB).`], { hit: s.map((_, q) => `s${q}`) }, "end");
  return { frames: rec.frames, result: s };
}
