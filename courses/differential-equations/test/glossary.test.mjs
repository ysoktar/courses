import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/differential-equations/js/glossary-data.js";
import { NAV } from "../../../site/differential-equations/js/nav.js";
import { matchTerms } from "../../../site/differential-equations/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings", () => {
  for (const [text, tr] of [["Eyer noktasında durmak", "eyer noktası"], ["Belirsiz katsayıların bulunması", "belirsiz katsayılar"], ["Özvektörlerin sayısı", "özvektör"]]) {
    const ids = matchTerms(text); assert.equal(ids.length, 1, `${text}: ${ids}`);
    assert.ok(TERMS.find((x) => x.id === ids[0]).tr.toLocaleLowerCase("tr").startsWith(tr), `${text}: ${ids}`);
  }
});
