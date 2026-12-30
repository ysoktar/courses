# Yapay Öğrenme: etkileşimli ders çalışma sitesi

YAP 470 dersinin 49 konusu, Türkçe ve İngilizce. Her konu küçük sayılı bir örneği elle çözer, sonra aynı yöntemi sizin
sayılarınızla çalıştıran bir araç verir ve **yazarak** yanıtlanacak sorularla biter: hesap, açıklama, karşılaştırma, çizim,
tasarım ya da hata bulma; türü konu belirler. Ders slaytları ve sınav soruları depoda ve sitede yoktur; anlatım, örnekler ve
sorular yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–11. konular | öğrenme türleri, Find-S, sürüm uzayı, veri türleri, ölçekleme, PCA, çapraz doğrulama, başarım ölçüleri, ROC, lift |
| 12–23. konular | KNN, yanlılık–varyans, karar ağaçları, bagging, orman, boosting, regresyon, gradyan inişi, perceptron |
| 24–35. konular | çok katmanlı ağlar, geri yayılım, eğitim, evrişim, CNN, görüntü ve video, RNN, LSTM, dikkat, gömmeler |
| 36–49. konular | pekiştirmeli öğrenme, kümeleme, uzaklıklar, otokodlayıcı, SVM, çekirdekler, VC boyutu, RBF |
| Alıştırma | konu sonlarındaki yazmalı sorular, 53 uzun problem, 69 türde soru üreteci, yarısı açık uçlu iki deneme sınavı |
| Başvuru | hiperparametre tablosu, formüller, sözlük |

## Files

```
site/machine-learning/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/ml.js, js/lib/steps.js the methods, without DOM
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/sets.js                    the matching and sorting sets
  js/drill-data.js, js/mock-data.js, js/glossary-data.js
courses/machine-learning/test/        every method against a second one, every generated answer, the mock exams, the pages
courses/machine-learning/journeys.mjs walk-throughs in a browser
courses/machine-learning/scripts/python.py runs the Python programs of the pages and compares or writes their output
```

A question to answer in writing is `<div class="problem ask"><p class="kind">…</p> … <details>solution</details></div>`; `kind`
names what is asked for. In a mock exam the open questions stand in `open: [{ page, q, q_en, steps }]`: each step of the solution is
one point, and the reader ticks the steps found in the written answer.

A Python program is `<div data-widget="python" data-title="…"><pre>code</pre><pre class="out">what it prints</pre></div>`
(`site/shared/js/code/python.js`). The recorded output is shown at once; Run loads Pyodide, the real CPython as WebAssembly,
from jsDelivr into a worker. After changing a program: `python courses/machine-learning/scripts/python.py --write <page>`.
