// Hover definitions. The first use of each glossary term on a page gets a dotted underline; hovering, focusing or
// tapping it shows a one-paragraph definition with a link to the glossary page. Data: glossary-data.js (generated from
// the same list as sozluk.html).
import { h } from "../../shared/js/dom.js";
import { EN, t } from "../../shared/js/i18n.js";
import { textNodes, termSpan, replaceHits, installTermPopover } from "../../shared/js/terms.js";
import { TERMS as TERMS_TR } from "./glossary-data.js";

// English pages match the English names and show the English definitions
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TERMS = EN
  ? TERMS_TR.filter((t) => t.termEn).map((t) => ({ ...t, term: t.termEn, def: t.defEn, en: "", lower: false, auto: t.auto,
      match: [...new Set([t.termEn.replace(/\s*\(.*\)$/, ""), t.en].filter((x) => x && !x.includes("/") && x.length > 2))].map(esc).join("|") || "(?!)" }))
  : TERMS_TR;

const BY_ID = new Map(TERMS.map((x) => [x.id, x]));

const SKIP = "h1, h2, h3, h4, .h-en, .en-tag, .no-gl, a, code, pre, button, summary, textarea, input, select, svg, .widget, .fig, .formula, .m, .term, .words, .quiz-options, .page-toc, .section-toc, .toc-rail, .toc-bar, .kicker, .studied, .tree, .katex, .glossary, .letter-nav, .table-wrap th";
// a term may take Turkish suffixes (entropisi, marjı, kNN'de…) but must start at a word boundary
const L = "\\p{L}\\p{N}";

/**
 * Underline glossary terms. A term is underlined at its first use in every section (h2) of the page, and again at its
 * first use inside each self-contained box (solution, problem, tip, quiz…), so a reader who jumps into the middle of a
 * page still gets help. Terms taught in an earlier week are assumed known: on a later
 * page they are underlined only once.
 */
export function annotateTerms(root, pageWeek, pageId, href) {
  const terms = TERMS.filter((t) => t.auto !== false && !(t.skip || []).includes(pageId)).sort((a, b) => b.match.length - a.match.length);
  // hand-marked uses: <span data-gl="t-…">word</span> where the automatic matcher could not know the meaning
  for (const el of root.querySelectorAll("[data-gl]")) {
    if (!BY_ID.has(el.dataset.gl)) continue;
    el.className = "term"; el.tabIndex = 0; el.dataset.term = el.dataset.gl;
  }
  const src = terms.map((t, i) => `(?<g${i}>(?:${t.match})[${L}'’]*)`).join("|");
  const re = new RegExp(`(?<![${L}])(?:${src})`, "giu");
  const known = (t) => pageWeek > 0 && t.week > 0 && t.week < pageWeek;
  const perPage = new Set();
  let perSection = new Set();
  const starts = new Set();
  const nodes = textNodes(root, { skip: SKIP, onHeading: (_, index) => starts.add(index) });
  // boxes that are often read on their own (a solution opened from the TOC, a quiz, a tip) get their own "first use"
  const BOX = "details, .problem, .callout, .intuition, .tryit, .recipe, .quiz, figure, .mistakes";
  const boxSeen = new Map();
  const scopeSet = (n) => {
    const box = n.parentElement.closest(BOX);
    if (!box || !root.contains(box)) return perSection;
    if (!boxSeen.has(box)) boxSeen.set(box, new Set());
    return boxSeen.get(box);
  };
  nodes.forEach((node, i) => {
    if (starts.has(i)) perSection = new Set();
    const hits = [];
    for (const m of node.nodeValue.matchAll(re)) {
      const key = Object.keys(m.groups).find((g) => m.groups[g] !== undefined);
      const x = terms[Number(key.slice(1))];
      if (x.lower && m[0][0] !== m[0][0].toLocaleLowerCase("tr")) continue;
      const seen = known(x) ? perPage : scopeSet(node);
      if (seen.has(x.id)) continue;
      seen.add(x.id);
      hits.push([m.index, m[0].length, termSpan(m[0], { term: x.id }), ...(showEnglish(x, m[0]) ? [h("span", { class: "en-tag", lang: "en" }, x.en)] : [])]);
    }
    replaceHits(node, hits);
  });
  installTermPopover((el) => {
    const x = BY_ID.get(el.dataset.term), other = !EN && x.en && x.en.toLowerCase() !== x.term.toLowerCase();
    return [h("strong", {}, `${x.term}${other ? ` (İng. ${x.en})` : ""}: `), x.def, " ", h("a", { href: `${href("sozluk")}#${x.id}` }, t("Sözlükte aç →", "Open in the glossary →"))];
  });
}

/** The English name is shown next to a Turkish term; it is left out where the word on the page already is the English
 * one (accuracy, epoch, parametre ≈ parameter) or an abbreviation (SVM, kNN, AUC). */
function showEnglish(t, word) {
  if (!t.en) return false;
  const w = word.toLocaleLowerCase("tr"), en = t.en.toLowerCase();
  if ((word.match(/[A-Z]/g) || []).length >= 2 || /\d/.test(word)) return false;
  if (/^[a-z'’-]+$/.test(w) && en.includes(w.slice(0, 4))) return false;
  return true;
}
