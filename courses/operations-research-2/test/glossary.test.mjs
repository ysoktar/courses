import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/operations-research-2/js/glossary-data.js";
import { NAV } from "../../../site/operations-research-2/js/nav.js";
import { matchTerms } from "../../../site/operations-research-2/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  const found = (text) => matchTerms(text).length;
  assert.equal(found("dallanıp budanan düğümler"), 3);
  assert.equal(found("gevşetmenin üst sınırı"), 2);
  assert.equal(found("Bir masanın üstü"), 0);
});
