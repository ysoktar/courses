// What the course slides cover: the reader's "Slides only" preference folds everything they skip, for revising before an
// exam. Off by default, so a first reading shows every page in full, with the extra material marked.
import { h, $, $$ } from "../../shared/js/dom.js";
import { raw } from "../../shared/js/store.js";
import { t } from "./i18n.js";

export const SCOPES = {
  slides: { label: "In the slides", tip: "Covered by the course slides (book Ch 1–8, the graph learning decks) or the class notebook." },
  noslides: { label: "Not in the slides", tip: "In the book chapter, but the course slides skip this section." },
  beyond: { label: "Beyond the course", tip: "Not on the BIL489/589 syllabus: extra reading." },
};
/** @param {{scope?: string, book?: string}} item  an entry of js/nav.js */
export const scopeOf = (item) => item.scope ?? (item.book ? "slides" : "none");

const KEY = "gth-slides-only";
export const slidesOnly = raw.get(KEY) === "1";
export function slidesButton() {
  const b = h("button", { class: "icon-btn slides-btn", type: "button", "aria-pressed": String(slidesOnly),
    title: slidesOnly ? t("Showing only the material in the course slides. Click to show everything.") : t("Fold everything the course slides skip, for revising before an exam."),
    html: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.5" y="2.5" width="13" height="9" rx="1.2"/><path d="M8 11.5v2.5M5.5 14h5"/></svg>',
    onclick: () => { raw.set(KEY, slidesOnly ? null : "1"); location.reload(); } });
  b.append(h("span", { class: "label" }, t("Slides only")));
  return b;
}

/** "Slides only" mode: hide `el` behind a toggle, so a reader who scrolls sees only slide material. */
function collapsible(el, text) {
  const arrow = h("span", { class: "nf-arrow", "aria-hidden": "true" }, "▸");
  const act = h("span", { class: "nf-act" }, t("show"));
  const btn = h("button", { type: "button", class: "nf-toggle", "aria-expanded": "false" }, arrow, " ", text, act);
  const set = (open) => {
    el.classList.toggle("nf-hidden", !open);
    btn.setAttribute("aria-expanded", String(open));
    arrow.textContent = open ? "▾" : "▸";
    act.textContent = open ? t("hide") : t("show");
    if (open) window.dispatchEvent(new Event("resize"));
  };
  btn.addEventListener("click", () => set(el.classList.contains("nf-hidden")));
  el.before(btn);
  el.nfOpen = () => set(true);
  set(false);
}

/** Open the folded blocks around an element, so links into them still work. */
export function unfoldAround(el) {
  for (let n = el; n; n = n.parentElement) if (n.nfOpen && n.classList.contains("nf-hidden")) n.nfOpen();
}

/** "Slides only" mode, on a page the slides skip: keep its title, lead and course note visible, fold the rest. */
export function foldPage(content, info) {
  if (!slidesOnly || !info || !["noslides", "beyond"].includes(scopeOf(info))) return;
  const lead = $(":scope > .lead", content) || $(":scope > h1", content);
  if (!lead) return;
  let start = lead.nextElementSibling;
  while (start && start.matches(".callout.gotcha, .callout.note, .page-toc")) start = start.nextElementSibling;
  if (!start || start.matches(".next-up, .pager, .site-footer")) return;
  const rest = [];
  for (let n = start; n && !n.matches(".next-up, .pager, .site-footer"); n = n.nextElementSibling) rest.push(n);
  const wrap = h("div", { class: "nf-page" });
  start.before(wrap);
  wrap.append(...rest);
  collapsible(wrap, info.scope === "beyond" ? t("This page is beyond the course") : t("This page is not in the course slides"));
}

/**
 * Content outside the course slides is marked in the page source as data-beyond="reason";
 * it gets a visible badge (on its heading if it is a section, at its start otherwise).
 */
export function markBeyond(root) {
  for (const el of $$("[data-beyond]", root)) {
    el.classList.add("is-beyond");
    const reason = el.dataset.beyond;
    const label = t("Beyond the slides");
    // "Slides only": block-level material beyond the slides is folded; list items and table cells keep their badge
    if (slidesOnly && !el.closest(".nf-page") && el.matches("p, div, section, details, figure, ul, ol, table")) {
      // an equation folds together with the symbol list that explains it
      let box = el;
      if (el.matches(".eq") && el.nextElementSibling?.matches("dl.symbols")) {
        box = h("div", { class: "is-beyond" });
        el.before(box);
        box.append(el, el.nextElementSibling);
      } else if (el.hasAttribute("data-fig")) {
        // a figure script replaces its placeholder later, so fold a wrapper instead
        box = h("div", { class: "is-beyond" });
        el.before(box);
        box.append(el);
      }
      collapsible(box, label + (reason ? ` (${reason})` : ""));
      continue;
    }
    const badge = h("span", { class: "beyond-badge", title: t("Not in the course slides or the class notebook") + (reason ? `: ${reason}` : "") },
      label, reason ? h("span", { class: "why" }, " · " + reason) : null);
    // a quiz is rebuilt by enhanceQuizzes, which keeps its question paragraph: put the badge there
    const target = el.matches(".quiz") ? el.querySelector(":scope > p") : el.matches("section, div:not(.callout), details") ? el.querySelector("h2, h3, h4, summary, .callout-label") : el.matches(".callout") ? el.querySelector(".callout-label") : null;
    if (target && el.matches(".quiz")) target.prepend(badge, " ");
    else if (target) target.append(badge);
    // a list may only hold list items: the badge goes into the first one
    else if (el.matches("ul, ol")) el.querySelector(":scope > li")?.prepend(badge, " ");
    else el.prepend(badge, " ");
  }
}
