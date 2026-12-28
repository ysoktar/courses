# Diferansiyel Denklemler: etkileşimli ders çalışma sitesi

39 konu, Türkçe ve İngilizce. Her konu bir soruyla başlar, küçük bir örnekle ilerler, kendi denkleminizi yazabileceğiniz bir çizimle denenir ve kısa sınama ile biter.
Denklemler klavyeden yazıldığı gibi okunur (`y'' + 4y = 8t`, `e^(-t) cos(2t)`); yazılan çözüm denkleme konup denetlenir.

| Sayfa | İçerik |
|---|---|
| 1–3. konular | diferansiyel denklem nedir, yön alanları, modelleme |
| 4–14. konular | birinci mertebe: lineer, ayrılabilir, homogen, tam, Bernoulli, dönüşümler, varlık ve teklik, uygulamalar |
| 15–24. konular | yüksek mertebe: kökler, Wronskian, belirsiz katsayılar, parametrelerin değişimi, Cauchy–Euler, titreşimler |
| 25–31. konular | sistemler: yok etme, özdeğerler, faz resimleri, matris üsteli |
| 32–36. konular | Laplace dönüşümü, adım ve darbe, konvolüsyon |
| 37–39. konular | kuvvet serileri, Frobenius, Fourier |
| Alıştırma | denklem masası, yirmi sekiz çözümlü problem, soru üreteci, süreli iki deneme sınavı |
| Başvuru | formül kâğıdı, sözlük |

## Files

```
site/differential-equations/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/ode.js                 solution curves, equations with y' y'' as text, characteristic roots, trial forms
  js/lib/planar.js              2×2 systems: eigenvalues, kinds of equilibria, the matrix exponential
  js/lib/recur.js               power series with exact fractions, ordinary and singular points
  js/tools/*.js                 the tools
  js/drills/*.js                the question types: first (1–14), higher (15–24), systems (25–31), laplace (32–36), series (37–39)
  js/sets.js, js/mock-data.js, js/glossary-data.js
site/shared/js/calc/            shared by the mathematics courses, described in courses/calculus-1/README.md
courses/differential-equations/test/   tests; journeys.mjs: walk-throughs in a browser
```
