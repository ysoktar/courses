// Build the site into dist/ (or the folder given), exactly as GitHub Pages serves it: every address of scripts/lib/site.mjs, with flattened
// stylesheets, a version in the address of every script and stylesheet, the service worker's file lists and the zips.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { flattenCss, preloadModules, versionHtml, versionJs } from "./lib/assets.mjs";
import { COURSES, courseOf, ROOT } from "./lib/courses.mjs";
import { OFFLINE, offlineZip } from "./lib/offline.mjs";
import { siteFiles } from "./lib/site.mjs";

const OUT = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, "dist"), files = siteFiles(), text = new Map();

// the footer shows which version a reader has (useful for the installed app); the commit date keeps builds reproducible
let when = new Date();
try { when = new Date(execFileSync("git", ["log", "-1", "--format=%cI"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || when); } catch { /* not a git checkout */ }
const stamp = (locale) => when.toLocaleString(locale, { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const BUILD_INFO = "shared/js/build-info.js";
const buildInfo = `export const BUILD_DATE = ${JSON.stringify({ tr: stamp("tr-TR"), en: stamp("en-GB") })};\n`;

for (const [path, entry] of files) if (/\.(html|js|css|svg|json|webmanifest)$/.test(path)) text.set(path, String(await entry.read()));
text.set(BUILD_INFO, buildInfo);
const hash = createHash("sha256");
for (const path of [...text.keys()].sort()) hash.update(path).update("\0").update(text.get(path));
const version = hash.digest("hex").slice(0, 10);

const source = (path) => { if (!text.has(path)) throw new Error(`missing file: ${path}`); return text.get(path); };
const own = (path) => !path.startsWith("shared/vendor/") && !path.includes("/vendor/");
function published(path) {
  if (path.endsWith(".css") && own(path)) return flattenCss(path, source);
  if (path.endsWith(".js") && own(path) && !path.startsWith("shared/search/")) return versionJs(source(path), version);
  if (path.endsWith(".html") && !path.includes("/i18n/")) return versionHtml(preloadModules(path, source(path), source), version);
  return source(path);
}

rmSync(OUT, { recursive: true, force: true });
const write = (path, data) => { mkdirSync(dirname(join(OUT, path)), { recursive: true }); writeFileSync(join(OUT, path), data); return Buffer.byteLength(data); };
let bytes = 0;
const saved = Object.fromEntries(["", ...COURSES.map((c) => c.id)].map((k) => [k, []])); // what the service worker keeps
for (const [path, entry] of files) {
  if (path === "sw.js" || path.startsWith("shared/css/")) continue; // sw.js is written last; the stylesheets are flattened
  if (text.has(path)) bytes += write(path, published(path));
  else { mkdirSync(dirname(join(OUT, path)), { recursive: true }); copyFileSync(entry.file, join(OUT, path)); }
  if (path === "404.html" || /\/vendor\/mysql\/|LICENSE|\/og\.png$/.test(path)) continue;
  const course = courseOf(path.split("/")[0]) ?? COURSES.find((c) => path.startsWith(`shared/search/${c.id}-`));
  const versioned = /\.(js|css)$/.test(path) && !path.startsWith("shared/vendor/katex/fonts/");
  saved[course?.id ?? ""].push(versioned ? `${path}?v=${version}` : path);
}

write("sw.js", source("sw.js").replace('const VERSION = "dev";', `const VERSION = ${JSON.stringify(version)};`).replace("const FILES = {};", `const FILES = ${JSON.stringify(saved)};`));
for (const id of Object.keys(OFFLINE)) {
  const size = write(`${id}/${OFFLINE[id].zip}`, await offlineZip(id, new Map([...files].map(([p, e]) => [p, p.endsWith(".css") && own(p) ? { read: () => flattenCss(p, source) } : e])), new Map([[BUILD_INFO, buildInfo]])));
  console.log(`${OFFLINE[id].zip}: ${(size / 1024 / 1024).toFixed(1)} MB`);
}
console.log(`dist/: version ${version}, ${files.size} files, ${(bytes / 1024 / 1024).toFixed(1)} MB of text`);
if (!files.has("database-systems/vendor/mysql/mysql.wasm")) console.warn("The MySQL engine is missing, so the SQL boxes will not run: `npm run engine` (needs Go).");
