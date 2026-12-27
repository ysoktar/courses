import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/chemistry/js/glossary-data.js";
import { NAV } from "../../../site/chemistry/js/nav.js";
import { matchTerms } from "../../../site/chemistry/js/lib/glossary.js";

test("terms: unique ids, both languages, a lesson page that exists", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && pages.has(x.page), x.id);
});
test("terms are found with Turkish endings and not inside other words", () => {
  assert.deepEqual(matchTerms("Mol kütlesini bilirseniz sınırlayıcı bileşeni bulursunuz."), ["mol-kutlesi", "sinirlayici"]);
  assert.deepEqual(matchTerms("Fotonun enerjisi"), ["foton"]);
  assert.deepEqual(matchTerms("Yükseltgenme basamağı artar"), ["yb"]);
  assert.deepEqual(matchTerms("molekül, moladan"), []);
});
