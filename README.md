# Dersler · Courses

Üniversite derslerinin etkileşimli çalışma siteleri, tek platformda: **https://ysoktar.github.io/courses/**

| Ders | Adres | Diller |
|---|---|---|
| Çizge Kuramı ve Ağ Bilimi (BIL489/589) | [`/graph-theory/`](https://ysoktar.github.io/courses/graph-theory/) | TR, EN |
| Veritabanı Sistemleri (BIL372/BIL071) | [`/database-systems/`](https://ysoktar.github.io/courses/database-systems/) | TR, EN |
| Paralel Hesaplama (BİL 455/533) | [`/parallel-computing/`](https://ysoktar.github.io/courses/parallel-computing/) | TR, EN |
| Yapay Öğrenme (BİL/YAP 470, BİL 570) | [`/machine-learning/`](https://ysoktar.github.io/courses/machine-learning/) | TR, EN |
| Genel Kimya (KİM 101) | [`/chemistry/`](https://ysoktar.github.io/courses/chemistry/) | TR, EN |
| Kombinatorik (BİL 133) | [`/combinatorics/`](https://ysoktar.github.io/courses/combinatorics/) | TR, EN |
| Nesne Yönelimli Programlama (BİL 211) | [`/java/`](https://ysoktar.github.io/courses/java/) | TR, EN |
| C++ | [`/cpp/`](https://ysoktar.github.io/courses/cpp/) | TR, EN |
| Veri Yapıları (BİL 212) | [`/data-structures/`](https://ysoktar.github.io/courses/data-structures/) | TR, EN |
| Sistem Programlama (BİL 214) | [`/systems-programming/`](https://ysoktar.github.io/courses/systems-programming/) | TR, EN |
| Algoritma Analizi (BİL 331) | [`/algorithms/`](https://ysoktar.github.io/courses/algorithms/) | TR, EN |
| Olasılık ve İstatistik (BİL 345) | [`/probability/`](https://ysoktar.github.io/courses/probability/) | TR, EN |
| Olasılık ve İstatistik II (END 214) | [`/statistics/`](https://ysoktar.github.io/courses/statistics/) | TR, EN |
| Yöneylem Araştırması I (END 294) | [`/operations-research/`](https://ysoktar.github.io/courses/operations-research/) | TR, EN |
| Yöneylem Araştırması II (END 395) | [`/operations-research-2/`](https://ysoktar.github.io/courses/operations-research-2/) | TR, EN |
| Veri Kazıma | [`/web-scraping/`](https://ysoktar.github.io/courses/web-scraping/) | TR, EN |
| Yapay Zekâ (YAP 441) | [`/artificial-intelligence/`](https://ysoktar.github.io/courses/artificial-intelligence/) | TR, EN |
| Atatürk İlkeleri ve İnkılap Tarihi II (AİT 202) | [`/revolution-history/`](https://ysoktar.github.io/courses/revolution-history/) | TR, EN |
| Finansa Giriş (İŞL 161) | [`/finance/`](https://ysoktar.github.io/courses/finance/) | TR, EN |
| Matematik I (MAT 101) | [`/calculus-1/`](https://ysoktar.github.io/courses/calculus-1/) | TR, EN |
| Matematik II (MAT 102) | [`/calculus-2/`](https://ysoktar.github.io/courses/calculus-2/) | TR, EN |
| Diferansiyel Denklemler (MAT 202) | [`/differential-equations/`](https://ysoktar.github.io/courses/differential-equations/) | TR, EN |
| Psikolojiye Giriş (PSİ 103) | [`/psychology/`](https://ysoktar.github.io/courses/psychology/) | TR, EN |
| İspanyolca (İSP 001–004) | [`/spanish/`](https://ysoktar.github.io/courses/spanish/) | TR |

Bütün derslerde ortak: tek arama (`/`), her sayfada ders menüsü, dersler arasında korunan dil ve tema, kalınan yer,
internetsiz kullanım. Site statiktir: sunucu yoktur, ilerleme yalnızca tarayıcıda saklanır. Resmî ders materyali değildir.

## Development

Needs Node 22.2+. The SQL boxes of the database course also need Go 1.24+ once, to build their engine.

```sh
npm ci
npm run dev      # http://localhost:8000, edits show on reload
npm run engine   # once: go-mysql-server → WebAssembly (SQL boxes and their tests; without it those tests are skipped)
npm test         # calculations, content, structure, build
npm run lint
npm run build    # writes dist/
npm run verify   # builds, then walks through every page in Chromium (needs Playwright: npm i --no-save playwright)
```

Pushes to `main` are tested and deployed by `.github/workflows/pages.yml`
(repository **Settings → Pages → Source: GitHub Actions**).

## Layout

```
site/                  what visitors get; paths are addresses
  index.html, en/      home page: courses, search, continue where you stopped
  shared/js, shared/css  the platform, used by every course
  <course>/            pages, js/nav.js (site map), js/layout.js (what only this course adds), css/style.css (its colours and pieces)
  404.html             forwards renamed pages
  sw.js                offline use, one worker for all courses
courses/<course>/      not published: README, tests, journeys.mjs (browser walk-throughs), notebooks, tools
scripts/               build, dev server, browser checks; lib/ holds the steps of the build
test/                  rules every course follows, the shared core, the published copy
```

The shared core, in `site/shared/js`:

| File | Does |
|---|---|
| `boot.js` | before the first paint: theme, site root |
| `courses.js` | **the list of courses**: names, colours, languages, addresses |
| `chrome.js`, `toc.js`, `pager.js` | header, side menu, contents, previous/next |
| `search.js` | search in one course or all |
| `quiz.js`, `callouts.js`, `terms.js` | self-test questions, boxes, glossary pop-ups |
| `studied.js` | the “I have studied this page” tick |
| `tex.js` | formulas in tools, typeset in the browser |
| `progress.js`, `store.js`, `theme.js`, `i18n.js` | last place, local storage, theme, language |
| `app.js` | installing and offline use |
| `lecture.js`, `home.js`, `glossary-page.js`, `css/lecture.css` | the frame of a lecture course: its page layout, home page and glossary page |
| `ui.js`, `stepper.js` | what its tools are built from: controls, stat tiles, line chart, step-by-step playback |
| `practice.js`, `glossary.js` | its question generator, mock exams and terms in running text |
| `../java/`, `css/java.css` | Java programs that run in the page: compiler, machine, editor, exercises ([more](courses/java/README.md#files)) |
| `code/`, `css/native.css` | editor, colours and the connection to real compilers (Compiler Explorer) for C++ and other languages |

Shared code never imports from a course (a test checks it). `scripts/lib/site.mjs` lists every address of the site; the dev
server and the build both use it. The build stamps heading ids, typesets the formulas (machine learning and every lecture course), builds the search
data, puts a content version into every script and style address, and writes the offline lists and the two ZIP copies
(parallel computing, machine learning). Nothing generated is committed.

### Adding a page

1. Add it to `site/<course>/js/nav.js`.
2. Copy an existing page, set `data-page` to its id, and do the same for the other language
   (`en/<id>.html`; machine learning and the lecture courses `<id>.en.html`; graph theory `i18n/tr/pages/<id>.html`).
3. `npm test && npm run verify`.

When renaming a page, add the old name to `MOVED` in `site/404.html`.

### Adding a course

Add an entry to `site/shared/js/courses.js`, its glossary to `scripts/lib/courses.mjs`, and a folder `site/<id>/` with `js/nav.js`,
`js/layout.js` and `css/style.css` that imports the shared stylesheets. A lecture course (topics with tools, practice, mock exams and
a glossary) starts from `combinatorics` or `chemistry`: `layout.js`, `home.js`, `widgets.js`, `glossary-data.js`, `drill-data.js` and
`mock-data.js` hold only what differs; everything else is shared.

## Origin

The first five courses were merged from five repositories, at these commits; their history stays there:
[graph-theory](https://github.com/ysoktar/graph-theory) `2df6c2e`,
[database-systems](https://github.com/ysoktar/database-systems) `5446e7e`,
[parallel-computing](https://github.com/ysoktar/parallel-computing) `8753b99`,
[machine-learning](https://github.com/ysoktar/machine-learning) `058b5a5`,
[spanish](https://github.com/ysoktar/spanish) `03ea126`.
Machine Learning was rewritten later, so its pages have new names; the other pages kept theirs and progress its storage keys. All of it lives on `ysoktar.github.io`, so what readers did on the old
sites carries over.
