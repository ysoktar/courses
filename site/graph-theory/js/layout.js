// Every page of this course imports this module first: it loads the Turkish edition when asked, builds the shared frame
// around the article and adds the course's own pieces (prerequisites, corrections, slide coverage, maths, glossary).
import { h, $, $$, afterPageScripts } from "../../shared/js/dom.js";
import { tx } from "../../shared/js/i18n.js";
import { createSite, externalLink, mountChrome } from "../../shared/js/chrome.js";
import { REPO } from "../../shared/js/paths.js";
import { buildToc } from "../../shared/js/toc.js";
import { enhanceCallouts } from "../../shared/js/callouts.js";
import { CALLOUT_ICONS } from "../../shared/js/icons.js";
import { enhanceQuizzes as sharedQuizzes } from "../../shared/js/quiz.js";
import { startApp } from "../../shared/js/app.js";
import { renderMath } from "./lib/ui.js";
import { ERRATA, BOOK as BOOK_ERRATA, SOFTWARE } from "./errata.js";
import { GLOSSARY, SYMBOLS } from "./glossary-data.js";
import { annotateTerms, installGlossary } from "./glossary.js";
import { loadTurkish, translateLive, t } from "./i18n.js";
import { trackPage, pageDone, doneMark, resumeCard } from "./progress.js";
import { SCOPES, scopeOf, slidesButton, foldPage, markBeyond, unfoldAround } from "./scope.js";
import { NAV } from "./nav.js";

export const NOTEBOOK_URL = "https://colab.research.google.com/github/ysoktar/courses/blob/main/courses/graph-theory/notebook/Ch2_4_Applied_Tutorial.ipynb";
export const NOTEBOOK_ERRATA = `${REPO}/blob/main/courses/graph-theory/notebook/ERRATA.md`;
export const BOOK = "https://networksciencebook.com/";

export const site = createSite({ id: "graph-theory", nav: NAV });
export const { pageInfo } = site;

/** "Builds on": the pages a reader should know first, shown under the title. */
function prerequisites({ needs }) {
  return needs?.length ? h("p", { class: "prereq" }, h("span", { class: "prereq-label" }, t("Builds on:")), " ",
    needs.map((id, i) => [i ? " · " : null, h("a", { href: site.href(id) }, pageInfo(id).title)])) : null;
}

/** "Up next": the question the next page answers, so the pages read as one argument. */
function nextUp() {
  if (!site.next || !site.info?.next) return null;
  return h("aside", { class: "next-up", "aria-label": t("Up next") }, h("div", { class: "next-up-label" }, t("Up next")),
    h("p", {}, h("a", { href: site.href(site.next.id) }, site.next.title), ": ", h("span", {}, tx(site.info, "next"))));
}

/** Correction boxes are filled from the errata list, so the site and the notebook's ERRATA.md always agree. */
function fillCorrections(root) {
  // correction boxes are filled from the errata list, so the site and notebook/ERRATA.md always agree
  for (const c of $$(".callout.fix[data-errata], .callout.fix[data-book], .callout.fix[data-software]", root)) {
    // notebook entries are located by cell; book and software entries by their own location text
    const kind = c.dataset.book ? "book" : c.dataset.software ? "software" : "notebook";
    const list = kind === "book" ? BOOK_ERRATA : kind === "software" ? SOFTWARE : ERRATA;
    const e = list.find((x) => x.id === (c.dataset.book || c.dataset.software || c.dataset.errata));
    if (!e) continue;
    const lab = h("div", { class: "callout-label" });
    lab.innerHTML = CALLOUT_ICONS.fix + `<span>${t(kind === "book" ? "Correction to the book" : kind === "software" ? "Bug in the powerlaw package" : "Correction to the notebook")}</span>`;
    lab.append(h("span", { class: "fix-loc" }, kind === "notebook" ? `· ${e.id} · ${t("cell")} ${e.cell}${e.run ? `, In [${e.run}]` : ""} · ${e.section}` : `· ${e.id} · ${e.location}`));
    const extra = c.innerHTML.trim();
    c.replaceChildren(lab,
      h("div", { class: "fix-quote" }, "“" + e.quote.replace(/\n/g, " ") + "”"),
      h("p", {}, e.issue),
      h("p", {}, h("strong", {}, t("Corrected:")), " ", e.correction, " ", h("a", { href: `notebook-check.html#${e.id}` }, t("Details"))));
    if (extra) c.append(h("div", { html: extra }));
  }
}

export function enhanceQuizzes(root = document) {
  sharedQuizzes(root, { label: () => t("Check yourself"), onFeedback: renderMath, printKey: true });
}

/** Glossary underlines: each quiz on its own (quizzes also appear alone in the exam practice sets), then the page. */
export function annotateGlossary(root, page, { quizzesOnly = false } = {}) {
  for (const q of $$(".quiz", root)) annotateTerms(q, page);
  if (!quizzesOnly) annotateTerms(root, page, new Set(), ".quiz");
}

/** Line above the title: part, book section, notebook section and slide coverage. */
function kicker(info) {
  const chip = (href, title, text) => h("a", { class: "chip", href, target: "_blank", rel: "noopener", title }, text);
  const scope = scopeOf(info);
  return [h("span", {}, info.part),
    info.book && chip(BOOK, t("Section of Network Science"), `${t("Book §")} ${info.book}`),
    info.nb && chip(NOTEBOOK_URL, t("Section of the class notebook (opens Colab)"), `${t("Notebook")} ${info.nb}`),
    SCOPES[scope] && h("span", { class: `chip scope ${scope}`, title: SCOPES[scope].tip }, h("span", { class: "dot" }), SCOPES[scope].label)].filter(Boolean);
}
function scopeMark(item) {
  const scope = scopeOf(item), text = { beyond: "extra", noslides: "no slides" }[scope];
  return [text && h("span", { class: `nav-scope ${scope}`, title: SCOPES[scope].tip }, text), pageDone(item.id) ? doneMark() : null];
}

// ---- table of contents: sections with their sub-sections, figures and worked examples
const own = (sel) => sel.split(", ").map((s) => `:scope > ${s}, :scope > section > ${s}`).join(", ");
function tocLabel(x) {
  if (x.matches(".quiz")) return t("Check yourself");
  if (x.matches("h2, h3")) return x.textContent.replace(/\s+/g, " ").trim();
  if (x.matches(".fig")) return $(".fig-title", x)?.textContent.trim() || "";
  return ($("strong", x)?.textContent.trim() || "").replace(/[.:]\s*$/, "");
}
function tocTree(content) {
  let all = $$(own("h2, h3, .fig, .callout.example"), content).filter(tocLabel);
  // subheadings repeated in every section (the guides' "Must know", "Common mistakes") would only add noise
  const count = new Map();
  for (const x of all) if (x.tagName === "H3") count.set(tocLabel(x), (count.get(tocLabel(x)) || 0) + 1);
  all = all.filter((x) => x.tagName !== "H3" || count.get(tocLabel(x)) === 1);
  // long guides list only their headings; short pages also list figures and worked examples
  if (all.length > 40) all = all.filter((x) => x.matches("h2, h3"));
  // the quizzes get an entry of their own, unless a heading stands right before them
  const quiz = $(own(".quiz"), content);
  let before = quiz?.previousElementSibling;
  while (before && !before.matches("h2, h3") && before.matches("p, .callout.note, .small, .muted")) before = before.previousElementSibling;
  const tree = [];
  for (const x of all) {
    if (x.tagName === "H2" || !tree.length) tree.push({ hd: x, subs: [] });
    else tree.at(-1).subs.push(x);
  }
  if (quiz && !before?.matches("h2, h3")) {
    const at = tree.findIndex(({ hd }) => quiz.compareDocumentPosition(hd) & Node.DOCUMENT_POSITION_FOLLOWING);
    tree.splice(at < 0 ? tree.length : at, 0, { hd: quiz, subs: [] });
  }
  return tree;
}

/** Shrink display equations that are wider than their column (down to 72%), so narrow screens see them whole. */
function fitEquations(root = document) {
  for (const el of $$(".eq", root)) {
    el.style.fontSize = "";
    const sw = el.scrollWidth, cw = el.clientWidth;
    if (cw && sw > cw + 1) el.style.fontSize = `${Math.max(0.72, (cw - 2) / sw) * 100}%`;
  }
}

/** A link made only of a formula has no text a screen reader can name: name it by the characters the formula shows. */
function nameFormulaLinks(root) {
  for (const a of $$("a:not([aria-label])", root)) {
    if (!a.querySelector(".katex")) continue;
    const copy = a.cloneNode(true);
    for (const k of $$(".katex", copy)) k.remove();
    if (copy.textContent.trim()) continue;
    const shown = $$(".katex-mathml semantics > :first-child", a).map((x) => x.textContent).join(" ").trim();
    if (shown) a.setAttribute("aria-label", shown);
  }
}

/** ← and → turn the page, unless a control (a slider, a text field) wants the arrow keys. */
function arrowKeys() {
  document.addEventListener("keydown", (e) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable], [role=slider], dialog")) return;
    const to = e.key === "ArrowLeft" ? site.prev : site.next;
    if (to) location.href = site.href(to.id);
  });
}

/** Scroll to the element the address asks for, opening the folded blocks around it. */
function goToHash() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  unfoldAround(target);
  target.scrollIntoView();
}

// the Turkish article and string tables load before the page's own script runs (it imports this module)
await loadTurkish(site.current, { errata: [ERRATA, BOOK_ERRATA, SOFTWARE], glossary: GLOSSARY, symbols: SYMBOLS });

const { content, h1 } = mountChrome(site, {
  actions: () => [slidesButton(), externalLink("notebook", NOTEBOOK_URL, t("Open the class notebook in Google Colab"), "Notebook")],
  badge: (it) => it.book?.split(",")[0],
  mark: scopeMark,
  kicker,
  end: [nextUp()],
  footer: [tx({ text: `Albert-László Barabási'nin <a href="${BOOK}">Network Science</a> kitabına ve BIL489/589 Çizge Kuramı dersinin not defterine etkileşimli bir eşlikçi.
    Ağ verisi: kitabın referans ağları (Tablo 4.1), yönsüz ve basit ağlar olarak ele alındı.`,
  text_en: `An interactive companion to <a href="${BOOK}">Network Science</a> by Albert-László Barabási and the BIL489/589 Graph Theory course notebook.
    Network data: the book's reference networks (Table 4.1), treated as undirected and simple.` }, "text"),
  tx({ text: "Bu sitedeki her şey tarayıcınızda çalışır; hiçbir veri bilgisayarınızdan çıkmaz.", text_en: "Everything on this site runs in your browser. No data leaves your machine." }, "text")],
});
const before = site.info && prerequisites(site.info);
if (before) h1?.after(before);
arrowKeys();
fillCorrections(content);
enhanceCallouts(content);
foldPage(content, site.info);
markBeyond(content);
enhanceQuizzes(content);
renderMath(content);
nameFormulaLinks(content);
fitEquations(content);
document.fonts?.ready.then(() => fitEquations(content)); // widths change once the KaTeX fonts arrive
addEventListener("load", () => fitEquations(content));
let fitTimer = 0;
addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => fitEquations(content), 150); });
annotateGlossary(content, site.current);
installGlossary();
trackPage(site.current, content);
if (site.current === "index") { const card = resumeCard(site); if (card) $(".hero .btn-row", content)?.after(card); }
translateLive(document.body);
addEventListener("hashchange", goToHash);
startApp(site.course.id);

afterPageScripts(() => {
  const toc = buildToc(content, {
    site, intro: "fold", sectionLists: false, collect: () => tocTree(content), textOf: tocLabel, chip: site.info?.book && `${t("Book §")} ${site.info.book.split(",")[0]}`,
    classOf: (x) => (x.matches(".fig") ? "toc-fig" : x.matches(".callout") ? "toc-ex" : ""),
    min: (tree) => tree.reduce((n, s) => n + 1 + s.subs.length, 0) + $$(own("[data-fig]"), content).length >= 3,
  });
  // some figures are built after their data arrives
  if (toc) addEventListener("load", () => setTimeout(toc.refresh, 1500));
  goToHash();
});
