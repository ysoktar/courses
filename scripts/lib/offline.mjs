// The downloadable copy of a course: a zip that opens with a double click on index.html, without a server. Browsers refuse
// ES modules on file:// pages, so all modules of the course go into one classic script, and each page runs its part of it.
import { posix } from "node:path";
import { build } from "esbuild";
import { courseOf, ONLINE, SITE } from "./courses.mjs";
import { zip } from "./zip.mjs";

const online = (id) => `${ONLINE}${id}/`;
/** Courses with a downloadable copy. The zip keeps the name its page has always linked to. */
export const OFFLINE = {
  "machine-learning": {
    zip: "yapay-ogrenme-site.zip", folder: "yapay-ogrenme",
    files: { "BENİOKU-README.txt": `Yapay Öğrenme çalışma sitesi (çevrimdışı kopya)
================================================

Klasörün içindeki index.html dosyasını çift tıklayın. Site tarayıcıda açılır ve internet gerektirmez.
İngilizce sürüm için sağ üstteki EN düğmesini kullanın.
"Çalıştım" işaretleri ve alıştırma skorları bu kopyada ayrı saklanır; çevrimiçi sitedekiler buraya gelmez.

Machine Learning study site (offline copy)
==========================================

Double-click index.html in this folder. The site opens in your browser and needs no internet connection.
For the English version, use the EN button at the top right.
"Studied" marks and practice scores are stored separately in this copy; the ones from the online site do not carry over.
` },
  },
  "parallel-computing": {
    zip: "parallel-computing-site.zip", folder: "parallel-computing",
    files: {
      "README.txt": `Paralel Hesaplama · BİL 455/533 (TR/EN)

TR
- Bilgisayar: ZIP'i açın ve index.html'e çift tıklayın. İnternet ve kurulum gerekmez.
- Android/iPhone: telefonda HTML dosyası açmak güvenilir değildir. Bunun yerine siteyi bir kez internetle
  Chrome'da açın (${online("parallel-computing")}), menüden "Uygulamayı yükle" / "Ana ekrana ekle"
  deyin; ana sayfadaki kutu "bu cihazda" deyince ders internetsiz çalışır.
- start.sh / start-windows.bat sadece kod örneklerini yerel derleyiciyle çalıştırmak isterseniz gerekir
  (Python 3 ile http://localhost:8455 adresinde açar).

EN
- Computer: unzip and double-click index.html. No internet or installation needed.
- Android/iPhone: opening HTML files on a phone is unreliable. Instead open the site once online in Chrome
  (${online("parallel-computing")}) and choose "Install app" / "Add to Home screen"; once the box on
  the home page says the course is on this device, it works without internet.
- start.sh / start-windows.bat are only needed to run the code samples with a local compiler (they serve the
  site at http://localhost:8455 with Python 3).
`,
      "start.sh": `#!/bin/sh
# Serves the site at http://localhost:8455 and opens it. Stop with Ctrl+C.
cd "$(dirname "$0")"
URL=http://localhost:8455/index.html
( sleep 1; (xdg-open "$URL" || open "$URL") >/dev/null 2>&1 ) &
python3 -m http.server 8455 --bind 127.0.0.1 || python -m http.server 8455 --bind 127.0.0.1
`,
      "start-windows.bat": ["@echo off", "rem Serves the site at http://localhost:8455 and opens it. Close this window to stop.", 'cd /d "%~dp0"', 'start "" http://localhost:8455/index.html',
        "python -m http.server 8455 --bind 127.0.0.1 || py -m http.server 8455 --bind 127.0.0.1", "pause", ""].join("\r\n"),
    },
  },
};

const MODULE = /<script type="module"(?: src="([^"]+)")?>([\s\S]*?)<\/script>\n?/g;
const FROM = /import\s*(?:\{([^}]*)\}\s*from\s*)?["']([^"']+)["'];?/g;
const GLOBAL = "COURSE_MODULES";

/**
 * Module scripts of a page → calls into the bundle, in the same order. `need` collects the modules the bundle must offer.
 * PAGE_START runs at the end of the deferred bundle, which is when the browser would run module scripts.
 */
function classicPage(path, html, need) {
  const calls = [], up = "../".repeat(path.split("/").length - 1) || "";
  const at = (spec) => { const f = posix.normalize(posix.join(posix.dirname(path), spec)); need.add(f); return `${GLOBAL}[${JSON.stringify(f)}]()`; };
  const out = html.replace(MODULE, (_, src, body) => {
    const code = src ? `${at(src)};` : body.replace(FROM, (_m, names, spec) => (names ? `const {${names.replace(/([\w$]+)\s+as\s+([\w$]+)/g, "$1: $2")}} = ${at(spec)};` : `${at(spec)};`));
    if (/\b(?:import|export)\b\s*[\w{*"'(]/.test(code)) throw new Error(`${path}: module syntax the offline copy cannot carry over`);
    calls.push(`{ ${code.trim()} }`);
    return "";
  });
  if (!calls.length) return html;
  return out.replace("</head>", `<script>globalThis.PAGE_START = () => { ${calls.join("\n")} };</script>\n<script defer src="${up}course.js"></script>\n</head>`)
    .replace(/<link rel="manifest"[^>]*>\n/, "").replace(/<!-- online-only -->[\s\S]*?<!-- \/online-only -->\n?/g, "");
}

/**
 * @param {string} id      the course
 * @param {Map<string, {read: () => any}>} files  the site as it is published, without versions in the addresses
 * @param {Map<string, string>} written  modules whose text the build changed (path → text), such as the version date
 */
export async function offlineZip(id, files, written = new Map()) {
  const { folder, files: extra } = OFFLINE[id], course = courseOf(id), need = new Set(), out = new Map();
  for (const [path, entry] of files) {
    const mine = path.startsWith(`${id}/`), shared = /^shared\/(?:js\/boot\.js|vendor\/katex\/)/.test(path) || path.startsWith(`shared/search/${id}-`);
    if (!mine && !shared) continue;
    if (path.startsWith("shared/vendor/") && id !== "machine-learning") continue;
    if (mine && /\.js$/.test(path)) continue; // in the bundle
    const data = await entry.read();
    out.set(path, path.endsWith(".html") ? classicPage(path, String(data), need) : data);
  }
  const { outputFiles } = await build({
    stdin: { contents: `globalThis.${GLOBAL} = {${[...need].map((f) => `${JSON.stringify(f)}: () => require(${JSON.stringify(`./${f}`)})`).join(",")}};\nPAGE_START();`, resolveDir: SITE, loader: "js" },
    bundle: true, format: "iife", minify: true, write: false, target: "es2022", legalComments: "none",
    define: { "globalThis.OFFLINE_COPY": "true" }, logOverride: { "empty-import-meta": "silent" },
    plugins: [{ name: "written", setup: (b) => b.onLoad({ filter: /\.js$/ }, ({ path }) => { const text = written.get(path.slice(SITE.length + 1).split("\\").join("/")); return text === undefined ? undefined : { contents: text, loader: "js" }; }) }],
  });
  out.set("course.js", outputFiles[0].contents);
  out.set("index.html", `<!doctype html>\n<html lang="tr">\n<meta charset="utf-8">\n<title>${course.title}</title>\n<meta http-equiv="refresh" content="0; url=${id}/index.html">\n<p><a href="${id}/index.html">${course.title} · ${course.title_en}</a></p>\n</html>\n`);
  for (const [name, text] of Object.entries(extra)) out.set(name, text);
  return zip([...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, data]) => ({ name: `${folder}/${name}`, data: Buffer.from(data), executable: name.endsWith(".sh") })));
}
