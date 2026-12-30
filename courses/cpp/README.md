# C++: etkileşimli ders çalışma sitesi

Dersin 33 konusu, Türkçe ve İngilizce, C++20 ile (birkaç C++23 yeniliği de gösterilir). Sayfalardaki programların çıktıları
gerçek g++ ile kaydedilmiştir; okuyan programı değiştirince yeni metin
[Compiler Explorer](https://godbolt.org) üstündeki gerçek g++ ile derlenip çalıştırılır. Konu sırası için yararlanılan kitap
depoda ve sitede yoktur; anlatım, örnekler ve sorular bu site için yazılmıştır.

| Sayfa | İçerik |
|---|---|
| Temel | derleme, türler, ifadeler, denetim, fonksiyonlar, metinler, vektörler, istisnalar, başlıklar |
| Sınıflar ve bellek | sınıflar, işleçler, işaretçiler, ömür, kopyalama, taşıma, akıllı işaretçiler, tuzaklar |
| Nesne yönelimi | kalıtım, çok biçimlilik, hiyerarşiler, tasarım ve test |
| Genel programlama | fonksiyon ve sınıf şablonları, lambdalar, kavramlar, derleme zamanı |
| Kütüphane | kaplar, algoritmalar, aralıklar, değer türleri, dosyalar, iş parçacıkları, görevler |
| Alıştırma | her konuda yazılı sorular, soru üreteci, programlama alıştırmaları, süreli iki deneme sınavı, atölye |
| Başvuru | C++ kâğıdı, sözlük |

## Files

```
site/cpp/
  <page>.html, <page>.en.html   the pages, with what g++ said and printed for each program
  steps/<key>.json              the memory of a program line by line, as gdb saw it
  js/nav.js                     every page in reading order
  js/tools/*.js                 the tools; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/explain.js                 what the messages of g++ and the sanitizers mean, in both languages
  js/drill-data.js              the question generators
  js/mock-data.js, mock-open.js the two mock exams
  js/glossary-data.js           the terms
site/shared/js/code/            the editor and the connection to Compiler Explorer, for every course with real compilers
courses/cpp/scripts/record.mjs  runs the programs of the pages with the local g++ and writes down the results
courses/cpp/scripts/trace.py    the gdb script behind the steps; heap.cpp keeps a list of the heap blocks for it
courses/cpp/test/               tests; journeys.mjs: walk-throughs in a browser
```

## Programs on a page

```html
<div data-widget="cpp" data-title="…" data-steps><pre>#include &lt;iostream&gt; …</pre></div>
```

After changing a program run `node courses/cpp/scripts/record.mjs <page>`; it adds the output (and with `data-steps` the memory
line by line). `data-fails` marks a program that must not compile, `data-crashes` one that ends with an error, `data-warns` one
with warnings, `data-any` one whose output depends on time or chance; `data-std`, `data-flags`, `data-stdin` are passed on,
`data-predict` asks for the output first. `vary` takes programs with choices, `⟪int¦long⟫`, and records every combination.
`exercise` holds the starting text, the tests (`=== name`, then statements) and a solution.

## Tests against the real g++

`npm test` compiles and runs the programs of the pages, of the question generator and of the mock exams again and compares the
results. It needs g++ 13 or newer; the wording of the messages is compared with g++ 13 only, and the steps also need gdb.
One page: `PAGE=pointers node --test courses/cpp/test/pages.test.mjs`.

## What leaves the browser

Only the program in the box, and only when Run (or an exercise's test button) is pressed: it goes to godbolt.org. The pages say
so. Recorded outputs, memory steps, choices and question answers need no connection.
