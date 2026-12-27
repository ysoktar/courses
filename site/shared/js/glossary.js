// Glossary terms in page text: the first time a term appears in a section it gets a dashed underline; hovering, focusing
// or tapping it shows the definition with a link to the glossary. Tools, headings, links and quizzes' buttons are skipped.
import { h } from "./dom.js";
import { EN, t } from "./i18n.js";
import { textNodes, termSpan, replaceHits, installTermPopover } from "./terms.js";

const SKIP = "a, h1, h2, h3, h4, button, input, select, label, svg, pre, table, summary, script, style, strong, .katex, .tool, [data-widget], .term, .kicker, .callout-label, .callout.goals, .quiz, .pager, .page-end, .site-footer";

/**
 * The glossary of a course as { matchTerms, annotateGlossary }.
 * terms: [{ id, page, tr, en, d, e, m: [beginnings in Turkish], me: [in English], on?: [the only pages where the word means this] }]
 */
export function glossaryOf(TERMS) {
  const BY_ID = new Map(TERMS.map((x) => [x.id, x]));

  // A pattern is the beginning of the term; a Turkish word may carry endings after it ("mol kütlesi" → "mol kütlesinin").
  // İ is not a capital i to a regular expression, so a term with i matches it at the start of a sentence only if told to.
  const source = TERMS.flatMap((x) => (EN ? x.me : x.m.map((p) => p.replace(/^i/, "[iİ]"))).map((p) => [p, x.id])).sort((a, b) => b[0].length - a[0].length);
  const RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${source.map(([p]) => `(${p})`).join("|")})${EN ? "(?:e?s)?" : "\\p{L}*"}(?!\\p{L})`, "giu");

  /** The ids of the terms found in a piece of text, in order. */
  const matchTerms = (text) => [...text.matchAll(RE)].map((m) => source[m.findIndex((v, i) => i > 0 && v !== undefined) - 1][1]);

  function annotateGlossary(content, href, page) {
    const starts = new Set(), texts = textNodes(content, { skip: SKIP, onHeading: (_, i) => starts.add(i) }), seen = new Set();
    texts.forEach((node, i) => {
      if (starts.has(i)) seen.clear();
      const hits = [];
      for (const m of node.nodeValue.matchAll(RE)) {
        const id = source[m.findIndex((v, k) => k > 0 && v !== undefined) - 1][1];
        if (seen.has(id) || (BY_ID.get(id).on && !BY_ID.get(id).on.includes(page))) continue;
        seen.add(id);
        hits.push([m.index, m[0].length, termSpan(m[0], { term: id })]);
      }
      replaceHits(node, hits);
    });
    installTermPopover((el) => {
      const x = BY_ID.get(el.dataset.term);
      return [h("div", { class: "term-pop-head" }, h("strong", {}, EN ? x.en : x.tr), h("span", { class: "term-pop-meta" }, EN ? x.tr : x.en)), h("p", {}, EN ? x.e : x.d),
        x.page && x.page !== page ? h("a", { href: href(x.page) }, t("Konuyu aç →", "Open the topic →")) : h("a", { href: `${href("glossary")}#${x.id}` }, t("Sözlükte aç →", "Open in the glossary →"))];
    });
  }
  return { matchTerms, annotateGlossary };
}
