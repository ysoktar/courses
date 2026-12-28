# Atatürk İlkeleri ve İnkılap Tarihi II: etkileşimli ders çalışma sitesi

1922–1960 arasının 29 konusu, Türkçe ve İngilizce. Her konu bir soruyla başlar, olayı nedenleri ve sonuçlarıyla anlatır,
tarihçilerin ayrıldığı yerleri belirtir ve kısa sınama ile biter. Tarihler sayfaların kendisinde değil tek bir listede durur.

| Sayfa | İçerik |
|---|---|
| 1–6. konular | saltanat, cumhuriyet, halifelik, partiler, davalar, anayasalar |
| 7–12. konular | hukuk, kadın hakları, eğitim, harf ve dil, toplum, takvim ve ölçü |
| 13–15. konular | ekonomi: kongreden devletçiliğe |
| 16–22. konular | dış politika: mübadele, Musul, komşular, paktlar, Boğazlar, Hatay, büyük devletler |
| 23–24. konular | altı ilke ve bütünleyici ilkeler |
| 25–29. konular | savaş yılları, çok partili hayat, 1950–1960 |
| Alıştırma | kaynak okuma, yorum soruları, soru üreteci, süreli iki deneme sınavı, tarih masası |
| Başvuru | kronoloji, özet kâğıdı, sözlük |

## Files

```
site/revolution-history/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/events.js              every event with its date and topic: read by the timeline, ordering, cards, questions and chronology
  js/lib/calendars.js           Gregorian, Rumi and Hijri dates, alla turca time, old units
  js/lib/seats.js               elections, and two rules that turn votes into seats
  js/lib/places.js, outlines.js places of the maps, and simplified outlines of countries
  js/sets.js                    the cards of the matching and sorting tools
  js/tools/*.js                 the tools
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
courses/revolution-history/test/   tests; journeys.mjs: walk-throughs in a browser
```

Where books give different dates or numbers, the page says so and names the one this course uses.
