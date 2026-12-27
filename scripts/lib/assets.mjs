// Finishing touches of the published copy: one file per stylesheet, versioned addresses, early loading of modules.
import { posix } from "node:path";

const { dirname, join, normalize } = posix;

/** Put @import-ed stylesheets into the file, so a page needs one request. Addresses inside them are re-pointed. */
export function flattenCss(path, read, seen = new Set()) {
  return read(path).replace(/@import "([^"]+)";\n?/g, (_, rel) => {
    const file = normalize(join(dirname(path), rel));
    if (seen.has(file)) return "";
    seen.add(file);
    return flattenCss(file, read, seen).replace(/url\((?!["']?(?:data:|#|https?:))["']?([^"')]+)["']?\)/g, (_m, u) => `url(${posix.relative(dirname(path), join(dirname(file), u))})`);
  });
}

const IMPORT = /((?:\bfrom|\bimport)\s*\(?\s*)(["'])(\.{1,2}\/[^"'?]+\.js)\2/g;
/** Addresses of the modules a script imports statically. */
const importsOf = (path, src) => [...src.matchAll(IMPORT)].filter((m) => !m[1].includes("(")).map((m) => normalize(join(dirname(path), m[3])));

/** GitHub Pages lets browsers keep files for 10 minutes; a version in every address keeps old and new files apart. */
export const versionJs = (src, v) => src.replace(IMPORT, (_, pre, q, url) => `${pre}${q}${url}?v=${v}${q}`);
export const versionHtml = (html, v) => html
  .replace(/(\s(?:src|href)=")((?!https?:|data:|#)[^"?]+\.(?:js|css))"/g, (_, pre, url) => `${pre}${url}?v=${v}"`)
  .replace(/(<script type="module">)([\s\S]*?)(<\/script>)/g, (_, a, body, z) => a + versionJs(body, v) + z);

/** Name every module of the page in its head, so the browser fetches them together instead of discovering them one by one. */
export function preloadModules(path, html, read) {
  const todo = [], seen = new Set();
  for (const m of html.matchAll(/<script type="module" src="([^"]+)"/g)) todo.push(normalize(join(dirname(path), m[1])));
  const own = new Set(todo);
  for (const m of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) todo.push(...importsOf(path, m[1]));
  while (todo.length) { const f = todo.pop(); if (seen.has(f)) continue; seen.add(f); todo.push(...importsOf(f, read(f))); }
  const links = [...seen].filter((f) => !own.has(f)).sort().map((f) => `<link rel="modulepreload" href="${posix.relative(dirname(path), f)}">`);
  return links.length ? html.replace("</head>", `${links.join("\n")}\n</head>`) : html;
}
