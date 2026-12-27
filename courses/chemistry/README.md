# Genel Kimya: etkileşimli ders çalışma sitesi

KİM 101 dersinin 20 konusu, Türkçe ve İngilizce. Her konu aynı akışı izler: hedefler, kısa anlatım, elle denenen araçlar,
çözümlü örnekler, her şıkkı açıklanan sorular ve sayıları her seferinde değişen alıştırmalar. Ders slaytları ve sınav
kâğıtları depoda ve sitede yoktur; anlatım, çizim ve örnekler yeniden yazılmıştır. Slaytlarda hatalı bulunan yerler
sayfalarda “Düzeltme” kutusuyla belirtilir.

| Sayfa | İçerik |
|---|---|
| 1–12. konular | ölçme, atom ve mol, bileşikler, stokiyometri, sulu tepkimeler, gazlar, kuantum, elektronlar, bağlar, termokimya, entropi, denge (ara sınav) |
| 13–20. konular | kinetik, asit–baz, tampon ve Kçç, katılar, sıvılar, çözeltiler, elektrokimya, çekirdek (final) |
| Alıştırma | üreteç, iki soru bankası, süreli iki deneme sınavı |
| Başvuru | periyodik tablo, formül kâğıdı, sözlük |

## Files

```
site/chemistry/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/chem.js, elements.js   the chemistry: formulas, balancing, gases, equilibria, pH, cells… (pure functions, tested)
  js/lib/ui.js                  controls and charts shared by the tools
  js/tools/*.js                 one file per area; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              the question generators
  js/mock-data.js               the two mock exams
  js/glossary-data.js           the terms
courses/chemistry/test/         tests; journeys.mjs: walk-throughs in a browser
```

Formulas are written as TeX between `\(…\)` or `\[…\]` (with mhchem: `\ce{H2O}`) and typeset by the build and the dev server.
