import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/artificial-intelligence/js/glossary-data.js";
import { NAV } from "../../../site/artificial-intelligence/js/nav.js";
import { matchTerms } from "../../../site/artificial-intelligence/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  const found = (text) => matchTerms(text).length;
  assert.equal(found("kabul edilebilir bir sezgiselin entropisi"), 3);
  assert.equal(found("Mutasyonu artırınca yantümcelere dokunulmaz"), 2);
  assert.equal(found("Bir masanın üstü"), 0);
});
