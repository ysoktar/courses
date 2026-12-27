// Glossary terms in page text: the first occurrence of each term in every section (between two <h2>s) gets a dashed
// underline; hovering, focusing or tapping it shows the definition with a link to the glossary page.
// Code, headings, links, buttons and interactive figures are never annotated.
import { TERMS, CATS } from "../glossary-data.js";
import { h } from "../../../shared/js/dom.js";
import { EN, t } from "../../../shared/js/i18n.js";
import { textNodes, termSpan, replaceHits, installTermPopover } from "../../../shared/js/terms.js";

const SKIP = "pre, code, a, h1, h2, h3, h4, button, textarea, input, select, label, svg, script, style, .wgt, .learning-widget, "
  + ".run-bar, .run-out, .run-edit, .term, .term-pop, .kicker, .page-toc, .section-toc, .formula-box, .pager, .site-footer, "
  + ".quiz-label, .countdown-big, .a4, .memmap, .cheat-sheet, .copy-sheet-pair, .copy-sheet-page, .mock-exam, .mx";
const BY_ID = new Map(TERMS.map((t) => [t.id, t]));

// one regex for all patterns, longest first so "bank conflict" wins over "bank"; group k ↔ GROUP_TERM[k]
// inner groups become non-capturing so that capture group k is exactly pattern k
const nonCapturing = (src) => src.replace(/\\.|\((?!\?)/g, (m) => (m === "(" ? "(?:" : m));
const PATTERNS = TERMS.flatMap((t) => t.m.map((src) => ({ src: nonCapturing(src), id: t.id }))).sort((a, b) => b.src.length - a.src.length);
const GROUP_TERM = PATTERNS.map((p) => p.id);
const RE = new RegExp(
  "(?<![\\p{L}\\p{N}_])(?:" + PATTERNS.map((p) => `(${p.src})`).join("|") + ")(?:['’]\\p{L}+|e?s)?(?![\\p{L}\\p{N}_])", "giu");

/** The term ids found in a piece of text, in order (used by the tests). */
export function matchTerms(text) {
  RE.lastIndex = 0;
  const out = [];
  for (let m; (m = RE.exec(text));) out.push(GROUP_TERM[m.findIndex((v, i) => i > 0 && v !== undefined) - 1]);
  return out;
}

/** Annotate the page content. A new <h2> starts a new section: terms are underlined again once per section. */
export function annotateGlossary(content) {
  const starts = new Set();
  const texts = textNodes(content, { skip: SKIP, onHeading: (_, index) => starts.add(index) });
  const seen = new Set();
  texts.forEach((node, i) => {
    if (starts.has(i)) seen.clear();
    const hits = [];
    for (const m of node.nodeValue.matchAll(RE)) {
      const id = GROUP_TERM[m.findIndex((v, k) => k > 0 && v !== undefined) - 1];
      if (!id || seen.has(id)) continue;
      seen.add(id);
      hits.push([m.index, m[0].length, termSpan(m[0], { term: id })]);
    }
    replaceHits(node, hits);
  });
  installTermPopover((el) => {
    const term = BY_ID.get(el.dataset.term);
    return [h("div", { class: "term-pop-head" }, h("strong", {}, EN ? term.en : term.tr), h("span", { class: "term-pop-meta" }, `${EN ? CATS[term.cat].en : CATS[term.cat].tr} · ${term.lec}`)),
      h("p", {}, EN ? term.e : term.d), h("a", { href: `glossary.html#${term.id}` }, t("Sözlükte aç →", "Open in the glossary →"))];
  }, { width: 360 });
}
