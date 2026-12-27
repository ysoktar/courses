// The 118 elements: symbol, Turkish name, English name, atomic mass (a whole number is the mass number of a long-lived
// isotope), Pauling electronegativity where there is one. Everything else about an element follows from its number.
const RAW = `H Hidrojen Hydrogen 1.008 2.20|He Helyum Helium 4.003|Li Lityum Lithium 6.94 0.98|Be Berilyum Beryllium 9.012 1.57|B Bor Boron 10.81 2.04|C Karbon Carbon 12.011 2.55|N Azot Nitrogen 14.007 3.04|O Oksijen Oxygen 15.999 3.44|F Flor Fluorine 18.998 3.98|Ne Neon Neon 20.180
Na Sodyum Sodium 22.990 0.93|Mg Magnezyum Magnesium 24.305 1.31|Al Alüminyum Aluminium 26.982 1.61|Si Silisyum Silicon 28.085 1.90|P Fosfor Phosphorus 30.974 2.19|S Kükürt Sulfur 32.06 2.58|Cl Klor Chlorine 35.45 3.16|Ar Argon Argon 39.948
K Potasyum Potassium 39.098 0.82|Ca Kalsiyum Calcium 40.078 1.00|Sc Skandiyum Scandium 44.956 1.36|Ti Titanyum Titanium 47.867 1.54|V Vanadyum Vanadium 50.942 1.63|Cr Krom Chromium 51.996 1.66|Mn Mangan Manganese 54.938 1.55|Fe Demir Iron 55.845 1.83|Co Kobalt Cobalt 58.933 1.88|Ni Nikel Nickel 58.693 1.91|Cu Bakır Copper 63.546 1.90|Zn Çinko Zinc 65.38 1.65|Ga Galyum Gallium 69.723 1.81|Ge Germanyum Germanium 72.630 2.01|As Arsenik Arsenic 74.922 2.18|Se Selenyum Selenium 78.971 2.55|Br Brom Bromine 79.904 2.96|Kr Kripton Krypton 83.798 3.00
Rb Rubidyum Rubidium 85.468 0.82|Sr Stronsiyum Strontium 87.62 0.95|Y İtriyum Yttrium 88.906 1.22|Zr Zirkonyum Zirconium 91.224 1.33|Nb Niyobyum Niobium 92.906 1.6|Mo Molibden Molybdenum 95.95 2.16|Tc Teknesyum Technetium 98 1.9|Ru Rutenyum Ruthenium 101.07 2.2|Rh Rodyum Rhodium 102.91 2.28|Pd Paladyum Palladium 106.42 2.20|Ag Gümüş Silver 107.87 1.93|Cd Kadmiyum Cadmium 112.41 1.69|In İndiyum Indium 114.82 1.78|Sn Kalay Tin 118.71 1.96|Sb Antimon Antimony 121.76 2.05|Te Tellür Tellurium 127.60 2.1|I İyot Iodine 126.90 2.66|Xe Ksenon Xenon 131.29 2.60
Cs Sezyum Caesium 132.91 0.79|Ba Baryum Barium 137.33 0.89|La Lantan Lanthanum 138.91 1.10|Ce Seryum Cerium 140.12 1.12|Pr Praseodim Praseodymium 140.91 1.13|Nd Neodim Neodymium 144.24 1.14|Pm Prometyum Promethium 145|Sm Samaryum Samarium 150.36 1.17|Eu Evropiyum Europium 151.96|Gd Gadolinyum Gadolinium 157.25 1.20|Tb Terbiyum Terbium 158.93|Dy Disprosyum Dysprosium 162.50 1.22|Ho Holmiyum Holmium 164.93 1.23|Er Erbiyum Erbium 167.26 1.24|Tm Tulyum Thulium 168.93 1.25|Yb İterbiyum Ytterbium 173.05|Lu Lutesyum Lutetium 174.97 1.27|Hf Hafniyum Hafnium 178.49 1.3|Ta Tantal Tantalum 180.95 1.5|W Tungsten Tungsten 183.84 2.36|Re Renyum Rhenium 186.21 1.9|Os Osmiyum Osmium 190.23 2.2|Ir İridyum Iridium 192.22 2.20|Pt Platin Platinum 195.08 2.28|Au Altın Gold 196.97 2.54|Hg Cıva Mercury 200.59 2.00|Tl Talyum Thallium 204.38 1.62|Pb Kurşun Lead 207.2 2.33|Bi Bizmut Bismuth 208.98 2.02|Po Polonyum Polonium 209 2.0|At Astatin Astatine 210 2.2|Rn Radon Radon 222
Fr Fransiyum Francium 223 0.7|Ra Radyum Radium 226 0.9|Ac Aktinyum Actinium 227 1.1|Th Toryum Thorium 232.04 1.3|Pa Protaktinyum Protactinium 231.04 1.5|U Uranyum Uranium 238.03 1.38|Np Neptünyum Neptunium 237 1.36|Pu Plütonyum Plutonium 244 1.28|Am Amerikyum Americium 243 1.3|Cm Küriyum Curium 247 1.3|Bk Berkelyum Berkelium 247 1.3|Cf Kaliforniyum Californium 251 1.3|Es Aynştaynyum Einsteinium 252 1.3|Fm Fermiyum Fermium 257 1.3|Md Mendelevyum Mendelevium 258 1.3|No Nobelyum Nobelium 259 1.3|Lr Lavrensiyum Lawrencium 262|Rf Rutherfordiyum Rutherfordium 267|Db Dubniyum Dubnium 268|Sg Seaborgiyum Seaborgium 269|Bh Bohriyum Bohrium 270|Hs Hassiyum Hassium 269|Mt Meitneriyum Meitnerium 278|Ds Darmstadtiyum Darmstadtium 281|Rg Röntgenyum Roentgenium 282|Cn Kopernikyum Copernicium 285|Nh Nihonyum Nihonium 286|Fl Flerovyum Flerovium 289|Mc Moskovyum Moscovium 290|Lv Livermoryum Livermorium 293|Ts Tennesin Tennessine 294|Og Oganesson Oganesson 294`;

const NOBLE = [2, 10, 18, 36, 54, 86, 118];
const place = (z) => {
  const period = NOBLE.findIndex((n) => z <= n) + 1, first = (NOBLE[period - 2] ?? 0) + 1, last = NOBLE[period - 1], i = z - first;
  if (period === 1) return { period, group: z === 1 ? 1 : 18, block: "s" };
  if (i < 2) return { period, group: i + 1, block: "s" };
  if (last - z < 6) return { period, group: 18 - (last - z), block: "p" };
  if (period >= 6 && i < 16) return { period, group: null, block: "f" }; // La–Yb, Ac–No
  return { period, group: 18 - (last - z), block: "d" };
};
const METALLOID = new Set("B Si Ge As Sb Te".split(" ")), NONMETAL = new Set("H C N O P S Se".split(" "));
function kindOf(symbol, { group, block }) {
  if (NONMETAL.has(symbol)) return "nonmetal";
  if (METALLOID.has(symbol)) return "metalloid";
  if (group === 18) return "noble";
  if (group === 17) return "halogen";
  if (group === 1) return "alkali";
  if (group === 2) return "alkaline";
  return block === "f" ? "inner" : block === "d" ? "transition" : "post";
}

export const ELEMENTS = RAW.split(/[|\n]/).map((row, i) => {
  const [symbol, tr, en, mass, chi] = row.split(" "), where = place(i + 1);
  return { z: i + 1, symbol, tr, en, mass: Number(mass), chi: chi ? Number(chi) : null, ...where, kind: kindOf(symbol, where) };
});
const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.symbol, e]));
export const elementOf = (symbol) => BY_SYMBOL.get(symbol);

// ---- electron configurations ----
const ORDER = "1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p".split(" ");
export const CAPACITY = { s: 2, p: 6, d: 10, f: 14 };
/** Ground states that do not follow the filling order; only the subshells that differ. */
const EXCEPTIONS = {
  24: "4s1 3d5", 29: "4s1 3d10", 41: "5s1 4d4", 42: "5s1 4d5", 44: "5s1 4d7", 45: "5s1 4d8", 46: "5s0 4d10", 47: "5s1 4d10",
  57: "4f0 5d1", 58: "4f1 5d1", 64: "4f7 5d1", 78: "6s1 5d9", 79: "6s1 5d10",
  89: "5f0 6d1", 90: "5f0 6d2", 91: "5f2 6d1", 92: "5f3 6d1", 93: "5f4 6d1", 96: "5f7 6d1", 103: "6d0 7p1",
};
export const isException = (z) => z in EXCEPTIONS;

/** Subshells of a neutral atom in filling order: [["1s", 2], ["2s", 2], …]. `ideal` ignores the exceptions. */
export function configuration(z, { ideal = false } = {}) {
  const out = new Map();
  let left = z;
  for (const s of ORDER) { if (left <= 0) break; const n = Math.min(left, CAPACITY[s[1]]); out.set(s, n); left -= n; }
  if (!ideal && EXCEPTIONS[z]) for (const part of EXCEPTIONS[z].split(" ")) { const n = Number(part.slice(2)); if (n) out.set(part.slice(0, 2), n); else out.delete(part.slice(0, 2)); }
  return [...out];
}
/** An ion's subshells: electrons leave the highest n first (4s before 3d). */
export function ionConfiguration(z, charge) {
  if (charge <= 0) return configuration(z - charge);
  const list = configuration(z);
  for (let k = charge; k > 0; k--) {
    const at = list.reduce((best, [s], i) => (best < 0 || s[0] > list[best][0][0] || (s[0] === list[best][0][0] && "spdf".indexOf(s[1]) > "spdf".indexOf(list[best][0][1])) ? i : best), -1);
    if (--list[at][1] === 0) list.splice(at, 1);
  }
  return list;
}
/** The noble gas core and what is written after it, sorted by shell: { core: "Ar", rest: [["3d", 6], ["4s", 2]] }. */
export function shorthand(list) {
  const total = list.reduce((n, [, k]) => n + k, 0), sorted = (l) => [...l].sort(([a], [b]) => a[0] - b[0] || "spdf".indexOf(a[1]) - "spdf".indexOf(b[1]));
  for (const n of [...NOBLE].reverse()) {
    if (n >= total) continue;
    const core = new Map(configuration(n)), have = new Map(list);
    if ([...core].every(([s, k]) => have.get(s) === k)) return { core: ELEMENTS[n - 1].symbol, rest: sorted(list.filter(([s]) => !core.has(s))) };
  }
  return { core: null, rest: sorted(list) };
}
/** Electrons in the orbitals of a subshell after Hund's rule: [2, 1, 1] for p⁴. */
export const orbitals = (type, n) => { const boxes = CAPACITY[type] / 2; return Array.from({ length: boxes }, (_, i) => (i < n ? 1 : 0) + (i < n - boxes ? 1 : 0)); };
