// Everything on the pages that runs: exercises, counted programs, trees of calls, tool names and first inputs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ALGORITHMS } from "../../../site/algorithms/js/lib/all.js";
import { callTree } from "../../../site/algorithms/js/lib/calls.js";
import { COUNTERS } from "../../../site/algorithms/js/lib/counter.js";
import { check, measure } from "../../../site/algorithms/js/lib/count.js";
import { parse } from "../../../site/algorithms/js/lang/parse.js";

const dir = new URL("../../../site/algorithms/", import.meta.url), plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\u200b/g, "");
const attrs = (s) => Object.fromEntries([...s.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, plain(v)]));
for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) test(f, () => {
  const html = readFileSync(new URL(f, dir), "utf8"), names = new Set();
  for (const [, a, body] of html.matchAll(/<div (data-widget="pseudo"[^>]*)>([\s\S]*?)<\/div>/g)) {
    const { name } = attrs(a), [start, tests, solution] = ["start", "tests", "solution"].map((c) => plain(new RegExp(`<pre class="${c}">([\\s\\S]*?)</pre>`).exec(body)[1]));
    assert.ok(!names.has(name), name); names.add(name);
    const bad = check(solution, tests).filter((x) => !x.ok); assert.deepEqual(bad, [], `${name}: the solution`);
    assert.ok(check(start, tests).some((x) => !x.ok), `${name}: the first text already passes`);
  }
  for (const [, a, body] of html.matchAll(/<div (data-widget="(?:count|calls)"[^>]*)><pre>([\s\S]*?)<\/pre>/g)) {
    const o = attrs(a), code = plain(body);
    if (o.widget === "calls") callTree(code, o.call, { memo: o.memo }); else for (const n of [1, 2, 8, 32]) assert.ok(measure(code, o.call ?? "F(n)", { n }).steps > 0);
  }
  for (const [, a, body] of html.matchAll(/<pre (data-name="[^>]*data-call="[^>]*)>([\s\S]*?)<\/pre>/g)) assert.ok(measure(plain(body), attrs(a).call).steps > 0, a);
  for (const [, body] of html.matchAll(/<pre class="jcode[^"]*"[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)) { const src = plain(body.replace(/<\/span><span class="jl/g, "</span>\n<span class=\"jl")); if (/^\w+\(/.test(src.trim()) && !/…/.test(src)) parse(src); }
  for (const [, a] of html.matchAll(/<div (data-widget="(?:algo|fill)"[^>]*)>/g)) { const { name } = attrs(a); if (name) assert.ok(ALGORITHMS[name], name); }
  for (const [, a] of html.matchAll(/<div (data-widget="counter"[^>]*)>/g)) for (const k of (attrs(a).kinds ?? "").split(",").filter(Boolean)) assert.ok(COUNTERS[k], k);
});
