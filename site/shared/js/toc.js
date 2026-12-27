// In-page navigation:
//   - "On this page" under the introduction (the page's sections)
//   - "In this section" at the start of a section with several sub-sections
//   - a table of contents that stays in view: a right-hand column on wide screens, a bar under the header otherwise; the
//     section being read is highlighted and its sub-sections are listed
import { h, $, $$, onScroll } from "./dom.js";
import { t } from "./i18n.js";
import { handoff } from "./store.js";
import { headingText, uniqueId } from "./headings.js";
import { pager } from "./pager.js";

let reading = -1; // index of the section being read
const JUMP = "langJump";
/** Before leaving for the same page in the other language: remember which section to open there. */
export const keepSection = (page) => handoff.put(JUMP, { page, section: reading });

/** h2 → its h3s, for the headings that `selector` finds. */
export function headingTree(content, { selector = ":scope > h2, :scope > h3, :scope > section > h2, :scope > section > h3", exclude = ".quiz, .callout" } = {}) {
  const tree = [];
  for (const hd of $$(selector, content)) {
    if (hd.closest(exclude)) continue;
    if (hd.tagName === "H2") tree.push({ hd, subs: [] });
    else tree.at(-1)?.subs.push(hd);
  }
  return tree;
}

const toTop = () => h("a", { href: "#", class: "toc-top", onclick: (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); } }, t("↑ Sayfanın başı", "↑ Top of the page"));

/**
 * @param {HTMLElement} content
 * @param {object} opts
 *   site          from createSite()
 *   collect()     the tree [{ hd, subs }]; called again by refresh()
 *   textOf(el)    label of an entry
 *   classOf(el)   extra class of a sub-entry
 *   min(tree)     whether the page is long enough for a table of contents
 *   chip          short text above the page title in the column: "Ch 3", "Week 5"
 *   intro         "list" | "fold": how "On this page" is shown under the introduction; null for none
 *   sectionLists  add "In this section" to sections with three or more sub-sections
 * @returns {{refresh(): void} | null}  refresh: read the headings again, for content that arrives later
 */
export function buildToc(content, { site, collect = () => headingTree(content), textOf = headingText, classOf = () => "", min = (tree) => tree.length >= 3, chip, intro = "list", sectionLists = false }) {
  let tree = collect();
  const used = new Set($$("[id]").map((e) => e.id));
  const name = () => { for (const { hd, subs } of tree) for (const x of [hd, ...subs]) if (!x.id) x.id = uniqueId(textOf(x), used); };
  name();
  if (!min(tree)) return null;
  const link = (x, cls) => h("a", { href: `#${x.id}`, class: cls || null, "data-target": x.id }, textOf(x));

  if (intro && site.current !== "index" && !$(".page-toc", content)) {
    const list = h("ol", {}, tree.map((s) => h("li", {}, link(s.hd))));
    const box = intro === "fold"
      ? h("details", { class: "page-toc" }, h("summary", { class: "page-toc-title" }, t(`Bu sayfada: ${tree.length} bölüm`, `On this page: ${tree.length} sections`)), list)
      : h("nav", { class: "page-toc", "aria-label": t("Bu sayfada", "On this page") }, h("div", { class: "page-toc-title" }, t("Bu sayfada", "On this page")), list);
    // inside a folded introduction when the page has one (one closed line instead of a block)
    const about = $(":scope > details.page-intro", content);
    if (about) {
      $("summary", about).after(box);
      const meta = $(".pi-meta", about);
      meta.textContent = [t(`${tree.length} bölüm`, `${tree.length} sections`), meta.textContent].filter(Boolean).join(" · ");
    } else ($(":scope > .studied", content) || $(":scope > .lead", content) || $(":scope > h1", content))?.after(box);
  }
  if (sectionLists) for (const { hd, subs } of tree) {
    if (subs.length < 3 || hd.nextElementSibling?.classList.contains("section-toc")) continue;
    hd.after(h("nav", { class: "section-toc", "aria-label": `${textOf(hd)}: ${t("bu bölümde", "in this section")}` }, h("span", { class: "page-toc-title" }, t("Bu bölümde", "In this section")), subs.map((s) => link(s))));
  }

  // a section with sub-sections gets an arrow that opens or closes them; the section being read opens by itself unless
  // its arrow closed it, and an arrow-opened section stays open while reading elsewhere
  const entry = ({ hd, subs }) => {
    const li = h("li", { "data-section": hd.id }), row = h("div", { class: "toc-row" }, link(hd, "toc-h2"));
    li.append(row);
    if (subs.length) {
      row.append(h("button", { type: "button", class: "toc-chev", "aria-label": `${textOf(hd)}: ${t("alt başlıkları aç/kapat", "open or close the sub-sections")}`, "aria-expanded": "false",
        onclick: (e) => { e.stopPropagation(); li.dataset.user = li.classList.contains("open") ? "closed" : "open"; spy(); } }, h("span", { "aria-hidden": "true" }, "▸")));
      li.append(h("ol", { class: "toc-subs" }, subs.map((s) => h("li", {}, link(s, `toc-h3 ${classOf(s)}`.trim())))));
    }
    return li;
  };
  const lists = [h("ol", { class: "toc-list" }), h("ol", { class: "toc-list" })];
  const fill = () => { for (const ol of lists) ol.replaceChildren(...tree.map(entry)); };
  fill();

  const { info } = site;
  const rail = h("aside", { class: "toc-rail", "aria-label": t("İçindekiler", "Contents") },
    info && h("div", { class: "toc-rail-head" }, chip && h("span", { class: "toc-rail-ch" }, chip), h("span", { class: "toc-rail-title" }, info.title)),
    h("div", { class: "page-toc-title" }, t("İçindekiler", "Contents")), lists[0], toTop(), pager(site, "toc-pager"));
  const main = content.closest(".main");
  main.classList.add("has-rail");
  main.append(rail);

  const label = h("span", { class: "toc-current" });
  const toggle = h("button", { type: "button", class: "toc-toggle", "aria-expanded": "false" }, h("span", { class: "toc-bar-title" }, t("Bu sayfada", "On this page")), label, h("span", { class: "toc-caret", "aria-hidden": "true" }, "▾"));
  const panel = h("div", { class: "toc-panel", hidden: true }, lists[1], toTop(), pager(site, "toc-pager"));
  const bar = h("div", { class: "toc-bar" }, toggle, panel);
  const setOpen = (open) => { panel.hidden = !open; toggle.setAttribute("aria-expanded", String(open)); };
  toggle.addEventListener("click", () => { setOpen(panel.hidden); if (!panel.hidden) spy(); });
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".toc-bar")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  document.body.append(bar);

  /** Keep the highlighted entry visible inside a scrolling list. */
  const follow = (box) => {
    const a = $$("a.current", box).pop();
    if (!a || box.scrollHeight <= box.clientHeight) return;
    const r = a.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.top < b.top + 30 || r.bottom > b.bottom - 30) box.scrollTop += r.top - b.top - b.height / 2;
  };
  /** Which section and sub-section is being read. */
  function spy() {
    const line = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) + 64;
    const above = (x) => x.getBoundingClientRect().top <= line;
    const cur = tree.findLast((s) => above(s.hd)), sub = cur?.subs.findLast(above), at = sub || cur?.hd;
    for (const li of lists.flatMap((ol) => [...ol.children])) {
      const here = li.dataset.section === cur?.hd.id, open = li.dataset.user === "open" || (here && li.dataset.user !== "closed");
      li.classList.toggle("open", open);
      $(".toc-chev", li)?.setAttribute("aria-expanded", String(open));
      if (!here) { if (li.dataset.user === "closed") delete li.dataset.user; } // closing only lasts while the section is read
      for (const a of $$("a", li)) a.classList.toggle("current", a.dataset.target === at?.id || (here && a.classList.contains("toc-h2")));
    }
    label.textContent = at ? textOf(at) : "";
    reading = cur ? tree.indexOf(cur) : -1;
    bar.classList.toggle("show", scrollY > 280);
    follow(rail);
    if (!panel.hidden) follow(panel);
  }
  onScroll(spy);
  // arriving from the other language: open the same section (the sections of the two versions correspond one to one)
  const jump = handoff.take(JUMP);
  if (jump?.page === `${site.course.id}/${site.current}` && !location.hash) tree[jump.section]?.hd.scrollIntoView();
  spy();
  return { refresh() { tree = collect(); name(); fill(); spy(); } };
}
