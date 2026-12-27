// The whole site as a list of addresses: everything in site/ plus what is generated or installed. The dev server answers
// from this list; the build writes it to disk.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { COURSES, languagesOf, SITE } from "./courses.mjs";
import { servedPage } from "./pages.mjs";
import { searchScript } from "./search-index.mjs";
import { vendorFiles } from "./vendor.mjs";

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** Map: address → { read(): Buffer | string | Promise<string>, file?: the file it comes from unchanged } */
export function siteFiles() {
  const out = new Map();
  for (const file of walk(SITE)) {
    const path = relative(SITE, file).split(sep).join("/");
    out.set(path, path.endsWith(".html") && path !== "404.html" ? { read: () => servedPage(path, readFileSync(file, "utf8")) } : { file, read: () => readFileSync(file) });
  }
  for (const [path, from] of Object.entries(vendorFiles())) out.set(path, typeof from === "function" ? { read: from } : { file: from, read: () => readFileSync(from) });
  for (const course of COURSES) for (const lang of languagesOf(course)) out.set(`shared/search/${course.id}-${lang}.js`, { read: () => searchScript(course, lang) });
  return out;
}
