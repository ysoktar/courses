// The frame around every course page: header, course menu, side menu, pager, footer. A page only contains its article;
// the course's own js/layout.js calls createSite() with its site map and mountChrome() with its few differences.
import { h, $, $$ } from "./dom.js";
import { t, tx, LANG } from "./i18n.js";
import { ICONS } from "./icons.js";
import { raw } from "./store.js";
import { themeButton } from "./theme.js";
import { COURSES, courseOf, courseLogo, flattenNav, languagesOf, pageFile, pagePath } from "./courses.js";
import { fromRoot, OFFLINE_COPY, ONLINE, REPO } from "./paths.js";
import { rememberPlace } from "./progress.js";
import { searchButton } from "./search.js";
import { keepSection } from "./toc.js";
import { pager } from "./pager.js";
import { headingText } from "./headings.js";
import { BUILD_DATE } from "./build-info.js";

/**
 * The course as seen from the current page.
 * @param {{id: string, nav: {part: string, items: {id: string, title: string}[]}[]}} opts  nav: the course's site map (js/nav.js)
 */
export function createSite({ id, nav }) {
  const course = courseOf(id);
  const pages = flattenNav(nav, tx);
  const current = document.body.dataset.page || "index";
  /** Link to a page of this course, from a page of this course. */
  const href = (page, lang = LANG) => {
    const file = pageFile(course, page, lang);
    if (course.layout !== "folder" || LANG === "tr") return file;
    return lang === "en" ? file.slice("en/".length) : `../${file}`;
  };
  const at = pages.findIndex((p) => p.id === current);
  return {
    course, pages, current, href,
    nav: nav.map((p) => ({ ...p, part: tx(p, "part"), items: pages.filter((x) => p.items.some((it) => it.id === x.id)) })),
    info: pages[at], prev: pages[at - 1], next: at < 0 ? undefined : pages[at + 1],
    pageInfo: (page) => pages.find((p) => p.id === page),
  };
}

const iconLink = (icon, attrs, label) => h("a", { ...attrs, class: `icon-btn ${attrs.class || ""}`.trim(), html: ICONS[icon] + (label ? `<span class="label">${label}</span>` : "") });
/** A header link to something outside the site. `short` is the visible label, `title` says where it goes. */
export const externalLink = (icon, href, title, short) => iconLink(icon, { href, title, "aria-label": title, target: "_blank", rel: "noopener" }, short);

/** The same page in the other language, at the section being read. */
function languageLink(site) {
  const other = LANG === "en" ? "tr" : "en";
  const href = site.course.layout === "runtime" ? `?lang=${other}` : site.href(site.current, other);
  const a = iconLink("lang", { href, class: "lang-btn", hreflang: other, lang: other, title: other === "en" ? "This page in English" : "Bu sayfanın Türkçesi", "aria-label": other === "en" ? "English" : "Türkçe", "data-no-tr": "" });
  a.append(h("span", { class: "lang-code" }, other.toUpperCase()));
  a.addEventListener("click", () => { raw.set("lang", other); keepSection(`${site.course.id}/${site.current}`); });
  return a;
}

/** "All courses": a menu in the header of every course. */
export function courseMenu(current) {
  const link = (href, icon, title, sub, here) => h("a", { href, "aria-current": here ? "true" : null }, h("span", { class: "course-menu-icon", html: icon }), h("span", {}, h("b", {}, title), sub && h("small", {}, sub)));
  const panel = h("div", { class: "course-menu-panel" },
    link(fromRoot(LANG === "en" ? "en/index.html" : "index.html"), ICONS.courses, t("Bütün dersler", "All courses"), null, false),
    COURSES.map((c) => link(fromRoot(pagePath(c, "index", languagesOf(c).includes(LANG) ? LANG : "tr")), `<i style="--accent-l:${c.accent[0]};--accent-d:${c.accent[1]}">${courseLogo(c, 22)}</i>`, tx(c, "title"), c.code, c.id === current)));
  const box = h("details", { class: "course-menu" }, h("summary", { class: "icon-btn", title: t("Öteki dersler", "Other courses"), "aria-label": t("Dersler", "Courses"), html: `${ICONS.courses}<span class="label">${t("Dersler", "Courses")}</span>` }), panel);
  document.addEventListener("click", (e) => { if (!box.contains(e.target)) box.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.open) { box.open = false; $("summary", box).focus(); } });
  return box;
}

const setMenu = (open) => {
  document.body.classList.toggle("nav-open", open);
  $(".menu-btn")?.setAttribute("aria-expanded", String(open));
};

function header(site, actions) {
  const menu = h("button", { class: "icon-btn menu-btn", type: "button", "aria-label": t("Menüyü aç", "Open the menu"), "aria-expanded": "false", html: ICONS.menu, onclick: () => setMenu(!document.body.classList.contains("nav-open")) });
  const brand = h("a", { class: "brand", href: site.href("index"), "aria-label": t(`${site.course.title}: ana sayfa`, `${site.course.title_en}: home`), html: courseLogo(site.course) });
  brand.append(h("span", { class: "brand-title" }, tx(site.course, "title")), h("span", { class: "brand-short" }, tx(site.course, "brand")), h("span", { class: "brand-sub" }, site.course.code));
  return h("header", { class: "site-header" }, menu, brand, h("div", { class: "header-spacer" }),
    h("div", { class: "header-actions" }, searchButton(site), OFFLINE_COPY ? null : courseMenu(site.course.id), languageLink(site), h("div", { class: "minor-actions" }, actions())));
}

function sidebar(site, actions, { badge, mark }) {
  return h("nav", { class: "sidebar", "aria-label": t("Site", "Site") },
    // on a phone the header has no room for these, so they sit at the top of the menu
    h("div", { class: "side-actions" }, actions()),
    site.nav.map((part) => h("div", { class: "nav-part" },
      h("div", { class: "nav-part-title" }, h("span", {}, part.part), part.short && h("span", {}, tx(part, "short"))),
      h("ol", {}, part.items.map((it) => h("li", {}, h("a", { href: site.href(it.id), "aria-current": it.id === site.current ? "page" : null },
        h("span", {}, it.title, mark?.(it)), badge?.(it) && h("span", { class: "nav-book" }, badge(it)))))))));
}

function footer(site, paragraphs) {
  const version = BUILD_DATE[LANG];
  return h("footer", { class: "site-footer" }, paragraphs.map((p) => h("p", { html: p })),
    h("p", {}, h("a", { href: OFFLINE_COPY ? ONLINE : fromRoot(LANG === "en" ? "en/index.html" : "index.html") }, t("Bütün dersler", "All courses")), " · ",
      h("a", { href: `${REPO}/tree/main/site/${site.course.id}` }, t("GitHub'daki kaynak kod", "Source code on GitHub")),
      version && ` · ${t("Sürüm", "Version")}: ${version}`),
    OFFLINE_COPY && h("p", {}, t("İndirilen kopya kendiliğinden güncellenmez; yeni sürüm için zip'i yeniden indirin.", "The downloaded copy does not update itself; download the zip again for a new version.")));
}

/** Remember the page and the section being read: the hub and the course's home page offer to continue there. */
function trackPlace(site, content) {
  if (site.current === "index" || !site.info) return;
  const save = () => {
    const cur = $$(":scope > h2[id], :scope > section > h2[id]", content).filter((x) => x.getBoundingClientRect().top < innerHeight * 0.4).at(-1);
    rememberPlace(site.course.id, { page: site.current, title: site.info.title, hash: cur?.id ?? "", head: cur ? headingText(cur) : "", lang: LANG });
  };
  let timer = 0;
  addEventListener("scroll", () => { clearTimeout(timer); timer = setTimeout(save, 400); }, { passive: true });
  save();
}

/**
 * Build the frame around the article.
 * @param {ReturnType<typeof createSite>} site
 * @param {object} opts
 *   actions()      course-specific header buttons (made twice: header, and the menu on phones)
 *   badge(item)    short text at the right of a menu entry: chapter, week
 *   mark(item)     node after a menu entry's title: "done"
 *   kicker(info)   nodes for the line above the title
 *   footer         paragraphs (HTML) about the course
 *   end            nodes between the article and the pager
 * @returns {{main: HTMLElement, content: HTMLElement, h1: HTMLElement | null}}
 */
export function mountChrome(site, { actions = () => [], badge, mark, kicker, footer: about = [], end = [] } = {}) {
  const main = $("main"), content = $(".content", main), h1 = $("h1", content);
  main.classList.add("main");
  main.id = "content";
  const line = site.info && site.current !== "index" ? kicker?.(site.info) : null;
  if (line?.length) h1?.before(h("div", { class: "kicker" }, line));
  content.append(...end.filter(Boolean), ...(site.info ? [pager(site)] : []), footer(site, about));

  const all = () => [...actions(), themeButton()];
  const side = sidebar(site, all, { badge, mark }), layout = h("div", { class: "layout" }, side);
  main.replaceWith(layout);
  layout.append(main);
  document.body.prepend(h("a", { class: "skip-link", href: "#content" }, t("İçeriğe geç", "Skip to content")), header(site, all), h("div", { class: "scrim", onclick: () => setMenu(false) }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  const here = $("[aria-current]", side);
  if (here) side.scrollTop = Math.max(0, here.offsetTop - side.clientHeight / 2);
  trackPlace(site, content);
  return { main, content, h1 };
}
