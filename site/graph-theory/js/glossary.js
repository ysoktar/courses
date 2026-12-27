// Underlines the glossary's terms and symbols on the pages and shows their definitions.
import { h } from "../../shared/js/dom.js";
import { textNodes, termSpan, replaceHits, installTermPopover } from "../../shared/js/terms.js";
import { GLOSSARY, SYMBOLS, termId } from "./glossary-data.js";
import { LANG, t } from "./i18n.js";

const texKey = (s) => s.replace(/\s+/g, "").replace(/\\(?:,|;|!|:)/g, "");
const SYMBOL_BY_TEX = new Map(SYMBOLS.flatMap((s) => s.tex.map((t) => [texKey(t), s])));

const byLength = () => [...GLOSSARY].sort((a, b) => (b.match || b.term).length - (a.match || a.term).length);
const SKIP = "h1, h2, h3, h4, a, button, code, pre, svg, canvas, .katex, .fig, .callout-label, .chip, .kicker, .quiz-options, .quiz-label, .quiz-feedback, .formula-name, dt, .term, .pager, .site-footer, .beyond-badge, .gloss, table.data, select, label, input, textarea";
const re = (src) => new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${src})(?![\\p{L}\\p{N}_-])`, "iu");

/**
 * Underline the first use of each glossary term inside `root`.
 * `used` carries the terms already marked, so callers can mark per page or per quiz.
 */
export function annotateTerms(root, page, used = new Set(), skip = "") {
  // in Turkish, only entries that have their Turkish fields (t.en is set when they were loaded)
  const terms = byLength().filter((t) => !used.has(t.term) && !(t.skip || []).includes(page) && (LANG !== "tr" || t.en));
  // one named group per term, so a match tells which term it is (look-behinds included)
  const any = re(terms.map((t, i) => `(?<g${i}>${t.match || t.term})`).join("|") || "(?!)");
  // match on each text node's full text, so look-behinds ("hubs bridge", "most connected") see the preceding words
  const all = new RegExp(any.source, "giu");
  for (const node of textNodes(root, { skip: skip ? `${SKIP}, ${skip}` : SKIP })) {
    const hits = [];
    for (const m of node.nodeValue.matchAll(all)) {
      const t = terms[Number(Object.keys(m.groups).find((g) => m.groups[g] !== undefined).slice(1))];
      if (used.has(t.term)) continue;
      used.add(t.term);
      hits.push([m.index, m[0].length, termSpan(m[0], { term: t.term, def: t.def })]);
    }
    replaceHits(node, hits);
  }
  for (const k of root.querySelectorAll(".katex:not(.katex-display .katex)")) {
    if (k.closest(skip ? `.quiz-options, .term, .fig, .formula, ${skip}` : ".quiz-options, .term, .fig, .formula")) continue;
    const src = k.querySelector('annotation[encoding="application/x-tex"]');
    const sym = src && SYMBOL_BY_TEX.get(texKey(src.textContent));
    if (!sym || used.has("sym:" + sym.term) || (sym.skip || []).includes(page)) continue;
    used.add("sym:" + sym.term);
    const span = termSpan("", { term: sym.term, def: sym.def });
    span.classList.add("sym");
    k.replaceWith(span);
    span.append(k);
  }
  return used;
}

export const installGlossary = () => installTermPopover((el) => [h("strong", {}, el.dataset.term), " ", el.dataset.def, " ",
  h("a", { href: `formulas.html#${termId(el.dataset.term)}` }, t("Glossary →"))], { width: 320 });
