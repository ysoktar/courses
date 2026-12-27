// The course's calculations, without a page: the tools, the practice generator and the tests all use these.
import { elementOf } from "./elements.js";

export const CONST = { R: 0.08206, RJ: 8.314, NA: 6.022e23, F: 96485, h: 6.626e-34, c: 2.998e8, RH: 2.179e-18, me: 9.109e-31, Kw: 1e-14 };

// ---- formulas ----
const PLAIN = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
/**
 * The atoms of a formula: "Ca(NO3)2" → { atoms: Map { Ca: 1, N: 2, O: 6 }, charge: 0 }. Hydrates are written with · or *;
 * a charge follows ^ ("SO4^2-", "NH4^+"). Throws an Error whose message is the part that is not understood.
 */
export function parseFormula(text) {
  let s = text.replace(/[₀-₉]/g, (c) => PLAIN[c]).replace(/\s+/g, ""), charge = 0;
  const ion = s.match(/\^(\d*)([+-])$/);
  if (ion) { charge = Number(ion[1] || 1) * (ion[2] === "-" ? -1 : 1); s = s.slice(0, ion.index); }
  if (!s) throw new Error(text);
  const atoms = new Map(), add = (sym, n) => atoms.set(sym, (atoms.get(sym) ?? 0) + n);
  for (const part of s.split(/[·*.•]/)) {
    const [, times, body] = part.match(/^(\d*)(.*)$/), stack = [new Map()];
    if (!body) throw new Error(part || text);
    const re = /([A-Z][a-z]?)(\d*)|([([])|([)\]])(\d*)|(.)/g;
    for (const m of body.matchAll(re)) {
      if (m[1]) {
        // "CO" is carbon and oxygen, "Co" cobalt; a second letter that makes no element is an error
        if (!elementOf(m[1])) throw new Error(m[1]);
        const top = stack.at(-1);
        top.set(m[1], (top.get(m[1]) ?? 0) + Number(m[2] || 1));
      } else if (m[3]) stack.push(new Map());
      else if (m[4]) {
        if (stack.length < 2) throw new Error(m[4]);
        const group = stack.pop(), top = stack.at(-1);
        for (const [k, n] of group) top.set(k, (top.get(k) ?? 0) + n * Number(m[5] || 1));
      } else throw new Error(m[6]);
    }
    if (stack.length !== 1) throw new Error("(");
    for (const [k, n] of stack[0]) add(k, n * Number(times || 1));
  }
  return { atoms, charge };
}
export const molarMass = (f) => [...(typeof f === "string" ? parseFormula(f).atoms : f)].reduce((m, [k, n]) => m + n * elementOf(k).mass, 0);
/** Mass percent of every element. */
export function percentages(f) { const { atoms } = parseFormula(f), M = molarMass(atoms); return [...atoms].map(([k, n]) => [k, (100 * n * elementOf(k).mass) / M]); }

/** Empirical formula from moles (or anything proportional to them): the smallest multiplier that makes all ratios whole. */
export function empirical(moles, tolerance = 0.06) {
  const min = Math.min(...moles.map(([, n]) => n)), ratios = moles.map(([k, n]) => [k, n / min]);
  for (let f = 1; f <= 8; f++) if (ratios.every(([, r]) => Math.abs(r * f - Math.round(r * f)) <= tolerance * Math.sqrt(f))) return { ratios, factor: f, formula: ratios.map(([k, r]) => [k, Math.round(r * f)]) };
  return { ratios, factor: null, formula: null };
}
export const formulaText = (pairs) => pairs.map(([k, n]) => k + (n > 1 ? n : "")).join("");
/** C, H (and by difference O) moles of a burnt sample from the masses of CO2 and H2O. */
export function combustion(sample, co2, h2o) {
  const C = co2 / molarMass("CO2"), H = (2 * h2o) / molarMass("H2O"), left = sample - C * 12.011 - H * 1.008;
  return left > 0.004 * sample ? [["C", C], ["H", H], ["O", left / 15.999]] : [["C", C], ["H", H]];
}

// ---- equations ----
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** "Fe + O2 -> Fe2O3" → { left: ["Fe", "O2"], right: ["Fe2O3"] } */
export function parseEquation(text) {
  const [l, r, extra] = text.split(/->|→|=|⇌/);
  if (!r?.trim() || !l.trim() || extra != null) throw new Error(text);
  const side = (s) => s.split(/\s\+\s|\+(?=\s*[A-Z(])/).map((x) => x.trim().replace(/^\d+\s*(?=[A-Z([])/, "")).filter(Boolean);
  return { left: side(l), right: side(r) };
}
/** Whole coefficients that balance atoms and charge; null when there are none or more than one independent way. */
export function balance({ left, right }) {
  const species = [...left, ...right].map(parseFormula), n = species.length, keys = [...new Set(species.flatMap((s) => [...s.atoms.keys()]))];
  const sign = (i) => (i < left.length ? 1 : -1);
  const rows = keys.map((k) => species.map((s, i) => sign(i) * (s.atoms.get(k) ?? 0)));
  if (species.some((s) => s.charge)) rows.push(species.map((s, i) => sign(i) * s.charge));
  // integer row reduction
  const pivots = [];
  let row = 0;
  for (let col = 0; col < n && row < rows.length; col++) {
    const p = rows.findIndex((r, i) => i >= row && r[col]);
    if (p < 0) continue;
    [rows[row], rows[p]] = [rows[p], rows[row]];
    for (const [i, r] of rows.entries()) {
      if (i === row || !r[col]) continue;
      const a = rows[row][col], b = r[col];
      const next = r.map((v, j) => v * a - rows[row][j] * b), g = next.reduce(gcd, 0) || 1;
      rows[i] = next.map((v) => v / g);
    }
    pivots.push(col);
    row++;
  }
  const free = [...Array(n).keys()].filter((c) => !pivots.includes(c));
  if (free.length !== 1) return null;
  const lcm = pivots.reduce((m, c, i) => (m * Math.abs(rows[i][c])) / gcd(m, rows[i][c]), 1), out = Array(n).fill(0);
  out[free[0]] = lcm;
  pivots.forEach((c, i) => { out[c] = (-rows[i][free[0]] * lcm) / rows[i][c]; });
  const g = out.reduce(gcd, 0), s = out[free[0]] / g < 0 ? -1 : 1, result = out.map((v) => (s * v) / g);
  return result.every((v) => v > 0) ? result : null;
}
/** Limiting reagent: reagents [{ coef, moles }] → { index, extent, left: moles that remain }. */
export function limiting(reagents) {
  const extents = reagents.map((r) => r.moles / r.coef), extent = Math.min(...extents);
  return { index: extents.indexOf(extent), extent, left: reagents.map((r) => r.moles - extent * r.coef) };
}

// ---- significant figures ----
/** Which digits of a written number count: { count, marks: [[char, true|false|null]], ambiguous }. null for signs, points, the ×10ⁿ part. */
export function sigfigs(text) {
  const s = text.trim().replace(",", "."), m = s.match(/^([+-]?)(\d*)(\.?)(\d*)((?:e|x10\^?|×10\^?|\*10\^?)[+-]?\d+)?$/i);
  if (!m || !(m[2] + m[4])) return null;
  const mantissa = m[1] + m[2] + m[3] + m[4], digits = [...mantissa], first = digits.findIndex((c) => c >= "1" && c <= "9");
  const point = m[3] === ".", lastNonzero = digits.findLastIndex((c) => c >= "1" && c <= "9");
  const counts = digits.map((c, i) => (/\d/.test(c) ? first >= 0 && i >= first && (point || i <= lastNonzero) : null));
  const trailing = !point && !m[5] && first >= 0 && lastNonzero < digits.length - 1;
  return { count: counts.filter((x) => x).length, marks: digits.map((c, i) => [c, counts[i]]), tail: m[5] ?? "", ambiguous: trailing };
}
/** Round to n significant figures, as a number. */
export const roundSig = (x, n) => (x ? Number(x.toPrecision(n)) : 0);

// ---- gases ----
export const idealP = (n, T, V) => (n * CONST.R * T) / V;
export const vanDerWaals = (n, T, V, a, b) => (n * CONST.R * T) / (V - n * b) - (a * n * n) / (V * V);
/** m/s; M in g/mol */
export const rmsSpeed = (T, M) => Math.sqrt((3 * CONST.RJ * T) / (M / 1000));
export const maxwell = (v, T, M) => { const k = M / 1000 / (2 * CONST.RJ * T); return 4 * Math.PI * (k / Math.PI) ** 1.5 * v * v * Math.exp(-k * v * v); };

// ---- light and the hydrogen atom ----
export const photonEnergy = (nm) => (CONST.h * CONST.c) / (nm * 1e-9);
/** Energy of level n of hydrogen, J. */
export const levelEnergy = (n, Z = 1) => (-CONST.RH * Z * Z) / (n * n);
/** A jump between two levels: ΔE of the atom (J) and the wavelength of the photon (nm). */
export const transition = (from, to) => { const dE = levelEnergy(to) - levelEnergy(from); return { dE, nm: ((CONST.h * CONST.c) / Math.abs(dE)) * 1e9 }; };
export const deBroglie = (kg, v) => CONST.h / (kg * v);

// ---- thermodynamics ----
export const gibbs = (dH, dS, T) => dH - (T * dS) / 1000; // kJ, J/K
export const equilibriumK = (dG, T = 298.15) => Math.exp((-dG * 1000) / (CONST.RJ * T)); // kJ
/** Final temperature when bodies { m, c, T } exchange heat only with each other. */
export const mixTemperature = (bodies) => bodies.reduce((s, b) => s + b.m * b.c * b.T, 0) / bodies.reduce((s, b) => s + b.m * b.c, 0);

// ---- equilibrium ----
/**
 * How far a reaction goes. species: [{ nu, start }], nu < 0 for reactants; K in the same units as the amounts.
 * Returns { x, amounts }. ln Q grows steadily with x, so halving the interval always finds the answer.
 */
export function solveEquilibrium(species, K) {
  let lo = -Infinity, hi = Infinity;
  for (const { nu, start } of species) { if (nu > 0) lo = Math.max(lo, -start / nu); else hi = Math.min(hi, start / -nu); }
  const lnQ = (x) => species.reduce((s, { nu, start }) => s + nu * Math.log(Math.max(0, start + nu * x)), 0), goal = Math.log(K);
  for (let i = 0; i < 200; i++) { const x = (lo + hi) / 2; if (lnQ(x) < goal) lo = x; else hi = x; }
  const x = (lo + hi) / 2;
  return { x, amounts: species.map(({ nu, start }) => start + nu * x) };
}
export const reactionQuotient = (species, amounts) => species.reduce((q, { nu }, i) => q * amounts[i] ** nu, 1);

// ---- kinetics ----
/** [A] after time t for order 0, 1 or 2. */
export const concentration = (order, c0, k, t) => (order === 0 ? Math.max(0, c0 - k * t) : order === 1 ? c0 * Math.exp(-k * t) : 1 / (1 / c0 + k * t));
export const halfLife = (order, c0, k) => (order === 0 ? c0 / (2 * k) : order === 1 ? Math.LN2 / k : 1 / (k * c0));
export const arrhenius = (A, Ea, T) => A * Math.exp((-Ea * 1000) / (CONST.RJ * T)); // kJ/mol
/** Ea in kJ/mol from two rate constants. */
export const activationEnergy = (k1, T1, k2, T2) => (CONST.RJ * Math.log(k2 / k1)) / (1 / T1 - 1 / T2) / 1000;

// ---- acids and bases, 25 °C ----
/**
 * pH of a mixture from the charge balance: strong cation − strong anion excess `strong` (mol/L, positive: base added) and
 * monoprotic weak acid systems [{ Ka, c }] (c: acid and conjugate base together; its base form counts as negative charge).
 */
export function solvePH(strong, weak = []) {
  let lo = -2, hi = 16;
  const charge = (pH) => { const H = 10 ** -pH; return strong + H - CONST.Kw / H - weak.reduce((s, { Ka, c }) => s + (c * Ka) / (Ka + H), 0); };
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (charge(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const phWeakAcid = (Ka, c) => solvePH(0, [{ Ka, c }]);
export const phWeakBase = (Kb, c) => solvePH(c, [{ Ka: CONST.Kw / Kb, c }]); // the base comes fully protonated plus the same amount of strong base
/** Titration: acid (or base, `base: true`) ca, Va with a strong partner ct; pKa null for a strong one. */
export function titrationPH({ ca, Va, ct, pKa = null, base = false }, Vt) {
  const V = Va + Vt, a = (ca * Va) / V, b = (ct * Vt) / V;
  if (!base) return pKa == null ? solvePH(b - a) : solvePH(b, [{ Ka: 10 ** -pKa, c: a }]);
  return pKa == null ? solvePH(a - b) : solvePH(a - b, [{ Ka: 10 ** -pKa, c: a }]);
}
export const henderson = (pKa, base, acid) => pKa + Math.log10(base / acid);

// ---- solids ----
const CELLS = { sc: { atoms: 1, a: 2, cn: 6 }, bcc: { atoms: 2, a: 4 / Math.sqrt(3), cn: 8 }, fcc: { atoms: 4, a: 4 / Math.sqrt(2), cn: 12 } };
/** Cubic cells: r in pm, M in g/mol → edge (pm), density (g/cm³), filled fraction. */
export function cubicCell(type, r, M) {
  const { atoms, a, cn } = CELLS[type], edge = a * r;
  return { atoms, cn, edge, density: (atoms * M) / CONST.NA / (edge * 1e-10) ** 3, filled: (atoms * (4 / 3) * Math.PI) / a ** 3 };
}

// ---- liquids and solutions ----
/** Clausius–Clapeyron: vapour pressure at T2 from (T1, P1); dH in kJ/mol. */
export const vaporPressure = (P1, T1, dH, T2) => P1 * Math.exp((-dH * 1000 * (1 / T2 - 1 / T1)) / CONST.RJ);
export const boilingShift = (Kb, m, i = 1) => i * Kb * m;
export const freezingShift = (Kf, m, i = 1) => -i * Kf * m;
export const osmotic = (M, T, i = 1) => i * M * CONST.R * T;

// ---- electrochemistry ----
export const nernst = (E0, n, Q, T = 298.15) => E0 - ((CONST.RJ * T) / (n * CONST.F)) * Math.log(Q);
export const cellGibbs = (n, E) => (-n * CONST.F * E) / 1000; // kJ
/** Grams deposited by a current (A) in t seconds. */
export const deposited = (I, t, M, n) => (I * t * M) / (n * CONST.F);

// ---- decay ----
export const remaining = (t, half) => 2 ** (-t / half);
