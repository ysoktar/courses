// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", title_en: "Overview", desc_en: "A map of the course, how to study it and what the exams cover." },
    { id: "proof-lab", title: "Kanıt atölyesi", desc: "Doğal çıkarım kanıtlarını satır satır yazın; her satır anında denetlenir.", title_en: "Proof workshop", desc_en: "Write natural-deduction proofs line by line; every line is checked at once." },
  ] },
  { part: "Önermeler mantığı", part_en: "Propositional logic", short: "1–6", items: [
    { id: "propositions", num: 1, exam: "midterm", title: "Önermeler ve bağlaçlar", desc: "Tümevarımlı ve tümdengelimli akıl yürütme, bağlaçlar, öncelik kuralları, cümleden formüle.", title_en: "Propositions and connectives", desc_en: "Inductive and deductive reasoning, connectives, binding priorities, from sentence to formula." },
    { id: "natural-deduction", num: 2, exam: "midterm", title: "Doğal çıkarım", desc: "Ve, çift olumsuzlama, koşul ve veya kuralları; varsayım kutuları; ilk kanıtlar.", title_en: "Natural deduction", desc_en: "The rules for and, double negation, implication and or; assumption boxes; the first proofs." },
    { id: "negation", num: 3, exam: "midterm", title: "Olumsuzlama ve çelişki", desc: "Çelişki, olumsuzlama, türetilmiş kurallar, olmayana ergi, üçüncü hâlin olmazlığı ve denklik.", title_en: "Negation and contradiction", desc_en: "Contradiction, negation, derived rules, proof by contradiction, the excluded middle and equivalence." },
    { id: "syntax", num: 4, exam: "midterm", title: "Formüllerin yapısı", desc: "Formülün tümevarımlı tanımı, BNF, ayrıştırma ağacı, alt formül ve yükseklik.", title_en: "The structure of formulas", desc_en: "The inductive definition of a formula, BNF, parse trees, subformulas and height." },
    { id: "semantics", num: 5, exam: "midterm", title: "Doğruluk ve gerektirme", desc: "Doğruluk tabloları, anlamsal gerektirme, sağlamlık ve tamlık.", title_en: "Truth and entailment", desc_en: "Truth tables, semantic entailment, soundness and completeness." },
    { id: "induction", num: 6, exam: "midterm", title: "Tümevarım", desc: "Matematiksel, güçlü ve yapısal tümevarım; sık yapılan hatalar.", title_en: "Induction", desc_en: "Mathematical, strong and structural induction; common mistakes." },
  ] },
  { part: "Yüklem mantığı", part_en: "Predicate logic", short: "7–9", items: [
    { id: "predicates", num: 7, exam: "midterm", title: "Yüklemler ve niceleyiciler", desc: "Yüklem, değişken, ∀ ve ∃, fonksiyonlar, çeviri kalıpları ve niceleyici sırası.", title_en: "Predicates and quantifiers", desc_en: "Predicates, variables, ∀ and ∃, functions, translation patterns and the order of quantifiers." },
    { id: "variables", num: 8, exam: "midterm", title: "Serbest ve bağlı değişkenler", desc: "Terim ve formül tanımı, etki alanı, yerine koyma ve değişken yakalanması.", title_en: "Free and bound variables", desc_en: "Terms and formulas, scope, substitution and variable capture." },
    { id: "quantifier-proofs", num: 9, exam: "midterm", title: "Niceleyicili kanıtlar", desc: "Eşitlik, ∀ ve ∃ kuralları, yeni değişken kutuları, yanlış kanıtlar ve niceleyici denklikleri.", title_en: "Proofs with quantifiers", desc_en: "The rules for equality, ∀ and ∃, fresh-variable boxes, illegal proofs and quantifier equivalences." },
  ] },
  { part: "Algoritma çözümlemesi", part_en: "Analysis of algorithms", short: "10–15", items: [
    { id: "insertion-sort", num: 10, exam: "midterm", title: "Yerleştirmeli sıralama ve çözümleme", desc: "Sözde kod, döngü değişmezi, en iyi ve en kötü durum, satır satır maliyet.", title_en: "Insertion sort and its analysis", desc_en: "Pseudo-code, the loop invariant, best and worst case, the cost line by line." },
    { id: "asymptotics", num: 11, exam: "midterm", title: "Asimptotik gösterim", desc: "O, Ω, Θ, o ve ω; sabitleri bulmak; büyüme hızlarını sıralamak.", title_en: "Asymptotic notation", desc_en: "O, Ω, Θ, o and ω; finding the constants; ordering rates of growth." },
    { id: "recurrences", num: 12, exam: "midterm", title: "Yinelemeleri çözmek", desc: "Yerine koyma yöntemi, daha güçlü varsayım, özyineleme ağacı ve değişken değiştirme.", title_en: "Solving recurrences", desc_en: "The substitution method, a stronger hypothesis, the recursion tree and changing variables." },
    { id: "master", num: 13, exam: "midterm", title: "Master teoremi", desc: "Üç durum, neden doğru olduğu, uygulanamadığı yerler ve Akra–Bazzi.", title_en: "The master theorem", desc_en: "The three cases, why they hold, where they do not apply, and Akra–Bazzi." },
    { id: "divide-conquer", num: 14, exam: "final", title: "Böl ve yönet", desc: "Birleştirmeli sıralama, ikili arama, üs alma, matris çarpımı ve ters ikilileri saymak.", title_en: "Divide and conquer", desc_en: "Merge sort, binary search, powers, matrix multiplication and counting inversions." },
    { id: "heapsort", num: 15, exam: "final", title: "Yığın sıralaması", desc: "Yığın özelliği, HEAPIFY, doğrusal zamanda yığın kurma, sıralama ve öncelik kuyruğu.", title_en: "Heapsort", desc_en: "The heap property, HEAPIFY, building a heap in linear time, sorting and priority queues." },
  ] },
  { part: "Yinelemeler ve toplamlar", part_en: "Recurrences and sums", short: "16–20", items: [
    { id: "recurrent-problems", num: 16, exam: "final", title: "Yinelemeli problemler", desc: "Hanoi kulesi, düzlemi bölen doğrular ve Josephus problemi.", title_en: "Recurrent problems", desc_en: "The Tower of Hanoi, lines in the plane and the Josephus problem." },
    { id: "repertoire", num: 17, exam: "final", title: "Dağarcık yöntemi", desc: "Genel yinelemeyi basit fonksiyonlarla çözmek; ikilik düzende Josephus.", title_en: "The repertoire method", desc_en: "Solving a general recurrence with simple functions; Josephus in binary." },
    { id: "sums", num: 18, exam: "final", title: "Toplamlar ve yinelemeler", desc: "Σ gösterimi, Iverson ayracı, toplam ile yineleme arasında geçiş, toplama çarpanı.", title_en: "Sums and recurrences", desc_en: "Σ notation, Iverson brackets, moving between sums and recurrences, the summation factor." },
    { id: "manipulation", num: 19, exam: "final", title: "Toplamlarla işlem", desc: "Dağılma, birleşme, değişme yasaları; tedirgeme yöntemi; türev yolu.", title_en: "Manipulating sums", desc_en: "The distributive, associative and commutative laws; the perturbation method; the derivative." },
    { id: "multiple-sums", num: 20, exam: "final", title: "Çoklu toplamlar ve genel yöntemler", desc: "Toplama sırasını değiştirmek, harmonik toplamlar, kareler toplamına beş yol.", title_en: "Multiple sums and general methods", desc_en: "Interchanging the order of summation, harmonic sums, five ways to the sum of squares." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "drill", title: "Alıştırma üreteci", desc: "Her seferinde yeni sayılarla sorular; adım adım çözüm.", title_en: "Practice generator", desc_en: "Questions with new numbers every time and a worked solution for each." },
    { id: "problems-midterm", exam: "midterm", title: "Ara sınav soruları", desc: "1–13. konular için çözümlü soru bankası.", title_en: "Midterm problems", desc_en: "A bank of solved problems for topics 1–13." },
    { id: "problems-final", exam: "final", title: "Final soruları", desc: "14–20. konular için çözümlü soru bankası.", title_en: "Final problems", desc_en: "A bank of solved problems for topics 14–20." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli ara sınav ve final denemesi; konu konu sonuç.", title_en: "Mock exams", desc_en: "A timed midterm and a timed final, with results by topic." },
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    { id: "formulas", title: "Kural ve formül kâğıdı", desc: "Çıkarım kuralları, asimptotik tanımlar, master teoremi ve toplam formülleri; yazdırılabilir.", title_en: "Rule and formula sheet", desc_en: "Deduction rules, asymptotic definitions, the master theorem and sum formulas; printable." },
    { id: "glossary", title: "Sözlük", desc: "Dersin terimleri, Türkçe ve İngilizce.", title_en: "Glossary", desc_en: "The terms of the course in English and Turkish." },
  ] },
];
