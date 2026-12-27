# Algoritma Analizi: etkileşimli ders çalışma sitesi

BİL 331 dersinin 29 konusu, Türkçe ve İngilizce. Sözde kod gerçekten çalışır: her algoritmanın adımları resimde ve kodda
aynı anda izlenir, “Kendim yapayım” açılınca sıradaki yeri okuyan gösterir, okuyanın yazdığı sözde kod testlerle denenir.
Ders slaytları, problem setleri ve sınav kâğıtları depoda ve sitede yoktur; anlatım ve problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–3. konular | doğruluk, döngü çözümlemesi, asimptotik gösterim |
| 4–10. konular | böl ve fethet: birleştirme, bağıntılar, en yakın çift, hızlı sıralama, seçme, alt sınır |
| 11–14. konular | açgözlü algoritmalar ve ispatları, Huffman |
| 15–20. konular | dinamik programlama: para üstü, LCS, matris zinciri, ağırlıklı aralıklar, sırt çantası |
| 21–28. konular | çizgeler: gezinme, topolojik sıra, kesme köşeleri, güçlü bileşenler, yayılan ağaç, en kısa yollar |
| 29. konu | NP ve indirgemeler |
| Alıştırma | soru üreteci, testli on bir tasarım problemi, süreli iki deneme sınavı, algoritma ve sözde kod atölyeleri |
| Başvuru | özet kâğıdı, sözlük |

## Files

```
site/algorithms/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lang/                      the pseudocode: parse, run (values, step limit, line events), highlight
  js/lib/                       no drawing here
    arrays, points, greedy, dp, graphs   the algorithms: pseudocode, first input, picture and sentence of each step
    play        runs the pseudocode of an algorithm and turns the lines it reaches into steps
    graph, inputs                graphs as text; what a reader may type, and random inputs
    count, calls                 line counts, checks of an exercise, growth rates; trees of recursive calls
    search, counter              plain reference answers; rules that fail and the search for their counterexamples
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              question generators; the answers come from running the algorithms
  js/mock-data.js, js/glossary-data.js
courses/algorithms/test/        tests; journeys.mjs: walk-throughs in a browser
```

## An algorithm on a page

```html
<div data-widget="algo" data-name="dijkstra"></div>
```

`data-name`: a name in `js/lib/all.js`; `data-choose` lets the reader pick. An algorithm is an object with its pseudocode, its
inputs, a `view` that draws the state, and `at`: what to say and mark when a line is reached. A comment such as `//@look` at the
end of a line names it. The numbers in the sentences come from the running program. `algorithms.test.mjs` runs each one on
random inputs and compares it with an independent, slower answer, so a new algorithm needs an entry in `CHECKS` there.
