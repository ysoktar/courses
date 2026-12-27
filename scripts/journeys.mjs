// Walks through the built site as a reader would: search, quizzes, SQL boxes, exams, offline use, the downloadable
// copies. The steps live next to their course in courses/<course>/journeys.mjs, those of the platform in platform.journeys.mjs.
//   node scripts/journeys.mjs [--only <text in the name>]      run `npm run build` first
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { COURSES, ROOT } from "./lib/courses.mjs";
import { serve } from "./serve.mjs";

const { values: args } = parseArgs({ options: { only: { type: "string", default: "" } } });
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = join(ROOT, "verify-output");
mkdirSync(OUT, { recursive: true });

const list = [];
const add = (group, base, module) => { for (const [name, walk] of Object.entries(module.default)) if (`${group}: ${name}`.includes(args.only)) list.push({ name: `${group}: ${name}`, base, walk }); };
add("platform", "", await import("./platform.journeys.mjs"));
for (const { id } of COURSES) {
  const module = await import(`../courses/${id}/journeys.mjs`).catch((e) => { if (e.code === "ERR_MODULE_NOT_FOUND" && e.message.includes("journeys.mjs")) return null; throw e; });
  if (module) add(id, `${id}/`, module);
}
if (!list.length) throw new Error(`nothing is called ${args.only}`);

const server = await serve("dist"), origin = `http://localhost:${server.address().port}/courses/`, browser = await chromium.launch();
async function run({ name, base, walk }) {
  const errors = [], contexts = [], started = Date.now();
  /** Open an address of the course in a fresh profile; script errors fail the journey, except those that match `expected`. */
  const open = async (path, options = {}, expected = null) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 850 }, serviceWorkers: "block", reducedMotion: "reduce", ...options });
    contexts.push(context);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => errors.push(`error: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" && !/net::ERR_INTERNET_DISCONNECTED/.test(m.text()) && !expected?.test(m.text())) errors.push(`console: ${m.text()}`); });
    await page.goto(/^\w+:/.test(path) ? path : origin + base + path);
    return page;
  };
  try {
    await walk(open, { origin });
    if (errors.length) throw new Error(errors.join("\n"));
    console.log(`✓ ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
    return true;
  } catch (e) {
    const file = join(OUT, `${name.replace(/\W+/g, "-")}.png`);
    await contexts.at(-1)?.pages()[0]?.screenshot({ path: file }).catch(() => null);
    console.log(`✗ ${name}\n  ${[e.message, ...errors].join("\n  ")}\n  ${file}`);
    return false;
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
}
let failed = 0;
const queue = [...list];
await Promise.all(Array.from({ length: Math.min(6, 1 + availableParallelism()) }, async () => { while (queue.length) if (!await run(queue.shift())) failed++; }));
await browser.close();
server.close();
console.log(`${list.length - failed} of ${list.length} journeys pass`);
process.exitCode = failed ? 1 : 0;
