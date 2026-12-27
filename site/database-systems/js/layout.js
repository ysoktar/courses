// Every page of this course imports this module first: it builds the shared frame around the article and turns the
// article's plain markup into the course's own pieces (SQL boxes, quizzes with tables, glossary terms).
import { h, $, $$, afterPageScripts } from "../../shared/js/dom.js";
import { t as tl, EN } from "../../shared/js/i18n.js";
import { raw } from "../../shared/js/store.js";
import { createSite, externalLink, mountChrome } from "../../shared/js/chrome.js";
import { buildToc, headingTree } from "../../shared/js/toc.js";
import { enhanceCallouts, labelTables } from "../../shared/js/callouts.js";
import { enhanceQuizzes as sharedQuizzes } from "../../shared/js/quiz.js";
import { startApp } from "../../shared/js/app.js";
import { enhanceSQL, tableContext } from "./lib/sqlbox.js";
import { enhanceTerms, linkTerms } from "./lib/terms.js";
import { watchMath } from "./lib/mathify.js";
import { NAV } from "./nav.js";

export { enhanceCallouts, labelTables };
export const NOTEBOOK_URL = "https://colab.research.google.com/drive/1ArUuenMYSnN0ZNk_1Gsmn-CvnUnUeS30?usp=sharing";

export const site = createSite({ id: "database-systems", nav: NAV });
export const { pageInfo } = site;

/**
 * Quizzes of this course also know SQL: data-tables="EMPLOYEE DEPARTMENT" (or a query in the question) shows chips for
 * the COMPANY tables involved, and <pre class="sql run"> is a check to run once the question is answered.
 */
export function enhanceQuizzes(root = document) {
  sharedQuizzes(root, {
    context(quiz) {
      const sql = $$(":scope > pre.sql", quiz).map((x) => x.textContent).join("\n") + " " + (quiz.dataset.tables || "");
      return tableContext(() => sql, { label: tl("Bu soru COMPANY'nin başlangıç verisiyle ilgili; tablolar", "This question uses COMPANY's starting data; tables") });
    },
    after(quiz) {
      const check = $$(":scope > pre.sql.run", quiz);
      if (!check.length) return null;
      const node = h("div", { class: "quiz-after", hidden: true }, check);
      return { node, show() { node.hidden = false; enhanceSQL(node); } };
    },
  });
  for (const quiz of $$(".quiz[data-ready]", root)) enhanceSQL(quiz);
}

/**
 * The goals and the scope note at the top of a page are useful but stand between the reader and the topic: fold them
 * into one closed line ("Goals (4) · Scope: slides 1–41") right under the lead. The reader's choice is remembered.
 */
function foldIntro(content) {
  const firstH2 = $("h2", content);
  const before = (el) => !firstH2 || (el.compareDocumentPosition(firstH2) & Node.DOCUMENT_POSITION_FOLLOWING);
  const goals = $$(".callout.goals", content).filter(before);
  const scope = $$(".callout.note", content).filter(before).filter((c) => /^\s*(Kapsam|Scope)\b/.test(c.textContent));
  const parts = [...goals, ...scope];
  if (!parts.length) return;
  const n = goals.reduce((s, g) => s + $$("li", g).length, 0);
  const slides = scope.map((c) => (c.textContent.match(/(\d+\s*[–-]\s*\d+)/) || [])[1]).find(Boolean);
  const d = h("details", { class: "page-intro", open: raw.get("intro-open") === "1" },
    h("summary", {}, h("span", { class: "pi-title" }, tl("Bu sayfa hakkında", "About this page")),
      h("span", { class: "pi-meta" }, [n ? tl(`${n} hedef`, `${n} goals`) : "", scope.length ? (slides ? tl(`kapsam: slaytlar ${slides}`, `scope: slides ${slides}`) : tl("kapsam", "scope")) : ""].filter(Boolean).join(" · "))));
  parts[0].before(d);
  d.append(...parts);
  d.addEventListener("toggle", () => raw.set("intro-open", d.open ? "1" : "0"));
}

function kicker(info) {
  const chip = (title, text) => h("span", { class: "chip", title }, text);
  return [h("span", {}, info.part),
    info.ch && chip(tl("Elmasri & Navathe, 7. baskı", "Elmasri & Navathe, 7th edition"), `${tl("Kitap", "Book")} ${info.ch}`),
    info.slides && chip(tl("Ders slaytlarında bu sayfanın kapsadığı aralık (müfredattaki gibi)", "The range of the course slides this page covers (as in the syllabus)"), `${tl("Slaytlar", "Slides")} ${info.slides}`)].filter(Boolean);
}

const { content } = mountChrome(site, {
  actions: () => [externalLink("notebook", NOTEBOOK_URL, tl("Ders notebook'unu Google Colab'da aç", "Open the class notebook in Google Colab"), "Notebook")],
  badge: (it) => it.ch,
  kicker,
  footer: EN ? [`An unofficial study site for BIL372/BIL071 Database Systems (TOBB ETÜ), following chapters 1–9, 11, 14, 16, 17 and 20 of
    R. Elmasri &amp; S. B. Navathe, <em>Fundamentals of Database Systems</em> (7th edition).
    Sample database: the book's COMPANY database (schema Figure 5.5/6.1, data Figure 5.6).`,
  "Every SQL box is connected to a MySQL-compatible database running in your browser (go-mysql-server, WebAssembly); no data leaves your computer."]
    : [`BIL372/BIL071 Veritabanı Sistemleri (TOBB ETÜ) için hazırlanmış, R. Elmasri &amp; S. B. Navathe'nin
    <em>Fundamentals of Database Systems</em> (7. baskı) kitabının 1–9, 11, 14, 16, 17 ve 20. bölümlerine eşlik eden gayriresmî bir çalışma sitesi.
    Örnek veritabanı: kitabın COMPANY veritabanı (şema Figure 5.5/6.1, veri Figure 5.6).`,
    "Her SQL kutusu tarayıcınızda çalışan, MySQL ile uyumlu bir veritabanına (go-mysql-server, WebAssembly) bağlıdır; hiçbir veri bilgisayarınızdan çıkmaz."],
});
foldIntro(content);
linkTerms(content, enhanceTerms(content));
enhanceCallouts(content);
enhanceQuizzes(content);
enhanceSQL(content);
watchMath(content);
// <div class="company-data" data-tables="EMPLOYEE WORKS_ON"></div>: chips that open those COMPANY tables
for (const el of $$(".company-data[data-tables]", content)) el.replaceWith(Object.assign(tableContext(() => el.dataset.tables, { label: el.dataset.label || tl("COMPANY'nin başlangıç verisi; tablolar", "COMPANY's starting data; tables"), alwaysShow: true }), { className: "sqlbox-ctx standalone" }));
labelTables(content);
startApp(site.course.id);

afterPageScripts(() => buildToc(content, {
  site, sectionLists: true, chip: site.info?.ch,
  collect: () => headingTree(content, {
    selector: ":scope > h2, :scope > h3, :scope > section > h2, :scope > section > h3, :scope > div > section.exercise > h3",
    exclude: ".quiz, template, .sqlbox, .er, .stepper, .callout",
  }),
}));
