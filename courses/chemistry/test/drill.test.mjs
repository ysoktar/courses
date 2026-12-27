// Every question type, many times: sensible numbers, a solution that ends in the answer, and an answer check that works.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DRILLS } from "../../../site/chemistry/js/drill-data.js";
import { accepts, randomFrom } from "../../../site/shared/js/practice.js";
import { NAV } from "../../../site/chemistry/js/nav.js";
import { fmt, fix, parseNum } from "../../../site/chemistry/js/lib/ui.js";
import { countElectrons, MOLECULES } from "../../../site/chemistry/js/tools/lewis.js";
import { HESS, hessNet } from "../../../site/chemistry/js/tools/energy.js";
import { countAtoms } from "../../../site/chemistry/js/tools/solid.js";
import { phaseAt } from "../../../site/chemistry/js/tools/solution.js";
import { buildCell } from "../../../site/chemistry/js/tools/cell.js";
import { solubility } from "../../../site/chemistry/js/tools/reactions.js";
import { TOOLS } from "../../../site/chemistry/js/widgets.js";

const lcg = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

test("practice questions: every topic with calculations has some", () => {
  const pages = new Set(DRILLS.map((d) => d.page)), lessons = NAV.flatMap((p) => p.items.filter((it) => it.num).map((it) => it.id));
  assert.deepEqual(lessons.filter((id) => !pages.has(id)), ["aqueous", "electrons", "bonding"]);
});
for (const [i, d] of DRILLS.entries()) test(`practice: ${d.name}`, () => {
  const r = randomFrom(lcg(1 + i * 97)), seen = new Set();
  for (let k = 0; k < 200; k++) {
    const q = d.make(r);
    seen.add(q.q);
    assert.ok(Number.isFinite(q.answer), q.q);
    assert.doesNotMatch(q.q + q.steps.join(), /NaN|undefined|Infinity|∞/, q.q);
    assert.ok(accepts(q, q.answer) && !accepts(q, q.answer + Math.abs(q.answer) * 0.2 + 0.5), q.q);
    // a reader who follows the steps and types the rounded result is right
    const shown = q.steps.join(" ").match(/[−-]?\d+(?:,\d+)?(?: × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g).map((s) => parseNum(s.replace(/ /g, "")));
    assert.ok(shown.some((x) => accepts(q, x)), `${q.q} → ${q.answer}: ${q.steps.join(" | ")}`);
  }
  assert.ok(seen.size > 5, `${seen.size} different questions`);
});

test("numbers are written and read the Turkish way", () => {
  assert.equal(fmt(6.022e23, 4), "6,022 × 10²³");
  assert.equal(fmt(0.0821, 3), "0,0821");
  assert.equal(fmt(1234.5, 3), "1235");
  assert.equal(fmt(-0.5, 2), "−0,50");
  assert.equal(fix(-0.001, 2), "0,00");
  for (const [s, v] of [["0,082", 0.082], ["1,8e-5", 1.8e-5], ["1,8x10^-5", 1.8e-5], ["6,022×10²³", 6.022e23], ["1,8×10⁻⁵", 1.8e-5], ["−3", -3]]) assert.equal(parseNum(s), v, s);
  for (const s of ["", "abc", "1,2,3"]) assert.ok(Number.isNaN(parseNum(s)), s);
});

test("Lewis structures: every electron is accounted for", () => {
  for (const name of Object.keys(MOLECULES)) {
    const { V, P, used, around, formal } = countElectrons(name), m = MOLECULES[name], q = name.includes("^") ? Number(name.match(/\^(\d*)/)[1] || 1) * (name.endsWith("+") ? 1 : -1) : 0;
    assert.equal(used, V, name);
    assert.equal(formal.reduce((a, b) => a + b, 0), q, name);
    m.atoms.forEach(([s], i) => { if (!(m.expanded && i === 0)) assert.equal(around[i], s === "H" ? 2 : 8, `${name}: ${s}`); });
    if (!m.expanded) assert.equal(P / 2, m.bonds.reduce((s, b) => s + b[2], 0), name);
  }
});
test("Hess puzzles add up to their targets", () => {
  for (const { target, steps, answer } of HESS) {
    const got = hessNet(steps.map(([e], i) => [e, answer[i]])).sort(), want = hessNet([[target[0], 1]]).sort();
    assert.deepEqual(got, want, target[0]);
    assert.ok(Math.abs(steps.reduce((s, [, H], i) => s + H * answer[i], 0) - target[1]) < 0.35, target[0]);
  }
});
test("unit cells hold whole formula units", () => {
  assert.deepEqual(countAtoms("sc"), [1, 0]);
  assert.deepEqual(countAtoms("bcc"), [2, 0]);
  assert.deepEqual(countAtoms("fcc"), [4, 0]);
  assert.deepEqual(countAtoms("nacl"), [4, 4]);
  assert.deepEqual(countAtoms("cscl"), [1, 1]);
  assert.deepEqual(countAtoms("zns"), [4, 4]);
});
test("phases of water and carbon dioxide", () => {
  for (const [id, T, P, want] of [["water", 25, 1, "liquid"], ["water", -10, 1, "solid"], ["water", 110, 1, "gas"], ["water", -10, 0.0001, "gas"], ["water", 400, 300, "super"], ["water", -5, 900, "liquid"], ["co2", 25, 1, "gas"], ["co2", -100, 1, "solid"], ["co2", 20, 100, "liquid"], ["co2", -50, 900, "solid"], ["co2", 40, 100, "super"]]) assert.equal(phaseAt(id, T, P), want, `${id} ${T} ${P}`);
});
test("cells: the anode is found, concentration cells work", () => {
  const c = buildCell("Zn", 1, "Cu", 1);
  assert.equal(c.an[0], "Zn");
  assert.ok(Math.abs(c.E - 1.103) < 1e-9);
  const a = buildCell("Al", 1, "Ag", 1);
  assert.deepEqual([a.n, a.kc, a.ka], [3, 3, 1]);
  const conc = buildCell("Cu", 0.01, "Cu", 1);
  assert.equal(conc.an[1], 0.01);
  assert.ok(Math.abs(conc.E - 0.0592) < 1e-3);
});
test("solubility rules", () => {
  for (const [c, a, ok] of [["Ag^+", "Cl^-", false], ["Na^+", "PO4^3-", true], ["Ba^2+", "SO4^2-", false], ["Pb^2+", "NO3^-", true], ["Cu^2+", "OH^-", false], ["Mg^2+", "SO4^2-", true], ["NH4^+", "CO3^2-", true]]) assert.equal(solubility(c, a)[0], ok, c + a);
});
test("every tool named on a page exists", async () => {
  const { readdirSync, readFileSync } = await import("node:fs"), dir = new URL("../../../site/chemistry/", import.meta.url), used = new Set();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) for (const [, w] of readFileSync(new URL(f, dir), "utf8").matchAll(/data-widget="([^"]+)"/g)) { assert.ok(TOOLS[w], `${f}: ${w}`); used.add(w); }
  assert.deepEqual(Object.keys(TOOLS).filter((w) => !used.has(w)), []);
});
