# Yöneylem Araştırması I: etkileşimli ders çalışma sitesi

END 294 dersinin 27 konusu, Türkçe ve İngilizce. Kendi doğrusal modelinizi yazabilirsiniz; araçlar bölgeyi çizer, simplex
tablolarını kesirlerle adım adım verir, duali ve duyarlılık aralıklarını hesaplar. Ders notları, slaytlar ve sınav kâğıtları
depoda ve sitede yoktur; anlatım, çizimler ve problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–7. konular | doğrusal model kurmak: üretim karması, harmanlama, vardiya, çok dönemli planlama, taşıma, doğrusallaştırma |
| 8–10. konular | grafik çözüm, özel durumlar, dışbükeylik ve uç noktalar |
| 11–12. konular | Pyomo ile çözmek, indisli modeller |
| 13–18. konular | standart biçim, temel çözümler, simplex, yozlaşma ve Bland kuralı, büyük M, iki aşama |
| 19–22. konular | gölge fiyat, B⁻¹, geçerlilik aralıkları, yeni ürün ve kısıt, çözücü raporu |
| 23–27. konular | dual, dualite teoremleri, tümler gevşeklik, dual simplex, ekonomik yorum |
| Alıştırma | 55 türde soru üreteci, on dokuz yazılı problem, süreli iki deneme sınavı, model atölyesi |
| Başvuru | yöntem kâğıdı, sözlük |

## Files

```
site/operations-research/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       cases (the modelling exercises), compare (is a typed model the right one?), python, glossary
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
site/shared/js/lp/              linear programs in exact fractions, for any course
    model       parsing, printing, the dual
    simplex     big M, two phases, dual simplex, sensitivity, all basic solutions
    region      corners and directions of a region in the plane
courses/operations-research/test/        tests: the methods against each other on random models, the numbers printed on the pages
courses/operations-research/journeys.mjs walk-throughs in a browser
```

## A model on a page

```html
<div data-widget="simplex" data-lp="max 4x1 + 3x2 ; 2x1 + x2 <= 10 ; x1 + x2 <= 7" data-method="twoPhase"></div>
```

One constraint after each semicolon; `x2 <= 0` and `x2 urs` change the sign of a variable. The syntax is that of `parse` in
`site/shared/js/lp/model.js`.
