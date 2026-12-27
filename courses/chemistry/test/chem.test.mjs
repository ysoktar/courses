// The calculations of the chemistry course, checked against worked answers and tabulated values.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../../../site/chemistry/js/lib/chem.js";
import { ELEMENTS, elementOf, configuration, ionConfiguration, shorthand, orbitals, isException } from "../../../site/chemistry/js/lib/elements.js";

const near = (got, want, rel = 0.005) => assert.ok(Math.abs(got - want) <= Math.abs(want) * rel, `${got} ≉ ${want}`);

test("periodic table: 118 elements in their places", () => {
  assert.equal(ELEMENTS.length, 118);
  assert.equal(new Set(ELEMENTS.map((e) => e.symbol)).size, 118);
  for (const e of ELEMENTS) assert.ok(e.tr && e.en && e.mass > 0 && e.period <= 7, e.symbol);
  const at = (s) => { const e = elementOf(s); return [e.z, e.period, e.group, e.block]; };
  assert.deepEqual(at("Fe"), [26, 4, 8, "d"]);
  assert.deepEqual(at("Br"), [35, 4, 17, "p"]);
  assert.deepEqual(at("Lu"), [71, 6, 3, "d"]);
  assert.deepEqual(at("Yb"), [70, 6, null, "f"]);
  assert.deepEqual(at("Au"), [79, 6, 11, "d"]);
  assert.deepEqual(at("Og"), [118, 7, 18, "p"]);
  assert.deepEqual(at("He"), [2, 1, 18, "s"]);
  // one place holds one element
  const taken = ELEMENTS.filter((e) => e.group).map((e) => `${e.period}/${e.group}`);
  assert.equal(new Set(taken).size, taken.length);
});

test("electron configurations: filling order, exceptions, ions, Hund", () => {
  const text = (list) => { const { core, rest } = shorthand(list); return `${core ? `[${core}]` : ""}${rest.map(([s, n]) => s + n).join(" ")}`; };
  assert.equal(text(configuration(26)), "[Ar]3d6 4s2");
  assert.equal(text(configuration(24)), "[Ar]3d5 4s1");
  assert.equal(text(configuration(47)), "[Kr]4d10 5s1");
  assert.equal(text(configuration(46)), "[Kr]4d10");
  assert.equal(text(configuration(82)), "[Xe]4f14 5d10 6s2 6p2");
  assert.equal(text(ionConfiguration(26, 2)), "[Ar]3d6");
  assert.equal(text(ionConfiguration(26, 3)), "[Ar]3d5");
  assert.equal(text(ionConfiguration(17, -1)), "[Ne]3s2 3p6");
  assert.equal(text(ionConfiguration(50, 2)), "[Kr]4d10 5s2");
  assert.deepEqual(orbitals("p", 4), [2, 1, 1]);
  assert.ok(isException(29) && !isException(30));
  for (const e of ELEMENTS) assert.equal(configuration(e.z).reduce((s, [, n]) => s + n, 0), e.z, e.symbol);
});

test("formulas: groups, hydrates, charges, errors", () => {
  assert.deepEqual([...C.parseFormula("Ca3(PO4)2").atoms], [["Ca", 3], ["P", 2], ["O", 8]]);
  assert.deepEqual([...C.parseFormula("CuSO4·5H2O").atoms], [["Cu", 1], ["S", 1], ["O", 9], ["H", 10]]);
  assert.equal(C.parseFormula("SO4^2-").charge, -2);
  assert.equal(C.parseFormula("NH4^+").charge, 1);
  near(C.molarMass("H₂SO₄"), 98.07, 0.001);
  near(C.molarMass("C6H14O6"), 182.17, 0.001);
  for (const bad of ["", "Xx2", "H2(O", "h2o", "Na)", "2"]) assert.throws(() => C.parseFormula(bad), Error, bad);
  near(new Map(C.percentages("C8H10N4O2")).get("N"), 28.85, 0.002);
});

test("empirical formulas, by composition and by combustion", () => {
  const byMass = (list) => C.formulaText(C.empirical(list.map(([k, g]) => [k, g / elementOf(k).mass])).formula);
  assert.equal(byMass([["C", 77.87], ["H", 11.76], ["O", 10.37]]), "C10H18O");
  assert.equal(byMass([["P", 43.64], ["O", 56.36]]), "P2O5");
  assert.equal(C.formulaText(C.empirical(C.combustion(0.1, 0.191, 0.1172)).formula), "C2H6O");
  assert.equal(C.formulaText(C.empirical(C.combustion(0.3654, 1.042, 0.2437)).formula), "C7H8O");
  assert.equal(C.combustion(1, 44.01 / 16.04, 36.03 / 16.04).length, 2); // methane leaves no oxygen
});

test("balancing: atoms and charge", () => {
  const b = (s) => C.balance(C.parseEquation(s));
  assert.deepEqual(b("C3H8 + O2 -> CO2 + H2O"), [1, 5, 3, 4]);
  assert.deepEqual(b("Fe2O3 + CO -> Fe + CO2"), [1, 3, 2, 3]);
  assert.deepEqual(b("KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O"), [2, 16, 2, 2, 5, 8]);
  assert.deepEqual(b("Al + Cu^2+ -> Al^3+ + Cu"), [2, 3, 2, 3]);
  assert.deepEqual(b("MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O"), [1, 5, 8, 1, 5, 4]);
  assert.equal(b("H2 -> O2"), null);
});

test("limiting reagent: magnesium and nitrogen", () => {
  const r = C.limiting([{ coef: 3, moles: 35 / 24.305 }, { coef: 1, moles: 15 / 28.014 }]);
  assert.equal(r.index, 0);
  near(r.extent * C.molarMass("Mg3N2"), 48.45);
  near(r.left[1] * 28.014, 1.56, 0.01);
});

test("significant figures", () => {
  const n = (s) => C.sigfigs(s)?.count;
  for (const [s, k] of [["0.00340", 3], ["3,007", 4], ["1500", 2], ["1500.", 4], ["1.500e3", 4], ["100", 1], ["0.5", 1], ["6.022x10^23", 4]]) assert.equal(n(s), k, s);
  assert.ok(C.sigfigs("1500").ambiguous && !C.sigfigs("15.0").ambiguous);
  assert.equal(C.sigfigs("abc"), null);
});

test("gases, light, hydrogen", () => {
  near(C.idealP(1, 273.15, 22.414), 1, 0.001);
  near(C.rmsSpeed(298, 28.02), 515);
  let area = 0;
  for (let v = 0; v < 4000; v += 2) area += 2 * C.maxwell(v, 300, 28);
  near(area, 1, 0.001);
  near(C.vanDerWaals(1, 273, 0.5, 3.59, 0.0427), 34.6, 0.01);
  near(C.transition(3, 2).nm, 656.3);
  near(C.transition(4, 2).nm, 486.1);
  near(C.transition(7, 4).nm, 2166);
  assert.ok(C.transition(1, 3).dE > 0);
});

test("equilibrium: exact answers", () => {
  // A + B ⇌ C, 0.8 M and 0.9 M, K = 1 → 0.3 M
  const { amounts } = C.solveEquilibrium([{ nu: -1, start: 0.8 }, { nu: -1, start: 0.9 }, { nu: 1, start: 0 }], 1);
  near(amounts[2], 0.3, 1e-6);
  const s = [{ nu: -1, start: 0.1 }, { nu: 2, start: 0 }], r = C.solveEquilibrium(s, 4.6e-3);
  near(C.reactionQuotient(s, r.amounts), 4.6e-3, 1e-6);
  near(C.equilibriumK(-33, 298.15), 6.05e5, 0.02);
  assert.ok(Math.abs(C.gibbs(-602, -108, 5574.1)) < 0.01);
});

test("kinetics", () => {
  near(C.concentration(2, 0.05, 0.02, 1800), 0.0179);
  for (const o of [0, 1, 2]) near(C.concentration(o, 0.8, 0.01, C.halfLife(o, 0.8, 0.01)), 0.4, 1e-9);
  near(C.activationEnergy(C.arrhenius(1e13, 75, 300), 300, C.arrhenius(1e13, 75, 310), 310), 75, 1e-9);
});

test("pH: strong, weak, buffers, titration", () => {
  near(C.solvePH(-0.1), 1, 0.001);
  near(C.solvePH(0), 7, 1e-6);
  near(C.solvePH(-1e-8), 6.98, 0.001); // a very dilute acid never becomes a base
  near(C.phWeakAcid(1.4e-5, 0.1), 2.93, 0.002);
  near(C.phWeakBase(1.6e-6, 0.0012), 9.64, 0.002);
  near(C.henderson(-Math.log10(1.7e-5), 0.2, 0.1), 5.07, 0.001);
  const weak = { ca: 0.1, Va: 25, ct: 0.1, pKa: 4.76 };
  near(C.titrationPH(weak, 12.5), 4.76, 0.002);
  near(C.titrationPH(weak, 25), 8.73, 0.002);
  near(C.titrationPH({ ...weak, pKa: null }, 25), 7, 1e-6);
  near(C.titrationPH({ ...weak, pKa: 9.25, base: true }, 25), 5.28, 0.003);
});

test("crystals, solutions, cells, decay", () => {
  near(C.cubicCell("bcc", 227, 39.0983).edge, 524.2);
  near(C.cubicCell("bcc", 227, 39.0983).density, 0.902);
  near(C.cubicCell("fcc", 143.1, 26.98).edge, 404.7);
  near(C.cubicCell("fcc", 1, 1).filled, 0.7405, 0.001);
  near(C.cubicCell("sc", 1, 1).filled, 0.5236, 0.001);
  near(C.vaporPressure(0.823, 328, 29.554, 334), 1, 0.001);
  near(C.freezingShift(1.86, 0.1, 2), -0.372, 1e-9);
  near(C.nernst(0.029, 1, 2, 298), 0.0112, 0.01);
  near(C.cellGibbs(2, 2.121), -409.3, 0.001);
  near(C.deposited(2, 3600, 63.546, 2), 2.371, 0.001);
  near(C.remaining(28.6, 14.3), 0.25, 1e-9);
});
