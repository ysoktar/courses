# Sistem Programlama: etkileşimli ders çalışma sitesi

BİL 214 dersinin 20 konusu, Türkçe ve İngilizce. Sayfaların içinde küçük bir Linux ve bir C derleyicisi çalışır: komutlar gerçek
bir uçbirimdeki gibi yazılır, C programları derlenir, bellekleri ve süreçleri adım adım izlenir. Ders slaytları, laboratuvar ve
sınav kâğıtları depoda ve sitede yoktur; anlatım, program ve alıştırmalar yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–6. konular | Linux, dosyalar ve yönlendirme, joker karakterler ve düzenli ifadeler, betikler, döngüler, işler |
| 7–14. konular | C: temel, kontrol, fonksiyonlar, diziler, işaretçiler, metinler, yapılar, dosyalar |
| 15–16. konular | dinamik bellek, bağlı yapılar |
| 17–20. konular | süreçler, sinyaller, borular, iş parçacıkları |
| Alıştırma | uçbirim, C atölyesi, testli kabuk ve C alıştırmaları, soru üreteci, süreli iki deneme sınavı |
| Başvuru | özet kâğıdı, sözlük |

## Files

```
site/systems-programming/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/sys/                       the small Linux; no drawing here
    kernel, fs                  processes, signals, pipes, descriptors, the clock; files, inodes, permissions
    parse, expand, arith, regex, shell, builtins, commands    bash and the commands
  js/c/                         the C compiler
    lex, parse, types, gen      source → messages like those of gcc, or generators that run one step at a time
    memory, machine             bytes with addresses; one process with its threads
    lib, headers                the C library and the system calls
    trace                       a run as pictures, one per statement
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
  js/drill-data.js              question generators; the answers come from running the program or the script
  js/mock-data.js, js/glossary-data.js
courses/systems-programming/test/   tests; journeys.mjs: walk-throughs in a browser
```

## Tools on a page

```html
<div data-widget="terminal" data-try="ls -l;;cat a.txt" data-files="a.txt=one|two"></div>
<div data-widget="c" data-open="step" data-at="6"><pre>#include <stdio.h> …</pre></div>
<div data-widget="vary"><pre>… ⟪one choice¦another⟫ …</pre></div>
```

The comment at the top of each file in `js/tools/` lists the attributes of its tools. `vary` compiles and runs every combination,
so its page shows what happens, not what somebody wrote down.

## Is it right?

`test/cases/` holds shell scripts and C programs, and `golden.json` what the real bash and gcc make of them. The tests run the same
cases in the page's own shell and compiler and compare. After adding a case, on a Linux with bash, GNU coreutils and gcc:

```sh
node courses/systems-programming/test/cases/golden.mjs write
```

`pages.test.mjs` compiles and runs every program, exercise, solution and choice on the pages. Where gcc and bash are installed it
also gives them to those and compares the output. Other schedules of the same program come from a seed, so a race shows up the same way
in every test.
