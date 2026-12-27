import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/data-structures/js/glossary-data.js";
import { NAV } from "../../../site/data-structures/js/nav.js";
import { matchTerms } from "../../../site/data-structures/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  assert.deepEqual(matchTerms("Yığıttan çıkar"), ["yigit"]);
  assert.deepEqual(matchTerms("Kuyruğa girer"), ["kuyruk"]);
  assert.deepEqual(matchTerms("İkili arama ağacında"), ["arama-agaci"]);
  assert.deepEqual(matchTerms("çevrimiçi, kökten farklı"), ["kok"]);
});
