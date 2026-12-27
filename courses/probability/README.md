# Olasılık ve İstatistik: etkileşimli ders çalışma sitesi

BİL 345 dersinin 31 konusu, Türkçe ve İngilizce. Deneyler binlerce kez yinelenir, bölgeler ve kuyruklar elle kaydırılır,
testlerin kararı sayılarla birlikte değişir. Ders notları, slaytlar ve sınav kâğıtları depoda ve sitede yoktur; anlatım,
çizimler ve problemler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–5. konular | olaylar, sayma, koşullu olasılık, Bayes, bağımsızlık |
| 6–14. konular | kesikli değişkenler: beklenen değer, varyans, binom, geometrik, Pascal, hipergeometrik, Poisson, birleşik PMF, koşullu beklenti |
| 15–19. konular | sürekli değişkenler: yoğunluk, düzgün, üstel, gama, normal, birleşik ve koşullu yoğunluk |
| 20–22. konular | Y = g(X), katlama, kovaryans |
| 23–25. konular | eşitsizlikler, büyük sayılar yasası, merkezi limit teoremi |
| 26–31. konular | istatistik: örneklem dağılımları, tahmin, en çok olabilirlik, güven aralığı, hipotez testi, olabilirlik oranı |
| Alıştırma | 96 türde soru üreteci, yirmi yazılı problem, süreli iki deneme sınavı, atölye |
| Başvuru | z, t, ki-kare ve F tabloları, formül kâğıdı, sözlük |

## Files

```
site/probability/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       no drawing here
    num         gamma, beta and Φ functions, roots, integrals, exact fractions
    dist        the distributions: p, cdf, mean, variance, draws; quantiles
    experiments, networks       simulated questions; systems of parts
    planes, derived, limits     regions on the plane; Y = g(X); tail bounds and sums of n terms
    infer       samples, likelihoods, tests of a mean, errors of a threshold
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              question generators; `check` works each answer out a second way
  js/mock-data.js, js/glossary-data.js
courses/probability/test/       tests: known table values, sums and simulations, the numbers printed on the pages
courses/probability/journeys.mjs   walk-throughs in a browser
```

## A distribution on a page

```html
<div data-widget="dist" data-kinds="binomial" data-params="10,0.3" data-from="" data-to="2"></div>
```

`data-kinds`: names in `js/tools/variables.js` (the first is shown), `data-from`/`data-to`: the ends of the shaded part, empty for a tail.
