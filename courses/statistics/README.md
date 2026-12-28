# Olasılık ve İstatistik II: etkileşimli ders çalışma sitesi

END 214 dersinin 29 konusu, Türkçe ve İngilizce. Kendi verinizi yapıştırabilirsiniz; araçlar özeti, aralığı, testi ve
regresyonu ara adımlarıyla verir. Ders notları, slaytlar ve sınav kâğıtları depoda ve sitede yoktur; anlatım, çizimler ve
problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–7. konular | veri türleri, frekans tablosu, grafikler, merkez ve yayılım ölçüleri, kutu grafiği, pandas |
| 8–14. konular | örneklem dağılımları, en çok olabilirlik, momentler, yansızlık, tutarlılık, etkinlik |
| 15–18. konular | ortalama, oran, fark ve varyans için güven aralıkları |
| 19–24. konular | testin mantığı, z, t, Welch, eşleştirilmiş, oran ve varyans testleri |
| 25–29. konular | en küçük kareler, R², eğim üzerine çıkarım, doğrusal olmayan modeller, korelasyon |
| Alıştırma | yaklaşık 100 türde soru üreteci, on dokuz yazılı problem, süreli iki deneme sınavı, veri atölyesi |
| Başvuru | yöntem seçici, z, t, ki-kare ve F tabloları, formül kâğıdı, sözlük |

## Files

```
site/statistics/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       no drawing here
    describe    classes, grouped mean, median and mode, quartiles, boxes
    estimate    models, likelihoods, rival estimators
    infer       intervals and tests by name (meanZ, meanT, prop, …), power, sample sizes
    regress     least squares, slope tests, bands, linearised curves, correlations
    frame, python   a small table and the pandas lines that go with it
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
site/shared/js/stats/           distributions, numerics and plots shared with site/probability
courses/statistics/test/        tests: textbook identities, simulations, the numbers printed on the pages
courses/statistics/journeys.mjs walk-throughs in a browser
```

## A test on a page

```html
<div data-widget="procedure" data-kinds="meanT,meanZ" data-mode="test" data-a="31.2 28.4 33.5" data-set="null=30,side=more"></div>
```

`data-kinds`: names from `js/lib/infer.js` (the first is shown); `data-a`, `data-b`: raw samples; `data-set`: starting values.
