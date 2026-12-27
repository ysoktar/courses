// The data of the site search: one classic script per course and language (site/shared/js/search.js reads it).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dirOf, pageFile, pagesOf, spanishPages, termsOf } from "./courses.mjs";
import { sections } from "./html.mjs";
import { articleHtml } from "./pages.mjs";

/** { pages: [[id, title, tag, desc]], sections: [[page index, hash, heading, text]], terms: [[name, other, def, page, hash]] } */
export async function searchData(course, lang) {
  const terms = await termsOf(course, lang);
  if (course.layout === "app") {
    const pages = await spanishPages();
    return { pages: pages.map((p) => [p.id, p.title, p.tag, p.desc]), sections: pages.flatMap((p, i) => (p.text ? [[i, "", "", p.text]] : [])), terms };
  }
  const pages = await pagesOf(course, lang), glossary = new Set(terms.map((x) => x[3]));
  // subheadings repeated in every section of a page ("Must know", "Common mistakes") would only add noise
  const once = (list) => list.filter((s) => !s.label || list.filter((x) => x.label === s.label).length === 1 || list.find((x) => x.label === s.label) === s);
  return {
    pages: pages.map((p) => [p.id, p.title, p.part, p.desc ?? ""]),
    sections: pages.flatMap((p, i) => once(sections(articleHtml(course, p.id, lang)))
      // a page that is nothing but the glossary is covered by the terms
      .filter((s) => (s.label || s.text) && !(glossary.has(p.id) && /^(sozluk|glossary)$/.test(p.id)))
      .map((s) => [i, s.id, s.label, s.text])),
    terms,
  };
}
export const searchScript = async (course, lang) => `(globalThis.SEARCH_INDEX ??= {})[${JSON.stringify(`${course.id}-${lang}`)}] = ${JSON.stringify(await searchData(course, lang))};\n`;
export const readPage = (course, id, lang) => readFileSync(join(dirOf(course), pageFile(course, id, lang)), "utf8");
