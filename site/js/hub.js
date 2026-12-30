// The home page of the platform: search in every course, continue where you stopped, and the list of courses.
import { h, $ } from "../shared/js/dom.js";
import { EN, LANG, t, tx } from "../shared/js/i18n.js";
import { ICONS } from "../shared/js/icons.js";
import { raw } from "../shared/js/store.js";
import { themeButton } from "../shared/js/theme.js";
import { externalLink } from "../shared/js/chrome.js";
import { COURSES, courseOf, courseLogo, languagesOf, pagePath } from "../shared/js/courses.js";
import { fromRoot, REPO } from "../shared/js/paths.js";
import { doneCount, lastPlace } from "../shared/js/progress.js";
import { openSearch, searchButton } from "../shared/js/search.js";
import { startApp } from "../shared/js/app.js";
import { BUILD_DATE } from "../shared/js/build-info.js";

const langOf = (course, wanted = LANG) => (languagesOf(course).includes(wanted) ? wanted : "tr");
const accent = (course) => `--accent-l:${course.accent[0]};--accent-d:${course.accent[1]}`;

function header() {
  const other = EN ? "tr" : "en";
  const lang = h("a", { class: "icon-btn lang-btn", href: fromRoot(EN ? "index.html" : "en/index.html"), lang: other, hreflang: other, title: EN ? "Bu sayfanın Türkçesi" : "This page in English", "aria-label": EN ? "Türkçe" : "English",
    html: `${ICONS.lang}<span class="lang-code">${other.toUpperCase()}</span>`, onclick: () => raw.set("lang", other) });
  return h("header", { class: "site-header" }, h("a", { class: "brand", href: fromRoot(EN ? "en/index.html" : "index.html"), html: ICONS.courses }, h("b", {}, t("Dersler", "Courses"))),
    h("div", { class: "header-spacer" }), h("div", { class: "header-actions" }, searchButton(null), lang, themeButton(), externalLink("github", REPO, t("Kaynak kod GitHub'da", "Source code on GitHub"))));
}

/** The places left most recently, newest first. */
function continueList() {
  const places = COURSES.map((c) => ({ course: c, place: lastPlace(c.id) })).filter((x) => x.place).sort((a, b) => (b.place.at ?? 0) - (a.place.at ?? 0)).slice(0, 3);
  const box = $("#hub-continue");
  if (!places.length) return;
  box.hidden = false;
  box.append(h("h2", {}, t("Kaldığınız yer", "Where you stopped")), h("ul", { class: "hub-places" }, places.map(({ course, place }) =>
    h("li", {}, h("a", { href: fromRoot(pagePath(course, place.page, langOf(course, place.lang), place.hash)), style: accent(course) },
      h("span", { class: "hub-place-course" }, tx(course, "brand")), h("b", {}, place.title || place.page), place.head && h("span", { class: "hub-place-head" }, place.head))))));
}

function courseRow(course) {
  const done = doneCount(course.id), lang = langOf(course);
  const finished = done ? (course.id === "spanish" ? t(`${done} ders bitti`, `${done} lesson${done === 1 ? "" : "s"} finished`) : t(`${done} sayfa bitti`, `${done} page${done === 1 ? "" : "s"} finished`)) : null;
  return h("li", {}, h("a", { class: "hub-course", href: fromRoot(pagePath(courseOf(course.id), "index", lang)), style: accent(course) },
    h("span", { class: "hub-logo", html: courseLogo(course, 40) }),
    h("span", { class: "hub-text" }, h("b", { class: "hub-title" }, tx(course, "title")), h("span", { class: "hub-desc" }, tx(course, "desc"))),
    h("span", { class: "hub-meta" }, h("span", {}, course.code), h("span", {}, languagesOf(course).length > 1 ? "TR · EN" : "TR"), finished && h("span", { class: "hub-done" }, `✓ ${finished}`))));
}

document.body.prepend(h("a", { class: "skip-link", href: "#content" }, t("İçeriğe geç", "Skip to content")), header());
$("#hub-search").replaceWith(h("button", { type: "button", class: "hub-search", onclick: (e) => openSearch(null, e.currentTarget), html: ICONS.search }, h("span", {}, t("Konu, terim ya da soru arayın", "Search topics, terms or questions")), h("kbd", { "aria-hidden": "true" }, "/")));
continueList();
$("#hub-courses").append(...COURSES.map(courseRow));
$("main").append(h("footer", { class: "site-footer" },
  h("p", {}, t("Bu siteler bir öğrencinin çalışma notlarıdır; resmî ders materyali değildir.", "These sites are one student's study notes, not official course material.")),
  h("p", {}, h("a", { href: REPO }, t("GitHub'daki kaynak kod", "Source code on GitHub")), BUILD_DATE[LANG] && ` · ${t("Sürüm", "Version")}: ${BUILD_DATE[LANG]}`)));
startApp(null);
