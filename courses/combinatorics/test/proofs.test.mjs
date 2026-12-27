import test from "node:test";
import assert from "node:assert/strict";
import { PROOFS } from "../../../site/combinatorics/js/proofs.js";
import { readProof, checkProof, DERIVED } from "../../../site/combinatorics/js/lib/proof.js";
import { parseSequent, entails, truthIn, freeVariables } from "../../../site/combinatorics/js/lib/logic.js";

for (const p of PROOFS) test(`proof ${p.id}: ${p.sequent}`, () => {
  const { sequent, rows } = readProof(p.text), r = checkProof(sequent, rows, { ban: p.ban });
  r.lines.forEach((l, i) => assert.ok(l.ok, `line ${i + 1} "${rows[i].f} : ${rows[i].r}": ${l.code}`));
  assert.ok(r.done);
  assert.ok(p.ban.every((b) => DERIVED.includes(b)));
});
test("what is proved also holds: truth tables for propositions, every world of two elements for predicates", () => {
  for (const p of PROOFS) {
    const { premises, goal } = parseSequent(p.sequent);
    if (p.page !== "quantifier-proofs") { assert.ok(entails(premises, goal).holds, p.sequent); continue; }
    if (p.id.startsWith("eq")) continue;
    const all = (f) => [f, ...[f.a, f.b].filter(Boolean).flatMap(all)], preds = [...new Set([...premises, goal].flatMap(all).filter((f) => f.op === "atom").map((f) => f.name))];
    for (let bits = 0; bits < 4 ** preds.length; bits++) for (let t = 0; t < 2; t++) {
      const world = { size: 2, rel: Object.fromEntries(preds.map((n, i) => [n, (e) => (bits >> (2 * i + e)) & 1])), fun: { t: () => t } };
      if (premises.every((f) => truthIn(world, f))) assert.ok(truthIn(world, goal), p.sequent);
    }
    assert.deepEqual(freeVariables(goal), []);
  }
});
test("the proofs shown on the pages are those of proofs.js", async () => {
  const { readdirSync, readFileSync } = await import("node:fs"), { proofHtml } = await import("../../../site/combinatorics/js/lib/proof-html.js"), dir = new URL("../../../site/combinatorics/", import.meta.url);
  let shown = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) {
    let html = readFileSync(new URL(f, dir), "utf8");
    for (const p of PROOFS) { const parts = html.split(proofHtml(p.text, f.endsWith(".en.html"))); shown += parts.length - 1; html = parts.join(""); }
    const rest = html.match(/<div class="proof"/g)?.length ?? 0, faulty = f.startsWith("quantifier-proofs") ? 1 : 0; // the “what is wrong?” box shows a faulty proof
    assert.equal(rest, faulty, `${f}: ${rest} proofs that are not in proofs.js`);
  }
  assert.ok(shown > 40, `${shown} proofs on the pages`);
});
