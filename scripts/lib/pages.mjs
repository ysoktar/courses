// From a page in site/ to the page that is served: heading ids, typeset formulas, app links. The build and the dev server
// both go through here, so what you see while editing is what gets published.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { typeset } from "../../site/machine-learning/js/lib/tex.js";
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
/** The machine-learning pages are typeset here, so their readers get formulas without running KaTeX in the browser. */
function typesetPage(html, where) {
  const warn = console.warn;
  console.warn = () => {}; // "No character metrics for 'ç'": the browser draws it from the fallback font, which is fine
  try {
    const [out, count] = typeset(html, katex, where); // throws on a TeX error, so a broken formula fails the build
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
  if (course?.id === "machine-learning") html = typesetPage(html, path);
  return html.replace("</head>", `<link rel="manifest" href="${up}manifest.webmanifest">\n<meta name="theme-color" content="${course ? course.accent[0] : "#33302b"}">\n</head>`);
}
