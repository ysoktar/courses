# Veri Kazıma: etkileşimli ders çalışma sitesi

Java ile veri kazımanın 23 konusu, Türkçe ve İngilizce. Sayfalardaki kazıyıcılar sayfanın içinde derlenir ve bu site için
kurulmuş uydurma bir ağda çalışır; gerçek hiçbir siteye istek gönderilmez. Dersin çizgisi: izin, tanıtım, bekleme; engeli
aşma yolları öğretilmez.

| Sayfa | İçerik |
|---|---|
| 1–4. konular | kazıma nedir, HTTP, HTML ağacı, izin ve görgü |
| 5–9. konular | indirmek, çözümlemek, seçiciler, metinden veriye, tablolar |
| 10–12. konular | sayfalama, bağlantıları izlemek, hatalar ve yeniden deneme |
| 13–16. konular | katmanlar, CSV ve JSON, veritabanı, sınamak |
| 17–20. konular | formlar, oturum, başlıklar ve kimlik, JavaScript sayfaları |
| 21–23. konular | eşzamanlı ve dağıtık kazıma, bakım |
| Alıştırma | soru üreteci, on iki ödev, süreli iki deneme sınavı, atölye |
| Başvuru | kazıma kâğıdı, sözlük |

## Files

```
site/web-scraping/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/world.js, world-data.js    the invented network: a bookshop, a weather service, four publishers, a server that breaks down
  js/lib/network.js             joins that network to the Java of the pages and writes down every request
  js/lib/plans.js               models of a crawler, of clients that retry and of a pool of workers
  js/tools/*.js                 the practice browser, the views of a page, selectors, robots.txt, crawling, SQL
  js/drill-data.js              question generators; the answers come from the models or from running a program
  js/mock-data.js, js/glossary-data.js
site/shared/java/               the Java of the pages; for this course also
  html, web, sql                reading HTML and selectors; HttpClient, jsoup, org.json, regex, files; a small SQLite behind JDBC
courses/web-scraping/test/      tests; journeys.mjs: walk-throughs in a browser
```

Java programs on the pages: see [the Java course](../java/README.md#programs-on-a-page).

## Tests against the real Java and the real libraries

`JAVA_JARS` names a folder with jsoup, org.json, sqlite-jdbc and SLF4J jars (they are not in the repository). With it and Java 21,
the tests run every program of the pages and of the generator for real as well: a local server plays the invented network,
and the outputs are compared. Without the folder, programs that need a jar are tested with the site's own Java only.
