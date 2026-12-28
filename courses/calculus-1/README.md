# Matematik I: etkileşimli ders çalışma sitesi

41 konu, Türkçe ve İngilizce. Her konu bir soruyla başlar, küçük bir örnekle ilerler, bir araçla denenir ve kısa sınama ile biter.
Formüller klavyeden yazıldığı gibi okunur (`x^2 e^(-3x)`, `ln|x|`, `5pi/6`); türevler adım adım açılır, integral cevapları türevi alınarak denetlenir.

| Sayfa | İçerik |
|---|---|
| 1–6. konular | fonksiyonlar: eşitsizlikler, dönüşümler, trigonometri, üstel, ters |
| 7–12. konular | limit, ε–δ, asimptotlar, süreklilik |
| 13–19. konular | türev: tanım, kurallar, zincir, kapalı, logaritmik, hiperbolik |
| 20–29. konular | bağlı hızlar, uç değerler, çizim, L'Hôpital, en iyileme, Newton |
| 30–35. konular | ters türev, Riemann toplamı, temel teorem, yerine koyma, alan |
| 36–41. konular | kısmi integrasyon, trigonometrik yöntemler, basit kesirler, genelleştirilmiş integral |
| Alıştırma | matematik masası, yirmi altı çözümlü problem, soru üreteci, süreli iki deneme sınavı |
| Başvuru | formül kâğıdı, sözlük |

## Files

```
site/calculus-1/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/words.js               the names of the rules, steps of a derivative as text and as lists
  js/lib/set.js                 intervals and unions
  js/sets.js                    the cards of the sorting tools
  js/tools/*.js                 the tools
  js/drills/*.js                the question types: ask.js (what they are made of), limits.js (1–12), derivative.js (13–29), integral.js (30–41)
  js/mock-data.js, js/glossary-data.js
site/shared/js/calc/            shared by the mathematics courses
  expr.js                       formulas: reading, exact arithmetic, typesetting, derivatives with steps, comparing
  study.js                      zeros, signs, gaps
  pfrac.js                      partial fractions
  plane.js, input.js, math.js   the drawing plane, the formula field, typeset text in tools
courses/calculus-1/test/        tests; journeys.mjs: walk-throughs in a browser
```
