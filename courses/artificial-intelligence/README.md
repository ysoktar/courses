# Yapay Zekâ: etkileşimli ders çalışma sitesi

YAP 441 dersinin 32 konusu, Türkçe ve İngilizce. Kendi çizgenizi, oyun ağacınızı, mantık cümlenizi ya da verinizi yazabilirsiniz;
araçlar yöntemi o girdi üzerinde adım adım yürütür. Ders slaytları ve sınav kâğıtları depoda ve sitede yoktur; anlatım, örnekler
ve problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–3. konular | yapay zekâ nedir, PEAS ve çevre türleri, aracı programları |
| 4–10. konular | durum uzayı, kör ve sezgisel arama, A*, yerel arama, genetik algoritma |
| 11–15. konular | kısıt sağlama, AC-3, minimax, alfa–beta, zarlı oyunlar |
| 16–21. konular | önermeler ve birinci derece mantık: CNF, çözüm kuralı, zincirleme, Skolem, denkleştirme |
| 22–24. konular | olasılık, Markov zincirleri, saklı Markov modelleri |
| 25–30. konular | karar ağaçları, Naive Bayes, k-NN, perceptron, geriye yayılım, k-ortalama, başarım ölçüleri |
| 31–32. konular | bulanık mantık, uzman sistemler, yöntem seçmek |
| Alıştırma | 64 türde soru üreteci, on beş yazılı problem, on Java ödevi, süreli iki deneme sınavı, yöntem atölyesi |
| Başvuru | yöntem kâğıdı, sözlük |

## Files

```
site/artificial-intelligence/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       the methods as plain data: search, csp, games, logic, fol, chance, learn, fuzzy, local
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
courses/artificial-intelligence/test/        tests: every method against a second one on random data, the numbers printed on the pages,
                                             the Java programs and exercises
courses/artificial-intelligence/journeys.mjs walk-throughs in a browser
```

## A method on a page

```html
<div data-widget="searchtree" data-graph="S>A 2, S>B 5, A>G 9, B>G 3; h: S=8, B=3; goal: G" data-kind="astar"></div>
<div data-widget="gametree" data-tree="[[3 12 8] [2 4 6] [14 5 2]]" data-kind="alphabeta"></div>
<div data-widget="horn" data-kb="A ∧ B → C; A; B" data-q="C"></div>
```
