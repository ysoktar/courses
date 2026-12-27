// Files the site serves that are installed or built outside site/: libraries from npm and the MySQL engine.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./courses.mjs";

const npm = (...p) => join(ROOT, "node_modules", ...p);
export const ENGINE = join(ROOT, "courses/database-systems/engine/dist");

/** Path in the site → file on disk, or a function that makes the content. */
export function vendorFiles() {
  const katex = npm("katex/dist"), out = {
    "shared/vendor/d3.min.js": npm("d3/dist/d3.min.js"),
    "shared/vendor/D3-LICENSE.txt": npm("d3/LICENSE"),
    "shared/vendor/katex/katex.min.js": join(katex, "katex.min.js"),
    "shared/vendor/katex/katex.min.css": join(katex, "katex.min.css"),
    "shared/vendor/katex/auto-render.min.js": join(katex, "contrib/auto-render.min.js"),
    "shared/vendor/katex/LICENSE.txt": npm("katex/LICENSE"),
  };
  for (const f of readdirSync(join(katex, "fonts"))) if (f.endsWith(".woff2")) out[`shared/vendor/katex/fonts/${f}`] = join(katex, "fonts", f);
  // The database of every SQL box is go-mysql-server compiled to WebAssembly. engine.json names it by its content: the
  // browser keeps the downloaded engine under this hash, so a new deploy downloads it again only when the engine changed.
  const wasm = join(ENGINE, "mysql.wasm");
  if (existsSync(wasm)) {
    out["database-systems/vendor/mysql/mysql.wasm"] = wasm;
    out["database-systems/vendor/mysql/wasm_exec.js"] = join(ENGINE, "wasm_exec.js");
    out["database-systems/vendor/mysql/engine.json"] = () => {
      const bytes = readFileSync(wasm);
      return `${JSON.stringify({ hash: createHash("sha256").update(bytes).digest("hex").slice(0, 16), bytes: bytes.length })}\n`;
    };
  }
  return out;
}
