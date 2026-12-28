import { test } from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../../../site/psychology/js/glossary-data.js";
import { NAV } from "../../../site/psychology/js/nav.js";
import { matchTerms } from "../../../site/psychology/js/lib/glossary.js";

test("terms: unique ids, both languages, lesson pages that exist", () => {
  const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id)));
  assert.equal(new Set(TERMS.map((x) => x.id)).size, TERMS.length); assert.equal(new Set(TERMS.map((x) => x.en)).size, TERMS.length);
  for (const x of TERMS) assert.ok(x.tr && x.en && x.d && x.e && [x.page, ...(x.on ?? [])].every((p) => pages.has(p)), x.id);
});
test("terms are found with Turkish endings, and the longer term wins", () => {
  for (const [text, id] of [["Hipokampusun görevi", "hippocampus"], ["hipotalamustan", "hypothalamus"], ["talamusa", "thalamus"], ["koşulsuz uyarıcıyı", "ucs"], ["koşullu uyarıcının", "cs"], ["koşullu pekiştireçler", "conditioned-reinforcer"], ["parasempatik bölüm", "parasympathetic"], ["fMRI", "fmri"], ["kendiliğinden geri gelme", "spontaneous-recovery"], ["çalışma belleğinin", "working-memory"]]) assert.deepEqual(matchTerms(text), [id], text);
});
