// Search over pages, sections with their text, and glossary terms: this course, or every course at once. Opens from the
// header button, with "/" or Ctrl/⌘ K. The index of a course (shared/search/<course>-<lang>.js, written by
// scripts/lib/search-index.mjs) is a classic script loaded on first use, so it also works in the copy opened from file://.
import { h, $, $$, loadScript } from "./dom.js";
import { t, LANG } from "./i18n.js";
import { ICONS } from "./icons.js";
import { store } from "./store.js";
import { COURSES, courseOf, languagesOf, pagePath } from "./courses.js";
import { fromRoot, OFFLINE_COPY } from "./paths.js";

const MAX = 40;
const PLAIN = { ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c", â: "a", î: "i", û: "u", á: "a", é: "e", í: "i", ó: "o", ú: "u", ñ: "n", "-": " ", "–": " ", "—": " ", "’": "'" };
for (const small of ["₀₁₂₃₄₅₆₇₈₉", "⁰¹²³⁴⁵⁶⁷⁸⁹"]) [...small].forEach((c, i) => { PLAIN[c] = String(i); }); // "H2SO4" finds "H₂SO₄"
/** Lower case without accents, letter by letter: "agac" finds "ağaç", and positions stay those of the original text. */
export const fold = (s) => [...String(s)].map((c) => {
  const l = c === "I" || c === "İ" ? "i" : c.toLowerCase();
  return l.length === c.length ? PLAIN[l] ?? l : c;
}).join("");

const SOFT = { k: "g", p: "b", t: "d" };
/** The word itself or, when the text has it only with another ending, its beginning: "ağacı" → "ağa…", "eşik" → "eşiğ…". */
export function stemIn(text, word) {
  if (text.includes(word)) return word;
  const soft = word.length > 3 && SOFT[word.at(-1)] ? [word.slice(0, -1) + SOFT[word.at(-1)]] : [];
  const cuts = (word.length > 6 ? [1, 2, 3] : [1, 2]).map((k) => word.slice(0, -k)).filter((s) => s.length >= 4);
  return [...soft, ...cuts].find((s) => text.includes(s));
}
const isLetter = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
function startsWord(text, s) {
  for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + 1)) if (!isLetter(text[i - 1])) return true;
  return false;
}
/** 0 when a word is missing; more for the start of the text, the start of a word and the whole phrase. */
export function hit(text, words) {
  let sum = 0;
  for (const w of words) {
    const s = stemIn(text, w);
    if (!s) return 0;
    sum += (text.startsWith(s) ? 3 : startsWord(text, s) ? 2 : 0.5) * (s === w ? 1 : 0.8);
  }
  return sum / words.length + (words.length > 1 && text.includes(words.join(" ")) ? 1 : 0);
}

/** Index data of a course → searchable entries. */
export function entriesOf(course, lang, { pages, sections, terms }) {
  const make = (kind, title, sub, text, page, hash) => ({ kind, title, sub, text, page, hash, course: course.id, lang, head: fold(title), body: fold(`${title} ${sub} ${text}`) });
  return [
    ...pages.map(([page, title, tag, desc]) => make("page", title, tag, desc, page, "")),
    ...terms.map(([name, other, def, page, hash]) => ({ ...make("term", name, other, def, page, hash), head: fold(`${name} ${other}`) })),
    ...sections.map(([p, hash, head, text]) => make("section", head || pages[p][1], head ? pages[p][1] : "", text, pages[p][0], hash)),
  ];
}

/** The best entries for a query; null when there is nothing to look for yet. */
export function find(entries, query, home) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length || (words.length === 1 && words[0].length < 2)) return null;
  const scored = [];
  for (const e of entries) {
    const head = hit(e.head, words), body = head ? 0 : hit(e.body, words);
    if (!head && !body) continue;
    const base = e.kind === "page" ? (head ? 62 + 16 * head : 48 + 8 * body) : e.kind === "term" ? (head ? 60 + 10 * head - e.title.length / 10 : 8 + 4 * body)
      // a section where the word keeps coming back is about it
      : (head ? 55 + 8 * head : 12 + 6 * body) + Math.min(8, e.body.split(words[0]).length - 1);
    scored.push([base + (e.course === home ? 4 : 0), e]);
  }
  // the opening text of a page that is already listed as a page would be the same link twice
  const seen = new Set();
  const items = scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]).filter((e) => { const k = `${e.course}/${e.page}#${e.kind === "term" ? `term:${e.title}` : e.hash}`; return !seen.has(k) && seen.add(k); }).slice(0, MAX);
  return { words, items };
}

/** The part of the text around the first match. */
export function snippet(text, words, length = 170) {
  const f = fold(text), at = Math.min(...words.map((w) => f.indexOf(stemIn(f, w) ?? w)).filter((i) => i >= 0), Infinity);
  const from = at === Infinity || at < 60 ? 0 : text.indexOf(" ", at - 50) + 1;
  return (from ? "…" : "") + text.slice(from, from + length) + (text.length > from + length ? "…" : "");
}
/** The text with every searched word in <mark>, as nodes. */
function marked(text, words) {
  const f = fold(text), cuts = [];
  for (const x of words) { const w = stemIn(f, x); if (w) for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + w.length)) cuts.push([i, i + w.length]); }
  cuts.sort((a, b) => a[0] - b[0]);
  const out = [];
  let last = 0;
  for (const [a, b] of cuts) { if (a < last) continue; out.push(text.slice(last, a), h("mark", {}, text.slice(a, b))); last = b; }
  return [...out, text.slice(last)];
}

const loaded = new Map();
function load(course) {
  const lang = languagesOf(course).includes(LANG) ? LANG : "tr", key = `${course.id}-${lang}`;
  if (!loaded.has(key)) loaded.set(key, loadScript(fromRoot(`shared/search/${key}.js`) + (globalThis.SITE_VERSION || ""))
    .then(() => entriesOf(course, lang, globalThis.SEARCH_INDEX[key]), (e) => { loaded.delete(key); throw e; }));
  return loaded.get(key);
}

const KIND = { term: ["Terim", "Term"], page: ["Sayfa", "Page"], section: ["Bölüm", "Section"] };
const SCOPE_KEY = "courses:search-all";

/** The dialog. `site` is the course of the page (see chrome.js), or null on the hub page. */
function createDialog(site) {
  let all = !site || (!OFFLINE_COPY && store.get(SCOPE_KEY, false)), entries = [], at = -1;
  const input = h("input", { type: "search", class: "search-input", placeholder: t("Konu, terim ya da soru arayın", "Search topics, terms or questions"), autocomplete: "off", spellcheck: "false", enterkeyhint: "go",
    role: "combobox", "aria-expanded": "true", "aria-controls": "search-results", "aria-autocomplete": "list", "aria-label": t("Aranacak sözcük", "Search words") });
  const list = h("div", { id: "search-results", class: "search-results", role: "listbox", "aria-label": t("Sonuçlar", "Results") });
  const status = h("p", { class: "search-status", role: "status" });
  const scopes = site && !OFFLINE_COPY ? [[false, t("Bu ders", "This course")], [true, t("Bütün dersler", "All courses")]].map(([value, label]) =>
    h("button", { type: "button", "aria-pressed": String(all === value), onclick: () => { all = value; store.set(SCOPE_KEY, value); scopes.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === value))); input.focus(); refresh(); } }, label)) : [];
  const dialog = h("dialog", { class: "search-dialog", "aria-label": t("Sitede ara", "Search the site"), "data-no-tr": "" },
    h("div", { class: "search-box" }, h("span", { class: "search-icon", html: ICONS.search }), input, h("button", { type: "button", class: "search-close", "aria-label": t("Aramayı kapat", "Close the search"), onclick: () => dialog.close() }, "Esc")),
    h("div", { class: "search-bar" }, scopes.length ? h("div", { class: "seg search-scope", role: "group", "aria-label": t("Nerede aransın", "Where to search") }, scopes) : null, status), list);

  const pick = (i) => {
    const links = $$("a", list);
    at = links.length ? (i + links.length) % links.length : -1;
    links.forEach((a, k) => a.setAttribute("aria-selected", String(k === at)));
    if (at < 0) { input.removeAttribute("aria-activedescendant"); return; }
    links[at].scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", links[at].id);
  };
  const hrefOf = (e) => (e.course === site?.course.id ? site.href(e.page) + (e.hash ? `#${e.hash}` : "") : fromRoot(pagePath(courseOf(e.course), e.page, e.lang, e.hash)));
  const draw = () => {
    const found = find(entries, input.value, site?.course.id);
    status.textContent = !found ? t("Türkçe karakterler olmadan da arayabilirsiniz: “agac”, “ağaç” ile aynıdır.", "Type at least two letters.")
      : !found.items.length ? t("Sonuç yok. Daha kısa bir sözcük deneyin.", "No results. Try a shorter word.")
        : found.items.length === MAX ? t(`En yakın ${MAX} sonuç`, `The ${MAX} closest results`) : t(`${found.items.length} sonuç`, `${found.items.length} result${found.items.length === 1 ? "" : "s"}`);
    list.replaceChildren(...(found?.items ?? []).map((e, i) => h("a", { href: hrefOf(e), id: `search-${i}`, class: "search-item", role: "option", tabindex: "-1" },
      h("div", { class: "search-head" }, h("span", { class: `search-kind k-${e.kind}` }, t(...KIND[e.kind])), h("b", { class: "search-label" }, marked(e.title, found.words)),
        h("span", { class: "search-sub" }, all ? [t(courseOf(e.course).brand, courseOf(e.course).brand_en), e.sub && " · "] : null, marked(e.sub, found.words))),
      e.text && h("div", { class: "search-text" }, marked(snippet(e.text, found.words), found.words)))));
    pick(0);
  };
  const refresh = async () => {
    const wanted = all;
    status.textContent = t("Yükleniyor…", "Loading…");
    const parts = await Promise.allSettled((all ? COURSES : [site.course]).map(load));
    if (wanted !== all) return;
    entries = parts.flatMap((p) => p.value ?? []);
    draw();
    if (parts.some((p) => p.status === "rejected")) status.textContent += t(" (bazı dizinler yüklenemedi)", " (some indexes could not be loaded)");
  };
  input.addEventListener("input", draw);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); pick(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); pick(at - 1); }
    else if (e.key === "Enter") { e.preventDefault(); $$("a", list)[at]?.click(); }
  });
  // a result on the page that is already open only moves the page, so the box has to close
  list.addEventListener("click", (e) => { if (e.target.closest("a")) dialog.close(); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  refresh();
  return { dialog, input };
}

let box = null, opener = null;
const GAP = 12, ROOM = 280;

/** Puts the dialog exactly over the box or button that opens it, so the search does not jump to another place. It moves up
 *  only as far as the results need room, for example above the keyboard of a phone. */
function place() {
  if (!box?.dialog.open) return;
  const from = opener.getBoundingClientRect(), wide = document.documentElement.clientWidth - 2 * GAP;
  const height = globalThis.visualViewport?.height ?? innerHeight, width = from.width > 300 ? from.width : Math.min(560, wide);
  const top = Math.max(8, Math.min(from.top, height - ROOM));
  Object.assign(box.dialog.style, { left: `${Math.max(GAP, Math.min(from.left, GAP + wide - width))}px`, top: `${top}px`, width: `${width}px`, maxHeight: `${Math.min(680, height - top - GAP)}px` });
}

/** `from`: the box or button that was clicked; the keyboard shortcuts use the home page's box or the header button. */
export function openSearch(site, from = $(".hub-search") ?? $(".search-btn")) {
  opener = from;
  if (!box) {
    box = createDialog(site);
    addEventListener("resize", place);
    globalThis.visualViewport?.addEventListener("resize", place);
  }
  document.body.classList.remove("nav-open");
  if (!box.dialog.open) box.dialog.showModal();
  place();
  box.input.select();
}

/** The search button of the header; also turns on the keyboard shortcuts. */
export function searchButton(site) {
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.defaultPrevented) return;
    const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
    const asked = e.ctrlKey || e.metaKey ? e.key.toLowerCase() === "k" : e.key === "/" && !typing;
    if (asked) { e.preventDefault(); openSearch(site); }
  });
  return h("button", { type: "button", class: "icon-btn search-btn", "aria-label": t("Sitede ara", "Search the site"), "aria-haspopup": "dialog", title: t("Sitede ara (/ veya Ctrl+K)", "Search the site (/ or Ctrl+K)"), onclick: (e) => openSearch(site, e.currentTarget),
    html: `${ICONS.search}<span class="label">${t("Ara", "Search")}</span><kbd class="label" aria-hidden="true">/</kbd>` });
}
