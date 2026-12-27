// Every page of this course imports this module: it builds the shared frame around the article and adds the course's own
// pieces: "studied" marks, the introduction row, glossary terms and the tools (<div data-widget="name">, js/widgets.js).
import { h, $, $$, highlight } from "../../shared/js/dom.js";
import { t, LANG, EN } from "../../shared/js/i18n.js";
import { store } from "../../shared/js/store.js";
import { getTheme, showTheme } from "../../shared/js/theme.js";
import { createSite, mountChrome } from "../../shared/js/chrome.js";
import { buildToc, headingTree } from "../../shared/js/toc.js";
import { enhanceQuizzes as sharedQuizzes, quizScore } from "../../shared/js/quiz.js";
import { startApp } from "../../shared/js/app.js";
import { OFFLINE_COPY } from "../../shared/js/paths.js";
import { fitPlots, copyText } from "./lib/ui.js";
import { buildHowto, buildWords, compactIntro } from "./intro.js";
import { NAV } from "./nav.js";

const site = createSite({ id: "machine-learning", nav: NAV });
/** href(id): link to a page of the course in the reader's language. */
export const { pageInfo, href } = site;

/** On Turkish pages, a button that shows or hides the English names next to the terms. */
function englishNamesButton() {
  const paint = () => {
    const on = store.get("show-en", true);
    document.documentElement.classList.toggle("hide-en", !on);
    for (const b of $$(".en-btn")) {
      b.setAttribute("aria-pressed", String(on));
      b.title = on ? "Terimlerin yanındaki İngilizce karşılıklar gösteriliyor (gizlemek için tıklayın)" : "Terimlerin İngilizce karşılıkları gizli (göstermek için tıklayın)";
      b.replaceChildren(h("span", { class: "en-mark" }, "(en)"), h("span", { class: "label" }, on ? "Karşılıklar açık" : "Karşılıklar kapalı"));
    }
  };
  queueMicrotask(paint); // once the button is in the page
  return h("button", { class: "icon-btn en-btn", type: "button", onclick: () => { store.set("show-en", !store.get("show-en", true)); paint(); } });
}

const studiedKey = (id) => `studied:${id}`;
/** "Studied" toggle, under the H1 and again at the end of the page; both and the menu change together (stored per browser). */
function studiedBox(id) {
  const box = h("input", { type: "checkbox", class: "studied-in", checked: store.get(studiedKey(id), false) });
  box.addEventListener("change", () => {
    store.set(studiedKey(id), box.checked);
    for (const x of $$(".studied-in")) x.checked = box.checked;
    for (const x of $$(`[data-check="${id}"]`)) x.hidden = !box.checked;
  });
  return h("label", { class: "studied" }, box, t("Bu sayfayı çalıştım", "I have studied this page"));
}
function studiedMark({ id }) {
  const label = t("Çalıştım olarak işaretlendi", "Marked as studied");
  return h("span", { class: "ic ic-check nav-check", role: "img", hidden: !store.get(studiedKey(id), false), "data-check": id, "aria-label": label, title: label });
}

/** A link sign next to every section heading: it puts the section's address in the address bar and on the clipboard. */
function addHeadingLinks(content) {
  const label = t("Bu bölümün bağlantısını kopyala", "Copy the link to this section");
  for (const hd of $$(":scope > h2[id], :scope > h3[id]", content)) {
    const a = h("a", { class: "hd-link", href: `#${hd.id}`, "aria-label": label, title: label }, "#");
    a.addEventListener("click", () => copyText(new URL(`#${hd.id}`, location.href).href, a));
    hd.append(a);
  }
}

/** On paper nothing can be opened, so every closed box is opened for printing; the colours are those of the light theme.
 * Both go back afterwards. */
function openForPrint() {
  let opened = [];
  addEventListener("beforeprint", () => { opened = $$("main details:not([open])"); for (const d of opened) d.open = true; showTheme("light"); });
  addEventListener("afterprint", () => { for (const d of opened) d.open = false; opened = []; showTheme(getTheme()); });
}

const mountWidgets = async (root) => { if ($("[data-widget]", root)) (await import("./widgets.js")).mountAll(root); };

export function enhanceQuizzes(root = document) {
  // figures or tools inside an explanation are mounted when the explanation is shown
  sharedQuizzes(root, { onFeedback: mountWidgets });
  quizScore(root);
}

/** Colour Python in <pre class="code"> blocks: comments, strings, numbers, keywords, function calls. */
const PY_KW = new Set("import from as for in if elif else while def class return with lambda not and or is None True False pass break continue yield try except raise global".split(" "));
const PY = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;
function highlightCode(root) {
  for (const pre of $$("pre.code:not([data-hl])", root)) {
    pre.dataset.hl = "1";
    pre.innerHTML = highlight(pre.textContent, PY, ([, comment, string, number, call, word]) =>
      (comment ? "tok-cmt" : string ? "tok-str" : number ? "tok-num" : PY_KW.has(call ?? word) ? "tok-kw" : call ? "tok-fn" : null));
  }
}

async function build() {
  const { current: id, info } = site;
  const { content, h1 } = mountChrome(site, {
    actions: () => (EN ? [] : [englishNamesButton()]),
    badge: (it) => it.week && `${t("H", "W")}${it.week}`,
    mark: studiedMark,
    // only the week number tells the reader where they are; the part name above every title was noise
    kicker: ({ week }) => (week ? [h("span", { class: "chip" }, t(`${week}. hafta`, `Week ${week}`))] : []),
    end: id === "index" ? [] : [h("div", { class: "page-end" }, studiedBox(id))],
    footer: [
      t("BİL/YAP 470 – BİL 570 Yapay Öğrenme dersi için bir öğrenci tarafından hazırlanmış, resmî olmayan bir çalışma sitesi. Ders slaytlarının kendisi burada yok; anlatımlar ve örnekler yeniden yazıldı, bütün sayısal çözümler sitedeki hesaplayıcılarla (ve testlerle) doğrulandı. Kesin bilgi için ders platformunu ve izlenceyi esas alın.",
        "An unofficial study site made by a student for BİL/YAP 470 – BİL 570 Machine Learning. The course slides themselves are not here; the explanations and examples were rewritten, and every numerical solution was checked with the site's calculators (and tests). For authoritative information, go by the course platform and the syllabus."),
      ...(OFFLINE_COPY ? [] : [t(`Siteyi telefona uygulama olarak yüklemek ya da bilgisayara indirmek için <a href="${href("index")}#indir">ana sayfadaki indirme bölümüne bakın</a>.`,
        `To install the site on your phone as an app or download it to a computer, see <a href="${href("index")}#indir">the download section on the home page</a>.`)]),
    ],
  });
  if (id !== "index") ($(":scope > .lead", content) || h1).after(studiedBox(id));
  const howto = buildHowto(id, info);
  if (howto) ($(":scope > .studied", content) || h1).after(howto);
  if (info?.week) compactIntro(content, howto);
  for (const b of $$("[data-print]", content)) b.addEventListener("click", () => print());
  // English pages link to the Turkish file names; point each link at the English copy where one exists
  if (EN) for (const a of $$("a[href]", content)) {
    const m = a.getAttribute("href").match(/^([\w-]+)\.html(#.*)?$/);
    if (m && pageInfo(m[1])) a.setAttribute("href", href(m[1], LANG) + (m[2] || ""));
  }
  if (id === "index") (await import("./home.js")).buildHome(site);
  enhanceQuizzes(content);
  highlightCode(content);
  await mountWidgets(content);
  fitPlots(content);
  if (info?.week) await buildWords(content, info.week, href);
  // English pages match the English term names and show the English definitions (glossary.js)
  if (id !== "sozluk") (await import("./glossary.js")).annotateTerms(content, info?.week || 0, id, href);
  if (id !== "index") buildToc(content, { site, intro: "fold", sectionLists: true, chip: info?.week && t(`${info.week}. hafta`, `Week ${info.week}`), collect: () => headingTree(content, { selector: ":scope > h2, :scope > h3" }) });
  addHeadingLinks(content);
  openForPrint();
  startApp(site.course.id);
  // the tools above changed the height of the page: go to the asked section again
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}
build();
