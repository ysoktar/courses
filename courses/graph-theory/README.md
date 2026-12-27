# From Graphs to Hubs

An interactive companion to A.-L. Barabási's [*Network Science*](https://networksciencebook.com/), built around the class notebook
`notebook/Ch2_4_Applied_Tutorial.ipynb` ("From Graphs to Hubs") and the BIL489/589 Graph Theory syllabus.

- **Parts I–III** follow the notebook section by section (Chapters 2–4: graph theory, random networks, scale-free networks).
- **Parts IV–X** cover the rest of the course: the Barabási–Albert model, evolving networks, degree correlations,
  robustness, graph machine learning, node embeddings and graph neural networks. Two extra pages (communities,
  spreading) go beyond the syllabus.
- **Review**: a synthesis and self-test page, one study guide for the first half (Ch 1–5) and one for the second half
  (Ch 6–8 and graph learning), each with worked problems and a practice set drawn from the page quizzes.
- **Tools**: a network lab (generate, load or paste a network and measure it), a formula sheet, and a page that re-checks
  every claim of the notebook.

Everything runs in the browser. The site is static; simulations, fits and graph algorithms are JavaScript, heavy ones in
Web Workers. The book's reference networks ship as compact summaries plus, for six of them, their full edge lists.

## Corrections

The notebook, the book and the `powerlaw` package were checked rather than trusted:

- `notebook/ERRATA.md` lists every problem found in the notebook (with cell numbers), the book and `powerlaw` 2.0.0.
  It is generated from `site/graph-theory/js/errata.js` (`npm run errata`), which also fills the correction boxes on the site.
- `research/powerlaw-discrete-generator/` documents three bugs in `powerlaw`'s discrete random-number generation,
  with reproductions, a proposed fix and validation scripts.

## Development

Commands, deployment and the shared code: the [README](../../README.md) at the root. The pages are in `site/graph-theory/`:
`js/pages/` holds the figures of each page, `js/lib/` graph algorithms, statistics and plotting, `data/` network summaries
and edge lists, `i18n/tr/` the Turkish edition. The tests here compare with NetworkX, SciPy and powerlaw.

Data preprocessing (`tools/preprocess.py`, Python with NetworkX and powerlaw) and the bootstrap goodness-of-fit
table (`tools/gof.mjs`) only need to be re-run if the data change.

## Keeping it in step with the course

The site marks what the course slides cover, so it needs a check whenever the slides change:

- **Page scope**: each page in `NAV` (`site/graph-theory/js/nav.js`) has a `scope`: `slides`, `noslides` (a book section the
  slides skip) or `beyond` (not on the syllabus). It drives the chip above the title and the tag in the side menu.
- **Inside a page**: wrap material the slides skip in an element with `data-beyond="reason"`. It gets a purple badge,
  and the reader's **Slides only** switch (header) folds it. Keep the Turkish page (`site/graph-theory/i18n/tr/pages/`) in step:
  the tests require the same number of `data-beyond` markers, quiz answers and ids in both languages.
- **Study guides**: `exam-midterm.html` and `exam-final.html` describe the exam scope. Update the scope
  note at the top of each, and the `data-pages` list that feeds the practice set, if the split of chapters changes.

## Data

The eight reference networks of the book's Table 4.1, from networksciencebook.com, treated as undirected and simple.
Classic networks: Zachary's karate club, the Southern Women, the Florentine families and Les Misérables.
