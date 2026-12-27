// Local web server.
//   npm run dev     serves site/ as the build would publish it; edits show on reload
//   npm start       builds, then serves dist/
import { createServer } from "node:http";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { ROOT } from "./lib/courses.mjs";
import { siteFiles } from "./lib/site.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm", ".zip": "application/zip", ".txt": "text/plain; charset=utf-8", ".cu": "text/plain; charset=utf-8", ".cpp": "text/plain; charset=utf-8",
};

/** @param {"site" | "dist"} what */
export function serve(what, port = 0) {
  const dist = join(ROOT, "dist");
  const find = (path) => {
    if (what === "site") return siteFiles().get(path);
    const file = join(dist, normalize(path));
    return file.startsWith(dist) && existsSync(file) && statSync(file).isFile() ? { file } : undefined;
  };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "");
    if (path.startsWith("courses/")) path = path.slice("courses/".length); // the address on GitHub Pages
    if (path === "" || path.endsWith("/")) path += "index.html";
    try {
      const found = find(path);
      if (!found) {
        const page = find("404.html"); // as GitHub Pages does
        res.writeHead(404, { "content-type": TYPES[".html"] }).end(page ? readFileSync(page.file) : "404");
        return;
      }
      const head = { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-cache" };
      if (found.file) { res.writeHead(200, { ...head, "content-length": statSync(found.file).size }); createReadStream(found.file).pipe(res); }
      else { const body = await found.read(); res.writeHead(200, head).end(body); }
    } catch (e) {
      console.error(`${path}: ${e.message}`);
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end(e.stack);
    }
  });
  return new Promise((ok) => { server.listen(port, () => ok(server)); });
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const what = process.argv[2] === "dist" ? "dist" : "site";
  const server = await serve(what, Number(process.env.PORT) || 8000);
  console.log(`Serving ${what}/ at http://localhost:${server.address().port}/`);
}
