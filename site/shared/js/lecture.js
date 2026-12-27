// The page of a lecture course: the shared frame around the article, "studied" marks, glossary terms, quizzes and the
// course's own tools (<div data-widget="name">). A course's js/layout.js calls this once, with what only it knows.
import { h, $, $$ } from "./dom.js";
import { t } from "./i18n.js";
import { createSite, mountChrome } from "./chrome.js";
import { buildToc } from "./toc.js";
import { enhanceCallouts, labelTables } from "./callouts.js";
import { enhanceQuizzes, quizScore } from "./quiz.js";
import { studied } from "./studied.js";
import { startApp } from "./app.js";

/** On paper nothing can be opened, so every solution is opened for printing and closed again afterwards. */
function openForPrint() {
  let opened = [];
  addEventListener("beforeprint", () => { opened = $$("main details:not([open])"); for (const d of opened) d.open = true; });
  addEventListener("afterprint", () => { for (const d of opened) d.open = false; opened = []; });
}
const EXAM = { midterm: t("Ara sınav", "Midterm"), final: t("Final", "Final") };

/**
 * @param {object} o
 *   id, nav    the course and its site map
 *   marks      the storage prefix of the "studied" ticks
 *   footer     the last line of every page
 *   annotate   (content, href, page) marks the glossary terms
 *   widgets    () => import of the module whose mountAll(root) starts the tools
 */
export async function lecture({ id: course, nav, marks: prefix, footer, annotate, widgets }) {
  const site = createSite({ id: course, nav }), marks = studied(prefix), id = site.current, lesson = Boolean(site.info?.num);
  const { content, h1 } = mountChrome(site, {
    badge: (it) => it.num,
    mark: marks.mark,
    kicker: ({ num, exam, part }) => (num ? [h("span", { class: "chip" }, t(`${num}. konu`, `Topic ${num}`)), EXAM[exam] && h("span", { class: "chip" }, EXAM[exam])] : [h("span", {}, part)]),
    end: lesson ? [h("div", { class: "page-end" }, marks.box(id))] : [],
    footer: [footer],
  });
  if (lesson) ($(":scope > .lead", content) || h1).after(marks.box(id));
  enhanceCallouts(content);
  enhanceQuizzes(content);
  quizScore(content);
  labelTables(content);
  for (const b of $$("[data-print]", content)) b.addEventListener("click", () => print());
  if (id !== "glossary") annotate(content, site.href, id);
  openForPrint();
  if ($("[data-widget]", content)) await (await widgets()).mountAll(content);
  startApp(site.course.id);
  if (id !== "index") buildToc(content, { site, chip: lesson && t(`${site.info.num}. konu`, `Topic ${site.info.num}`), min: (tree) => tree.length >= 3 });
  // the tools above changed the height of the page: go to the asked section again
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  return site;
}

/** mountAll for a course: `tools` maps a tool's name to its file, `files` a file's name to its import. */
export const toolLoader = (tools, files) => async (root) => {
  await Promise.all($$("[data-widget]", root).map(async (host) => {
    const name = host.dataset.widget;
    try { await (await files[tools[name]]())[name](host); } catch (e) {
      host.append(h("p", { class: "tool-failed" }, t("Bu araç yüklenemedi. Sayfayı yenileyin.", "This tool could not be loaded. Reload the page.")));
      console.error(`tool ${name}:`, e);
    }
  }));
};
