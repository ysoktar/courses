// Every page of this course imports this module: it builds the shared frame around the article and turns the article's
// plain markup into the course's own pieces (C/CUDA code boxes, lecture steps, glossary terms).
import { h, $$, dedent, afterPageScripts } from "../../shared/js/dom.js";
import { t as tl, EN } from "../../shared/js/i18n.js";
import { createSite, mountChrome } from "../../shared/js/chrome.js";
import { buildToc } from "../../shared/js/toc.js";
import { enhanceCallouts as sharedCallouts, labelTables } from "../../shared/js/callouts.js";
import { enhanceQuizzes } from "../../shared/js/quiz.js";
import { startApp } from "../../shared/js/app.js";
import { highlightC } from "./lib/ui.js";
import { attachRunner } from "./lib/runner.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

export { enhanceQuizzes, labelTables };

export const site = createSite({ id: "parallel-computing", nav: NAV });
export const { pageInfo } = site;

export const enhanceCallouts = (root) => sharedCallouts(root, { hint: tl("Çözümü göster", "Show the solution") });

/** <pre class="code" data-title="…">…</pre>: dedent, highlight, optional title bar. */
export function enhanceCode(root) {
  for (const pre of $$("pre.code:not([data-ready])", root)) {
    pre.dataset.ready = "1";
    pre.innerHTML = highlightC(dedent(pre.textContent, 4));
    if (pre.dataset.title) {
      const wrap = h("figure", { class: "codefig" }, h("figcaption", {}, pre.dataset.title));
      pre.replaceWith(wrap);
      wrap.append(pre);
    }
    if (pre.dataset.run) attachRunner(pre);
  }
}

/** The pages of the current lecture, in order, with the current one marked: a small road map under the H1. */
function lectureSteps() {
  const part = site.nav.find((p) => p.lecture && p.items.some((it) => it.id === site.current));
  return part && h("nav", { class: "lec-steps", "aria-label": tl("Bu dersin sayfaları", "Pages of this lecture") },
    part.items.map((it) => h("a", { href: site.href(it.id), "aria-current": it.id === site.current ? "page" : null }, h("span", { class: "lec-step-num" }, it.num), " ", it.title)));
}

const { content, h1 } = mountChrome(site, {
  badge: (it) => it.num || it.lec,
  kicker: (info) => [h("span", {}, info.part)],
  footer: [EN
    ? `An unofficial study site for BİL 455/533 Parallel Computing (TOBB ETÜ), following the course slides (Lectures 1–8),
      the exercises and class notes. Where the site goes beyond the slides it says so.`
    : `BİL 455/533 Paralel Hesaplama (TOBB ETÜ) için hazırlanmış gayriresmî bir çalışma sitesi: ders slaytları (Lecture 1–8),
      alıştırmalar ve ders notları. Slaytların dışına çıkılan yerler ayrıca belirtilir.`],
});
const steps = lectureSteps();
if (steps) h1?.after(steps);
enhanceCode(content);
enhanceCallouts(content);
enhanceQuizzes(content);
labelTables(content);
if (site.current !== "glossary") annotateGlossary(content);
startApp(site.course.id);

const { lec } = site.info ?? {};
afterPageScripts(() => buildToc(content, { site, chip: lec && `Lecture ${lec.slice(1)}`, min: (tree) => tree.reduce((n, s) => n + 1 + s.subs.length, 0) >= 2 }));
