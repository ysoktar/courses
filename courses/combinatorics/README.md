# Kombinatorik: etkileşimli ders çalışma sitesi

BİL 133 dersinin 20 konusu, Türkçe ve İngilizce. Her konu aynı akışı izler: hedefler, kısa anlatım, elle denenen araçlar,
çözümlü örnekler, her şıkkı açıklanan sorular ve her seferinde yenilenen alıştırmalar. Ders slaytları ve sınav kâğıtları
depoda ve sitede yoktur; anlatım, çizim ve örnekler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–6. konular | önermeler, doğal çıkarım, olumsuzlama, formül yapısı, doğruluk ve gerektirme, tümevarım (ara sınav) |
| 7–9. konular | yüklemler, serbest ve bağlı değişkenler, niceleyicili kanıtlar (ara sınav) |
| 10–15. konular | yerleştirmeli sıralama, asimptotik gösterim, yinelemeler, master teoremi (ara sınav); böl ve yönet, yığın (final) |
| 16–20. konular | Hanoi, doğrular, Josephus, dağarcık yöntemi, toplamlar, tedirgeme, çoklu toplamlar (final) |
| Alıştırma | kanıt atölyesi, üreteç, iki soru bankası, süreli iki deneme sınavı |
| Başvuru | kural ve formül kâğıdı, sözlük |

## Files

```
site/combinatorics/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/proofs.js                  every proof of the course as text; the tests check each line of each proof
  js/lib/logic.js               formulas: reading, writing, truth, entailment, free variables, substitution
  js/lib/proof.js               the natural-deduction checker (boxes, scope, side conditions of the quantifier rules)
  js/lib/algos.js               sorting, heaps, recursion trees, the master theorem, Hanoi, Josephus
  js/tools/*.js                 one file per area; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              the question generators; logic answers are computed by lib/logic.js
  js/mock-data.js               the two mock exams
  js/glossary-data.js           the terms
courses/combinatorics/test/     tests; journeys.mjs: walk-throughs in a browser
```

A proof is one line per step, `formula : rule lines`, with `[ x0` … `]` around a box:

```
p→q, ¬q ⊢ ¬p
p→q : premise
¬q : premise
[
p : assumption
q : →e 3,1
⊥ : ¬e 4,2
]
¬p : ¬i 3-5
```

The proofs shown on the pages are the static form of the same text, so a changed proof has to be changed on its page too; a
test compares the two.
