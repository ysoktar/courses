// The question types of the practice generator. make(r) returns { q, answer, unit, steps } with a number as the answer, or
// { q, options, answer: index, steps }. Logic answers are not written down here: lib/logic.js works them out.
import { t, fmt, sup } from "../../shared/js/ui.js";
import * as L from "./lib/logic.js";
import * as A from "./lib/algos.js";

const G = (page, tr, en, make) => ({ page, get name() { return t(tr, en); }, make });
const num = (x) => (Number.isInteger(x) ? String(x).replace("-", "−") : fmt(x, 4));
const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r.num(0, i, 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** An exact number. */
const exact = (q, answer, steps, unit = "") => ({ q, answer, unit, steps, tol: 0 });
/** One right option among up to three wrong ones, in random order. */
const choose = (r, q, right, wrong, steps) => { const others = shuffle(r, new Set(wrong.filter((w) => w !== right))).slice(0, 3), options = shuffle(r, [right, ...others]); return { q, options, answer: options.indexOf(right), steps }; };
const yesNo = (q, yes, steps) => ({ q, options: [t("Evet", "Yes"), t("Hayır", "No")], answer: yes ? 0 : 1, steps });

const f = L.parse, s = (g) => L.show(g), atom = (name) => ({ op: "atom", name, args: [] });
const not = (a) => ({ op: "not", a }), bin = (op, a, b) => ({ op, a, b }), SIGN = { and: "∧", or: "∨", imp: "→" };
const equivalent = (a, b) => L.entails([a], b).holds && L.entails([b], a).holds;
/** A random formula over p, q, r with n connectives. */
const formula = (r, n) => { if (!n) return atom(r.pick(["p", "q", "r"])); if (r.num(1, 4, 1) === 1) return not(formula(r, n - 1)); const k = r.num(0, n - 1, 1); return bin(r.pick(["and", "or", "imp"]), formula(r, k), formula(r, n - 1 - k)); };
/** Pairs of the letters p … s, some of them negated or joined: the A and B of a rule. */
const parts = (r) => shuffle(r, ["p", "q", "r", "s", "¬p", "¬q", "p ∧ r", "q ∨ s"]).slice(0, 2).map(f);

/** Every way to bracket x₀ o₁ x₁ o₂ x₂ …. */
const shapes = (xs, ops) => (xs.length === 1 ? [xs[0]] : ops.flatMap((op, i) => shapes(xs.slice(0, i + 1), ops.slice(0, i)).flatMap((a) => shapes(xs.slice(i + 1), ops.slice(i + 1)).map((b) => bin(op, a, b)))));

const list = (a) => `⟨${a.join(", ")}⟩`;
const array = (r, n, max = 20) => shuffle(r, Array.from({ length: max }, (_, i) => i + 1)).slice(0, n);
const lg = (n) => Math.floor(Math.log2(n));
const frac = (a, b) => { const g = ((x, y) => { while (y) [x, y] = [y, x % y]; return x; })(a, b); return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`; };
const times = (a) => (a === 1 ? "" : a);
const nTo = (p) => (p === 0 ? "1" : p === 1 ? "n" : `n${sup(p)}`);
const lgTo = (k) => (k === 0 ? "" : k === 1 ? "lg n" : `lg${sup(k)} n`);
const order = (p, k) => (typeof p === "number" ? (p === 0 && k ? lgTo(k) : `${nTo(p)}${k ? ` ${lgTo(k)}` : ""}`) : `n^(${p})${k ? ` ${lgTo(k)}` : ""}`);
const theta = (p, k = 0) => `Θ(${order(p, k)})`;

export const DRILLS = [
  // ---- logic
  G("propositions", "Ayraçları yerine koymak", "Putting the brackets back", (r) => {
    const a = r.pick(["and", "or"]), b = r.pick(["and", "or"]), ops = r.pick([[a, "imp", b], ["imp", "imp", a], [a, "imp", "imp"], ["imp", a, "imp"]]), xs = shuffle(r, ["p", "q", "r", "s"]).map((x) => (r.num(1, 3, 1) === 1 ? not(atom(x)) : atom(x)));
    const text = xs.map((x, i) => s(x) + (i < 3 ? ` ${SIGN[ops[i]]} ` : "")).join(""), full = (g) => (g.op === "atom" || g.op === "not" ? s(g) : `(${full(g.a)} ${SIGN[g.op]} ${full(g.b)})`), out = (g) => full(g).slice(1, -1);
    return choose(r, t(`${text} formülü ayraçlarla nasıl yazılır?`, `How is ${text} written with all its brackets?`), out(f(text)), shapes(xs, ops).map(out), [t("Önce ¬, sonra ∧ ve ∨, en son → bağlar.", "¬ binds first, then ∧ and ∨, and → last."), t("Birden çok → sağdan gruplanır: a → b → c, a → (b → c) demektir.", "Several → group to the right: a → b → c means a → (b → c)."), out(f(text))]);
  }),
  G("propositions", "Cümleden formüle", "From sentence to formula", (r) => {
    const [ptr, pen, qtr, qen] = r.pick([["Yağmur yağar", "it rains", "maç ertelenir", "the match is put off"], ["Sayı 6'ya bölünür", "the number is divisible by 6", "sayı çifttir", "the number is even"], ["Alarm çalar", "the alarm rings", "kapı açıktır", "the door is open"], ["Sunucu kapanır", "the server goes down", "yedek devreye girer", "the backup takes over"]]);
    const [tr, en, ans, whyTr, whyEn] = r.pick([
      ["p ise q", "if p then q", "p → q", "Koşulun kendisi.", "The conditional itself."],
      ["p, yalnızca q ise", "p only if q", "p → q", "“Yalnızca q ise”: q olmadan p olmaz.", "“Only if q”: no p without q."],
      ["q, p için yeterlidir", "q is sufficient for p", "q → p", "Yeterli olan okun solundadır.", "What is sufficient stands left of the arrow."],
      ["q, p için gereklidir", "q is necessary for p", "p → q", "Gerekli olan okun sağındadır.", "What is necessary stands right of the arrow."],
      ["q olmadıkça p", "p unless q", "¬q → p", "q olmazsa p olur.", "If not q, then p."],
      ["ne p ne q", "neither p nor q", "¬p ∧ ¬q", "İkisi de yok.", "Both are false."],
      ["p ve q birlikte olmaz", "not both p and q", "¬(p ∧ q)", "Olumsuzlanan, birlikte olmalarıdır.", "What is denied is that they hold together."],
      ["p ama q değil", "p but not q", "p ∧ ¬q", "“Ama” mantıkta “ve”dir.", "“But” is “and” in logic."]]);
    const pool = ["p → q", "q → p", "¬q → p", "¬p ∧ ¬q", "¬(p ∧ q)", "p ∧ ¬q", "p ∨ q", "¬p → q"].filter((x) => !equivalent(f(x), f(ans)));
    return choose(r, t(`p: “${ptr}”, q: “${qtr}”. “${tr}” hangi formüldür?`, `p: “${pen}”, q: “${qen}”. Which formula says “${en}”?`), ans, pool, [t(whyTr, whyEn), ans]);
  }),
  G("natural-deduction", "Hangi kural?", "Which rule?", (r) => {
    const [a, b] = parts(r), and = bin("and", a, b), or = bin("or", a, b), imp = bin("imp", a, b);
    const [rows, res, rule] = r.pick([[[and], a, "∧e₁ 1"], [[and], b, "∧e₂ 1"], [[a, b], and, "∧i 1,2"], [[a], or, "∨i₁ 1"], [[b], or, "∨i₂ 1"], [[a, imp], b, "→e 1,2"], [[imp, not(b)], not(a), "MT 1,2"], [[not(not(a))], a, "¬¬e 1"], [[a], not(not(a)), "¬¬i 1"]]), n = rows.length;
    const all = n === 1 ? ["∧e₁ 1", "∧e₂ 1", "∨i₁ 1", "∨i₂ 1", "¬¬e 1", "¬¬i 1"] : ["∧i 1,2", "→e 1,2", "MT 1,2", "∨e 1,2", "→i 1–2"];
    return choose(r, t(`${rows.map((x, i) => `${i + 1}: ${s(x)}`).join("  ·  ")}  ·  ${n + 1}: ${s(res)}. ${n + 1}. satırın gerekçesi nedir?`, `${rows.map((x, i) => `${i + 1}: ${s(x)}`).join("  ·  ")}  ·  ${n + 1}: ${s(res)}. What justifies line ${n + 1}?`), rule, all, [t(`Ana bağlaca bakın: ${rows.map(s).join(" ve ")} satırından ${s(res)}.`, `Look at the main connective: ${s(res)} from ${rows.map(s).join(" and ")}.`), rule]);
  }),
  G("natural-deduction", "Hangi kutu?", "Which box?", (r) => {
    const [a, b] = parts(r), c = f(r.pick(["u", "w"]).replace("u", "t").replace("w", "r ∧ t")), goal = r.pick([0, 1]) ? bin("imp", a, b) : bin("imp", a, bin("imp", b, c)), box = (x, y) => t(`${s(x)} varsay, ${s(y)} elde et`, `assume ${s(x)}, reach ${s(y)}`);
    return choose(r, t(`${s(goal)} formülünü →i ile kanıtlamak için ne yaparsınız?`, `To prove ${s(goal)} by →i, what do you do?`), box(goal.a, goal.b), [box(goal.b, goal.a), box(not(goal.a), goal.b), box(goal, goal.b), box(goal.a, not(goal.b))], [t("→i: okun solunu bir kutunun başında varsayın, sağını kutunun sonunda elde edin.", "→i: assume the left side at the top of a box and reach the right side at its end."), box(goal.a, goal.b)]);
  }),
  G("negation", "Olumsuzlamayı içeri almak", "Moving a negation inside", (r) => {
    const [x, y] = shuffle(r, ["p", "q", "r", "¬p", "¬q", "¬r"]).slice(0, 2), a = f(x), b = f(y.replace("¬", "") === x.replace("¬", "") ? "s" : y), op = r.pick(["and", "or", "imp"]), g = not(bin(op, a, b)), neg = (h) => (h.op === "not" ? h.a : not(h));
    const right = op === "and" ? bin("or", neg(a), neg(b)) : op === "or" ? bin("and", neg(a), neg(b)) : bin("and", a, neg(b));
    const wrong = [bin("and", neg(a), neg(b)), bin("or", neg(a), neg(b)), bin("and", a, neg(b)), bin("imp", neg(a), neg(b)), bin("or", a, neg(b)), bin("and", a, b)].filter((w) => !equivalent(w, g));
    return choose(r, t(`${s(g)} hangisine denktir?`, `Which is equivalent to ${s(g)}?`), s(right), wrong.map(s), [t({ and: "¬(A ∧ B), ¬A ∨ ¬B'ye denktir.", or: "¬(A ∨ B), ¬A ∧ ¬B'ye denktir.", imp: "Koşul yalnızca solu doğru, sağı yanlışken yanlıştır: ¬(A → B), A ∧ ¬B'dir." }[op], { and: "¬(A ∧ B) is equivalent to ¬A ∨ ¬B.", or: "¬(A ∨ B) is equivalent to ¬A ∧ ¬B.", imp: "A conditional is false only when its left side is true and its right side false: ¬(A → B) is A ∧ ¬B." }[op]), s(right)]);
  }),
  G("negation", "Karşıt ters", "The contrapositive", (r) => {
    const [a, b] = parts(r), g = bin("imp", a, b), neg = (h) => (h.op === "not" ? h.a : not(h)), right = bin("imp", neg(b), neg(a));
    return choose(r, t(`${s(g)} formülüne denk olan hangisidir?`, `Which is equivalent to ${s(g)}?`), s(right), [bin("imp", b, a), bin("imp", neg(a), neg(b)), bin("imp", a, neg(b)), bin("and", a, neg(b))].filter((w) => !equivalent(w, g)).map(s), [t("Karşıt ters: iki yanı değiştirin ve ikisini de olumsuzlayın. Yalnız yer değiştirmek (ters) ya da yalnız olumsuzlamak denk değildir.", "Contrapositive: swap the sides and negate both. Swapping alone (the converse) or negating alone is not equivalent."), s(right)]);
  }),
  G("syntax", "Yükseklik", "Height", (r) => {
    const g = formula(r, r.num(3, 6, 1)), n = L.height(g);
    return exact(t(`${s(g)} formülünün yüksekliği kaçtır? (atomun yüksekliği 1)`, `What is the height of ${s(g)}? (an atom has height 1)`), n, [t("Ayrıştırma ağacını çizin; kökten en derin yaprağa düğümleri sayın.", "Draw the parse tree and count the nodes from the root to the deepest leaf."), t(`Yükseklik = ${n}`, `Height = ${n}`)]);
  }),
  G("syntax", "Alt formüller", "Subformulas", (r) => {
    const g = formula(r, r.num(2, 5, 1)), all = L.subformulas(g);
    return exact(t(`${s(g)} formülünün birbirinden farklı kaç alt formülü vardır? (kendisi dahil)`, `How many different subformulas does ${s(g)} have, itself included?`), all.length, [all.map(s).join("  ·  "), t(`Toplam ${all.length}; aynı formül bir kez sayılır.`, `${all.length} in all; the same formula counts once.`)]);
  }),
  G("semantics", "Kaç satır doğru?", "How many rows are true?", (r) => {
    let g; do g = formula(r, r.num(3, 4, 1)); while (L.atoms(g).length < 2);
    const names = L.atoms(g), rows = L.assignments(names), yes = rows.filter((v) => L.evaluate(g, v)).length;
    return exact(t(`${s(g)} formülünün doğruluk tablosundaki ${rows.length} satırın kaçında formül doğrudur?`, `In how many of the ${rows.length} rows of its truth table is ${s(g)} true?`), yes, [...rows.map((v) => `${names.map((n) => `${n} = ${t(v[n] ? "D" : "Y", v[n] ? "T" : "F")}`).join(", ")}: ${t(L.evaluate(g, v) ? "D" : "Y", L.evaluate(g, v) ? "T" : "F")}`), t(`Doğru satır: ${yes}`, `True rows: ${yes}`)]);
  }),
  G("semantics", "Gerektirir mi?", "Does it entail?", (r) => {
    const ps = [formula(r, r.num(1, 2, 1)), formula(r, r.num(1, 2, 1))], g = formula(r, r.num(0, 2, 1)), { holds, counter } = L.entails(ps, g);
    return yesNo(t(`${ps.map(s).join(", ")} ⊨ ${s(g)} doğru mu?`, `Does ${ps.map(s).join(", ")} ⊨ ${s(g)} hold?`), holds, holds ? [t("Öncüllerin hepsinin doğru olduğu her satırda sonuç da doğrudur (böyle satır hiç yoksa gerektirme yine tutar).", "In every row where all premises are true the conclusion is true (if there is no such row, the entailment still holds).")] : [t("Karşı örnek: öncüller doğru, sonuç yanlış.", "A counterexample: the premises are true, the conclusion is false."), Object.entries(counter).map(([k, v]) => `${k} = ${t(v ? "D" : "Y", v ? "T" : "F")}`).join(", ")]);
  }),
  G("induction", "Adımda ne eklenir?", "What does the step add?", (r) => {
    const a = r.num(2, 6, 1), b = r.num(1, 5, 1), at = (c) => `${a}n${c < 0 ? ` − ${-c}` : c ? ` + ${c}` : ""}`, right = at(a + b);
    return choose(r, t(`Σ(k=1…n) (${a}k + ${b}) için tümevarım adımında n'den n + 1'e geçerken hangi terim eklenir?`, `In the induction step for Σ(k=1…n) (${a}k + ${b}), which term is added on going from n to n + 1?`), right, [at(b), at(b + 1), at(b - a), at(2 * a + b)], [t("Yeni terim k = n + 1 içindir.", "The new term is the one for k = n + 1."), `${a}(n + 1) + ${b} = ${right}`]);
  }),
  G("induction", "Kaç taban durumu?", "How many base cases?", (r) => {
    const [a, b] = r.pick([[3, 5], [3, 7], [4, 5], [4, 7], [3, 8], [5, 6], [4, 9], [5, 7]]), from = (a - 1) * (b - 1);
    return r.pick([0, 1]) ? exact(t(`${a} ve ${b} kuruşluk pullarla ${from} ve üstü her tutar ödenebilir. Güçlü tümevarımda n'yi n − ${a}'ten elde ederseniz kaç taban durumu gerekir?`, `With ${a}- and ${b}-cent stamps every amount from ${from} on can be paid. If strong induction gets n from n − ${a}, how many base cases are needed?`), a, [t(`n − ${a} ≥ ${from} olmalı, yani adım n ≥ ${from + a} için çalışır.`, `n − ${a} ≥ ${from} is needed, so the step works for n ≥ ${from + a}.`), t(`${from}, …, ${from + a - 1} ayrı gösterilir: ${a} taban durumu.`, `${from}, …, ${from + a - 1} are shown separately: ${a} base cases.`)])
      : exact(t(`${a} ve ${b} kuruşluk pullarla ödenemeyen en büyük tutar kaçtır?`, `What is the largest amount that cannot be paid with ${a}- and ${b}-cent stamps?`), from - 1, [t(`${from - 1} ödenemez; ${from}, …, ${from + a - 1} ödenir, sonrası ${a} ekleyerek gelir.`, `${from - 1} cannot be paid; ${from}, …, ${from + a - 1} can, and the rest follow by adding ${a}.`), t(`Genel kural: ${a}·${b} − ${a} − ${b} = ${from - 1}`, `In general: ${a}·${b} − ${a} − ${b} = ${from - 1}`)]);
  }),
  G("predicates", "Niceleyiciyi olumsuzlamak", "Negating a quantifier", (r) => {
    const q = r.pick(["∀", "∃"]), other = q === "∀" ? "∃" : "∀", v = r.pick(["x", "y"]), [P, Q] = shuffle(r, ["P", "Q", "R", "S"]).map((n) => `${n}(${v})`), form = r.pick([0, 1, 2]);
    const [g, right, w] = [[`${P} → ${Q}`, `${P} ∧ ¬${Q}`, `${P} → ¬${Q}`], [`${P} ∧ ${Q}`, `¬${P} ∨ ¬${Q}`, `¬${P} ∧ ¬${Q}`], [`${P} ∨ ${Q}`, `¬${P} ∧ ¬${Q}`, `¬${P} ∨ ¬${Q}`]][form], ans = `${other}${v} (${right})`;
    return choose(r, t(`¬${q}${v} (${g}) hangisine denktir?`, `Which is equivalent to ¬${q}${v} (${g})?`), ans, [`${q}${v} (${right})`, `${other}${v} (${w})`, `${q}${v} (${w})`, `${other}${v} (${g})`], [t(`¬, niceleyicinin içinden geçerken onu değiştirir: ¬${q}${v} φ, ${other}${v} ¬φ'dir.`, `Passing through a quantifier, ¬ switches it: ¬${q}${v} φ is ${other}${v} ¬φ.`), t(`İçeride: ¬(${g}), ${right} olur.`, `Inside: ¬(${g}) becomes ${right}.`), ans]);
  }),
  G("predicates", "Küçük bir dünyada", "In a small world", (r) => {
    const pairs = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (r.num(1, 2, 1) === 1) pairs.push([i, j]);
    const world = { size: 3, rel: { R: (a, b) => pairs.some(([i, j]) => i === a && j === b) }, fun: {} }, [text, tr, en] = r.pick([["∀x∃y R(x,y)", "Her satırda en az bir çift var mı?", "Does every x have at least one pair?"], ["∃x∀y R(x,y)", "Bütün y'lerle eşleşen tek bir x var mı?", "Is there one x paired with every y?"], ["∀y∃x R(x,y)", "Her y ikinci sırada görünüyor mu?", "Does every y appear in second place?"], ["∃y∀x R(x,y)", "Bütün x'lerin eşleştiği ortak bir y var mı?", "Is there one common y that every x is paired with?"]]), yes = L.truthIn(world, f(text));
    return yesNo(t(`Evren {1, 2, 3}, R = {${pairs.map((p) => `(${p.map((x) => x + 1).join(",")})`).join(", ")}}. ${text} doğru mu?`, `The universe is {1, 2, 3} and R = {${pairs.map((p) => `(${p.map((x) => x + 1).join(",")})`).join(", ")}}. Is ${text} true?`), yes, [t(tr, en), yes ? t("Evet, doğru.", "Yes, it is true.") : t("Hayır, yanlış.", "No, it is false.")]);
  }),
  G("variables", "Terim x için serbest mi?", "Is the term free for x?", (r) => {
    const g = f(r.pick(["∀y (P(x) → Q(y))", "P(x) ∧ ∃y R(y,x)", "∃z (R(y,z) ∧ P(x))", "∀x P(x) ∧ Q(x)", "∀y ∃z (R(y,z) → R(x,x))", "∀y Q(y) → P(x)", "∃x R(x,y) ∨ ∀z R(z,x)"])), text = r.pick(["y", "z", "f(y)", "f(z)", "g(x,y)", "a", "f(a)"]), term = f(`P(${text})`).args[0], yes = L.isFreeFor(g, "x", term);
    return yesNo(t(`${text} terimi, ${s(g)} formülünde x için serbest midir?`, `Is the term ${text} free for x in ${s(g)}?`), yes, [t(`x'in serbest geçtiği yerleri bulun. Orada ${text} içindeki bir değişkeni bağlayan niceleyici var mı?`, `Find where x occurs free. Is there a quantifier over a variable of ${text} there?`), yes ? t("Yok: yerine koyma güvenli.", "There is none: the substitution is safe.") : t("Var: yerine konan değişken yakalanır.", "There is: the substituted variable would be captured.")]);
  }),
  G("variables", "Yerine koyma", "Substitution", (r) => {
    const [P, Q] = shuffle(r, ["P", "Q", "S"]), c = r.pick(["a", "b", "f(a)", "w"]), o = r.pick(["∧", "∨", "→"]), qf = r.pick(["∀", "∃"]), text = r.pick([(x, y, z) => `${qf}x ${P}(${x}) ${o} ${Q}(${y})`, (x, y, z) => `R(${y},z) ${o} ${qf}x (${P}(${x}) ∧ ${Q}(${x}))`, (x, y, z) => `${qf}y R(${y},y) ${o} ${qf}x ${P}(${x})`]);
    return choose(r, t(`φ = ${s(f(text("x", "x")))}. φ[${c}/x] nedir?`, `φ = ${s(f(text("x", "x")))}. What is φ[${c}/x]?`), s(f(text("x", c))), [s(f(text(c, c))), s(f(text(c, "x"))), s(f(text("x", "x")))], [t("Yalnızca serbest x'ler değişir; ∀x ya da ∃x'in etki alanındakiler bağlıdır.", "Only the free x's change; those in the scope of ∀x or ∃x are bound."), s(f(text("x", c)))]);
  }),
  G("quantifier-proofs", "Hangi niceleyici kuralı?", "Which quantifier rule?", (r) => {
    const [P, Q] = shuffle(r, ["P", "Q", "S"]), c = r.pick(["a", "b", "x₀"]), body = r.pick([(x) => `${P}(${x})`, (x) => `${P}(${x}) → ${Q}(${x})`, (x) => `${P}(${x}) ∧ ${Q}(${x})`]), q = (k) => `${k}x ${body("x").includes(" ") ? `(${body("x")})` : body("x")}`;
    const [a, b, rule, tr, en] = r.pick([[q("∀"), body(c), "∀e", "Her x için doğruysa bu terim için de doğrudur.", "What holds for every x holds for this term."], [body(c), q("∃"), "∃i", "Bir örnek yeter.", "One example is enough."]]);
    return choose(r, t(`1: ${a}  ·  2: ${b}. İkinci satırın gerekçesi?`, `1: ${a}  ·  2: ${b}. What justifies the second line?`), `${rule} 1`, ["∀e 1", "∃i 1", "∀i 1", "∃e 1", "=e 1"], [t(tr, en), t("∀i ve ∃e ise yeni değişkenli bir kutu ister.", "∀i and ∃e both need a box with a fresh variable."), `${rule} 1`]);
  }),

  // ---- algorithms
  G("insertion-sort", "Kaç kaydırma?", "How many shifts?", (r) => {
    const a = array(r, 6), { shifts } = A.insertionSteps(a), per = a.map((x, j) => a.slice(0, j).filter((y) => y > x).length);
    return exact(t(`${list(a)} dizisinde yerleştirmeli sıralama kaç kez bir elemanı sağa kaydırır?`, `How many times does insertion sort shift an element to the right on ${list(a)}?`), shifts, [t("Her eleman için solundaki daha büyük elemanları sayın.", "For every element count the larger ones on its left."), `${per.join(" + ")} = ${shifts}`]);
  }),
  G("insertion-sort", "Döngüden sonra", "After the loop", (r) => {
    let a; do a = array(r, 6); while (![1, 2, 3, 4, 5].every((k) => a[k] < Math.max(...a.slice(0, k)))); // every pass changes something
    const j = r.num(2, 4, 1), after = (k) => list([...a.slice(0, k).sort((x, y) => x - y), ...a.slice(k)]), sel = [...a].sort((x, y) => x - y).slice(0, j), rest = a.filter((x) => !sel.includes(x));
    return choose(r, t(`${list(a)}. j = ${j} turu bittiğinde dizi nasıldır? (yerleştirmeli sıralama, yerler 1'den başlar)`, `${list(a)}. What is the array after the pass j = ${j} of insertion sort? (positions start at 1)`), after(j), [after(j - 1), after(j + 1), after(1), list([...sel, ...rest]), list([...a].sort((x, y) => x - y))], [t(`Döngü değişmezi: ilk ${j} yer, baştaki ${j} elemanın sıralı hâlidir; gerisine dokunulmamıştır.`, `The loop invariant: the first ${j} places hold the original first ${j} elements in order; the rest is untouched.`), after(j)]);
  }),
  G("asymptotics", "En küçük c", "The smallest c", (r) => {
    const a = r.num(1, 6, 1), b = r.num(1, 20, 1), n0 = r.pick([1, 2, 4, 5, 10]), c = a + b / n0;
    return { q: t(`Her n ≥ ${n0} için ${times(a)}n² + ${times(b)}n ≤ c·n² olacak en küçük c nedir?`, `What is the smallest c with ${times(a)}n² + ${times(b)}n ≤ c·n² for every n ≥ ${n0}?`), answer: c, unit: "", tol: 0.005, steps: [t("n²'ye bölün:", "Divide by n²:") + ` c ≥ ${a} + ${b}/n`, t(`Sağ yan n küçükken en büyüktür, n = ${n0}: `, `The right side is largest for the smallest n, n = ${n0}: `) + `c = ${a} + ${b}/${n0} = ${num(c)}`] };
  }),
  G("asymptotics", "Hangisi en hızlı büyür?", "Which grows fastest?", (r) => {
    const F = ["lg² n", "√n", "n/lg n", "n", "n lg n", "n^1.1", "n²", "n² lg n", "n³", "1.5ⁿ", "2ⁿ", "n·2ⁿ", "3ⁿ", "n!", "nⁿ"], at = shuffle(r, F.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b), show = (i) => t(F[i].replace(".", ","), F[i]);
    return choose(r, t("Hangisi en hızlı büyür?", "Which grows fastest?"), show(at[3]), at.slice(0, 3).map(show), [t("Logaritma < kuvvet < üstel < faktöriyel; eşit kuvvette logaritma çarpanı belirler.", "Logarithm < power < exponential < factorial; at equal powers the logarithmic factor decides."), at.map(show).join(" ≺ ")]);
  }),
  G("recurrences", "Bir düzeyin işi", "The work of a level", (r) => {
    const a = r.num(2, 8, 1), b = r.pick([2, 3, 4]), p = r.pick([1, 2]), i = r.num(2, 3, 1), den = b ** (p * i), num1 = a ** i, val = num1 / den;
    return { q: t(`T(n) = ${a}T(n/${b}) + ${nTo(p)}. Özyineleme ağacının ${i}. düzeyinin (kök 0) toplam işi, ${nTo(p)}'nin kaç katıdır?`, `T(n) = ${a}T(n/${b}) + ${nTo(p)}. How many times ${nTo(p)} is the total work on level ${i} of the recursion tree (the root is level 0)?`), answer: val, unit: `× ${nTo(p)}`, tol: 0.01, steps: [t(`${a}${sup(i)} = ${num1} düğüm, her biri (n/${b ** i})${p === 2 ? "²" : ""} iş.`, `${a}${sup(i)} = ${num1} nodes with (n/${b ** i})${p === 2 ? "²" : ""} of work each.`), `${num1}/${den} = ${num(val)}`] };
  }),
  G("recurrences", "Tam değer", "The exact value", (r) => {
    const k = r.num(3, 7, 1), n = 2 ** k, a = r.pick([1, 2]), c = r.num(1, 4, 1), one = r.num(1, 5, 1), T = (m) => (m === 1 ? one : a * T(m / 2) + c * (a === 1 ? 1 : m)), rows = Array.from({ length: k + 1 }, (_, i) => `T(${2 ** i}) = ${T(2 ** i)}`);
    return exact(t(`T(1) = ${one}, T(n) = ${times(a)}T(n/2) + ${a === 1 ? c : `${times(c)}n`}. T(${n}) kaçtır?`, `T(1) = ${one}, T(n) = ${times(a)}T(n/2) + ${a === 1 ? c : `${times(c)}n`}. What is T(${n})?`), T(n), [rows.join(", "), a === 1 ? `T(2ᵏ) = ${one} + ${c}k` : `T(2ᵏ) = 2ᵏ(${one} + ${times(c)}k)`]);
  }),
  G("master", "Master teoremi", "The master theorem", (r) => {
    const [a, b] = r.pick([[2, 2], [4, 2], [8, 2], [3, 2], [7, 2], [1, 2], [3, 3], [9, 3], [2, 4], [16, 4], [8, 3], [5, 4]]), p = r.num(0, 3, 1), k = p ? r.pick([0, 0, 1]) : r.pick([0, 0, 0, 1]), m = A.master(a, b, p, k), e = m.e.p == null ? `log_${b} ${a}` : m.e.q === 1 ? m.e.p : `${m.e.p}/${m.e.q}`;
    const right = m.kase === 1 ? theta(e) : m.kase === 2 ? theta(m.e.value, k + 1) : theta(p, k), wrong = [theta(e), theta(e, 1), theta(p, k), theta(p, k + 1), theta(p, k + 2), theta(typeof e === "number" ? e + 1 : 3), theta(p + 1)];
    return choose(r, t(`T(n) = ${times(a)}T(n/${b}) + ${theta(p, k)}`, `T(n) = ${times(a)}T(n/${b}) + ${theta(p, k)}`), right, wrong, [`n^(log_b a) = ${order(e, 0)}`, m.kase === 1 ? t("f(n) polinomca yavaş: 1. durum, yapraklar kazanır.", "f(n) is polynomially slower: case 1, the leaves win.") : m.kase === 2 ? t("Aynı hız: 2. durum, bir lg n çarpanı daha.", "Same rate: case 2, one more factor lg n.") : t(`f(n) polinomca hızlı: 3. durum. Düzenlilik: a/bᵖ = ${frac(a, b ** p)} < 1.`, `f(n) is polynomially faster: case 3. Regularity: a/bᵖ = ${frac(a, b ** p)} < 1.`), right]);
  }),
  G("divide-conquer", "Ters ikilileri saymak", "Counting inversions", (r) => {
    const a = array(r, 8), m = A.mergeSort(a);
    return exact(t(`${list(a)} dizisinde kaç ters ikili vardır?`, `How many inversions does ${list(a)} have?`), m.inv, [t(`Sol yarıda ${m.kids[0].inv}, sağ yarıda ${m.kids[1].inv}.`, `${m.kids[0].inv} in the left half, ${m.kids[1].inv} in the right half.`), t(`Birleştirirken ${m.cross} (sağdan bir eleman alındığında solda bekleyenler).`, `${m.cross} while merging (those waiting on the left when an element is taken from the right).`), `${m.kids[0].inv} + ${m.kids[1].inv} + ${m.cross} = ${m.inv}`]);
  }),
  G("divide-conquer", "İkili arama ve üs", "Binary search and powers", (r) => {
    if (r.pick([0, 1])) { const n = r.num(10, 5000, 1); return exact(t(`Sıralı ${n} elemanda ikili arama en çok kaç elemana bakar?`, `At most how many elements does binary search look at among ${n} sorted ones?`), lg(n) + 1, [`⌊lg ${n}⌋ + 1`, `${2 ** lg(n)} ≤ ${n} < ${2 ** (lg(n) + 1)} → ${lg(n)} + 1 = ${lg(n) + 1}`]); }
    const n = r.num(9, 200, 1), bits = n.toString(2), ones = [...bits].filter((x) => x === "1").length, m = lg(n) + ones - 1;
    return exact(t(`aⁿ, n = ${n} için yarıya bölerek kaç çarpmayla bulunur? (a¹ = a için çarpma yok)`, `How many multiplications does halving need for aⁿ with n = ${n}? (none for a¹ = a)`), m, [t(`Her yarıya bölüşte bir kare alma: ⌊lg ${n}⌋ = ${lg(n)}.`, `One squaring per halving: ⌊lg ${n}⌋ = ${lg(n)}.`), t(`Tek sayılarda bir çarpma daha: ${n} = (${bits})₂, baştaki dışında ${ones - 1} tane 1.`, `One more for each odd number: ${n} = (${bits})₂ has ${ones - 1} ones after the first.`), `${lg(n)} + ${ones - 1} = ${m}`]);
  }),
  G("heapsort", "Yığın kurmak", "Building a heap", (r) => {
    const a = array(r, r.num(6, 9, 1)), done = A.buildHeap(a).at(-1).a, i = r.num(1, 4, 1);
    return exact(t(`BUILD-HEAP, ${list(a)} dizisine uygulanıyor. Sonunda A[${i}] kaçtır?`, `BUILD-HEAP is run on ${list(a)}. What is A[${i}] at the end?`), done[i - 1], [t(`i = ${a.length >> 1}, …, 1 için HEAPIFY çağırın.`, `Call HEAPIFY for i = ${a.length >> 1}, …, 1.`), list(done), `A[${i}] = ${done[i - 1]}`]);
  }),
  G("heapsort", "Yığın mı?", "Is it a heap?", (r) => {
    const a = A.buildHeap(array(r, 8)).at(-1).a; if (r.pick([0, 1])) { const i = r.num(2, 8, 1), j = i >> 1; [a[i - 1], a[j - 1]] = [a[j - 1], a[i - 1]]; }
    const bad = a.findIndex((x, i) => i && a[((i + 1) >> 1) - 1] < x) + 1;
    return yesNo(t(`${list(a)} bir maks-yığın mı?`, `Is ${list(a)} a max-heap?`), !bad, [t("Her i ≥ 2 için A[⌊i/2⌋] ≥ A[i] olmalı.", "A[⌊i/2⌋] ≥ A[i] is needed for every i ≥ 2."), bad ? t(`A[${bad}] = ${a[bad - 1]}, ebeveyni A[${bad >> 1}] = ${a[(bad >> 1) - 1]}'den büyük.`, `A[${bad}] = ${a[bad - 1]} is larger than its parent A[${bad >> 1}] = ${a[(bad >> 1) - 1]}.`) : t("Hepsi tutuyor.", "All of them hold.")]);
  }),

  // ---- recurrences and sums
  G("recurrent-problems", "Josephus", "Josephus", (r) => {
    const n = r.num(5, 500, 1), m = lg(n), l = n - 2 ** m;
    return exact(t(`${n} kişi çemberde, her ikinci kişi çıkıyor. Son kalan kaç numaradır?`, `${n} people stand in a circle and every second one leaves. Which number is left?`), A.josephusJ(n), [`${n} = ${2 ** m} + ${l}`, `J(${n}) = 2·${l} + 1 = ${A.josephusJ(n)}`]);
  }),
  G("recurrent-problems", "Hanoi ve doğrular", "Hanoi and lines", (r) => {
    const kind = r.pick([0, 1, 2]);
    if (!kind) { const n = r.num(4, 14, 1); return exact(t(`${n} diskli Hanoi kulesi en az kaç hamlede taşınır?`, `What is the least number of moves for a Tower of Hanoi with ${n} disks?`), 2 ** n - 1, [`T(${n}) = 2${sup(n)} − 1`, `${2 ** n} − 1 = ${2 ** n - 1}`]); }
    const n = r.num(4, 40, 1);
    return kind === 1 ? exact(t(`${n} doğru düzlemi en çok kaç bölgeye ayırır?`, `Into how many regions at most do ${n} lines divide the plane?`), A.lineRegions(n), [`L(${n}) = ${n}·${n + 1}/2 + 1`, `= ${A.lineRegions(n)}`]) : exact(t(`${n} tane V (kırık doğru) düzlemi en çok kaç bölgeye ayırır?`, `Into how many regions at most do ${n} V's (bent lines) divide the plane?`), A.bentRegions(n), [t(`2n doğrudan 2n bölge eksik: Z(n) = 2n² − n + 1`, `2n regions fewer than 2n lines: Z(n) = 2n² − n + 1`), `2·${n * n} − ${n} + 1 = ${A.bentRegions(n)}`]);
  }),
  G("repertoire", "Genel Josephus yinelemesi", "The general Josephus recurrence", (r) => {
    const [a, b, c] = [r.num(1, 5, 1), r.num(-3, 4, 1), r.num(-3, 6, 1)], n = r.num(9, 60, 1), m = 2 ** lg(n), l = n - m, v = m * a + (m - 1 - l) * b + l * c, sg = (x) => (x < 0 ? `− ${-x}` : `+ ${x}`);
    return exact(`f(1) = ${a}, f(2n) = 2f(n) ${sg(b)}, f(2n+1) = 2f(n) ${sg(c)}. f(${n}) = ?`, v, [`${n} = ${m} + ${l}: A = ${m}, B = ${m} − 1 − ${l} = ${m - 1 - l}, C = ${l}`, `${m}·${a} + ${m - 1 - l}·(${num(b)}) + ${l}·(${num(c)}) = ${num(v)}`]);
  }),
  G("repertoire", "Hangi denklem?", "Which equation?", (r) => {
    const c = r.num(2, 5, 1), [form, ans, wrong, tr, en] = r.pick([
      ["1", "A(n) = 1", ["A(n) = n", "B(n) = 1", "A(n) + B(n) = 1"], "α = 1; 1 = 1 + β + γn → β = γ = 0.", "α = 1; 1 = 1 + β + γn → β = γ = 0."],
      ["n", "B(n) = n", ["A(n) = n", "C(n) = n", "A(n) + B(n) = n"], "α = 0; n = (n − 1) + β + γn → β = 1, γ = 0.", "α = 0; n = (n − 1) + β + γn → β = 1, γ = 0."],
      ["n²", "2C(n) − B(n) = n²", ["C(n) = n²", "2C(n) + B(n) = n²", "C(n) − 2B(n) = n²"], "α = 0; n² = (n − 1)² + β + γn → β = −1, γ = 2.", "α = 0; n² = (n − 1)² + β + γn → β = −1, γ = 2."],
      [`${c}n + 1`, `A(n) + ${c}B(n) = ${c}n + 1`, [`A(n) + B(n) = ${c}n + 1`, `${c}B(n) = ${c}n + 1`, `A(n) + ${c}C(n) = ${c}n + 1`], `α = 1; β = ${c}, γ = 0.`, `α = 1; β = ${c}, γ = 0.`]]);
    return choose(r, t(`R(0) = α, R(n) = R(n−1) + β + γn, çözüm A(n)α + B(n)β + C(n)γ. R(n) = ${form} seçimi hangi denklemi verir?`, `R(0) = α, R(n) = R(n−1) + β + γn has the solution A(n)α + B(n)β + C(n)γ. Which equation does the choice R(n) = ${form} give?`), ans, wrong, [t(tr, en), ans]);
  }),
  G("sums", "Aritmetik toplam", "An arithmetic sum", (r) => {
    const a = r.num(0, 9, 1), b = r.num(1, 7, 1), n = r.num(10, 60, 1), v = a * (n + 1) + (b * n * (n + 1)) / 2;
    return exact(`Σ(k=0…${n}) (${a ? `${a} + ` : ""}${times(b)}k) = ?`, v, [t(`k = 0'dan ${n}'ye ${n + 1} terim var.`, `From k = 0 to ${n} there are ${n + 1} terms.`), `${a}·${n + 1} + ${b}·${n}·${n + 1}/2 = ${v}`]);
  }),
  G("sums", "Toplama çarpanı", "The summation factor", (r) => {
    const b = r.pick([2, 3, 4, 5]), c = r.num(1, 6, 1), one = r.num(0, 4, 1), n = r.num(3, 6, 1); let T = one; const seq = [T]; for (let i = 1; i <= n; i++) seq.push((T = b * T + c));
    const S = one * (b - 1) + c;
    return exact(t(`T(0) = ${one}, T(n) = ${b}T(n−1) + ${c}. T(${n}) kaçtır?`, `T(0) = ${one}, T(n) = ${b}T(n−1) + ${c}. What is T(${n})?`), T, [t(`${b}ⁿ'ye bölün: `, `Divide by ${b}ⁿ: `) + `T(n)/${b}ⁿ = ${one} + Σ(k=1…n) ${c}/${b}ᵏ`, `T(n) = (${times(S)}${S === 1 ? "" : "·"}${b}ⁿ − ${c})${b === 2 ? "" : `/${b - 1}`}`, `T(${n}) = ${T}`]);
  }),
  G("manipulation", "Geometrik toplam", "A geometric sum", (r) => {
    const x = r.pick([2, 3, 4, 5]), p = r.num(0, 3, 1), n = p + r.num(3, 5, 1), v = (x ** (n + 1) - x ** p) / (x - 1);
    return exact(`Σ(k=${p}…${n}) ${x}ᵏ = ?`, v, [t("(ilk − ilk dışarıda kalan) / (1 − oran)", "(first − first one left out) / (1 − ratio)"), `(${x ** p} − ${x ** (n + 1)}) / (1 − ${x}) = ${v}`]);
  }),
  G("manipulation", "Tedirgemeyle", "By perturbation", (r) => {
    if (r.pick([0, 1])) { const n = r.num(4, 12, 1), c = r.num(1, 5, 1), v = c * ((n - 1) * 2 ** (n + 1) + 2); return exact(`Σ(k=0…${n}) ${times(c)}k·2ᵏ = ?`, v, ["Σ k·2ᵏ = (n − 1)·2^(n+1) + 2", `${c === 1 ? "" : `${c}·`}(${n - 1}·${2 ** (n + 1)} + 2) = ${v}`]); }
    const d = r.num(2, 9, 1), a = r.num(1, d - 1, 1), x = a / d, v = x / (1 - x) ** 2;
    return { q: `Σ(k=0…∞) k·(${frac(a, d)})ᵏ = ?`, answer: v, unit: "", tol: 0.01, steps: [t("|x| < 1 için Σ k·xᵏ = x/(1 − x)²", "Σ k·xᵏ = x/(1 − x)² for |x| < 1"), `(${frac(a, d)}) / (${frac(d - a, d)})² = ${num(v)}`] };
  }),
  G("multiple-sums", "Sırayı değiştir", "Change the order", (r) => {
    const n = r.num(4, 20, 1), [body, v, tr, en] = r.pick([["1", (n * (n + 1)) / 2, `Her k için k tane j: Σk = ${n}·${n + 1}/2`, `k values of j for each k: Σk = ${n}·${n + 1}/2`], ["k", (n * (n + 1) * (2 * n + 1)) / 6, `Her k için k tane k: Σk² = ${n}·${n + 1}·${2 * n + 1}/6`, `k copies of k for each k: Σk² = ${n}·${n + 1}·${2 * n + 1}/6`], ["1/k", n, "Her k için k tane 1/k: toplam 1", "k copies of 1/k for each k: together 1"], ["2/(k+1)", 2 * (n + 1 - A.harmonic(n + 1)), "Her k için 2k/(k+1) = 2 − 2/(k+1)", "2k/(k+1) = 2 − 2/(k+1) for each k"]]);
    return { q: `Σ(j=1…${n}) Σ(k=j…${n}) ${body} = ?`, answer: v, unit: "", tol: Number.isInteger(v) ? 0 : 0.01, steps: [`1 ≤ j ≤ k ≤ ${n}: Σ(k=1…${n}) Σ(j=1…k)`, t(tr, en), `= ${num(v)}`] };
  }),
  G("multiple-sums", "Sınırları bul", "Find the bounds", (r) => {
    const [q, ans, wrong, region] = r.pick([
      ["Σ(j=1…n) Σ(k=j…n)", "Σ(k=1…n) Σ(j=1…k)", ["Σ(k=1…n) Σ(j=k…n)", "Σ(k=j…n) Σ(j=1…n)", "Σ(k=1…n) Σ(j=1…n)"], "1 ≤ j ≤ k ≤ n"],
      ["Σ(j=1…n) Σ(k=1…j)", "Σ(k=1…n) Σ(j=k…n)", ["Σ(k=1…n) Σ(j=1…k)", "Σ(k=1…j) Σ(j=1…n)", "Σ(k=1…n) Σ(j=1…n)"], "1 ≤ k ≤ j ≤ n"],
      ["Σ(j=1…n−1) Σ(k=j+1…n)", "Σ(k=2…n) Σ(j=1…k−1)", ["Σ(k=1…n) Σ(j=1…k)", "Σ(k=2…n) Σ(j=k…n)", "Σ(k=j+1…n) Σ(j=1…n−1)"], "1 ≤ j < k ≤ n"],
      ["Σ(j=0…n) Σ(k=0…n−j)", "Σ(k=0…n) Σ(j=0…n−k)", ["Σ(k=0…n) Σ(j=0…k)", "Σ(k=0…n) Σ(j=k…n)", "Σ(k=0…n−j) Σ(j=0…n)"], "j, k ≥ 0, j + k ≤ n"]]);
    return choose(r, t(`${q} a(j,k) toplamında sıra değişince hangisi olur?`, `Which is ${q} a(j,k) with the order changed?`), ans, wrong, [t(`Bölge: ${region}. Dıştaki indisin sınırı içtekine bağlı olamaz.`, `The region: ${region}. The bounds of the outer index cannot depend on the inner one.`), ans]);
  }),
];
