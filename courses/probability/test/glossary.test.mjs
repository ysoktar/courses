import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/probability/js/glossary-data.js";
import { NAV } from "../../../site/probability/js/nav.js";
import { matchTerms } from "../../../site/probability/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  const id = (tr) => TERMS.find((x) => x.tr === tr).id;
  assert.deepEqual(matchTerms("varyansların toplamı"), [id("Varyans")]);
  assert.deepEqual(matchTerms("Kovaryansı bulun"), [id("Kovaryans")]);
  assert.deepEqual(matchTerms("Bir masanın üstü"), []);
});
