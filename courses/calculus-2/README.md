# Matematik II: etkileşimli ders çalışma sitesi

37 konu, Türkçe ve İngilizce. Her konu bir soruyla başlar, küçük bir örnekle ilerler, çevirip bakılabilen bir çizimle denenir ve kısa sınama ile biter.
Formüller klavyeden yazıldığı gibi okunur (`x^2 y`, `n!/n^n`, `rho^2 sin(phi)`); cisimler, seriler, yüzeyler ve bölgeler yazılan formülden çizilir.

| Sayfa | İçerik |
|---|---|
| 1–5. konular | integralin uygulamaları: kesit, disk, kabuk, yay uzunluğu, dönel yüzey |
| 6–13. konular | diziler, seriler ve yakınsaklık testleri |
| 14–18. konular | kuvvet serileri, Taylor serileri, hata, kullanımı |
| 19–23. konular | parametrik ve kutupsal eğriler |
| 24–31. konular | çok değişkenli fonksiyonlar: limit, kısmi türev, zincir, gradyan, uç değerler, Lagrange |
| 32–37. konular | katlı integraller: bölgeler, kutupsal, üç katlı, silindirik, küresel |
| Alıştırma | matematik masası, yirmi altı çözümlü problem, soru üreteci, süreli iki deneme sınavı |
| Başvuru | formül kâğıdı, sözlük |

## Files

```
site/calculus-2/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/terms.js               terms of a series as sign and logarithm, power series of functions
  js/lib/fields.js              level curves, critical points, iterated integrals
  js/lib/space.js               surfaces and solids that can be turned
  js/regions.js                 regions of the plane described in both orders
  js/tools/*.js                 the tools
  js/drills/*.js                the question types: volumes (1–5), series (6–13), power (14–18), curves (19–23), partial (24–31), multiple (32–37)
  js/sets.js, js/mock-data.js, js/glossary-data.js
site/shared/js/calc/            shared by the mathematics courses, described in courses/calculus-1/README.md
courses/calculus-2/test/        tests; journeys.mjs: walk-throughs in a browser
```
