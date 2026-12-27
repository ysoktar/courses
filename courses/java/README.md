# Java: etkileşimli ders çalışma sitesi

BİL 211 dersinin 21 konusu, Türkçe ve İngilizce. Sayfalardaki her program sayfanın içinde derlenir ve çalışır; değiştirilebilir
ve satır satır izlenebilir. Ders slaytları, laboratuvar ve sınav kâğıtları depoda ve sitede yoktur; anlatım, program ve
ödevler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–8. konular | özyineleme, sınıflar, kalıtım, Object, çok biçimlilik, soyut sınıflar, arayüzler, iç sınıflar |
| 9–11. konular | özel durumlar, metin dosyaları, ikili dosyalar |
| 12–17. konular | üreysel türler, jokerler, bağlı yapılar, hash tabloları, koleksiyonlar, lambda ve akışlar |
| 18–21. konular | pencereler ve olaylar, çizim, iş parçacıkları, eşzamanlama |
| Alıştırma | çıktı tahmini, on programlama ödevi, süreli iki deneme sınavı, kod atölyesi |
| Başvuru | Java kâğıdı, sözlük |

## Files

```
site/java/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/tools/*.js                 one file per area; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              the question generators; the answers come from running the program
  js/mock-data.js               the two mock exams
  js/glossary-data.js           the terms
site/shared/java/               Java in the page, for every course that needs it
  parse, types, values        reading a program; the types and their rules
  check                       the type checker: javac's rules and messages; flow.* errors only when the types are right
  prelude, swing, native      the library: mostly written in Java, the bottom layer in JavaScript
  run                         the machine: call stack, threads with a seeded scheduler, locks, files, standard input
  trace                       a run as a list of steps for the step-by-step view
  explain                     what each kind of error means, in both languages
  questions                     what question types with programs are made of
  tools/{java,vary,exercise,window}.js   the editor with its steps, programs with choices, exercises, Swing windows
courses/java/test/              tests; journeys.mjs: walk-throughs in a browser
```

## Programs on a page

```html
<div data-widget="java" data-title="…"><pre>public class Main { … }</pre></div>
```

`data-open="step"` opens the steps, `data-stdin="a|b"` and `data-files="f.txt=line 1|line 2"` give input, `data-predict="3"`
asks for the output first, `data-fails` marks a program that is meant not to compile, `data-any` one whose output depends on
time or chance. `vary` and `timeline` take programs with choices: `⟪int¦long⟫`; `⟪1⟫` repeats the first one. `exercise` holds
the starting text, the tests (`check("name", expected, () -> value);`, `fails("name", X.class, () -> { … });`) and a solution.

## Tests against the real Java

Where Java 21 is installed, `npm test` compiles every program of the pages, the questions and `test/programs/` with `javac`,
runs them (every combination of choices is compiled, every fifth one run), and compares errors and output. Without it these
comparisons are skipped and only the site's own compiler is tested. To try one page: `PAGE=streams node --test courses/java/test/pages.test.mjs`.

The compiler knows the part of Java 21 the course needs. Known differences: no modules or packages of one's own, no
reflection beyond `getClass()`, and a few calls that javac calls ambiguous are accepted.
