// The questions of the generator, and what their programs really do: many programs go into one file, each in a namespace of its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DRILLS } from "../../../site/cpp/js/drill-data.js";
import { TOOLS } from "../../../site/cpp/js/widgets.js";
import { NAV } from "../../../site/cpp/js/nav.js";
import { randomFrom } from "../../../site/shared/js/practice.js";
import { questionTests } from "../../../test/drills.mjs";
import { each, real } from "../scripts/record.mjs";

const HEAD = "#include <bits/stdc++.h>\n", LESS = ["any", "array", "concepts", "iostream", "memory", "string", "vector"].map((x) => `#include <${x}>\n`).join(""), asks = new Map(), prints = new Map();
questionTests({ course: "cpp", DRILLS, TOOLS, NAV, draws: 60, look: (q, name, k) => {
  if (q.prints && k < 14) prints.set(q.prints.d + q.prints.b, { ...q.prints, name });
} });
let seed = 11; const r = randomFrom(() => (seed = (seed * 48271) % 2147483647) / 2147483647);
for (const x of DRILLS) for (let k = 0; k < 25; k++) for (const [d, b, ok] of x.make(r).compiles ?? []) asks.set(d + b, { d, b, ok, name: x.name });

const unit = (l, head = HEAD) => head + l.map((p, i) => `${(/^#define (\w+)/.exec(p.d) ?? []).slice(1).map((m) => `#undef ${m}\n`).join("")}namespace n${i} {\n${p.d}\nvoid run() {\n${p.b}\n}\n}`).join("\n") + `\nint main() {\n${l.map((_, i) => `  n${i}::run(); std::cout << "\\x01";`).join("\n")}\n}\n`;
const tidy = (s) => s.trim().replace(/ +/g, " ");
const chunks = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n));
test("every program prints the answer marked as right", async () => {
  const wrong = []; assert.ok(prints.size > 300, `${prints.size} programs`);
  await each(chunks([...prints.values()], 45), async (l) => {
    const r = await real([["main.cpp", unit(l)]], { flags: "-w" }); if (!r.ok) { wrong.push(r.text); return; }
    r.out.split("\x01").slice(0, -1).forEach((o, i) => { if (tidy(o) !== tidy(l[i].out)) wrong.push(`${l[i].name}: ${tidy(o)} ≠ ${l[i].out}\n${l[i].d}\n${l[i].b}`); });
  });
  assert.deepEqual(wrong, []);
});
test("what compiles and what does not", async () => {
  const wrong = [], good = [...asks.values()].filter((x) => x.ok), bad = [...asks.values()].filter((x) => !x.ok); assert.ok(good.length > 15 && bad.length > 10);
  await each([good, ...bad.map((x) => [x])], async (l) => { const r = await real([["main.cpp", unit(l, LESS)]], { flags: "-fsyntax-only" }); if (r.ok !== l[0].ok && !(r.code === 127)) wrong.push(l[0].ok ? r.text : `${l[0].name}: compiles: ${l[0].b}`); });
  assert.deepEqual(wrong, []);
});
