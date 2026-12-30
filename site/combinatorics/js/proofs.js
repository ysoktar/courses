// Every natural-deduction proof of the course, in the text form of lib/proof.js. The pages show them (as static text), the
// proof workshop offers them as exercises, and the tests check each line. lab: [level 1–3, idea in Turkish, idea in English]
// when the workshop offers it; ban: rules the exercise forbids; page: the topic it belongs to.
const P = (id, page, text, lab = null, ban = []) => ({ id, page, text: text.trim(), sequent: text.trim().split("\n")[0], lab, ban });
export const PROOFS = [
  P("and-swap", "natural-deduction", `p∧q, r ⊢ q∧r
p∧q : premise
r : premise
q : ∧e2 1
q∧r : ∧i 3,2`, [1, "q'yu birinci öncülden sökün, sonra r ile birleştirin.", "Take q out of the first premise, then join it with r."]),
  P("and-two", "natural-deduction", `(p∧q)∧r, s∧t ⊢ q∧s
(p∧q)∧r : premise
s∧t : premise
p∧q : ∧e1 1
q : ∧e2 3
s : ∧e1 2
q∧s : ∧i 4,5`, [1, "Dıştaki ∧ önce sökülür: önce p∧q, sonra q.", "The outer ∧ comes off first: p∧q, then q."]),
  P("dn", "natural-deduction", `p, ¬¬(q∧r) ⊢ ¬¬p∧r
p : premise
¬¬(q∧r) : premise
q∧r : ¬¬e 2
r : ∧e2 3
¬¬p : ¬¬i 1
¬¬p∧r : ∧i 5,4`, [1, "Hedef bir ∧: iki yanını ayrı ayrı elde edin.", "The goal is an ∧: get its two sides separately."]),
  P("mt-one", "natural-deduction", `p→(q→r), p, ¬r ⊢ ¬q
p→(q→r) : premise
p : premise
¬r : premise
q→r : →e 1,2
¬q : MT 4,3`, [1, "Önce p ile içteki →'yı açığa çıkarın.", "First use p to free the inner →."]),
  P("mt-two", "natural-deduction", `¬p→q, ¬q ⊢ p
¬p→q : premise
¬q : premise
¬¬p : MT 1,2
p : ¬¬e 3`, [1, "MT size ¬¬p verir.", "MT gives you ¬¬p."]),
  P("contra", "natural-deduction", `p→q ⊢ ¬q→¬p
p→q : premise
[
¬q : assumption
¬p : MT 1,2
]
¬q→¬p : →i 2-3`, [1, "Hedef bir →: ¬q'yu varsayan bir kutu açın.", "The goal is an →: open a box that assumes ¬q."]),
  P("contra-dn", "natural-deduction", `¬q→¬p ⊢ p→¬¬q
¬q→¬p : premise
[
p : assumption
¬¬p : ¬¬i 2
¬¬q : MT 1,3
]
p→¬¬q : →i 2-4`, [2, "MT'nin istediği ¬(¬p), yani ¬¬p. Onu p'den üretin.", "MT wants ¬(¬p), that is ¬¬p. Make it from p."]),
  P("server", "natural-deduction", `p∧¬q→¬r, r, p ⊢ q
p∧¬q→¬r : premise
r : premise
p : premise
[
¬q : assumption
p∧¬q : ∧i 3,4
¬r : →e 1,5
⊥ : ¬e 2,6
]
¬¬q : ¬i 4-7
q : ¬¬e 8`),
  P("identity", "natural-deduction", `⊢ p→p
[
p : assumption
]
p→p : →i 1-1`, [1, "Tek satırlık bir kutu yeter.", "A box of one line is enough."]),
  P("syllogism", "natural-deduction", `p→q, q→r ⊢ p→r
p→q : premise
q→r : premise
[
p : assumption
q : →e 1,3
r : →e 2,4
]
p→r : →i 3-5`, [1, "p'yi varsayın, zinciri iki kez →e ile yürüyün.", "Assume p and walk the chain with →e twice."]),
  P("theorem-chain", "natural-deduction", `⊢ (q→r)→((¬q→¬p)→(p→r))
[
q→r : assumption
[
¬q→¬p : assumption
[
p : assumption
¬¬p : ¬¬i 3
¬¬q : MT 2,4
q : ¬¬e 5
r : →e 1,6
]
p→r : →i 3-7
]
(¬q→¬p)→(p→r) : →i 2-8
]
(q→r)→((¬q→¬p)→(p→r)) : →i 1-9`, [2, "Üç → var: iç içe üç kutu. En içteki hedef r.", "Three →: three nested boxes. The innermost goal is r."]),
  P("curry", "natural-deduction", `p∧q→r ⊢ p→(q→r)
p∧q→r : premise
[
p : assumption
[
q : assumption
p∧q : ∧i 2,3
r : →e 1,4
]
q→r : →i 3-5
]
p→(q→r) : →i 2-6`, [2, "İki → için iki kutu; içte p∧q kurulabilir.", "Two boxes for the two →; inside, p∧q can be built."]),
  P("uncurry", "natural-deduction", `p→(q→r) ⊢ p∧q→r
p→(q→r) : premise
[
p∧q : assumption
p : ∧e1 2
q→r : →e 1,3
q : ∧e2 2
r : →e 4,5
]
p∧q→r : →i 2-6`, [1, "p∧q'yu varsayın ve iki parçasını sırayla kullanın.", "Assume p∧q and use its two halves in turn."]),
  P("imp-and", "natural-deduction", `p→q ⊢ p∧r→q∧r
p→q : premise
[
p∧r : assumption
r : ∧e2 2
p : ∧e1 2
q : →e 1,4
q∧r : ∧i 5,3
]
p∧r→q∧r : →i 2-6`, [1, "p∧r'yi varsayın; hedef q∧r'nin iki yanını ayrı bulun.", "Assume p∧r; find the two sides of q∧r separately."]),
  P("hw-chain", "natural-deduction", `(p→r)∧(r→q) ⊢ p→q
(p→r)∧(r→q) : premise
p→r : ∧e1 1
r→q : ∧e2 1
[
p : assumption
r : →e 2,4
q : →e 3,5
]
p→q : →i 4-6`, [1, "Önce ∧'yi sökün, sonra p'yi varsayın.", "Take the ∧ apart first, then assume p."]),
  P("hw-pair", "natural-deduction", `p→q, r→t ⊢ p∧r→q∧t
p→q : premise
r→t : premise
[
p∧r : assumption
p : ∧e1 3
q : →e 1,4
r : ∧e2 3
t : →e 2,6
q∧t : ∧i 5,7
]
p∧r→q∧t : →i 3-8`, [1, "p∧r'yi varsayın, her yarıyı kendi oku ile ilerletin.", "Assume p∧r and send each half along its own arrow."]),

  P("or-comm", "negation", `p∨q ⊢ q∨p
p∨q : premise
[
p : assumption
q∨p : ∨i2 2
]
[
q : assumption
q∨p : ∨i1 4
]
q∨p : ∨e 1,2-3,4-5`, [1, "∨ öncülü: her durum için bir kutu, ikisinin sonu da q∨p.", "An ∨ premise: one box per case, both ending in q∨p."]),
  P("or-imp", "negation", `q→r ⊢ p∨q→p∨r
q→r : premise
[
p∨q : assumption
[
p : assumption
p∨r : ∨i1 3
]
[
q : assumption
r : →e 1,5
p∨r : ∨i2 6
]
p∨r : ∨e 2,3-4,5-7
]
p∨q→p∨r : →i 2-8`, [2, "Dışta → kutusu, içinde ∨ için iki kutu.", "An → box outside, two ∨ boxes inside it."]),
  P("or-assoc", "negation", `(p∨q)∨r ⊢ p∨(q∨r)
(p∨q)∨r : premise
[
p∨q : assumption
[
p : assumption
p∨(q∨r) : ∨i1 3
]
[
q : assumption
q∨r : ∨i1 5
p∨(q∨r) : ∨i2 6
]
p∨(q∨r) : ∨e 2,3-4,5-7
]
[
r : assumption
q∨r : ∨i2 9
p∨(q∨r) : ∨i2 10
]
p∨(q∨r) : ∨e 1,2-8,9-11`, [2, "İki ∨ var: ilk kutunun içinde ikinci bir durum ayrımı.", "Two ∨: a second case split inside the first box."]),
  P("dist", "negation", `p∧(q∨r) ⊢ (p∧q)∨(p∧r)
p∧(q∨r) : premise
p : ∧e1 1
q∨r : ∧e2 1
[
q : assumption
p∧q : ∧i 2,4
(p∧q)∨(p∧r) : ∨i1 5
]
[
r : assumption
p∧r : ∧i 2,7
(p∧q)∨(p∧r) : ∨i2 8
]
(p∧q)∨(p∧r) : ∨e 3,4-6,7-9`, [2, "p her iki durumda da geçerli: kutulardan önce sökün.", "p holds in both cases: take it out before the boxes."]),
  P("dist-back", "negation", `(p∧q)∨(p∧r) ⊢ p∧(q∨r)
(p∧q)∨(p∧r) : premise
[
p∧q : assumption
p : ∧e1 2
q : ∧e2 2
q∨r : ∨i1 4
p∧(q∨r) : ∧i 3,5
]
[
p∧r : assumption
p : ∧e1 7
r : ∧e2 7
q∨r : ∨i2 9
p∧(q∨r) : ∧i 8,10
]
p∧(q∨r) : ∨e 1,2-6,7-11`, [2, "Her kutuda hedefin tamamını kurun.", "Build the whole goal in each box."]),
  P("weaken", "negation", `⊢ p→(q→p)
[
p : assumption
[
q : assumption
p : copy 1
]
q→p : →i 2-3
]
p→(q→p) : →i 1-4`, [1, "İçteki kutunun son satırı p olmalı: kopyalayın.", "The inner box must end in p: copy it."]),
  P("or-to-imp", "negation", `¬p∨q ⊢ p→q
¬p∨q : premise
[
¬p : assumption
[
p : assumption
⊥ : ¬e 3,2
q : ⊥e 4
]
p→q : →i 3-5
]
[
q : assumption
[
p : assumption
q : copy 7
]
p→q : →i 8-9
]
p→q : ∨e 1,2-6,7-10`, [2, "¬p durumunda p varsayımı çelişki verir; ⊥'dan q çıkar.", "In the case ¬p, assuming p gives a contradiction; q follows from ⊥."]),
  P("neg-both", "negation", `p→q, p→¬q ⊢ ¬p
p→q : premise
p→¬q : premise
[
p : assumption
q : →e 1,3
¬q : →e 2,3
⊥ : ¬e 4,5
]
¬p : ¬i 3-6`, [1, "Hedef ¬p: p'yi varsayıp ⊥'a varın.", "The goal is ¬p: assume p and reach ⊥."]),
  P("neg-self", "negation", `p→¬p ⊢ ¬p
p→¬p : premise
[
p : assumption
¬p : →e 1,2
⊥ : ¬e 2,3
]
¬p : ¬i 2-4`, [1, "p varsayımı kendi olumsuzunu doğurur.", "The assumption p produces its own negation."]),
  P("no-mt", "negation", `p→(q→r), p, ¬r ⊢ ¬q
p→(q→r) : premise
p : premise
¬r : premise
q→r : →e 1,2
[
q : assumption
r : →e 4,5
⊥ : ¬e 6,3
]
¬q : ¬i 5-7`, [1, "MT yasak: q'yu varsayın, r ile ¬r'yi çarpıştırın.", "MT is banned: assume q and make r meet ¬r."], ["MT"]),
  P("indirect", "negation", `p∧¬q→r, ¬r, p ⊢ q
p∧¬q→r : premise
¬r : premise
p : premise
[
¬q : assumption
p∧¬q : ∧i 3,4
r : →e 1,5
⊥ : ¬e 6,2
]
¬¬q : ¬i 4-7
q : ¬¬e 8`, [2, "q'yu doğrudan üreten bir şey yok: ¬q'yu varsayın.", "Nothing produces q directly: assume ¬q."]),
  P("derive-mt", "negation", `p→q, ¬q ⊢ ¬p
p→q : premise
¬q : premise
[
p : assumption
q : →e 1,3
⊥ : ¬e 4,2
]
¬p : ¬i 3-5`, [1, "MT kuralını temel kurallardan türetin.", "Derive the MT rule from the basic ones."], ["MT"]),
  P("derive-dni", "negation", `p ⊢ ¬¬p
p : premise
[
¬p : assumption
⊥ : ¬e 1,2
]
¬¬p : ¬i 2-3`, [1, "¬¬p, ¬p'nin olumsuzudur: ¬p'yi varsayın.", "¬¬p is the negation of ¬p: assume ¬p."], ["¬¬i"]),
  P("derive-raa", "negation", `¬p→⊥ ⊢ p
¬p→⊥ : premise
[
¬p : assumption
⊥ : →e 1,2
]
¬¬p : ¬i 2-3
p : ¬¬e 4`, [1, "RAA'yı ¬i ve ¬¬e ile kurun.", "Build RAA from ¬i and ¬¬e."], ["RAA"]),
  P("derive-lem", "negation", `⊢ p∨¬p
[
¬(p∨¬p) : assumption
[
p : assumption
p∨¬p : ∨i1 2
⊥ : ¬e 3,1
]
¬p : ¬i 2-4
p∨¬p : ∨i2 5
⊥ : ¬e 6,1
]
¬¬(p∨¬p) : ¬i 1-7
p∨¬p : ¬¬e 8`, [3, "Sonucun olumsuzunu varsayın. İçeride önce ¬p'yi kanıtlayın.", "Assume the negation of the goal. Inside, prove ¬p first."], ["LEM"]),
  P("hw-cases", "negation", `p∨q, q→r∧t, p→r∧t ⊢ t
p∨q : premise
q→r∧t : premise
p→r∧t : premise
[
p : assumption
r∧t : →e 3,4
]
[
q : assumption
r∧t : →e 2,6
]
r∧t : ∨e 1,4-5,6-7
t : ∧e2 8`, [1, "Her iki durum da r∧t verir; t'yi en sonda sökün.", "Both cases give r∧t; take t out at the end."]),
  P("demorgan-hard", "negation", `¬(p∧q) ⊢ ¬p∨¬q
¬(p∧q) : premise
p∨¬p : LEM
[
p : assumption
[
q : assumption
p∧q : ∧i 3,4
⊥ : ¬e 5,1
]
¬q : ¬i 4-6
¬p∨¬q : ∨i2 7
]
[
¬p : assumption
¬p∨¬q : ∨i1 9
]
¬p∨¬q : ∨e 2,3-8,9-10`, [3, "p∨¬p üzerinden durum ayrımı yapın.", "Split into cases with p∨¬p."]),
  P("demorgan-easy", "negation", `¬p∨¬q ⊢ ¬(p∧q)
¬p∨¬q : premise
[
p∧q : assumption
[
¬p : assumption
p : ∧e1 2
⊥ : ¬e 4,3
]
[
¬q : assumption
q : ∧e2 2
⊥ : ¬e 7,6
]
⊥ : ∨e 1,3-5,6-8
]
¬(p∧q) : ¬i 2-9`, [2, "p∧q'yu varsayın; iki durumda da ⊥ çıkar.", "Assume p∧q; both cases end in ⊥."]),
  P("imp-to-or-lem", "negation", `p→q ⊢ ¬p∨q
p→q : premise
p∨¬p : LEM
[
p : assumption
q : →e 1,3
¬p∨q : ∨i2 4
]
[
¬p : assumption
¬p∨q : ∨i1 6
]
¬p∨q : ∨e 2,3-5,6-7`, [2, "p ya doğrudur ya değil: LEM ile başlayın.", "Either p or not p: start with LEM."]),
  P("imp-to-or", "negation", `p→q ⊢ ¬p∨q
p→q : premise
[
¬(¬p∨q) : assumption
[
p : assumption
q : →e 1,3
¬p∨q : ∨i2 4
⊥ : ¬e 5,2
]
¬p : ¬i 3-6
¬p∨q : ∨i1 7
⊥ : ¬e 8,2
]
¬¬(¬p∨q) : ¬i 2-9
¬p∨q : ¬¬e 10`, [3, "LEM yasak: LEM'in kendi kanıtındaki yolu izleyin.", "LEM is banned: follow the path of LEM's own proof."], ["LEM"]),
  P("mid-and", "negation", `p→q ⊢ ¬(p∧¬q)
p→q : premise
[
p∧¬q : assumption
p : ∧e1 2
¬q : ∧e2 2
q : →e 1,3
⊥ : ¬e 5,4
]
¬(p∧¬q) : ¬i 2-6`, [1, "Hedef ¬(…): içini varsayıp ⊥'a varın.", "The goal is ¬(…): assume the inside and reach ⊥."]),
  P("dilemma", "negation", `(p→r)∧(q→r) ⊢ p∨q→r
(p→r)∧(q→r) : premise
[
p∨q : assumption
[
p : assumption
p→r : ∧e1 1
r : →e 4,3
]
[
q : assumption
q→r : ∧e2 1
r : →e 7,6
]
r : ∨e 2,3-5,6-8
]
p∨q→r : →i 2-9`, [2, "Önce → kutusu, içinde ∨e.", "First the → box, then ∨e inside it."]),
  P("disj-syl", "negation", `p∨q, ¬p ⊢ q
p∨q : premise
¬p : premise
[
p : assumption
⊥ : ¬e 3,2
q : ⊥e 4
]
[
q : assumption
]
q : ∨e 1,3-5,6-6`, [1, "p durumu olanaksız: ⊥'dan q'ya geçin.", "The case p is impossible: go from ⊥ to q."]),
  P("nor", "negation", `¬(p∨q) ⊢ ¬p∧¬q
¬(p∨q) : premise
[
p : assumption
p∨q : ∨i1 2
⊥ : ¬e 3,1
]
¬p : ¬i 2-4
[
q : assumption
p∨q : ∨i2 6
⊥ : ¬e 7,1
]
¬q : ¬i 6-8
¬p∧¬q : ∧i 5,9`, [2, "İki ayrı ¬i kutusu, sonra ∧i.", "Two separate ¬i boxes, then ∧i."]),
  P("peirce", "negation", `⊢ ((p→q)→p)→p
[
(p→q)→p : assumption
[
¬p : assumption
[
p : assumption
⊥ : ¬e 3,2
q : ⊥e 4
]
p→q : →i 3-5
p : →e 1,6
⊥ : ¬e 7,2
]
p : RAA 2-8
]
((p→q)→p)→p : →i 1-9`, [3, "p'yi çelişkiyle kanıtlayın: ¬p'den p→q çıkar.", "Prove p by contradiction: p→q follows from ¬p."]),

  P("eq-sym", "quantifier-proofs", `a=b ⊢ b=a
a=b : premise
a=a : =i
b=a : =e 1,2`, [2, "a=a yazın; soldaki a'yı b ile değiştirin.", "Write a=a and replace the left a by b."]),
  P("eq-trans", "quantifier-proofs", `b=c, a=b ⊢ a=c
b=c : premise
a=b : premise
a=c : =e 1,2`, [1, "a=b içindeki b'yi c ile değiştirin.", "Replace the b in a=b by c."]),
  P("eq-shift", "quantifier-proofs", `s(x)=t(x), P(s(x))→Q(s(x)) ⊢ P(t(x))→Q(t(x))
s(x)=t(x) : premise
P(s(x))→Q(s(x)) : premise
P(t(x))→Q(t(x)) : =e 1,2`),
  P("all-mp", "quantifier-proofs", `∀x(P(x)→Q(x)), ∀x P(x) ⊢ ∀x Q(x)
∀x(P(x)→Q(x)) : premise
∀x P(x) : premise
[ x0
P(x0)→Q(x0) : ∀e 1
P(x0) : ∀e 2
Q(x0) : →e 3,4
]
∀x Q(x) : ∀i 3-5`, [1, "Hedef ∀: x0 için bir kutu açın ve Q(x0)'a varın.", "The goal is ∀: open a box for x0 and reach Q(x0)."]),
  P("inst-t", "quantifier-proofs", `P(t), ∀x(P(x)→¬Q(x)) ⊢ ¬Q(t)
P(t) : premise
∀x(P(x)→¬Q(x)) : premise
P(t)→¬Q(t) : ∀e 2
¬Q(t) : →e 3,1`, [1, "∀ öncülünü tam gereken t için kullanın.", "Use the ∀ premise for exactly the t you need."]),
  P("all-ex", "quantifier-proofs", `∀x P(x) ⊢ ∃x P(x)
∀x P(x) : premise
P(x) : ∀e 1
∃x P(x) : ∃i 2`, [1, "Bir örnek yeter.", "One instance is enough."]),
  P("ex-mp", "quantifier-proofs", `∀x(P(x)→Q(x)), ∃x P(x) ⊢ ∃x Q(x)
∀x(P(x)→Q(x)) : premise
∃x P(x) : premise
[ x0
P(x0) : assumption
P(x0)→Q(x0) : ∀e 1
Q(x0) : →e 4,3
∃x Q(x) : ∃i 5
]
∃x Q(x) : ∃e 2,3-6`, [1, "∃i'yi kutu kapanmadan yapın: x0 dışarı çıkamaz.", "Do ∃i before the box closes: x0 may not leave."]),
  P("ex-and", "quantifier-proofs", `∀x(Q(x)→R(x)), ∃x(P(x)∧Q(x)) ⊢ ∃x(P(x)∧R(x))
∀x(Q(x)→R(x)) : premise
∃x(P(x)∧Q(x)) : premise
[ x0
P(x0)∧Q(x0) : assumption
Q(x0)→R(x0) : ∀e 1
Q(x0) : ∧e2 3
R(x0) : →e 4,5
P(x0) : ∧e1 3
P(x0)∧R(x0) : ∧i 7,6
∃x(P(x)∧R(x)) : ∃i 8
]
∃x(P(x)∧R(x)) : ∃e 2,3-9`, [2, "Önce ∃e kutusunu açın, ∀'yı x0 için kullanın.", "Open the ∃e box first, then use ∀ for x0."]),
  P("ex-all", "quantifier-proofs", `∃x P(x), ∀x∀y(P(x)→Q(y)) ⊢ ∀y Q(y)
∃x P(x) : premise
∀x∀y(P(x)→Q(y)) : premise
[ y0
[ x0
P(x0) : assumption
∀y(P(x0)→Q(y)) : ∀e 2
P(x0)→Q(y0) : ∀e 4
Q(y0) : →e 5,3
]
Q(y0) : ∃e 1,3-6
]
∀y Q(y) : ∀i 3-7`, [2, "Dışta y0 (∀i için), içte x0 (∃e için).", "y0 outside (for ∀i), x0 inside (for ∃e)."]),
  P("books", "quantifier-proofs", `¬∃x(B(x)∧G(x)), ∀x(D(x)→B(x)) ⊢ ¬∃x(D(x)∧G(x))
¬∃x(B(x)∧G(x)) : premise
∀x(D(x)→B(x)) : premise
[
∃x(D(x)∧G(x)) : assumption
[ x0
D(x0)∧G(x0) : assumption
D(x0) : ∧e1 4
D(x0)→B(x0) : ∀e 2
B(x0) : →e 6,5
G(x0) : ∧e2 4
B(x0)∧G(x0) : ∧i 7,8
∃x(B(x)∧G(x)) : ∃i 9
]
∃x(B(x)∧G(x)) : ∃e 3,4-10
⊥ : ¬e 11,1
]
¬∃x(D(x)∧G(x)) : ¬i 3-12`, [3, "Gaz hâlinde bir sözlük varsayın; o bir kitaptır.", "Assume a gaseous dictionary; it is a book."]),
  P("not-all", "quantifier-proofs", `∃x ¬P(x) ⊢ ¬∀x P(x)
∃x ¬P(x) : premise
[
∀x P(x) : assumption
[ x0
¬P(x0) : assumption
P(x0) : ∀e 2
⊥ : ¬e 4,3
]
⊥ : ∃e 1,3-5
]
¬∀x P(x) : ¬i 2-6`, [2, "∀x P(x)'i varsayın; ∃ tanığıyla çelişir.", "Assume ∀x P(x); it clashes with the ∃ witness."]),
  P("not-all-hard", "quantifier-proofs", `¬∀x P(x) ⊢ ∃x ¬P(x)
¬∀x P(x) : premise
[
¬∃x ¬P(x) : assumption
[ x0
[
¬P(x0) : assumption
∃x ¬P(x) : ∃i 3
⊥ : ¬e 4,2
]
P(x0) : RAA 3-5
]
∀x P(x) : ∀i 3-6
⊥ : ¬e 7,1
]
∃x ¬P(x) : RAA 2-8`, [3, "Çelişkiyle: ¬∃x¬P(x) varsa her x0 için P(x0) çıkar.", "By contradiction: from ¬∃x¬P(x), P(x0) follows for every x0."]),
  P("hw2-a", "quantifier-proofs", `∀x(P(x)∧Q(x)→R(x)), ∃x(Q(x)∧¬R(x)) ⊢ ∃x ¬P(x)
∀x(P(x)∧Q(x)→R(x)) : premise
∃x(Q(x)∧¬R(x)) : premise
[ x0
Q(x0)∧¬R(x0) : assumption
P(x0)∧Q(x0)→R(x0) : ∀e 1
[
P(x0) : assumption
Q(x0) : ∧e1 3
P(x0)∧Q(x0) : ∧i 5,6
R(x0) : →e 4,7
¬R(x0) : ∧e2 3
⊥ : ¬e 8,9
]
¬P(x0) : ¬i 5-10
∃x ¬P(x) : ∃i 11
]
∃x ¬P(x) : ∃e 2,3-12`, [2, "∃e kutusunda ¬P(x0)'ı ¬i ile kanıtlayın.", "Inside the ∃e box prove ¬P(x0) with ¬i."]),
  P("hw2-b", "quantifier-proofs", `¬∃x P(x) ⊢ ∀x ¬P(x)
¬∃x P(x) : premise
[ x0
[
P(x0) : assumption
∃x P(x) : ∃i 2
⊥ : ¬e 3,1
]
¬P(x0) : ¬i 2-4
]
∀x ¬P(x) : ∀i 2-5`, [2, "x0 kutusunun içinde P(x0)'ı varsayın.", "Inside the x0 box assume P(x0)."]),
  P("hw2-c", "quantifier-proofs", `¬∀x ¬P(x) ⊢ ∃x P(x)
¬∀x ¬P(x) : premise
[
¬∃x P(x) : assumption
[ x0
[
P(x0) : assumption
∃x P(x) : ∃i 3
⊥ : ¬e 4,2
]
¬P(x0) : ¬i 3-5
]
∀x ¬P(x) : ∀i 3-6
⊥ : ¬e 7,1
]
∃x P(x) : RAA 2-8`, [3, "Bir önceki kanıt bunun içinde bir kutu olur.", "The previous proof becomes a box inside this one."]),
  P("hw2-d", "quantifier-proofs", `∃y∀x(P(x)∨Q(y)) ⊢ ∀x∃y(P(x)∨Q(y))
∃y∀x(P(x)∨Q(y)) : premise
[ x0
[ y0
∀x(P(x)∨Q(y0)) : assumption
P(x0)∨Q(y0) : ∀e 2
∃y(P(x0)∨Q(y)) : ∃i 3
]
∃y(P(x0)∨Q(y)) : ∃e 1,2-4
]
∀x∃y(P(x)∨Q(y)) : ∀i 2-5`, [2, "Dışta x0, içte ∃ tanığı y0.", "x0 outside, the ∃ witness y0 inside."]),
  P("hw2-e", "quantifier-proofs", `∀x∀y(P(y)→Q(x)) ⊢ ∃y P(y)→∀x Q(x)
∀x∀y(P(y)→Q(x)) : premise
[
∃y P(y) : assumption
[ x0
[ y0
P(y0) : assumption
∀y(P(y)→Q(x0)) : ∀e 1
P(y0)→Q(x0) : ∀e 4
Q(x0) : →e 5,3
]
Q(x0) : ∃e 2,3-6
]
∀x Q(x) : ∀i 3-7
]
∃y P(y)→∀x Q(x) : →i 2-8`, [2, "Üç kutu: → için, x0 için, y0 için.", "Three boxes: for →, for x0, for y0."]),
  P("hw2-bonus", "quantifier-proofs", `∀x∃y(P(x)∨Q(y)) ⊢ ∃y∀x(P(x)∨Q(y))
∀x∃y(P(x)∨Q(y)) : premise
∃y Q(y)∨¬∃y Q(y) : LEM
[
∃y Q(y) : assumption
[ y0
Q(y0) : assumption
[ x0
P(x0)∨Q(y0) : ∨i2 4
]
∀x(P(x)∨Q(y0)) : ∀i 5-5
∃y∀x(P(x)∨Q(y)) : ∃i 6
]
∃y∀x(P(x)∨Q(y)) : ∃e 3,4-7
]
[
¬∃y Q(y) : assumption
[ x0
∃y(P(x0)∨Q(y)) : ∀e 1
[ y0
P(x0)∨Q(y0) : assumption
[
P(x0) : assumption
]
[
Q(y0) : assumption
∃y Q(y) : ∃i 13
⊥ : ¬e 14,9
P(x0) : ⊥e 15
]
P(x0) : ∨e 11,12-12,13-16
]
P(x0) : ∃e 10,11-17
P(x0)∨Q(z) : ∨i1 18
]
∀x(P(x)∨Q(z)) : ∀i 10-19
∃y∀x(P(x)∨Q(y)) : ∃i 20
]
∃y∀x(P(x)∨Q(y)) : ∨e 2,3-8,9-21`, [3, "LEM: ya bir y için Q(y) doğrudur ya hiçbiri için değil.", "LEM: either Q(y) holds for some y or for none."]),
  P("mid-pred", "quantifier-proofs", `∃x(P(x)∧Q(x)) ⊢ ¬∀x(P(x)→¬Q(x))
∃x(P(x)∧Q(x)) : premise
[
∀x(P(x)→¬Q(x)) : assumption
[ x0
P(x0)∧Q(x0) : assumption
P(x0)→¬Q(x0) : ∀e 2
P(x0) : ∧e1 3
¬Q(x0) : →e 4,5
Q(x0) : ∧e2 3
⊥ : ¬e 7,6
]
⊥ : ∃e 1,3-8
]
¬∀x(P(x)→¬Q(x)) : ¬i 2-9`, [2, "¬i kutusu, içinde ∃e kutusu; ikisi de ⊥ ile biter.", "A ¬i box with an ∃e box inside; both end in ⊥."]),
  // the solutions of the written questions
  P("ask-both", "natural-deduction", `(p→q)∧(p→r) ⊢ p→q∧r
(p→q)∧(p→r) : premise
[
p : assumption
p→q : ∧e1 1
q : →e 2,3
p→r : ∧e2 1
r : →e 2,5
q∧r : ∧i 4,6
]
p→q∧r : →i 2-7`),
  P("ask-two-ways", "negation", `p→q, r→s, p∨r ⊢ q∨s
p→q : premise
r→s : premise
p∨r : premise
[
p : assumption
q : →e 4,1
q∨s : ∨i1 5
]
[
r : assumption
s : →e 7,2
q∨s : ∨i2 8
]
q∨s : ∨e 3,4-6,7-9`),
  P("ask-not-imp", "negation", `¬(p→q) ⊢ p∧¬q
¬(p→q) : premise
[
¬p : assumption
[
p : assumption
⊥ : ¬e 3,2
q : ⊥e 4
]
p→q : →i 3-5
⊥ : ¬e 6,1
]
p : RAA 2-7
[
q : assumption
[
p : assumption
q : copy 9
]
p→q : →i 10-11
⊥ : ¬e 12,1
]
¬q : ¬i 9-13
p∧¬q : ∧i 8,14`),
  P("ask-none", "quantifier-proofs", `∀x(P(x)→Q(x)), ∀x ¬Q(x) ⊢ ¬∃x P(x)
∀x(P(x)→Q(x)) : premise
∀x ¬Q(x) : premise
[
∃x P(x) : assumption
[ x0
P(x0) : assumption
P(x0)→Q(x0) : ∀e 1
Q(x0) : →e 4,5
¬Q(x0) : ∀e 2
⊥ : ¬e 6,7
]
⊥ : ∃e 3,4-8
]
¬∃x P(x) : ¬i 3-9`),
  P("ask-split", "quantifier-proofs", `∃x(P(x)∨Q(x)) ⊢ ∃x P(x)∨∃x Q(x)
∃x(P(x)∨Q(x)) : premise
[ x0
P(x0)∨Q(x0) : assumption
[
P(x0) : assumption
∃x P(x) : ∃i 3
∃x P(x)∨∃x Q(x) : ∨i1 4
]
[
Q(x0) : assumption
∃x Q(x) : ∃i 6
∃x P(x)∨∃x Q(x) : ∨i2 7
]
∃x P(x)∨∃x Q(x) : ∨e 2,3-5,6-8
]
∃x P(x)∨∃x Q(x) : ∃e 1,2-9`),
];
export const proofOf = (id) => PROOFS.find((p) => p.id === id);
