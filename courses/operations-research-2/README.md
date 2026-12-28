# Yöneylem Araştırması II: etkileşimli ders çalışma sitesi

END 395 dersinin 28 konusu, Türkçe ve İngilizce. Kendi tam sayılı modelinizi, ulaştırma tablonuzu ya da ağınızı yazabilirsiniz;
araçlar dal–sınır ağacını, kesmeleri, sezgisel yürüyüşleri ve ağ yöntemlerini adım adım gösterir. Ders notları, slaytlar ve sınav
kâğıtları depoda ve sitede yoktur; anlatım, çizimler ve problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–8. konular | tam sayılı ve 0–1 modeller: sabit maliyet, büyük M, ya–ya da, örtme, çarpımlar, sıralama, gezgin satıcı |
| 9. konu | Pyomo ile tam sayılı model |
| 10–16. konular | gevşetme, güçlü model, dal–sınır, düğüm sırası, probleme özel ağaçlar, örtük sayma, Gomory kesmeleri |
| 17–21. konular | kurucu sezgiseller, yerel arama, tabu arama, tavlama benzetimi, genetik algoritma |
| 22–24. konular | ulaştırma problemi ve simpleksi, atama ve Macar yöntemi |
| 25–28. konular | aktarmalı taşıma, en kısa yol, en büyük akış, ağ simpleksi |
| Alıştırma | 92 türde soru üreteci, yirmi üç yazılı problem, süreli iki deneme sınavı, yöntem atölyesi |
| Başvuru | yöntem kâğıdı, sözlük |

## Files

```
site/operations-research-2/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       heuristics, transport (tables, Hungarian method), network (paths, flows, network simplex), glossary
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
site/shared/js/lp/              used by both operations research courses
    integer     branch and bound, Gomory cuts, implicit enumeration, in exact fractions
    questions   helpers for the practice generators
courses/operations-research-2/test/        tests: every method against a second one on random data, the numbers printed on the pages
courses/operations-research-2/journeys.mjs walk-throughs in a browser
```

## A model on a page

```html
<div data-widget="tree" data-lp="max 4x1 + 7x2 ; 2x1 + 3x2 <= 14 ; 3x1 + 7x2 <= 28"></div>
<div data-widget="transport" data-cost="7 4 9 6; 5 8 6 11; 10 3 7 8" data-supply="50 60 40" data-demand="30 45 35 40"></div>
<div data-widget="flow" data-nodes="s:0,1 a:1,0 b:1,2 t:2,1" data-arcs="s-a:0/9 s-b:0/11 a-t:0/5 b-t:0/12"></div>
```
