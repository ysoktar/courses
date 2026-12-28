import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/calculus-2/js/glossary-data.js";
import { NAV } from "../../../site/calculus-2/js/nav.js";
import { matchTerms } from "../../../site/calculus-2/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings", () => {
  for (const [text, tr] of [["Eyer noktasında durmak", "eyer noktası"], ["Kabuk yönteminin adımları", "kabuk yöntemi"], ["Kısmi türevlerin sırası", "kısmi türev"]]) {
    const ids = matchTerms(text); assert.equal(ids.length, 1, `${text}: ${ids}`);
    assert.ok(TERMS.find((x) => x.id === ids[0]).tr.toLocaleLowerCase("tr").startsWith(tr), `${text}: ${ids}`);
  }
});
