// Structures drawn while they work: a hash table, a binary search tree, the call tree of Fibonacci numbers.
import { h, t, button, choice, field, fix, select, show, slider, stats, tool } from "../../../shared/js/ui.js";
import { bst, bucketOf, fibCalls, HASHES, Table } from "../lib/structures.js";

const WORDS = t(["elma", "armut", "kiraz", "muz", "üzüm", "incir", "ayva", "dut", "nar", "erik", "vişne", "kavun"], ["apple", "pear", "cherry", "banana", "grape", "fig", "quince", "berry", "plum", "melon", "lemon", "mango"]);
const S = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);

export function hashtable(host) {
  const box = h("div", { class: "hash" }), say = h("p", { class: "say", role: "status" }), tiles = h("div", {});
  let kind = "java", T, next = 0, last = null;
  const reset = () => { T = new Table(HASHES[kind]); next = 0; last = null; for (let i = 0; i < 4; i++) T.put(WORDS[next++]); say.className = "say"; say.textContent = t("4 anahtarla başlıyoruz. Ekleyin, arayın, sonra kötü bir hashCode seçin.", "We start with 4 keys. Add, search, then choose a bad hashCode."); draw(); };
  const draw = () => {
    show(box, T.b.map((b, i) => h("div", { class: `bucket${last?.i === i ? " on" : ""}` }, h("i", {}, String(i)), b.map((e) => h("span", { class: last?.key === e.key ? "hit" : "" }, e.key)))));
    const longest = Math.max(...T.b.map((b) => b.length));
    show(tiles, stats([[t("Anahtar / kova", "Keys / buckets"), `${T.size} / ${T.b.length}`, t(`doluluk ${fix(T.size / T.b.length)}`, `load ${fix(T.size / T.b.length)}`)], [t("En uzun zincir", "Longest chain"), String(longest)], [t("Arama başına equals", "equals per search"), fix(T.mean, 2), t("ortalama", "average"), T.mean > 2]]));
  };
  const how = (r) => `hashCode = ${r.h} → ${t("kova", "bucket")} ${r.i}`;
  const add = (k) => { if (!k) return; const n = T.b.length, r = T.put(k); last = { key: k, i: bucketOf(r.h, T.b.length) }; say.className = "say"; say.textContent = `“${k}”: ${how(r)}. ${r.old ? t("Zaten var; eklenmez.", "Already there; not added.") : r.compared ? t(`Zincirdeki ${r.compared} anahtarla karşılaştırıldı, sona eklendi.`, `Compared with the ${r.compared} in the chain and added at its end.`) : t("Kova boştu.", "The bucket was empty.")}${r.grew ? t(` Doluluk 0,75'i geçti: ${n} → ${T.b.length} kova, herkes yeniden yerleşti.`, ` The load passed 0.75: ${n} → ${T.b.length} buckets, every key moved to its new place.`) : ""}`; draw(); };
  const key = field({ label: t("Anahtar", "Key"), value: "kivi", width: 8 });
  key.input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(key.value.trim()); });
  tool(host, { title: t("Bir hash tablosunun içi", "Inside a hash table"), sub: t("Anahtar → hashCode → kova. Aynı kovaya düşenler zincir olur.", "Key → hashCode → bucket. Those that meet in a bucket form a chain."),
    controls: [select({ label: "hashCode()", value: kind, options: [["java", "31·h + c (String)"], ["length", "return length();"], ["first", "return charAt(0);"], ["one", "return 1;"]], onChange: (v) => { kind = v; reset(); } }).el, key.el,
      h("div", { class: "btn-row" }, button(t("Ekle", "Add"), () => add(key.value.trim()), "small primary"), button(t("Ara", "Search"), () => { const k = key.value.trim(), r = T.find(k); last = { key: k, i: r.i }; say.className = `say ${r.at >= 0 ? "ok" : "no"}`; say.textContent = `“${k}”: ${how(r)}. ${t(`${r.compared} equals. `, `${r.compared} equals. `)}${r.at >= 0 ? t("Bulundu.", "Found.") : t("Yok.", "Not there.")}`; draw(); }, "small"), button(t("Sil", "Remove"), () => { const k = key.value.trim(), r = T.remove(k); last = { i: r.i }; say.className = "say"; say.textContent = r.at >= 0 ? t(`“${k}” silindi.`, `“${k}” removed.`) : t(`“${k}” yok.`, `“${k}” is not there.`); draw(); }, "small"), button(t("+ sözcük", "+ word"), () => { while (next < WORDS.length && T.find(WORDS[next]).at >= 0) next++; add(WORDS[next] ?? `k${T.size}`); }, "small"), button(t("Baştan", "Start over"), reset, "small"))],
    body: [box, say, tiles] });
  reset();
}

/** Positions of a binary tree: x by inorder rank, y by depth. */
function place(tree) { const out = []; let x = 0; const go = (n, d, up) => { if (!n) return; const me = { n, d, up }; go(n.l, d + 1, me); me.x = x++; out.push(me); go(n.r, d + 1, me); }; go(tree, 0, null); return out; }
export function tree(host) {
  const START = [50, 30, 70, 20, 40, 60, 80];
  let root, path = [], sel = null;
  const pic = h("div", {}), say = h("p", { class: "say", role: "status" }), tiles = h("div", {});
  const draw = () => {
    const L = place(root), W = Math.max(8, L.length) * 40 + 20, H = Math.max(2, bst.height(root)) * 52 + 14, X = (p) => p.x * 40 + 30, Y = (p) => p.d * 52 + 24;
    show(pic, h("div", { class: "scroll-x" }, S("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", style: { width: `${W}px`, maxWidth: "none" }, role: "img", "aria-label": t("İkili arama ağacı", "Binary search tree") }, L.filter((p) => p.up).map((p) => S("line", { x1: X(p.up), y1: Y(p.up), x2: X(p), y2: Y(p), class: path.includes(p.n.k) && path.includes(p.up.n.k) ? "ln acc" : "ln thin" })), L.map((p) => S("g", { class: `tnode${p.n.k === sel ? " hit" : path.includes(p.n.k) ? " a" : ""}` }, S("circle", { cx: X(p), cy: Y(p), r: 16 }), S("text", { x: X(p), y: Y(p) + 5, "text-anchor": "middle" }, String(p.n.k)))))));
    const n = bst.size(root);
    show(tiles, stats([[t("Düğüm", "Nodes"), String(n)], [t("Yükseklik", "Height"), String(bst.height(root)), n ? t(`en az ${Math.ceil(Math.log2(n + 1))} olabilirdi`, `could be ${Math.ceil(Math.log2(n + 1))}`) : null, bst.height(root) > 2 * Math.log2(n + 1)], [t("Son işlem", "Last operation"), t(`${path.length} karşılaştırma`, `${path.length} comparisons`)]]));
  };
  const load = (keys) => { root = null; for (const k of keys) root = bst.add(root, k).tree; path = []; sel = null; say.className = "say"; say.textContent = t("Küçükler sola, büyükler sağa.", "Smaller keys go left, larger ones right."); draw(); };
  const key = field({ label: t("Anahtar", "Key"), value: 45, number: true, width: 5 }), order = (name) => { say.className = "say"; say.textContent = bst.walk[name](root).join(" "); };
  const act = (f) => () => { const k = Math.round(key.value); if (Number.isNaN(k)) return; f(k); draw(); };
  tool(host, { title: t("İkili arama ağacı", "Binary search tree"), sub: t("Ekleyin, arayın, silin. Sıralı eklerseniz ne olur?", "Add, search, remove. What happens if you add in sorted order?"),
    controls: [key.el, h("div", { class: "btn-row" }, button(t("Ekle", "Add"), act((k) => { if (bst.size(root) >= 31) return; const r = bst.add(root, k); root = r.tree; path = [...r.path, ...(r.added ? [k] : [])]; sel = k; say.className = "say"; say.textContent = r.added ? t(`${r.path.join(" → ")}${r.path.length ? " → " : ""}boş yer: ${k} buraya.`, `${r.path.join(" → ")}${r.path.length ? " → " : ""}empty place: ${k} goes here.`) : t(`${k} zaten var.`, `${k} is already there.`); }), "small primary"),
      button(t("Ara", "Search"), act((k) => { const r = bst.find(root, k); path = r.path; sel = r.found ? k : null; say.className = `say ${r.found ? "ok" : "no"}`; say.textContent = `${r.path.join(" → ")}: ${r.found ? t("bulundu", "found") : t("yok", "not there")}`; }), "small"),
      button(t("Sil", "Remove"), act((k) => { const r = bst.find(root, k); path = r.path; sel = null; if (!r.found) { say.textContent = t(`${k} yok.`, `${k} is not there.`); return; } const node = r.path.reduce((n, q) => (n.k === q ? n : n.k > q ? n.l : n.r), root), two = node.k === k && node.l && node.r; root = bst.remove(root, k); say.className = "say"; say.textContent = two ? t(`${k} iki çocukluydu: yerine sağ alt ağacın en küçüğü geçti.`, `${k} had two children: the smallest key of its right subtree took its place.`) : t(`${k} silindi; çocuğu (varsa) yerine geçti.`, `${k} removed; its child, if any, took its place.`); }), "small")),
      h("div", { class: "btn-row" }, button(t("inorder", "inorder"), () => order("in"), "small"), button("preorder", () => order("pre"), "small"), button("postorder", () => order("post"), "small"), button(t("Sıralı ekle", "Sorted input"), () => load([10, 20, 30, 40, 50, 60, 70]), "small"), button(t("Baştan", "Start over"), () => load(START), "small"))],
    body: [pic, say, tiles] });
  load(START);
}

export function calltree(host) {
  let n = 5, memo = false;
  const pic = h("div", {}), tiles = h("div", {});
  const draw = () => {
    const { root, calls } = fibCalls(n, memo), L = [];
    let x = 0;
    const go = (c, d, up) => { const me = { c, d, up }; L.push(me); const k = c.kids.map((q) => go(q, d + 1, me)); me.x = k.length ? (k[0].x + k.at(-1).x) / 2 : x++; return me; };
    go(root, 0, null);
    const W = x * 34 + 16, H = Math.max(...L.map((p) => p.d)) * 46 + 40, X = (p) => p.x * 34 + 25, Y = (p) => p.d * 46 + 20;
    show(pic, h("div", { class: "scroll-x" }, S("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", style: { width: `${Math.max(W, 260)}px`, maxWidth: W < 700 ? "100%" : "none" }, role: "img", "aria-label": `fib(${n})` }, L.filter((p) => p.up).map((p) => S("line", { x1: X(p.up), y1: Y(p.up), x2: X(p), y2: Y(p), class: "ln thin" })), L.map((p) => S("g", { class: `tnode${p.c.hit ? " hit" : p.c.n < 2 ? " leaf" : " a"}` }, S("title", {}, `fib(${p.c.n}) = ${p.c.v}`), S("circle", { cx: X(p), cy: Y(p), r: 14 }), S("text", { x: X(p), y: Y(p) + 5, "text-anchor": "middle" }, String(p.c.n)))))));
    show(tiles, stats([[`fib(${n})`, String(root.v)], [t("Çağrı sayısı", "Number of calls"), String(calls), null, true], [`fib(30)`, memo ? "59" : "2 692 537", t("çağrı", "calls")]]));
  };
  tool(host, { title: t("fib(n) çağrı ağacı", "The call tree of fib(n)"), sub: t("Aynı alt problem kaç kez çözülüyor? Hatırlamayı açıp yeniden bakın.", "How often is the same subproblem solved? Switch on remembering and look again."), controls: [slider({ label: "n", min: 1, max: 8, step: 1, value: n, format: String, onInput: (v) => { n = v; draw(); } }).el, choice({ label: t("Sonuçları", "Results"), value: "no", options: [["no", t("unut", "forget")], ["yes", t("hatırla", "remember")]], onChange: (v) => { memo = v === "yes"; draw(); } }).el], body: [pic, tiles] });
  draw();
}
