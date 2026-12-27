// The glossary page: the terms by topic, with a filter. The same data feeds the term popups on the lesson pages.
import { h, $ } from "./dom.js";
import { EN, t, tx } from "./i18n.js";

const name = (x) => (EN ? x.en : x.tr), other = (x) => (EN ? x.tr : x.en), locale = EN ? "en" : "tr";
const fold = (s) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/[̀-ͯ]/g, "").replaceAll("ı", "i");
/** Fills #glossary with a course's terms (see glossary.js) in the order of its site map. */
export function glossaryPage(TERMS, NAV) {
  const input = h("input", { type: "search", placeholder: t("Terim ya da tanımda ara…", "Search terms or definitions…"), "aria-label": t("Sözlükte ara", "Search the glossary") }), count = h("span", { class: "small muted", role: "status" });
  const sections = NAV.flatMap((p) => p.items).filter((p) => p.num).map((p) => {
    const rows = TERMS.filter((x) => x.page === p.id).sort((a, b) => name(a).localeCompare(name(b), locale)).map((x) => ({ text: fold(`${x.tr} ${x.en} ${EN ? x.e : x.d}`), el: h("div", { class: "gloss-item", id: x.id }, h("dt", {}, name(x), h("span", {}, other(x))), h("dd", {}, EN ? x.e : x.d)) }));
    return { rows, el: h("section", {}, h("h2", { id: `t-${p.id}` }, h("a", { href: `${p.id}${t("", ".en")}.html` }, `${p.num}. ${tx(p, "title")}`)), h("dl", { class: "gloss" }, rows.map((r) => r.el))) };
  }).filter((s) => s.rows.length);
  const filter = () => {
    const q = fold(input.value.trim());
    let shown = 0;
    for (const s of sections) { let any = 0; for (const r of s.rows) { r.el.hidden = !r.text.includes(q); any += !r.el.hidden; } s.el.hidden = !any; shown += any; }
    count.textContent = t(`${shown} / ${TERMS.length} terim`, `${shown} of ${TERMS.length} terms`);
  };
  input.addEventListener("input", filter);
  $("#glossary").append(h("div", { class: "gloss-tools" }, input, count), ...sections.map((s) => s.el));
  filter();
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}
