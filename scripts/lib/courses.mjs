// What the build knows about each course beyond site/shared/js/courses.js: its folder, site map and glossary.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { statSync } from "node:fs";
import { COURSES, courseOf, flattenNav, languagesOf, pageFile, pagePath } from "../../site/shared/js/courses.js";

export { COURSES, courseOf, languagesOf, pageFile, pagePath };
export const ROOT = join(import.meta.dirname, "../..");
export const SITE = join(ROOT, "site");
export const ONLINE = "https://ysoktar.github.io/courses/";
export const dirOf = (course) => join(SITE, course.id);

/** Import a module of the site; an edited file is read again, so the dev server never shows old data. */
const load = (path) => { const file = join(SITE, path); return import(`${pathToFileURL(file)}?t=${statSync(file).mtimeMs}`); };
const pick = (lang) => (obj, key) => (lang === "en" ? obj[`${key}_en`] : undefined) ?? obj[key];

/** The course's pages in reading order, in one language: { id, title, desc, part, … }. */
export async function pagesOf(course, lang) {
  if (course.layout === "app") return [];
  return flattenNav((await load(`${course.id}/js/nav.js`)).NAV, pick(lang));
}

/** The glossary of a lecture course (js/glossary-data.js: { id, tr, en, d, e }). */
async function lectureTerms(id, lang) {
  const { TERMS: terms } = await load(`${id}/js/glossary-data.js`);
  return terms.map((x) => (lang === "en" ? [x.en, x.tr, x.e] : [x.tr, x.en, x.d]).concat("glossary", x.id));
}

/** Glossary entries for the search: [name, name in the other language, definition, page, hash]. */
const TERMS = {
  "graph-theory": async (lang) => {
    const { GLOSSARY, termId } = await load("graph-theory/js/glossary-data.js");
    const tr = JSON.parse(await (await import("node:fs/promises")).readFile(join(SITE, "graph-theory/i18n/tr/glossary.json"), "utf8"));
    return GLOSSARY.map((x) => (lang === "en" ? [x.term, "", x.def] : [tr[x.term]?.term ?? x.term, x.term, tr[x.term]?.def ?? x.def]).concat("formulas", termId(x.term)));
  },
  "database-systems": async (lang) => {
    const { GLOSSARY } = await load("database-systems/js/lib/glossary.js");
    return GLOSSARY.map((x) => (lang === "en" ? [x.en, x.tr, x.d_en] : [x.tr, x.en, x.d]).concat("cheatsheet", "glossary"));
  },
  "parallel-computing": async (lang) => {
    const { TERMS: terms } = await load("parallel-computing/js/glossary-data.js");
    return terms.map((x) => (lang === "en" ? [x.en, x.tr, x.e] : [x.tr, x.en, x.d]).concat("glossary", x.id));
  },
  "machine-learning": async (lang) => {
    const { TERMS: terms } = await load("machine-learning/js/glossary-data.js");
    return terms.map((x) => (lang === "en" ? [x.termEn ?? x.term, x.term, x.defEn ?? x.def] : [x.term, x.en ?? "", x.def]).concat("sozluk", x.id));
  },
  chemistry: (lang) => lectureTerms("chemistry", lang),
  combinatorics: (lang) => lectureTerms("combinatorics", lang),
  java: (lang) => lectureTerms("java", lang),
  "data-structures": (lang) => lectureTerms("data-structures", lang),
  "systems-programming": (lang) => lectureTerms("systems-programming", lang),
  algorithms: (lang) => lectureTerms("algorithms", lang),
  probability: (lang) => lectureTerms("probability", lang),
  statistics: (lang) => lectureTerms("statistics", lang),
  "operations-research": (lang) => lectureTerms("operations-research", lang),
  "operations-research-2": (lang) => lectureTerms("operations-research-2", lang),
  "web-scraping": (lang) => lectureTerms("web-scraping", lang),
  "artificial-intelligence": (lang) => lectureTerms("artificial-intelligence", lang),
  "revolution-history": (lang) => lectureTerms("revolution-history", lang),
  finance: (lang) => lectureTerms("finance", lang),
  "calculus-1": (lang) => lectureTerms("calculus-1", lang),
  "calculus-2": (lang) => lectureTerms("calculus-2", lang),
  "differential-equations": (lang) => lectureTerms("differential-equations", lang),
  psychology: (lang) => lectureTerms("psychology", lang),
  spanish: async () => {
    const { vocabulary, verbs } = await load("spanish/content.js");
    const seen = new Set(), out = [];
    for (const v of verbs) if (!seen.has(v.lemma)) { seen.add(v.lemma); out.push([v.lemma, v.tr, "", "verbs", ""]); }
    for (const g of vocabulary) for (const w of g.items) if (!seen.has(w.es)) { seen.add(w.es); out.push([w.es, w.tr, `${g.course} · ${g.group}`, "vocab", ""]); }
    return out;
  },
};
export const termsOf = (course, lang) => TERMS[course.id](lang);

/** The Spanish course has no page files: its lessons are data. */
export async function spanishPages() {
  const [{ lessons }, { lessonText }] = await Promise.all([load("spanish/content.js"), load("spanish/lessons-detail.js")]);
  const fixed = [["courses", "Dersler", "Bütün konular, kurlara göre"], ["grammar", "Gramer kuralları", "Kurallar ve sık yapılan hatalar"], ["verbs", "Fiil çekimleri", "Her fiil, her zaman"],
    ["vocab", "Kelimeler", "Konulara göre kelimeler ve kartlar"], ["practice", "Test ve tekrar", "Kısa testler ve hataların tekrarı"], ["writing", "Yazma", "Yazma konuları"], ["book", "Kitap haritası", "Kitap ünitelerine göre dersler"]];
  return [
    ...fixed.map(([id, title, desc]) => ({ id, title, tag: "", desc, text: "" })),
    ...lessons.map((l) => ({ id: `lesson/${l.id}`, title: l.title, tag: l.course, desc: l.subtitle ?? "", text: [l.explain, ...l.examples.flat(), ...(lessonText[l.id] ?? [])].join(" ").replace(/[*|#]+/g, " ").replace(/\s+/g, " ").trim() })),
  ];
}
