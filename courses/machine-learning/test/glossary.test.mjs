import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/machine-learning/js/glossary-data.js";
import { NAV } from "../../../site/machine-learning/js/nav.js";
import { matchTerms } from "../../../site/machine-learning/js/lib/glossary.js";

test("terms: unique ids, both languages, pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  assert.deepEqual(matchTerms("Karar ağacının derinliği"), ["karar-agaci"]);
  assert.deepEqual(matchTerms("destek vektörleri"), ["destek-vektoru"]);
  assert.deepEqual(matchTerms("destek vektör makinesi"), ["svm"]);
  assert.deepEqual(matchTerms("Bir masanın üstü"), []);
});
