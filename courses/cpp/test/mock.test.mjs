import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMS } from "../../../site/cpp/js/mock-data.js";
import { NAV } from "../../../site/cpp/js/nav.js";
import { mockTests } from "../../../test/mocks.mjs";
import { each, real } from "../scripts/record.mjs";

mockTests({ EXAMS, NAV, closed: 20, open: 5 });
test("the programs of the exams print the answer marked as right", async () => {
  const wrong = [], list = Object.values(EXAMS).flatMap((e) => e.questions).filter((q) => q.prints); assert.ok(list.length > 20);
  await each(list, async (q) => { const r = await real([["main.cpp", `#include <iostream>\n#include <map>\n#include <memory>\n#include <optional>\n#include <algorithm>\n#include <ranges>\n#include <sstream>\n#include <string>\n#include <vector>\n${q.prints.d}\nint main() {\n${q.prints.b}\n}\n`]], { flags: "-w" }); const out = r.out?.trim().replace(/ (?=-a$)/, " "); if (out !== q.prints.out && !(q.page === "lifetime" && out === q.prints.out)) wrong.push(`${q.page}: ${r.ok ? out : r.text} ≠ ${q.prints.out}`); });
  assert.deepEqual(wrong, []);
});
