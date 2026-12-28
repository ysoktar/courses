# Finansa Giriş: etkileşimli ders çalışma sitesi

36 konu, Türkçe ve İngilizce. Her konu bir soruyla başlar, küçük bir örnekle ilerler, bir araçla denenir ve kısa sınama ile biter.
Hesap tablosu formülleri sayfanın dilinde yazılır (`=PV(0,01;60;-450)` ya da `=PV(0.01,60,-450)`) ve tarayıcıda çalışır.

| Sayfa | İçerik |
|---|---|
| 1–4. konular | finansın haritası: kararlar, piyasalar, kurumlar, değer |
| 5–11. konular | paranın zaman değeri: faiz, iskonto, anüiteler, oranlar, krediler, hesap tablosu |
| 12–17. konular | para piyasası, tahvil, hisse, döviz |
| 18–19. konular | merkez bankası ve para politikası |
| 20–25. konular | risk, çeşitlendirme, CAPM, etkin piyasa, analiz, davranış |
| 26–29. konular | futures, opsiyon, korunma, emtia |
| 30–36. konular | şirket: tablolar, nakit akışı, NBD, İVO, proje, duyarlılık |
| Alıştırma | finans masası, otuz çözümlü problem, soru üreteci, süreli iki deneme sınavı |
| Başvuru | formül kâğıdı, sözlük |

## Files

```
site/finance/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/tvm.js                 time value of money, loans, bonds, net present value
  js/lib/sheet.js               the spreadsheet cell: Turkish and English notation
  js/lib/risk.js                portfolios, the market line, prices that walk at random, indicators
  js/lib/markets.js             options, margin accounts, futures, exchange rates, bank money
  js/lib/firm.js                accounts, cash flow, ratios, projects
  js/sets.js                    the cards and stories of the tools
  js/tools/*.js                 the tools
  js/drills/*.js                the question types: ask.js (what they are made of), markets.js (midterm), risk-firm.js (final)
  js/mock-data.js, js/glossary-data.js
courses/finance/test/           tests; journeys.mjs: walk-throughs in a browser
```

Companies, prices and rates are invented; nothing on the site is investment advice.
