// From a page in site/ to the page that is served: heading ids, typeset formulas, app links. The build and the dev server
// both go through here, so what you see while editing is what gets published.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import "katex/contrib/mhchem"; // \ce{2H2 + O2 -> 2H2O}
import { typeset } from "../../site/shared/js/tex.js";
import { courseOf, dirOf, pageFile } from "./courses.mjs";
import { headingIds, stampIds } from "./html.mjs";

/** An article with its heading ids, before formulas are typeset. English, or the Turkish file of a course that keeps one. */
export function articleHtml(course, id, lang) {
  const html = readFileSync(join(dirOf(course), pageFile(course, id, lang)), "utf8");
  const turkish = course.layout === "runtime" && lang === "tr" && join(dirOf(course), "i18n/tr/pages", `${id}.html`);
  // a link to a section works in both languages: the translation takes the ids of the original, heading by heading
  return turkish && existsSync(turkish) ? stampIds(readFileSync(turkish, "utf8"), headingIds(html)) : stampIds(html);
}

const KATEX_CSS = '<link rel="stylesheet" href="../shared/vendor/katex/katex.min.css">';
const OWN_CSS = '<link rel="stylesheet" href="css/style.css">';
/** Courses whose formulas are typeset here, so their readers get them without running KaTeX in the browser. */
const TYPESET = { "web-scraping": { comma: true }, "machine-learning": { comma: true }, chemistry: { comma: true }, combinatorics: {}, finance: { comma: true }, "calculus-1": { comma: true }, "calculus-2": { comma: true }, "differential-equations": { comma: true }, java: { comma: true }, "data-structures": { comma: true }, "systems-programming": { comma: true }, cpp: { comma: true }, algorithms: { comma: true }, probability: { comma: true }, statistics: { comma: true }, "operations-research": { comma: true }, "operations-research-2": { comma: true }, "artificial-intelligence": { comma: true } };
function typesetPage(html, where, { comma = false }) {
  const warn = console.warn;
  console.warn = () => {}; // "No character metrics for 'ç'": the browser draws it from the fallback font, which is fine
  try {
    const kept = []; // code is shown as it stands: "\\(" in a Java string is no formula
    const text = html.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, (code) => `\uE000${kept.push(code) - 1}\uE001`);
    const [typed, count] = typeset(text, katex, where, { comma: comma && html.includes('<html lang="tr">') }); // throws on a TeX error, so a broken formula fails the build
    const out = typed.replace(/\uE000(\d+)\uE001/g, (_, i) => kept[i]);
    // the practice widgets typeset their solutions in the browser, so their pages need the stylesheet too
    return count || html.includes('data-widget="qbank"') ? out.replace(OWN_CSS, `${KATEX_CSS}\n${OWN_CSS}`) : html;
  } finally {
    console.warn = warn;
  }
}

/** The served form of a page. `path` is its place in the site: "database-systems/en/lab.html". */
export function servedPage(path, html) {
  const [first, ...rest] = path.split("/"), course = courseOf(first), up = "../".repeat(path.split("/").length - 1);
  if (course && rest[0] === "i18n") {
    const id = rest.at(-1).replace(/\.html$/, "");
    return articleHtml(course, id, "tr");
  }
  if (course) html = stampIds(html);
  if (TYPESET[course?.id]) html = typesetPage(html, path, TYPESET[course.id]);
  return html.replace("</head>", `<link rel="manifest" href="${up}manifest.webmanifest">\n<meta name="theme-color" content="${course ? course.accent[0] : "#33302b"}">\n</head>`);
}
