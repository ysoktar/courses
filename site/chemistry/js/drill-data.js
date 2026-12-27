// The question types of the practice generator. make(r) returns { q, answer, unit, steps, tol? }: the text, the exact
// answer, its unit, the worked steps, and the relative tolerance (2 % unless given; tolAbs for pH and the like).
// r.pick(list) and r.num(min, max, step) draw random values.
import { t, fmt, fix, plain as u } from "./lib/ui.js";
import * as C from "./lib/chem.js";

const G = (page, tr, en, make) => ({ page, get name() { return t(tr, en); }, make });
const M = (f) => C.molarMass(f);

export const DRILLS = [
  G("measurement", "Yoğunluktan kütle", "Mass from density", (r) => {
    const [tr, en, d] = r.pick([["etanol", "ethanol", 0.789], ["cıva", "mercury", 13.53], ["altın", "gold", 19.3], ["zeytinyağı", "olive oil", 0.92]]), V = r.num(15, 480, 5);
    return { q: t(`${V} mL ${tr} kaç gramdır? (d = ${fmt(d, 4)} g/mL)`, `What is the mass in grams of ${V} mL of ${en}? (d = ${fmt(d, 4)} g/mL)`), answer: V * d, unit: "g", steps: ["m = d × V", `m = ${fmt(d, 4)} g/mL × ${V} mL = ${fmt(V * d)} g`] };
  }),
  G("atoms", "Gramdan tanecik sayısına", "From grams to particles", (r) => {
    const f = r.pick(["H2O", "CO2", "C6H12O6", "NH3", "CH4", "SO3"]), m = r.num(1, 80, 0.5), n = m / M(f);
    return { q: t(`${fmt(m)} g ${u(f)} kaç molekül içerir?`, `How many molecules are in ${fmt(m)} g of ${u(f)}?`), answer: n * C.CONST.NA, unit: t("molekül", "molecules"), steps: [`M = ${fix(M(f), 2)} g/mol`, `n = ${fmt(m)} / ${fix(M(f), 2)} = ${fmt(n, 4)} mol`, `N = ${fmt(n, 4)} × ${fmt(C.CONST.NA, 4)} = ${fmt(n * C.CONST.NA)}`] };
  }),
  G("atoms", "İzotop bolluğu", "Isotope abundance", (r) => {
    const [s, a, ma, b, mb] = r.pick([["Cu", 63, 62.93, 65, 64.93], ["Cl", 35, 34.97, 37, 36.97], ["Br", 79, 78.92, 81, 80.92], ["X", 50, 49.95, 53, 52.94]]), p = r.num(20, 80, 1) / 100, avg = Math.round((p * ma + (1 - p) * mb) * 1000) / 1000, x = (mb - avg) / (mb - ma);
    return { q: t(`Bir gezegendeki ${s} elementinin iki izotopu var: ${a} (${fix(ma)} u) ve ${b} (${fix(mb)} u). Ortalama atom kütlesi ${fix(avg, 3)} u. Hafif izotopun bolluğu yüzde kaçtır?`, `On some planet element ${s} has two isotopes: ${a} (${fix(ma)} u) and ${b} (${fix(mb)} u). The average atomic mass is ${fix(avg, 3)} u. What is the percent abundance of the lighter isotope?`), answer: 100 * x, unit: "%", steps: [`${fix(avg, 3)} = ${fix(ma)}x + ${fix(mb)}(1 − x)`, `x = (${fix(mb)} − ${fix(avg, 3)}) / (${fix(mb)} − ${fix(ma)}) = ${fmt(x)}`, `${fmt(100 * x)} %`] };
  }),
  G("compounds", "Kütlece yüzde", "Mass percent", (r) => {
    const [f, e] = r.pick([["CO(NH2)2", "N"], ["NH4NO3", "N"], ["Fe2O3", "Fe"], ["CaCO3", "Ca"], ["Al2(SO4)3", "Al"], ["C6H12O6", "C"], ["KMnO4", "Mn"]]), pct = C.percentages(f).find(([k]) => k === e)[1], n = C.parseFormula(f).atoms.get(e);
    return { q: t(`${u(f)} bileşiğinin kütlece yüzde kaçı ${e}'dir?`, `What percent by mass of ${u(f)} is ${e}?`), answer: pct, unit: "%", steps: [`M(${u(f)}) = ${fix(M(f), 2)} g/mol`, `${n} × ${fix(M(e), 2)} / ${fix(M(f), 2)} × 100 = ${fmt(pct)} %`] };
  }),
  G("stoichiometry", "Yakma için oksijen", "Oxygen for combustion", (r) => {
    const f = r.pick(["CH4", "C3H8", "C2H5OH", "C4H10", "C8H18"]), m = r.num(5, 90, 1), a = C.parseFormula(f).atoms, c = a.get("C") + a.get("H") / 4 - (a.get("O") ?? 0) / 2, n = m / M(f);
    return { q: t(`${m} g ${u(f)} tam yanarken kaç gram O₂ harcanır?`, `How many grams of O₂ does the complete combustion of ${m} g of ${u(f)} use?`), answer: n * c * M("O2"), unit: "g", steps: [t(`1 mol ${u(f)} için ${fmt(c, 3)} mol O₂ gerekir (denklemi denkleştirin).`, `1 mol of ${u(f)} needs ${fmt(c, 3)} mol of O₂ (balance the equation).`), `n(${u(f)}) = ${m} / ${fix(M(f), 2)} = ${fmt(n, 4)} mol`, `m(O₂) = ${fmt(n, 4)} × ${fmt(c, 3)} × ${fix(M("O2"), 2)} = ${fmt(n * c * M("O2"))} g`] };
  }),
  G("stoichiometry", "Sınırlayıcı bileşen", "Limiting reagent", (r) => {
    const [a, ca, b, cb, p, cp] = r.pick([["N2", 1, "H2", 3, "NH3", 2], ["Mg", 3, "N2", 1, "Mg3N2", 1], ["Al", 4, "O2", 3, "Al2O3", 2], ["H2", 2, "O2", 1, "H2O", 2]]), ma = Math.round(ca * M(a) * r.num(0.5, 2, 0.1)), mb = Math.round(cb * M(b) * r.num(0.5, 2, 0.1)), na = ma / M(a), nb = mb / M(b), e = Math.min(na / ca, nb / cb), k = (x) => (x > 1 ? x : "");
    return { q: t(`${k(ca)}${u(a)} + ${k(cb)}${u(b)} → ${k(cp)}${u(p)}. ${ma} g ${u(a)} ile ${mb} g ${u(b)} karıştırılıyor. En çok kaç gram ${u(p)} oluşur?`, `${k(ca)}${u(a)} + ${k(cb)}${u(b)} → ${k(cp)}${u(p)}. ${ma} g of ${u(a)} is mixed with ${mb} g of ${u(b)}. At most how many grams of ${u(p)} can form?`), answer: e * cp * M(p), unit: "g", steps: [`n(${u(a)}) / ${ca} = ${fmt(na / ca)} · n(${u(b)}) / ${cb} = ${fmt(nb / cb)}`, t(`Küçük olan sınırlar: ${u(na / ca < nb / cb ? a : b)}`, `The smaller one limits: ${u(na / ca < nb / cb ? a : b)}`), `m(${u(p)}) = ${fmt(e, 4)} × ${cp} × ${fix(M(p), 2)} = ${fmt(e * cp * M(p))} g`] };
  }),
  G("stoichiometry", "Çözelti hazırlama", "Making a solution", (r) => {
    const f = r.pick(["NaOH", "NaCl", "KMnO4", "C6H12O6", "K2CrO4", "CuSO4"]), V = r.pick([100, 250, 500, 1000]), c = r.num(0.05, 1.5, 0.05), m = (c * V * M(f)) / 1000;
    return { q: t(`${V} mL ${fmt(c)} M ${u(f)} çözeltisi için kaç gram ${u(f)} tartılır?`, `How many grams of ${u(f)} are weighed out for ${V} mL of a ${fmt(c)} M solution?`), answer: m, unit: "g", steps: [`n = M × V = ${fmt(c)} × ${fmt(V / 1000)} = ${fmt((c * V) / 1000)} mol`, `m = ${fmt((c * V) / 1000)} × ${fix(M(f), 2)} = ${fmt(m)} g`] };
  }),
  G("stoichiometry", "Seyreltme", "Dilution", (r) => {
    const c1 = r.pick([2, 6, 12, 18]), c2 = r.num(0.1, 1, 0.1), V2 = r.pick([100, 250, 500, 1000]), V1 = (c2 * V2) / c1;
    return { q: t(`${V2} mL ${fmt(c2)} M HCl hazırlamak için ${c1} M HCl'den kaç mL alınır?`, `How many mL of ${c1} M HCl are needed to make ${V2} mL of ${fmt(c2)} M HCl?`), answer: V1, unit: "mL", steps: ["M₁V₁ = M₂V₂", `V₁ = ${fmt(c2)} × ${V2} / ${c1} = ${fmt(V1)} mL`] };
  }),
  G("gases", "İdeal gaz yasası", "Ideal gas law", (r) => {
    const n = r.num(0.1, 3, 0.05), T = r.num(5, 90, 1), V = r.num(2, 40, 1), P = C.idealP(n, T + 273.15, V);
    return { q: t(`${V} L'lik kapta ${T} °C'de ${fmt(n)} mol gaz var. Basınç kaç atm?`, `A ${V} L container holds ${fmt(n)} mol of gas at ${T} °C. What is the pressure in atm?`), answer: P, unit: "atm", steps: [`T = ${T} + 273,15 = ${fix(T + 273.15, 2)} K`.replace("273,15", t("273,15", "273.15")), `P = nRT / V = ${fmt(n)} × ${t("0,08206", "0.08206")} × ${fix(T + 273.15, 1)} / ${V} = ${fmt(P)} atm`] };
  }),
  G("gases", "Yoğunluktan mol kütlesi", "Molar mass from density", (r) => {
    const f = r.pick(["CO2", "O2", "SO2", "Cl2", "N2", "C4H10"]), T = r.num(290, 380, 5), mm = r.num(700, 780, 5), P = mm / 760, d = Number(((P * M(f)) / (C.CONST.R * T)).toPrecision(3)), ans = (d * C.CONST.R * T) / P;
    return { q: t(`Bir gazın yoğunluğu ${T} K ve ${mm} mmHg'de ${fmt(d)} g/L. Mol kütlesi nedir?`, `The density of a gas is ${fmt(d)} g/L at ${T} K and ${mm} mmHg. What is its molar mass?`), answer: ans, unit: "g/mol", steps: [`P = ${mm} / 760 = ${fmt(P)} atm`, `M = dRT / P = ${fmt(d)} × ${t("0,08206", "0.08206")} × ${T} / ${fmt(P)} = ${fmt(ans)} g/mol`] };
  }),
  G("gases", "Dışa yayılma (Graham)", "Effusion (Graham)", (r) => {
    const f = r.pick(["He", "CH4", "Ne", "N2"]), k = r.num(1.3, 3, 0.05), ans = M(f) * k * k;
    return { q: t(`Bilinmeyen bir gaz, ${u(f)}'${f === "Ne" ? "dan" : "den"} ${fmt(k)} kat yavaş dışa yayılıyor. Mol kütlesi nedir?`, `An unknown gas effuses ${fmt(k)} times more slowly than ${u(f)}. What is its molar mass?`), answer: ans, unit: "g/mol", steps: [`v(${u(f)}) / v(X) = √(M_X / ${fix(M(f), 2)}) = ${fmt(k)}`, `M_X = ${fix(M(f), 2)} × ${fmt(k)}² = ${fmt(ans)} g/mol`] };
  }),
  G("quantum", "Foton enerjisi", "Photon energy", (r) => {
    const nm = r.num(220, 740, 5), E = C.photonEnergy(nm);
    return { q: t(`${nm} nm dalga boylu bir fotonun enerjisi kaç joule?`, `What is the energy in joules of a ${nm} nm photon?`), answer: E, unit: "J", steps: ["E = hc / λ", `E = ${fmt(C.CONST.h, 4)} × ${fmt(C.CONST.c, 4)} / ${fmt(nm * 1e-9)} = ${fmt(E)} J`] };
  }),
  G("quantum", "Hidrojen çizgisi", "A hydrogen line", (r) => {
    const lo = r.pick([1, 2, 3]), hi = lo + r.num(1, 4, 1), { dE, nm } = C.transition(hi, lo);
    return { q: t(`Hidrojende n = ${hi} → n = ${lo} geçişinde yayılan ışığın dalga boyu kaç nm?`, `What wavelength in nm does hydrogen emit in the jump n = ${hi} → n = ${lo}?`), answer: nm, unit: "nm", steps: [`ΔE = −R_H (1/${lo}² − 1/${hi}²) = ${fmt(dE)} J`, `λ = hc / |ΔE| = ${fmt(nm)} nm`] };
  }),
  G("thermochemistry", "Isı alışverişi", "Heat exchange", (r) => {
    const [tr, en, c] = r.pick([["demir", "iron", 0.449], ["bakır", "copper", 0.385], ["alüminyum", "aluminium", 0.897]]), m = r.num(20, 200, 5), T = r.num(80, 100, 1), w = r.num(50, 250, 10), T0 = r.num(18, 25, 1), Tf = C.mixTemperature([{ m, c, T }, { m: w, c: 4.184, T: T0 }]);
    return { q: t(`${T} °C'deki ${m} g ${tr} (c = ${fix(c, 3)} J/g·°C), ${T0} °C'deki ${w} g suya atılıyor. Son sıcaklık kaç °C?`, `${m} g of ${en} at ${T} °C (c = ${fix(c, 3)} J/g·°C) is dropped into ${w} g of water at ${T0} °C. What is the final temperature in °C?`), answer: Tf, unit: "°C", tol: 0.01, steps: [`${m} × ${fix(c, 3)} × (T − ${T}) + ${w} × ${fix(4.184, 3)} × (T − ${T0}) = 0`, `T = ${fix(Tf, 1)} °C`] };
  }),
  G("thermochemistry", "Bomba kalorimetresi", "Bomb calorimeter", (r) => {
    const [f, H] = r.pick([["C10H8", 5150], ["C6H12O6", 2803], ["C12H22O11", 5640], ["C6H5COOH", 3227]]), m = r.num(0.8, 2.4, 0.05), Ck = r.num(5, 12, 0.1), dT = Number((((m / M(f)) * H) / Ck).toFixed(2)), ans = (-Ck * dT * M(f)) / m;
    return { q: t(`${fmt(m)} g ${u(f)} (M = ${fix(M(f), 1)}) bomba kalorimetresinde yakılınca sıcaklık ${fix(dT)} °C artıyor. Kalorimetrenin ısı kapasitesi ${fmt(Ck)} kJ/°C. Yanma ısısı kaç kJ/mol? (işaretiyle)`, `Burning ${fmt(m)} g of ${u(f)} (M = ${fix(M(f), 1)}) in a bomb calorimeter raises the temperature by ${fix(dT)} °C. The heat capacity is ${fmt(Ck)} kJ/°C. What is the heat of combustion in kJ/mol? (with its sign)`), answer: ans, unit: "kJ/mol", steps: [`q(${t("kalorimetre", "calorimeter")}) = ${fmt(Ck)} × ${fix(dT)} = ${fmt(Ck * dT)} kJ`, `q(${t("tepkime", "reaction")}) = −${fmt(Ck * dT)} kJ`, `−${fmt(Ck * dT)} / (${fmt(m)} / ${fix(M(f), 1)}) = ${fmt(ans)} kJ/mol`] };
  }),
  G("entropy", "İşaretin değiştiği sıcaklık", "The temperature where the sign changes", (r) => {
    const s = r.pick([1, -1]), H = s * r.num(20, 180, 1), S = s * r.num(60, 280, 1), T = (H * 1000) / S;
    return { q: t(`ΔH° = ${fix(H, 0)} kJ, ΔS° = ${fix(S, 0)} J/K olan tepkimede ΔG° hangi sıcaklıkta (K) sıfır olur?`, `For a reaction with ΔH° = ${fix(H, 0)} kJ and ΔS° = ${fix(S, 0)} J/K, at what temperature (K) is ΔG° zero?`), answer: T, unit: "K", steps: ["ΔG = ΔH − TΔS = 0 → T = ΔH / ΔS", `T = ${fix(H * 1000, 0)} J / ${fix(S, 0)} J/K = ${fmt(T)} K`, s > 0 ? t("Bu sıcaklığın üstünde istemlidir.", "Above this temperature it is spontaneous.") : t("Bu sıcaklığın altında istemlidir.", "Below this temperature it is spontaneous.")] };
  }),
  G("equilibrium", "Tablo ile denge derişimi", "Equilibrium concentration with a table", (r) => {
    const c = r.num(0.1, 1, 0.05), K = r.pick([36, 49, 50.5, 54.3, 64]), s = Math.sqrt(K), x = (c * s) / (2 + s);
    return { q: t(`H₂ + I₂ ⇌ 2HI, K = ${fmt(K)}. Kaba ${fmt(c)} M H₂ ve ${fmt(c)} M I₂ konuyor. Dengede [HI] kaç M?`, `H₂ + I₂ ⇌ 2HI, K = ${fmt(K)}. The vessel starts with ${fmt(c)} M H₂ and ${fmt(c)} M I₂. What is [HI] at equilibrium in M?`), answer: 2 * x, unit: "M", steps: [`(2x)² / (${fmt(c)} − x)² = ${fmt(K)}`, t(`İki yanın karekökü: 2x / (${fmt(c)} − x) = ${fmt(s)}`, `Square root of both sides: 2x / (${fmt(c)} − x) = ${fmt(s)}`), `x = ${fmt(x)}, [HI] = 2x = ${fmt(2 * x)} M`] };
  }),
  G("equilibrium", "ΔG°'den ln K'ye", "From ΔG° to ln K", (r) => {
    const g = r.num(-60, 40, 0.5) || -5, ans = (-g * 1000) / (8.314 * 298);
    return { q: t(`298 K'de ΔG° = ${fix(g, 1)} kJ/mol. ln K nedir?`, `ΔG° = ${fix(g, 1)} kJ/mol at 298 K. What is ln K?`), answer: ans, unit: "", steps: ["ΔG° = −RT ln K", `ln K = ${fix(-g * 1000, 0)} / (${t("8,314", "8.314")} × 298) = ${fmt(ans)}`] };
  }),
  G("kinetics", "Birinci derece: süre", "First order: time", (r) => {
    const half = r.num(5, 120, 1), pct = r.pick([5, 10, 20, 30, 40, 75]), k = Math.LN2 / half, T = Math.log(100 / pct) / k;
    return { q: t(`Birinci derece bir tepkimenin yarı ömrü ${half} dk. Başlangıç miktarının %${pct}'${pct === 10 || pct === 30 ? "u" : pct === 20 ? "si" : pct === 40 ? "ı" : "i"} kalması kaç dakika sürer?`, `A first-order reaction has a half-life of ${half} min. How many minutes until ${pct} % of the initial amount is left?`), answer: T, unit: t("dk", "min"), steps: [`k = ${fmt(0.693)} / ${half} = ${fmt(k)} ${t("dk⁻¹", "min⁻¹")}`, `t = ln(100/${pct}) / k = ${fmt(Math.log(100 / pct))} / ${fmt(k)} = ${fmt(T)} ${t("dk", "min")}`] };
  }),
  G("kinetics", "İkinci derece: derişim", "Second order: concentration", (r) => {
    const c = r.num(0.02, 0.5, 0.01), k = r.num(0.01, 0.2, 0.01), T = r.num(100, 1500, 50), ans = C.concentration(2, c, k, T);
    return { q: t(`İkinci derece bir tepkimede k = ${fmt(k)} M⁻¹s⁻¹ ve [A]₀ = ${fmt(c)} M. ${T} s sonra [A] kaç M?`, `In a second-order reaction k = ${fmt(k)} M⁻¹s⁻¹ and [A]₀ = ${fmt(c)} M. What is [A] in M after ${T} s?`), answer: ans, unit: "M", steps: [`1/[A] = 1/${fmt(c)} + ${fmt(k)} × ${T} = ${fmt(1 / ans, 4)}`, `[A] = ${fmt(ans)} M`] };
  }),
  G("kinetics", "Aktifleşme enerjisi", "Activation energy", (r) => {
    const T1 = r.num(290, 320, 5), T2 = T1 + r.pick([10, 15, 20, 25]), q = r.num(1.5, 6, 0.1), E = C.activationEnergy(1, T1, q, T2);
    return { q: t(`Sıcaklık ${T1} K'den ${T2} K'ye çıkınca hız sabiti ${fmt(q)} katına çıkıyor. Ea kaç kJ/mol?`, `When the temperature rises from ${T1} K to ${T2} K the rate constant grows by a factor of ${fmt(q)}. What is Ea in kJ/mol?`), answer: E, unit: "kJ/mol", steps: ["ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂)", `Ea = ${t("8,314", "8.314")} × ln ${fmt(q)} / (1/${T1} − 1/${T2}) = ${fmt(E)} kJ/mol`] };
  }),
  G("acids-bases", "Zayıf asit pH'ı", "pH of a weak acid", (r) => {
    const [f, K] = r.pick([["CH3COOH", 1.8e-5], ["C6H5COOH", 6.3e-5], ["HOCl", 2.9e-8], ["HCN", 6.2e-10]]), c = r.num(0.05, 0.5, 0.05), x = Math.sqrt(K * c), pH = C.phWeakAcid(K, c);
    return { q: t(`${fmt(c)} M ${u(f)} çözeltisinin pH'ı nedir? (Ka = ${fmt(K, 2)})`, `What is the pH of ${fmt(c)} M ${u(f)}? (Ka = ${fmt(K, 2)})`), answer: pH, unit: "", tolAbs: 0.03, steps: [`x ≈ √(Ka·c) = √(${fmt(K, 2)} × ${fmt(c)}) = ${fmt(x)} M`, `pH = −log(${fmt(x)}) = ${fix(-Math.log10(x), 2)}`] };
  }),
  G("acids-bases", "Zayıf baz pH'ı", "pH of a weak base", (r) => {
    const [f, K] = r.pick([["NH3", 1.8e-5], ["C5H5N", 1.5e-9], ["NH2OH", 9.1e-9]]), c = r.num(0.05, 0.5, 0.05), x = Math.sqrt(K * c), pH = C.phWeakBase(K, c);
    return { q: t(`${fmt(c)} M ${u(f)} çözeltisinin pH'ı nedir? (Kb = ${fmt(K, 2)})`, `What is the pH of ${fmt(c)} M ${u(f)}? (Kb = ${fmt(K, 2)})`), answer: pH, unit: "", tolAbs: 0.03, steps: [`[OH⁻] ≈ √(Kb·c) = ${fmt(x)} M`, `pOH = ${fix(-Math.log10(x), 2)}`, `pH = 14 − pOH = ${fix(14 + Math.log10(x), 2)}`] };
  }),
  G("buffers", "Tampon pH'ı", "pH of a buffer", (r) => {
    const [a, b, K] = r.pick([["CH3COOH", "CH3COONa", 1.8e-5], ["HF", "NaF", 6.6e-4], ["HCOOH", "HCOONa", 1.8e-4]]), ca = r.num(0.05, 0.5, 0.05), cb = r.num(0.05, 0.5, 0.05), pK = -Math.log10(K), pH = C.henderson(pK, cb, ca);
    return { q: t(`${fmt(ca)} M ${u(a)} ve ${fmt(cb)} M ${u(b)} içeren tamponun pH'ı nedir? (Ka = ${fmt(K, 2)})`, `What is the pH of a buffer with ${fmt(ca)} M ${u(a)} and ${fmt(cb)} M ${u(b)}? (Ka = ${fmt(K, 2)})`), answer: pH, unit: "", tolAbs: 0.03, steps: [`pKa = ${fix(pK, 2)}`, `pH = ${fix(pK, 2)} + log(${fmt(cb)} / ${fmt(ca)}) = ${fix(pH, 2)}`] };
  }),
  G("buffers", "Kuvvetli asit–baz titrasyonu", "Strong acid–base titration", (r) => {
    const V = r.pick([20, 25, 50]), c = r.pick([0.1, 0.2]), over = r.pick([true, false]), v = over ? V + r.num(2, 15, 1) : V - r.num(3, 15, 1), n = (c * Math.abs(v - V)) / 1000, x = (n * 1000) / (V + v), pH = over ? 14 + Math.log10(x) : -Math.log10(x);
    return { q: t(`${V} mL ${fmt(c)} M HCl'ye ${v} mL ${fmt(c)} M NaOH ekleniyor. pH nedir?`, `${v} mL of ${fmt(c)} M NaOH is added to ${V} mL of ${fmt(c)} M HCl. What is the pH?`), answer: pH, unit: "", tolAbs: 0.03, steps: [t(`Artan ${over ? "OH⁻" : "H₃O⁺"}: ${fmt(n)} mol`, `Excess ${over ? "OH⁻" : "H₃O⁺"}: ${fmt(n)} mol`), t(`Toplam hacim ${V + v} mL → ${fmt(x)} M`, `Total volume ${V + v} mL → ${fmt(x)} M`), over ? `pOH = ${fix(-Math.log10(x), 2)}, pH = ${fix(pH, 2)}` : `pH = ${fix(pH, 2)}`] };
  }),
  G("solids", "Kristal yoğunluğu", "Density of a crystal", (r) => {
    const [m, type, rad] = r.pick([["K", "bcc", 227], ["Fe", "bcc", 124], ["W", "bcc", 137], ["Cu", "fcc", 128], ["Al", "fcc", 143], ["Ag", "fcc", 144], ["Ni", "fcc", 124]]), c = C.cubicCell(type, rad, M(m)), name = type === "bcc" ? t("iç merkezli kübik", "body-centred cubic") : t("yüzey merkezli kübik", "face-centred cubic");
    return { q: t(`${m} ${name} yapıda kristallenir, atom yarıçapı ${rad} pm. Yoğunluğu kaç g/cm³?`, `${m} crystallizes in a ${name} structure with atomic radius ${rad} pm. What is its density in g/cm³?`), answer: c.density, unit: "g/cm³", steps: [`${type === "bcc" ? "a√3" : "a√2"} = 4r → a = ${fmt(c.edge, 4)} pm = ${fmt(c.edge * 1e-10, 4)} cm`, `${t("Hücrede", "Per cell")} ${c.atoms} ${t("atom", "atoms")}: m = ${c.atoms} × ${fix(M(m), 2)} / ${fmt(C.CONST.NA, 4)} = ${fmt((c.atoms * M(m)) / C.CONST.NA)} g`, `d = m / a³ = ${fmt(c.density)} g/cm³`] };
  }),
  G("liquids", "Clausius–Clapeyron", "Clausius–Clapeyron", (r) => {
    const [tr, en, H, P1, T1] = r.pick([["su", "water", 40.7, 760, 373], ["etanol", "ethanol", 39.3, 760, 351.5], ["benzen", "benzene", 33.9, 100, 299]]), T2 = Math.round(T1 - r.num(5, 25, 1)), P = C.vaporPressure(P1, T1, H, T2);
    return { q: t(`${tr} için buharlaşma ısısı = ${fmt(H)} kJ/mol, ${fmt(T1, 4)} K'de buhar basıncı ${P1} mmHg. ${T2} K'de kaç mmHg?`, `For ${en} heat of vaporization = ${fmt(H)} kJ/mol and the vapour pressure at ${fmt(T1, 4)} K is ${P1} mmHg. What is it at ${T2} K in mmHg?`), answer: P, unit: "mmHg", tol: 0.03, steps: ["ln(P₂/P₁) = −(ΔH/R)(1/T₂ − 1/T₁)", `ln(P₂/P₁) = ${fmt(Math.log(P / P1))}`, `P₂ = ${fmt(P)} mmHg`] };
  }),
  G("solutions", "Donma noktası", "Freezing point", (r) => {
    const [f, i] = r.pick([["C6H12O6", 1], ["CO(NH2)2", 1], ["NaCl", 2], ["CaCl2", 3], ["KBr", 2]]), m = r.num(5, 60, 1), w = r.pick([100, 200, 250, 500]), b = m / M(f) / (w / 1000), T = -i * 1.86 * b;
    return { q: t(`${m} g ${u(f)} ${w} g suda çözülüyor. Çözelti kaç °C'de donar? (Kd = ${fix(1.86)} °C/m, tuz tam ayrışır)`, `${m} g of ${u(f)} is dissolved in ${w} g of water. At what temperature in °C does the solution freeze? (Kf = ${fix(1.86)} °C/m, salts dissociate fully)`), answer: T, unit: "°C", steps: [`m = (${m} / ${fix(M(f), 2)}) mol / ${fmt(w / 1000)} kg = ${fmt(b)} m`, `i = ${i}`, `ΔT = −${i} × ${fix(1.86)} × ${fmt(b)} = ${fmt(T)} °C`] };
  }),
  G("solutions", "Osmotik basınçtan mol kütlesi", "Molar mass from osmotic pressure", (r) => {
    const m = r.num(0.5, 3, 0.1), V = r.pick([50, 100, 200, 250]), mm = r.num(2, 12, 0.5), T = 298, ans = (m * C.CONST.R * T) / ((mm / 760) * (V / 1000));
    return { q: t(`${fmt(m)} g protein içeren ${V} mL çözeltinin 25 °C'deki osmotik basıncı ${fmt(mm)} mmHg. Proteinin mol kütlesi kaç g/mol?`, `A ${V} mL solution with ${fmt(m)} g of a protein has an osmotic pressure of ${fmt(mm)} mmHg at 25 °C. What is the molar mass in g/mol?`), answer: ans, unit: "g/mol", steps: [`π = ${fmt(mm)} / 760 = ${fmt(mm / 760)} atm`, `n = πV / RT = ${fmt(m / ans)} mol`, `M = ${fmt(m)} / ${fmt(m / ans)} = ${fmt(ans)} g/mol`] };
  }),
  G("electrochemistry", "Nernst eşitliği", "The Nernst equation", (r) => {
    const [a, za, ea, b, zb, eb] = r.pick([["Zn", "²⁺", -0.763, "Cu", "²⁺", 0.34], ["Fe", "²⁺", -0.44, "Ni", "²⁺", -0.257], ["Mg", "²⁺", -2.356, "Zn", "²⁺", -0.763]]), ca = r.pick([0.01, 0.1, 0.5, 1]), cb = r.pick([0.001, 0.01, 0.1, 2]), E0 = eb - ea, E = C.nernst(E0, 2, ca / cb, 298);
    return { q: t(`${a} | ${a}${za} (${fmt(ca)} M) || ${b}${zb} (${fmt(cb)} M) | ${b} pilinin 25 °C'deki gerilimi kaç V? (E°: ${a}${za}/${a} ${fix(ea, 3)} V, ${b}${zb}/${b} ${fix(eb, 3)} V)`, `What is the voltage at 25 °C of the cell ${a} | ${a}${za} (${fmt(ca)} M) || ${b}${zb} (${fmt(cb)} M) | ${b}? (E°: ${a}${za}/${a} ${fix(ea, 3)} V, ${b}${zb}/${b} ${fix(eb, 3)} V)`), answer: E, unit: "V", tolAbs: 0.006, tol: 0, steps: [`E° = ${fix(eb, 3)} − (${fix(ea, 3)}) = ${fix(E0, 3)} V`, `Q = ${fmt(ca)} / ${fmt(cb)} = ${fmt(ca / cb)}`, `E = ${fix(E0, 3)} − (${t("0,0592", "0.0592")}/2) log(${fmt(ca / cb)}) = ${fix(E, 3)} V`] };
  }),
  G("electrochemistry", "Elektroliz", "Electrolysis", (r) => {
    const [m, n] = r.pick([["Cu", 2], ["Ag", 1], ["Au", 3], ["Al", 3]]), I = r.num(1, 12, 0.5), T = r.num(10, 120, 5), g = C.deposited(I, T * 60, M(m), n);
    return { q: t(`${m}${["⁺", "²⁺", "³⁺"][n - 1]} iyonundan ${fmt(I)} A akımla ${T} dakikada kaç gram ${m} toplanır?`, `How many grams of ${m} does a current of ${fmt(I)} A deposit from ${m}${["⁺", "²⁺", "³⁺"][n - 1]} in ${T} minutes?`), answer: g, unit: "g", steps: [`q = ${fmt(I)} × ${T * 60} = ${fmt(I * T * 60)} C`, `n(e⁻) = q / 96485 = ${fmt((I * T * 60) / 96485)} mol`, `m = ${fmt((I * T * 60) / 96485)} / ${n} × ${fix(M(m), 2)} = ${fmt(g)} g`] };
  }),
  G("nuclear", "Yaş tayini", "Dating", (r) => {
    const p = r.num(12, 90, 1), T = (5730 * Math.log(100 / p)) / Math.LN2;
    return { q: t(`Bir tahta parçasındaki ¹⁴C etkinliği canlı ağaçtakinin %${p} kadarı. Kaç yaşındadır? (t½ = 5730 yıl)`, `The ¹⁴C activity of a piece of wood is ${p} % of that of a living tree. How old is it? (t½ = 5730 years)`), answer: T, unit: t("yıl", "years"), steps: [`k = ${fmt(0.693)} / 5730 = ${fmt(Math.LN2 / 5730)} ${t("yıl⁻¹", "yr⁻¹")}`, `t = ln(100/${p}) / k = ${fmt(T)} ${t("yıl", "years")}`] };
  }),
];
/** Is the reader's number right? */
export const accepts = ({ answer, tol = 0.02, tolAbs = 0 }, x) => Math.abs(x - answer) <= Math.max(Math.abs(answer) * tol, tolAbs);
/** Random source with a seed, so a test can repeat a question. */
export function randomFrom(next = Math.random) {
  return { pick: (list) => list[Math.floor(next() * list.length)], num: (min, max, step) => { const n = Math.round((max - min) / step); return Number((min + Math.floor(next() * (n + 1)) * step).toFixed(6)); } };
}
