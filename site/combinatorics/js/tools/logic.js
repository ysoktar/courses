// Tools of the logic topics: truth tables, parse trees, substitution, and a small world for quantifiers.
import { h, t, tool, field, choice, button, stats, show, select } from "../../../shared/js/ui.js";
import * as L from "../lib/logic.js";
import { syntaxText } from "../lib/messages.js";

const TF = (v) => (v ? t("D", "T") : t("Y", "F"));
/** Run fn; a formula that cannot be read becomes a message. */
const guarded = (out, fn) => { try { fn(); } catch (e) { if (!(e instanceof L.LogicError)) throw e; show(out, h("p", { class: "say no", role: "status" }, syntaxText(e))); } };
const live = (f) => { f.input.addEventListener("input", () => { const v = f.input.value, w = v.replace(/->|=>|\/\\|\\\/|~|&|(?<!\|)\|(?![-=|])|\|-|_\|_/g, L.signs); if (w !== v) { const c = f.input.selectionStart + w.length - v.length; f.input.value = w; f.input.setSelectionRange(c, c); f.input.dispatchEvent(new Event("input")); } }); return f; };

/** The truth table of a formula or a sequent, one column per subformula. data-formula sets the start. */
export function truthtable(host) {
  const out = h("div", { class: "tool-body" }), start = host.dataset.formula ?? "¬p ∧ q → p ∧ (q ∨ ¬r)";
  const paint = () => guarded(out, () => {
    const isSeq = /⊢|⊨|\|-/.test(input.value), q = isSeq ? L.parseSequent(input.value) : { premises: [], goal: L.parse(input.value) }, all = [...q.premises, q.goal], names = L.atoms(...all);
    if (names.length > 5) { show(out, h("p", { class: "say no" }, t(`${names.length} atom ${2 ** names.length} satır eder. En çok 5 atom yazın.`, `${names.length} atoms make ${2 ** names.length} rows. Use at most 5.`))); return; }
    const cols = []; for (const f of all) for (const g of L.subformulas(f)) if (g.op !== "atom" && !cols.some((c) => L.same(c, g))) cols.push(g);
    if (!cols.some((c) => L.same(c, q.goal)) && q.goal.op !== "atom") cols.push(q.goal);
    const rows = L.assignments(names).map((v) => ({ v, prem: q.premises.every((p) => L.evaluate(p, v)), goal: L.evaluate(q.goal, v) })), yes = rows.filter((r) => r.goal).length, bad = rows.filter((r) => r.prem && !r.goal);
    const cls = (f) => (L.same(f, q.goal) ? "goal" : q.premises.some((p) => L.same(p, f)) ? "prem" : null);
    show(out, h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("thead", {}, h("tr", {}, names.map((n) => h("th", { class: cls(L.parse(n)) }, L.show(L.parse(n)))), cols.map((c) => h("th", { class: cls(c) }, L.show(c))))),
      h("tbody", {}, rows.map((r) => h("tr", { class: isSeq && r.prem ? (r.goal ? "fits" : "breaks") : null }, names.map((n) => h("td", { class: `${r.v[n] ? "T" : "F"} ${cls(L.parse(n)) ?? ""}` }, TF(r.v[n]))), cols.map((c) => { const x = L.evaluate(c, r.v); return h("td", { class: `${x ? "T" : "F"} ${cls(c) ?? ""}` }, TF(x)); })))))),
      h("p", { class: `say ${isSeq ? (bad.length ? "no" : "ok") : ""}`, role: "status" }, isSeq ? (bad.length ? t(`✗ Gerektirmiyor: öncüllerin hepsinin doğru, sonucun yanlış olduğu ${bad.length} satır var.`, `✗ No entailment: in ${bad.length} row(s) every premise is true and the conclusion false.`) : t(`✓ Gerektiriyor: öncüllerin hepsinin doğru olduğu ${rows.filter((r) => r.prem).length} satırda sonuç da doğru.`, `✓ Entailment: in all ${rows.filter((r) => r.prem).length} row(s) where the premises are true, so is the conclusion.`))
        : yes === rows.length ? t("Totoloji: her satırda doğru.", "A tautology: true in every row.") : yes ? t(`Sağlanabilir: ${rows.length} satırın ${yes} tanesinde doğru.`, `Satisfiable: true in ${yes} of ${rows.length} rows.`) : t("Çelişki: hiçbir satırda doğru değil.", "A contradiction: true in no row.")));
  });
  const input = live(field({ label: t("Formül ya da dizi", "Formula or sequent"), value: start, width: 24, onInput: paint }));
  const ex = (s) => button(s, () => { input.value = s; paint(); }, "small");
  tool(host, { title: t("Doğruluk tablosu", "Truth table"), sub: t("Klavyeden: -> & | ~ ve dizi için |-. Vurgulu satırlar öncüllerin hepsinin doğru olduğu satırlardır.", "From the keyboard: -> & | ~ and |- for a sequent. The highlighted rows are those where every premise is true."), controls: [input.el, h("div", { class: "btn-row" }, ["p ∨ ¬p", "p → q, ¬q ⊢ ¬p", "p ∨ q ⊢ p"].map(ex))], body: [out] });
  paint();
}

/** Lay a tree out: leaves side by side, a parent over the middle of its children. */
function layout(root) {
  let x = 0, deep = 0;
  const walk = (n, d) => { deep = Math.max(deep, d); n.d = d; if (n.kids.length) { n.kids.forEach((k) => walk(k, d + 1)); n.x = (n.kids[0].x + n.kids.at(-1).x) / 2; } else n.x = x++; };
  walk(root, 0);
  return { width: x, deep };
}
function treeSvg(root, { note, pick } = {}) {
  const { width, deep } = layout(root), W = Math.max(300, width * 62), H = deep * 62 + 62, s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), X = (n) => (n.x + 0.5) * (W / width), Y = (n) => n.d * 62 + 28, lines = [], nodes = [];
  const walk = (n) => {
    for (const k of n.kids) { lines.push(s("line", { x1: X(n), y1: Y(n), x2: X(k), y2: Y(k), class: "ln" })); walk(k); }
    const m = note?.(n), act = pick && !n.kids.length;
    nodes.push(s("g", { class: `node ${m?.cls ?? ""}`, ...(act && { role: "button", tabindex: 0, style: "cursor:pointer", onclick: () => pick(n), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(n); } } }) }, s("circle", { cx: X(n), cy: Y(n), r: 17 }), s("text", { x: X(n), y: Y(n) + 5, "text-anchor": "middle" }, n.label), m?.text && s("text", { x: X(n) + 21, y: Y(n) - 9, class: "mut" }, m.text)));
  };
  walk(root);
  return s("svg", { viewBox: `0 0 ${W + 34} ${H}`, class: "tool-svg tree", style: `max-width:${W + 34}px`, role: "img", "aria-label": t("Ayrıştırma ağacı", "Parse tree") }, lines, nodes);
}
/** The parse tree of a formula; press the leaves to give truth values. */
export function parsetree(host) {
  const out = h("div", { class: "tool-body" }), v = {};
  const paint = () => guarded(out, () => {
    const f = L.parse(input.value), quant = JSON.stringify(f).includes('"v"') || L.atoms(f).some((a) => a.includes("(") || a.includes("=")), subs = L.subformulas(f), names = L.atoms(f);
    for (const n of names) v[n] ??= true;
    const root = L.tree(f);
    show(out, treeSvg(root, quant ? { note: (n) => n.state && { cls: n.state, text: n.state === "free" ? t("serbest", "free") : t("bağlı", "bound") } } : { note: (n) => { const x = L.evaluate(n.f, v); return { cls: x ? "T" : "F", text: TF(x) }; }, pick: (n) => { const a = L.show(n.f); if (a in v) { v[a] = !v[a]; paint(); } } }),
      !quant && h("p", { class: "small muted" }, t("Yapraklara basın: atomun değeri değişir, değerler köke doğru hesaplanır.", "Press the leaves: the atom changes its value and the values are worked out up to the root.")),
      stats([[t("Bütün ayraçlarıyla", "With every bracket"), L.show(f, true)], [t("Yükseklik", "Height"), L.height(f)], [t("Alt formül", "Subformulas"), subs.length, subs.map((g) => L.show(g)).join(" · ")]]));
  });
  const input = live(field({ label: t("Formül", "Formula"), value: host.dataset.formula ?? "¬p ∧ q → p ∧ (q ∨ ¬r)", width: 24, onInput: paint }));
  tool(host, { title: t("Ayrıştırma ağacı", "Parse tree"), sub: t("Kök, formülün ana bağlacıdır; en son o hesaplanır.", "The root is the main connective of the formula; it is worked out last."), controls: [input.el], body: [out] });
  paint();
}
/** φ[t/x]: which x change, and whether t is free for x. */
export function substitution(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => guarded(out, () => {
    const f = L.parse(inF.value), eq = L.parse(`${inT.value}=${inT.value}`), term = eq.args[0], x = inX.value.trim();
    if (!L.isVariable(x)) { show(out, h("p", { class: "say no" }, t("x bir değişken olmalı: u, v, w, x, y, z", "x must be a variable: u, v, w, x, y, z"))); return; }
    const g = L.substitute(f, x, term), ok = L.isFreeFor(f, x, term);
    show(out, treeSvg(L.tree(f), { note: (n) => n.state && { cls: n.label === x && n.state === "free" ? "hit" : n.state, text: n.state === "free" ? t("serbest", "free") : t("bağlı", "bound") } }), h("p", { class: "bigline" }, `φ[${L.showTerm(term)}/${x}] = ${L.show(g)}`),
      h("p", { class: `say ${ok ? "ok" : "no"}`, role: "status" }, !L.isFreeIn(f, x) ? t(`${x} bu formülde serbest geçmiyor: formül değişmez.`, `${x} does not occur free in this formula: nothing changes.`) : ok ? t(`✓ ${L.showTerm(term)}, ${x} için serbest.`, `✓ ${L.showTerm(term)} is free for ${x}.`) : t(`✗ ${L.showTerm(term)}, ${x} için serbest değil: terimdeki bir değişken niceleyicinin etkisine giriyor ve anlam değişiyor.`, `✗ ${L.showTerm(term)} is not free for ${x}: a variable of the term falls under a quantifier and the meaning changes.`)));
  });
  const inF = live(field({ label: "φ", value: "S(x) ∧ ∀y(P(x) → Q(y))", width: 18, onInput: paint })), inX = field({ label: t("değişken x", "variable x"), value: "x", width: 3, onInput: paint }), inT = field({ label: t("terim t", "term t"), value: "f(y, y)", width: 6, onInput: paint });
  tool(host, { title: t("Yerine koyma", "Substitution"), sub: t("Yalnızca serbest x'ler değişir. t'yi f(z, z) yapıp farkı görün.", "Only free x's change. Make t f(z, z) and see the difference."), controls: [inF.el, inX.el, inT.el], body: [out] });
  paint();
}

/** Four people and who likes whom: read formulas in a world you can change. */
export function world(host) {
  const N = 4, WHO = ["Ada", "Bora", "Cem", "Defne"], rel = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => j === (i + 1) % N)), student = [true, true, false, true], out = h("div", { class: "tool-row" }), res = h("div", { class: "tool-body" });
  const LIST = ["∀x∃y L(x, y)", "∃y∀x L(x, y)", "∃x∀y L(x, y)", "∀x(S(x) → ∃y L(x, y))", "∃x(S(x) ∧ ¬L(x, x))", "∀x∀y(L(x, y) → L(y, x))", "¬∃x L(x, x)"];
  const paint = () => {
    show(out, h("div", {}, h("p", { class: "small" }, t("Satırdaki sütundakini seviyor mu? L(x, y): x, y'yi seviyor. S(x): x öğrenci.", "Does the row like the column? L(x, y): x likes y. S(x): x is a student.")), h("div", { class: "table-scroll" }, h("table", { class: "truth world" }, h("thead", {}, h("tr", {}, h("th", {}, "x \\ y"), WHO.map((w) => h("th", {}, w)), h("th", {}, "S"))), h("tbody", {}, WHO.map((w, i) => h("tr", {}, h("th", {}, w), WHO.map((u, j) => h("td", {}, h("button", { type: "button", "aria-pressed": String(rel[i][j]), "aria-label": `L(${w}, ${u})`, onclick: () => { rel[i][j] = !rel[i][j]; paint(); } }, rel[i][j] ? "♥" : "·"))), h("td", {}, h("button", { type: "button", "aria-pressed": String(student[i]), "aria-label": `S(${w})`, onclick: () => { student[i] = !student[i]; paint(); } }, student[i] ? "✓" : "·")))))))), res);
    const W = { size: N, rel: { L: (a, b) => rel[a][b], S: (a) => student[a] }, fun: {} };
    const row = (text) => { const f = L.parse(text), v = L.truthIn(W, f); return h("li", { class: v ? "T" : "F" }, h("b", {}, TF(v)), " ", L.show(f)); };
    let own;
    try { const f = L.parse(input.value); own = L.freeVariables(f).length ? h("li", {}, t("Formülde serbest değişken var: değeri dünyaya bakarak belli olmaz.", "The formula has a free variable: the world alone does not settle its value.")) : row(input.value); } catch (e) { own = h("li", {}, e instanceof L.LogicError ? syntaxText(e) : t("Yalnızca L(x, y), S(x) ve = kullanın.", "Use only L(x, y), S(x) and =.")); }
    show(res, h("ul", { class: "worldlist" }, LIST.map(row), own));
  };
  const input = live(field({ label: t("Kendi formülünüz", "Your own formula"), value: "∀x ¬L(x, x)", width: 20, onInput: paint }));
  const preset = (label, fn, s) => button(label, () => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) rel[i][j] = fn(i, j); if (s) s.forEach((v, i) => { student[i] = v; }); paint(); }, "small");
  tool(host, { title: t("Küçük bir dünya", "A small world"), sub: t("Kalplere basın ve formüllerin değerini izleyin. ∀∃ ile ∃∀ ne zaman ayrılıyor?", "Press the hearts and watch the formulas. When do ∀∃ and ∃∀ part ways?"), controls: [input.el, h("div", { class: "btn-row" }, preset(t("Zincir", "Chain"), (i, j) => j === (i + 1) % N), preset(t("Herkes Ada'yı", "Everyone likes Ada"), (_, j) => j === 0), preset(t("Hiç kimse", "Nobody"), () => false))], body: [out] });
  paint();
}

/** A claim about n tried on small cases: what a table can and cannot show. */
export function pattern(host) {
  const prime = (x) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; }, choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
  const CLAIMS = {
    sum: { name: "1 + 2 + … + n = n(n + 1)/2", from: 1, left: (n) => { let s = 0; for (let k = 1; k <= n; k++) s += k; return s; }, right: (n) => (n * (n + 1)) / 2, proof: true },
    odd: { name: "1 + 3 + … + (2n − 1) = n²", from: 1, left: (n) => { let s = 0; for (let k = 1; k <= n; k++) s += 2 * k - 1; return s; }, right: (n) => n * n, proof: true },
    euler: { name: t("n² + n + 41 asaldır", "n² + n + 41 is prime"), from: 0, left: (n) => n * n + n + 41, test: (n) => prime(n * n + n + 41) },
    circle: { name: t("çemberde n nokta: en çok 2ⁿ⁻¹ bölge", "n points on a circle: at most 2ⁿ⁻¹ regions"), from: 1, left: (n) => 1 + choose(n, 2) + choose(n, 4), right: (n) => 2 ** (n - 1) },
  };
  const out = h("div", { class: "tool-body" }), paint = () => {
    const c = CLAIMS[pick.value], upto = Number(limit.value), all = Array.from({ length: upto }, (_, i) => c.from + i), holds = (n) => (c.test ? c.test(n) : c.left(n) === c.right(n)), bad = all.find((n) => !holds(n)), shown = all.length > 12 ? [...all.slice(0, 5), null, ...all.slice(-6)] : all;
    show(out, h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("thead", {}, h("tr", {}, h("th", {}, "n"), h("th", {}, c.right ? t("sol yan", "left side") : t("değer", "value")), c.right && h("th", {}, t("sağ yan", "right side")), h("th", {}, ""))), h("tbody", {}, shown.map((n) => (n === null ? h("tr", {}, h("td", { colspan: 4 }, "⋮")) : h("tr", { class: holds(n) ? null : "breaks" }, h("td", {}, n), h("td", {}, c.left(n)), c.right && h("td", {}, c.right(n)), h("td", {}, holds(n) ? "✓" : "✗"))))))),
      h("p", { class: `say ${bad !== undefined ? "no" : ""}`, role: "status" }, bad !== undefined ? t(`✗ n = ${bad} iddiayı bozuyor${c.test ? `: ${c.left(bad)} asal değil` : ""}. Önceki ${bad - c.from} örnek hiçbir şey kanıtlamamıştı.`, `✗ n = ${bad} breaks the claim${c.test ? `: ${c.left(bad)} is not prime` : ""}. The ${bad - c.from} examples before it had proved nothing.`) : c.proof ? t(`İlk ${upto} örnek tutuyor. Ama asıl güvenceyi örnekler değil tümevarım kanıtı verir.`, `The first ${upto} cases agree. The certainty comes from the proof by induction, not from the cases.`) : t(`İlk ${upto} örnek tutuyor. Daha fazlasına bakın…`, `The first ${upto} cases agree. Look at more…`)));
  };
  const pick = select({ label: t("İddia", "Claim"), options: Object.entries(CLAIMS).map(([k, c]) => [k, c.name]), value: "euler", onChange: () => { limit.value = "5"; paint(); } }), limit = choice({ label: t("Denenen örnek", "Cases tried"), options: [["5", "5"], ["10", "10"], ["50", "50"]], value: "5", onChange: paint });
  tool(host, { title: t("Örnekler ne kanıtlar?", "What do examples prove?"), sub: t("Her iddiayı önce 5, sonra 10, sonra 50 örnekle deneyin.", "Try each claim on 5 cases, then 10, then 50."), controls: [pick.el, limit.el], body: [out] });
  paint();
}
