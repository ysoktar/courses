import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/statistics/js/glossary-data.js";
import { NAV } from "../../../site/statistics/js/nav.js";
import { matchTerms } from "../../../site/statistics/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  assert.deepEqual(matchTerms("medyanların farkı"), ["medyan"]);
  assert.deepEqual(matchTerms("Birleştirilmiş varyansı bulun"), ["birlestirilmis-varyans"]);
  assert.deepEqual(matchTerms("Doğrusal model"), []);
  assert.deepEqual(matchTerms("Bir masanın üstü"), []);
});
