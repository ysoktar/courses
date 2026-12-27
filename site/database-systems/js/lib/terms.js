// Glossary terms on the pages: the "terms at a glance" lists and the underlined terms in the prose.
import { h, $ } from "../../../shared/js/dom.js";
import { t as tl, EN } from "../../../shared/js/i18n.js";
import { textNodes, termSpan, replaceHits, installTermPopover } from "../../../shared/js/terms.js";
import { GLOSSARY } from "./glossary.js";

/** "Terms at a glance": a <dl class="term-glance"> written in the page (dt = term, dd = plain definition with an
 *  example; dt[data-sec] = the start of the heading where the term is explained) becomes a filterable list. Clicking a
 *  term with a section jumps there and briefly marks the heading. Without JavaScript the plain list still reads well. */
export function enhanceTerms(content) {
  const entries = [];
  for (const dl of content.querySelectorAll("dl.term-glance")) {
    const heads = [...content.querySelectorAll("h2, h3")];
    const rows = [...dl.querySelectorAll("dt")].map((dt) => {
      const dd = dt.nextElementSibling;
      const target = dt.dataset.sec ? heads.find((x) => x.textContent.trim().startsWith(dt.dataset.sec)) : null;
      const go = target ? h("a", { class: "term-go", href: `#${target.id || ""}`, onclick: (e) => {
        e.preventDefault(); target.scrollIntoView({ behavior: "smooth", block: "start" });
        target.classList.add("term-flash"); setTimeout(() => target.classList.remove("term-flash"), 1600);
      } }, tl("bölüme git →", "go to section →")) : "";
      const r = h("div", { class: "term-row static" }, h("span", { class: "term-name" }, dt.textContent), h("span", { class: "term-def" }, ...[...dd.childNodes].map((n) => n.cloneNode(true)), go ? " " : "", go));
      r.dataset.q = (dt.textContent + " " + dd.textContent).toLocaleLowerCase();
      entries.push({ name: dt.textContent, dd: dd.cloneNode(true) });
      return r;
    });
    const list = h("div", { class: "term-list" }, ...rows);
    const none = h("p", { class: "small muted", role: "status", "aria-live": "polite", hidden: true }, tl("Eşleşen terim yok.", "No matching term."));
    const q = h("input", { type: "search", class: "term-filter", placeholder: tl("Terim ara…", "Search terms…"), "aria-label": tl("Terim ara", "Search terms"), oninput: () => {
      const v = q.value.trim().toLocaleLowerCase(); let n = 0;
      for (const r of rows) { const on = !v || r.dataset.q.includes(v); r.hidden = !on; n += on; }
      none.hidden = n > 0;
    } });
    dl.replaceWith(h("div", { class: "stepper term-box" }, q, list, none));
  }
  return entries;
}

/** Underlines glossary terms in the prose: this page's "terms at a glance" plus the site glossary (glossary.js). Each
 *  term is marked once per paragraph, list item or cell; hovering, focusing or tapping it shows the definition. Code,
 *  headings, links, buttons and the widgets are left alone. */
export function linkTerms(content, pageEntries) {
  if (document.body.dataset.page === "cheatsheet" || $("#glossary")) return;
  const lc = (x) => x.toLocaleLowerCase(EN ? "en" : "tr");
  const entries = [...pageEntries];
  const have = new Set(entries.map((e) => lc(e.name)));
  for (const g of GLOSSARY) {
    const name = EN ? g.en : g.tr;
    if (have.has(lc(name)) || have.has(lc(g.en))) continue;
    have.add(lc(name));
    // Turkish pages often use the English term, so both names match there
    entries.push({ name, def: EN ? g.d_en : g.d, alias: EN ? [] : [g.en] });
  }
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // everyday words that are also glossary forms; underlining them on every line is noise, not help
  const STOP = new Set(EN ? ["project", "state", "client", "instance", "array", "field", "operation", "record", "data", "system", "select", "server", "block", "file"]
    : ["project", "örnek", "işlem", "satır", "durum", "dizi", "alan", "ilişki", "tekrar", "kayıt", "veri", "sistem", "istemci", "sunucu", "blok", "dosya"]);
  const forms = [];
  for (const e of entries) {
    // "Meta-data (katalog)" → "Meta-data", "katalog"; "A / B" → "A", "B"
    const all = [e.name, ...(e.alias || [])];
    const parts = all.flatMap((n) => n.split(/\s*[()/·,]\s*|\s+vs\.?\s+/)).map((x) => x.trim()).filter((x) => x.length >= 2 && !/^\d+$/.test(x));
    for (const f of new Set([...all, ...parts])) if (f.length >= 2 && !STOP.has(lc(f))) forms.push({ f, e });
  }
  forms.sort((a, b) => b.f.length - a.f.length);
  const byForm = new Map();
  for (const x of forms) if (!byForm.has(lc(x.f))) byForm.set(lc(x.f), x);
  const keys = [...byForm.keys()];
  // Turkish words take suffixes (DBMS'in, veritabanlarının); English takes plurals.
  const tail = EN ? "(?:'s|s|es)?(?![\\p{L}\\d])" : "(?:['’][\\p{L}]*|[\\p{L}]{0,7})?(?![\\p{L}\\d])";
  const re = new RegExp(`(?<![\\p{L}\\d])(?:${[...byForm.values()].map((x) => esc(x.f)).join("|")})${tail}`, "giu");
  const SKIP = "pre, code, a, button, label, h1, h2, h3, h4, summary, select, textarea, .term-box, .term, .sqlbox, .stepper, figure, svg, .decide, div[id], table.bcmp, .kicker, .math, .math-block";
  const marked = new WeakMap();
  for (const n of textNodes(content, { skip: SKIP })) {
    const block = n.parentElement.closest("p, li, td, dd, .callout");
    if (!block) continue;
    const seen = marked.get(block) || new Set();
    marked.set(block, seen);
    const hits = [];
    for (const m of n.data.matchAll(re)) {
      const word = m[0], w = lc(word);
      const key = keys.filter((k) => w.startsWith(k)).sort((a, b) => b.length - a.length)[0];
      const form = key && byForm.get(key), e = form?.e;
      if (!e || seen.has(e)) continue;
      // acronyms and SQL keywords (IN, LEFT, DBA) only in capitals; short Turkish forms take no bare suffix
      if (/^[^a-zçğıöşü]+$/.test(form.f) && !word.startsWith(form.f)) continue;
      if (!EN && form.f.length < 4 && word.length > form.f.length && !/['’]/.test(word[form.f.length])) continue;
      seen.add(e);
      hits.push([m.index, word.length, termSpan(word, { term: entries.indexOf(e) })]);
    }
    replaceHits(n, hits);
  }
  installTermPopover((el) => {
    const e = entries[+el.dataset.term];
    return [h("strong", {}, e.name), " ", ...(e.dd ? [...e.dd.childNodes].map((x) => x.cloneNode(true)) : [e.def])];
  });
}
