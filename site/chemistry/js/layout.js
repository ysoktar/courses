// Every page of this course imports this module: it builds the shared frame around the article and adds the course's own
// pieces: "studied" marks, glossary terms and the tools (<div data-widget="name">, js/widgets.js).
import { h, $, $$ } from "../../shared/js/dom.js";
import { t } from "../../shared/js/i18n.js";
import { createSite, mountChrome } from "../../shared/js/chrome.js";
import { buildToc } from "../../shared/js/toc.js";
import { enhanceCallouts, labelTables } from "../../shared/js/callouts.js";
import { enhanceQuizzes, quizScore } from "../../shared/js/quiz.js";
import { studied } from "../../shared/js/studied.js";
import { startApp } from "../../shared/js/app.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

export const site = createSite({ id: "chemistry", nav: NAV });
export const marks = studied("chem-studied:");

/** On paper nothing can be opened, so every solution is opened for printing and closed again afterwards. */
function openForPrint() {
  let opened = [];
  addEventListener("beforeprint", () => { opened = $$("main details:not([open])"); for (const d of opened) d.open = true; });
  addEventListener("afterprint", () => { for (const d of opened) d.open = false; opened = []; });
}

const EXAM = { midterm: t("Ara sınav", "Midterm"), final: t("Final", "Final") };
const id = site.current, lesson = Boolean(site.info?.num);
const { content, h1 } = mountChrome(site, {
  badge: (it) => it.num,
  mark: marks.mark,
  kicker: ({ num, exam, part }) => (num ? [h("span", { class: "chip" }, t(`${num}. konu`, `Topic ${num}`)), h("span", { class: "chip" }, EXAM[exam])] : [h("span", {}, part)]),
  end: lesson ? [h("div", { class: "page-end" }, marks.box(id))] : [],
  footer: [t("KİM 101 Genel Kimya için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları burada yok: anlatımlar, çizimler ve örnekler yeniden yazıldı, sayısal sonuçlar testlerle denetlendi. Slaytlardan ayrılan yerler ayrıca belirtilir.",
    "An unofficial study site for KİM 101 General Chemistry. The course slides are not here: the explanations, drawings and examples were written anew and the numerical results are checked by tests. Where the site departs from the slides it says so.")],
});
if (lesson) ($(":scope > .lead", content) || h1).after(marks.box(id));
enhanceCallouts(content);
enhanceQuizzes(content);
quizScore(content);
labelTables(content);
for (const b of $$("[data-print]", content)) b.addEventListener("click", () => print());
if (id !== "glossary") annotateGlossary(content, site.href, id);
openForPrint();
if ($("[data-widget]", content)) await (await import("./widgets.js")).mountAll(content);
startApp(site.course.id);
if (id !== "index") buildToc(content, { site, chip: lesson && t(`${site.info.num}. konu`, `Topic ${site.info.num}`), min: (tree) => tree.length >= 3 });
// the tools above changed the height of the page: go to the asked section again
if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
