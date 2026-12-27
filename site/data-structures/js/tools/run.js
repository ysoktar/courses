// Algorithms the reader feeds and watches: sorts, scans with a stack, recursion traces, tree traversals, merging, tries, Huffman.
import { h, t, button, choice, field, show, stats, tool } from "../../../shared/js/ui.js";
import { MERGE_JAVA, SCAN_JAVA, SORT_JAVA, TRACE_JAVA, TRACES, WALK_JAVA, mergeFrames, parseTree, scanFrames, sortFrames, traceFrames, walk, walkFrames } from "../lib/algos.js";
import { HUFFMAN_JAVA, buildTrie, followTrie, huffman as code, trieScene, trieSize } from "../lib/text.js";
import { method } from "../lib/method.js";
import { treeScene } from "../lib/trees.js";
import { player } from "./player.js";
import { stage } from "../../../shared/stage/stage.js";

const go = () => t("Çalıştır", "Run");
const numbers = (s, max = 12) => { const l = s.split(/[\s,;]+/).filter(Boolean).map(Number); return l.length > 0 && l.length <= max && l.every((x) => Number.isInteger(x) && x >= 0 && x < 1000) ? l : null; };
const enter = (f, run) => f.input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
const code2 = (java, name) => { const m = method(java, name); return { text: m.text, lines: m.lines }; };

const SORTS = { selection: ["Seçmeli", "Selection"], insertion: ["Eklemeli", "Insertion"], heap: ["Heap sort", "Heap sort"] };
export function sort(host) {
  const kinds = (host.dataset.kinds ?? "selection,insertion,heap").split(","), say = h("p", { class: "say no" }), view = player(t("Sıralama", "Sorting"));
  const input = field({ label: t("Sayılar", "Numbers"), value: host.dataset.list ?? "7 4 8 2 5 3 9", width: 15 });
  const run = (play = true) => { const l = numbers(input.value, 10); say.textContent = l && l.length > 1 ? "" : t("2–10 tam sayı yazın.", "Type 2 to 10 whole numbers."); if (!l || l.length < 2) return; const a = code2(SORT_JAVA, pick.value); if (pick.value === "heap") { const b = method(SORT_JAVA, "down"), at = a.text.split("\n").length + 1; for (const [k, v] of b.lines) a.lines.set(k, v + at); a.text += `\n\n${b.text}`; } view.code.set(a); const f = sortFrames(pick.value, l); if (play) view.play(f); else { view.still(f[0].scene); view.note.textContent = t("“Çalıştır” ile başlayın.", "Press “Run” to start."); } };
  const pick = choice({ label: t("Yöntem", "Method"), options: kinds.map((k) => [k, t(...SORTS[k])]), value: kinds[0], onChange: () => run(false) });
  enter(input, run);
  tool(host, { title: host.dataset.title ?? t("Adım adım sıralama", "Sorting step by step"), sub: t("Yeşil öğeler son yerindedir; eklemelide yalnızca kendi aralarında sıralıdır.", "Green items are in their final place; with insertion sort they are only sorted among themselves."), controls: [kinds.length > 1 && pick.el, input.el, h("div", { class: "btn-row" }, button(go(), () => run(), "small primary"), button(t("Sıralı", "Sorted"), () => { input.value = "1 2 3 4 5 6 7"; run(); }, "small"), button(t("Ters", "Reversed"), () => { input.value = "7 6 5 4 3 2 1"; run(); }, "small"))].filter(Boolean), body: [say, view.el] });
  run(false);
}

const SCANS = { brackets: { name: ["Ayraç eşleme", "Matching brackets"], ex: ["{[(a+b)*c]-d}", "([)]", "((x)", "())"] }, postfix: { name: ["Postfix hesap", "Postfix arithmetic"], ex: ["3 4 + 2 *", "8 2 5 * + 1 3 2 * + 4 - /", "9 3 - 2 /"] }, infix: { name: ["Infix → postfix", "Infix → postfix"], ex: ["3 + 4 * 2", "( 3 + 4 ) * 2", "9 - 4 - 1"] } };
export function scan(host) {
  const kinds = (host.dataset.kinds ?? "brackets,postfix,infix").split(","), say = h("p", { class: "say no" }), view = player(t("Yığıtla tarama", "Scanning with a stack"), { tries: false }), ex = h("div", { class: "btn-row" });
  const input = field({ label: t("Girdi", "Input"), value: SCANS[kinds[0]].ex[0], width: 17 });
  const run = (play = true) => {
    const k = pick.value, s = input.value.trim(), words = k === "brackets" ? s.length <= 24 && s.length > 0 : s.split(/\s+/).length <= 17 && s.split(/\s+/).every((w) => /^(\d{1,3}|[-+*/])$/.test(w) || (k === "infix" && /^[()]$/.test(w)));
    say.textContent = words ? "" : k === "brackets" ? t("En çok 24 karakter.", "At most 24 characters.") : t("Sayıları ve işlemleri boşlukla ayırın: + - * /", "Put blanks between numbers and operators: + - * /");
    if (!words) return;
    view.code.set(code2(SCAN_JAVA, k)); const f = scanFrames(k, s).frames; if (play) view.play(f); else { view.still(f[0].scene); view.note.textContent = t("“Çalıştır” ile başlayın.", "Press “Run” to start."); }
  };
  const examples = () => show(ex, SCANS[pick.value].ex.map((s) => button(s, () => { input.value = s; run(); }, "small mono")));
  const pick = choice({ label: t("İş", "Task"), options: kinds.map((k) => [k, t(...SCANS[k].name)]), value: kinds[0], onChange: (k) => { [input.value] = SCANS[k].ex; examples(); run(false); } });
  enter(input, run); examples();
  tool(host, { title: host.dataset.title ?? (kinds.length > 1 ? t("Yığıtla tarama", "Scanning with a stack") : t(...SCANS[kinds[0]].name)), sub: t("Girdi soldan sağa bir kez okunur; hatırlanması gereken her şey yığıttadır.", "The input is read once from left to right; everything worth remembering is on the stack."), controls: [kinds.length > 1 && pick.el, input.el, button(go(), () => run(), "small primary")].filter(Boolean), body: [ex, say, view.el] });
  run(false);
}

const TRACED = { factorial: ["n!", "n!"], linearSum: ["Doğrusal toplam", "Linear sum"], binarySum: ["İkili toplam", "Binary sum"], power: ["Hızlı üs", "Fast power"], fib: ["Fibonacci", "Fibonacci"] };
export function trace(host) {
  const kinds = (host.dataset.kinds ?? Object.keys(TRACED).join()).split(","), view = player(t("Özyineleme izi", "Recursion trace"), { tries: false }), out = h("div", {});
  const n = field({ label: "n", value: 4, number: true, width: 4 }), say = h("p", { class: "say no" });
  const run = (play = true) => {
    const k = pick.value, v = n.value, ok = Number.isInteger(v) && v >= 1 && v <= TRACES[k].max; say.textContent = ok ? "" : t(`1 ile ${TRACES[k].max} arasında bir tam sayı.`, `A whole number from 1 to ${TRACES[k].max}.`); if (!ok) return;
    view.code.set(code2(TRACE_JAVA, k)); const r = traceFrames(k, v), c = r.frames.at(-1).counts; show(out, stats([[t("Çağrı", "Calls"), String(r.calls)], [t("En çok çerçeve", "Most frames at once"), String(c.depth), t("bellek", "memory")], [t("Sonuç", "Result"), String(r.result)]]));
    if (play) view.play(r.frames); else { view.still(r.frames.at(-1).scene); view.note.textContent = t("Bitmiş iz. “Çalıştır” ile oluşmasını izleyin.", "The finished trace. Press “Run” to watch it grow."); }
  };
  const pick = choice({ label: t("Metot", "Method"), options: kinds.map((k) => [k, t(...TRACED[k])]), value: kinds[0], onChange: (k) => { n.value = { power: 13, binarySum: 8 }[k] ?? 4; run(false); } });
  if (kinds[0] === "power") n.value = 13; if (kinds[0] === "binarySum") n.value = 8;
  enter(n, run);
  tool(host, { title: host.dataset.title ?? t("Özyineleme izi", "Recursion trace"), sub: t("Her kutu bir çağrı. Yeşil kutu sonucunu döndürmüştür.", "Every box is a call. A green box has returned its result."), controls: [kinds.length > 1 && pick.el, n.el, button(go(), () => run(), "small primary")].filter(Boolean), body: [say, out, view.el] });
  run(false);
}

const WALKS = { preorder: ["Önce kök", "Preorder"], inorder: ["Ortada kök", "Inorder"], postorder: ["Sonda kök", "Postorder"], level: ["Düzey düzey", "Level by level"] };
const TREES = { letters: ["A … I", "A … I", "(A (B (D _ G) E) (C (F H I) _))"], expression: ["İfade ağacı", "Expression tree", "(+ (* (- 7 2) 3) (/ 8 4))"], search: ["Arama ağacı", "Search tree", "(44 (17 _ 32) (78 (50 48 62) 88))"] };
export function traverse(host) {
  const view = player(t("Ağaç dolaşması", "Tree traversal"));
  const names = (host.dataset.trees ?? "letters,expression,search").split(","); let root;
  const mine = h("div", { class: "btn-row" }), say = h("p", { class: "say", "aria-live": "polite" });
  const load = (k) => { root = parseTree(TREES[k][2]); still(); };
  const still = () => { view.still(treeScene(root, {}, () => ({}), { dx: 42, dy: 54 })); view.code.set(code2(WALK_JAVA, order.value)); view.note.textContent = t("Önce sırayı kâğıda yazın, sonra çalıştırın.", "Write the order on paper first, then run it."); say.textContent = ""; };
  const answer = field({ label: t("Tahmininiz", "Your guess"), value: "", width: 16 });
  const check = () => { const want = walk(root, order.value).map((n) => n.key), got = answer.value.toUpperCase().split(/[\s,]+/).filter(Boolean), list = got.length === 1 && want.every((x) => x.length === 1) ? [...got[0]] : got, bad = want.findIndex((x, i) => x !== list[i]); say.className = `say ${bad < 0 && list.length === want.length ? "ok" : "no"}`; say.textContent = bad < 0 && list.length === want.length ? t("✓ Doğru.", "✓ Right.") : t(`✗ ${bad + 1}. sırada ayrılıyor.`, `✗ It goes wrong at place ${bad + 1}.`); };
  const order = choice({ label: t("Sıra", "Order"), options: Object.entries(WALKS).map(([k, v]) => [k, t(...v)]), value: host.dataset.order ?? "preorder", onChange: still });
  const tree = choice({ label: t("Ağaç", "Tree"), options: names.map((k) => [k, t(TREES[k][0], TREES[k][1])]), value: names[0], onChange: load });
  enter(answer, check); show(mine, answer.el, button(t("Denetle", "Check"), check, "small"), button(go(), () => view.play(walkFrames(root, order.value)), "small primary"));
  tool(host, { title: host.dataset.title ?? t("Dolaşma sıraları", "Traversal orders"), sub: t("Aynı ağaç, dört ayrı sıra.", "One tree, four orders."), controls: [names.length > 1 && tree.el, order.el].filter(Boolean), body: [mine, say, view.el] });
  load(names[0]);
}

export function merge(host) {
  const view = player(t("Birleştirme", "Merging"), { tries: false }), say = h("p", { class: "say no" });
  const a = field({ label: "A", value: "2 5 8 12 15", width: 11 }), b = field({ label: "B", value: "1 5 9 12", width: 11 });
  const run = (play = true) => { const [x, y] = [a, b].map((f) => { const l = numbers(f.value, 9); return l && [...new Set(l)].sort((p, q) => p - q); }); say.textContent = x && y ? "" : t("Her kümeye 1–9 tam sayı yazın.", "Type 1 to 9 whole numbers for each set."); if (!x || !y) return; view.code.set(code2(MERGE_JAVA, "merge")); const r = mergeFrames(x, y, Number(what.value)); if (play) view.play(r.frames); else { view.still(r.frames[0].scene); view.note.textContent = t("“Çalıştır” ile başlayın.", "Press “Run” to start."); } };
  const what = choice({ label: t("Ne?", "What?"), options: [["0", t("A ∪ B", "A ∪ B")], ["1", "A ∩ B"], ["2", "A − B"]], value: "0", onChange: () => run(false) });
  for (const f of [a, b]) enter(f, run);
  tool(host, { title: t("Üç işlem, tek kalıp", "Three operations, one pattern"), controls: [what.el, a.el, b.el, button(go(), () => run(), "small primary")], body: [say, view.el] });
  run(false);
}

/** Standard, compressed and suffix tries of the reader's words, with a search for a pattern. */
export function tries(host) {
  const suffix = host.dataset.suffix != null, st = stage("Trie"), out = h("div", {}), say = h("p", { class: "say", "aria-live": "polite" });
  const words = field({ label: suffix ? t("Metin", "Text") : t("Sözcükler", "Words"), value: suffix ? "minimize" : "bear bell bid bull buy sell stock stop", width: 22, onInput: () => draw() }), p = field({ label: t("Aranan", "Pattern"), value: suffix ? "nim" : "sto", width: 7, onInput: () => draw() });
  const kind = choice({ label: t("Biçim", "Form"), options: [["0", t("standart", "standard")], ["1", t("sıkıştırılmış", "compressed")]], value: suffix ? "1" : "0", onChange: () => draw() });
  const draw = () => {
    const w = words.value.toLowerCase().replace(/[^a-z\s]/g, "").trim(), list = suffix ? [...w.replace(/\s/g, "").slice(0, 10)].map((_, i, l) => l.slice(i).join("")) : w.split(/\s+/).filter(Boolean).slice(0, 10).map((x) => x.slice(0, 8));
    if (!list.length) return;
    const root = buildTrie(list, kind.value === "1"), q = p.value.toLowerCase().trim(), f = q ? followTrie(root, q) : null, ends = (n) => (n.word ? 1 : 0) + n.kids.reduce((s, k) => s + ends(k), 0), scene = trieScene(root, f ? f.path.slice(1) : []);
    st.fit([scene]); st.draw(scene, false);
    show(out, stats([[t("Düğüm", "Nodes"), String(trieSize(root)), kind.value === "1" ? t(`${list.length} dizgi için en çok ${2 * list.length}`, `at most ${2 * list.length} for ${list.length} strings`) : t(`${list.join("").length} harf`, `${list.join("").length} letters`)], [t("Sözcük sonu", "Word ends"), String(ends(root)), t("kalın çerçeve", "thick outline")]]));
    say.className = `say ${f?.ok ? "ok" : "no"}`;
    const n = f?.ok ? ends(f.path.at(-1)) : 0;
    say.textContent = !f ? "" : f.ok ? (suffix ? t(`✓ “${q}” metinde ${n} kez geçiyor: altındaki yaprak sayısı kadar.`, `✓ “${q}” occurs ${n} time${n > 1 ? "s" : ""} in the text: as many as there are ends below it.`) : t(`✓ “${q}” ile başlayan ${n} sözcük var.`, `✓ ${n} word${n > 1 ? "s begin" : " begins"} with “${q}”.`)) : t(`✗ “${q}” burada kopuyor: “${f.rest}” için yol yok.`, `✗ “${q}” breaks off here: no way on for “${f.rest}”.`);
  };
  tool(host, { title: suffix ? t("Sonek trie'si", "Suffix trie") : t("Standart ve sıkıştırılmış trie", "Standard and compressed trie"), sub: suffix ? t("Metnin bütün sonekleri. Her parça, bir sonekin önekidir.", "All suffixes of the text. Every piece of the text is a prefix of some suffix.") : t("En çok on sözcük, İngilizce küçük harfler.", "At most ten words in small letters."), controls: [words.el, p.el, kind.el], body: [st.el, say, out] });
  draw();
}

export function huffman(host) {
  const view = player("Huffman", { tries: false }), out = h("div", {}), text = field({ label: t("Metin", "Text"), value: "abracadabra", width: 20 }), say = h("p", { class: "say no" });
  const run = (play = true) => {
    const s = text.value, kinds = new Set(s).size, ok = s.length > 0 && s.length <= 60 && kinds <= 12; say.textContent = ok ? "" : t("En çok 60 harf ve 12 ayrı harf.", "At most 60 letters, 12 of them different."); if (!ok) return;
    const r = code(s), fixed = Math.max(1, Math.ceil(Math.log2(kinds))) * s.length; view.code.set(code2(HUFFMAN_JAVA, "codes"));
    show(out, stats([[t("Huffman", "Huffman"), `${r.bits} bit`, t(`harf başına ${(r.bits / s.length).toFixed(2).replace(".", ",")}`, `${(r.bits / s.length).toFixed(2)} per letter`), true], [t("Sabit uzunluk", "Fixed length"), `${fixed} bit`, t(`harf başına ${fixed / s.length}`, `${fixed / s.length} per letter`)]]), h("div", { class: "scroll-x" }, h("table", { class: "simple" }, h("tbody", {}, h("tr", {}, [...r.codes].map(([c]) => h("th", {}, c === " " ? "␣" : c))), h("tr", {}, [...r.codes].map(([, b]) => h("td", {}, h("code", {}, b))))))));
    if (play) view.play(r.frames); else { view.still(r.frames.at(-1).scene); view.note.textContent = t("Bitmiş ağaç. “Çalıştır” ile kurulmasını izleyin.", "The finished tree. Press “Run” to watch it being built."); }
  };
  enter(text, run);
  tool(host, { title: t("Huffman kodunu kurun", "Build a Huffman code"), sub: t("Eşitlikte alfabede önce gelen alınır; başka seçimler başka kodlar verir ama toplam bit sayısı aynı kalır.", "Ties go to the letter that comes first in the alphabet; other choices give other codes, but the total number of bits stays the same."), controls: [text.el, button(go(), () => run(), "small primary")], body: [say, view.el, out] });
  run(false);
}
