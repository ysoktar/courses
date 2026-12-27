// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", title_en: "Overview", desc_en: "A map of the course, how to study it and what the exams cover." },
    { id: "periodic-table", title: "Periyodik tablo", desc: "118 element: kütle, elektron dizilimi, elektronegatiflik; mol kütlesi hesabı.", title_en: "Periodic table", desc_en: "118 elements: mass, electron configuration, electronegativity; a molar mass calculator." },
  ] },
  { part: "Madde ve hesap", part_en: "Matter and calculation", short: "1–5", items: [
    { id: "measurement", num: 1, exam: "midterm", title: "Ölçme ve anlamlı rakamlar", desc: "SI birimleri, birim çevirme, kesinlik ve doğruluk, anlamlı rakam kuralları.", title_en: "Measurement and significant figures", desc_en: "SI units, unit conversion, precision and accuracy, the rules for significant figures." },
    { id: "atoms", num: 2, exam: "midterm", title: "Atomlar, izotoplar ve mol", desc: "Atom kavramının deneyleri, izotoplar, ortalama atom kütlesi, mol ve Avogadro sayısı.", title_en: "Atoms, isotopes and the mole", desc_en: "The experiments behind the atom, isotopes, average atomic mass, the mole and Avogadro's number." },
    { id: "compounds", num: 3, exam: "midterm", title: "Bileşikler ve formüller", desc: "Yükseltgenme basamağı, adlandırma, yüzde bileşim, basit formül ve yakma analizi.", title_en: "Compounds and formulas", desc_en: "Oxidation states, naming, percent composition, empirical formulas and combustion analysis." },
    { id: "stoichiometry", num: 4, exam: "midterm", title: "Stokiyometri", desc: "Denklem denkleştirme, mol oranları, sınırlayıcı bileşen, verim, molarite ve seyreltme.", title_en: "Stoichiometry", desc_en: "Balancing equations, mole ratios, limiting reagent, yield, molarity and dilution." },
    { id: "aqueous", num: 5, exam: "midterm", title: "Sulu çözelti tepkimeleri", desc: "Elektrolitler, çözünürlük kuralları ve çökelme, asit-baz, yükseltgenme-indirgenme denkleştirme.", title_en: "Reactions in aqueous solution", desc_en: "Electrolytes, solubility rules and precipitation, acid–base reactions, balancing redox." },
  ] },
  { part: "Gazlar ve atomun yapısı", part_en: "Gases and atomic structure", short: "6–9", items: [
    { id: "gases", num: 6, exam: "midterm", title: "Gazlar", desc: "Gaz yasaları, ideal gaz, kısmi basınç, kinetik kuram, yayılma ve gerçek gazlar.", title_en: "Gases", desc_en: "The gas laws, ideal gases, partial pressure, kinetic theory, effusion and real gases." },
    { id: "quantum", num: 7, exam: "midterm", title: "Işık ve kuantum kuramı", desc: "Elektromanyetik ışıma, foton, fotoelektrik olay, hidrojen spektrumu, Bohr, de Broglie, Heisenberg.", title_en: "Light and quantum theory", desc_en: "Electromagnetic radiation, photons, the photoelectric effect, the hydrogen spectrum, Bohr, de Broglie, Heisenberg." },
    { id: "electrons", num: 8, exam: "midterm", title: "Elektron dizilimleri ve periyodik özellikler", desc: "Kuantum sayıları, orbitaller, Aufbau, Pauli, Hund; yarıçap, iyonlaşma enerjisi, elektron ilgisi.", title_en: "Electron configurations and periodic trends", desc_en: "Quantum numbers, orbitals, Aufbau, Pauli, Hund; radius, ionization energy, electron affinity." },
    { id: "bonding", num: 9, exam: "midterm", title: "Kimyasal bağlar ve Lewis yapıları", desc: "İyonik ve kovalent bağ, örgü enerjisi, elektronegatiflik, Lewis yapısı kurma, biçimsel yük, rezonans.", title_en: "Chemical bonds and Lewis structures", desc_en: "Ionic and covalent bonds, lattice energy, electronegativity, building Lewis structures, formal charge, resonance." },
  ] },
  { part: "Enerji", part_en: "Energy", short: "10–11", items: [
    { id: "thermochemistry", num: 10, exam: "midterm", title: "Termokimya", desc: "Isı, iş, iç enerji, entalpi, kalorimetre, Hess yasası, oluşum entalpileri, bağ enerjileri.", title_en: "Thermochemistry", desc_en: "Heat, work, internal energy, enthalpy, calorimetry, Hess's law, enthalpies of formation, bond energies." },
    { id: "entropy", num: 11, exam: "midterm", title: "Entropi ve serbest enerji", desc: "İstemlilik, entropi, ikinci ve üçüncü yasa, Gibbs serbest enerjisi, ısı makineleri.", title_en: "Entropy and free energy", desc_en: "Spontaneity, entropy, the second and third laws, Gibbs free energy, heat engines." },
  ] },
  { part: "Denge ve hız", part_en: "Equilibrium and rate", short: "12–15", items: [
    { id: "equilibrium", num: 12, exam: "midterm", title: "Kimyasal denge", desc: "K ve Q, Kp ile Kc, denge tablosu, Le Châtelier, ΔG° ile K, van 't Hoff, Haber süreci.", title_en: "Chemical equilibrium", desc_en: "K and Q, Kp and Kc, ICE tables, Le Châtelier, ΔG° and K, van 't Hoff, the Haber process." },
    { id: "kinetics", num: 13, exam: "final", title: "Kimyasal kinetik", desc: "Tepkime hızı, hız yasası, 0., 1. ve 2. derece tepkimeler, yarı ömür, Arrhenius, mekanizma, katalizör.", title_en: "Chemical kinetics", desc_en: "Reaction rate, rate laws, zero, first and second order, half-life, Arrhenius, mechanisms, catalysts." },
    { id: "acids-bases", num: 14, exam: "final", title: "Asitler ve bazlar", desc: "Arrhenius, Brønsted–Lowry, Lewis; pH, Ka, Kb, iyonlaşma yüzdesi, tuzların hidrolizi.", title_en: "Acids and bases", desc_en: "Arrhenius, Brønsted–Lowry, Lewis; pH, Ka, Kb, percent ionization, hydrolysis of salts." },
    { id: "buffers", num: 15, exam: "final", title: "Tamponlar, titrasyon ve Kçç", desc: "Henderson–Hasselbalch, tampon hazırlama, titrasyon eğrileri, indikatörler, çözünürlük çarpımı.", title_en: "Buffers, titration and Ksp", desc_en: "Henderson–Hasselbalch, making buffers, titration curves, indicators, the solubility product." },
  ] },
  { part: "Yoğun fazlar ve çözeltiler", part_en: "Condensed phases and solutions", short: "16–18", items: [
    { id: "solids", num: 16, exam: "final", title: "Katılar ve kristal yapılar", desc: "Katı türleri, yedi kristal sistemi, basit, iç ve yüzey merkezli kübik, yoğunluk, iyonik yapılar, polimerler.", title_en: "Solids and crystal structures", desc_en: "Types of solid, seven crystal systems, simple, body- and face-centred cubic, density, ionic structures, polymers." },
    { id: "liquids", num: 17, exam: "final", title: "Sıvılar ve faz diyagramları", desc: "Moleküller arası kuvvetler, viskozite, yüzey gerilimi, buhar basıncı, Clausius–Clapeyron, bağıl nem, faz diyagramı.", title_en: "Liquids and phase diagrams", desc_en: "Intermolecular forces, viscosity, surface tension, vapour pressure, Clausius–Clapeyron, relative humidity, phase diagrams." },
    { id: "solutions", num: 18, exam: "final", title: "Çözeltiler ve koligatif özellikler", desc: "Derişim birimleri, Henry, Raoult ve sapmalar, kaynama ve donma noktası, osmoz, van 't Hoff çarpanı.", title_en: "Solutions and colligative properties", desc_en: "Concentration units, Henry, Raoult and deviations, boiling and freezing points, osmosis, the van 't Hoff factor." },
  ] },
  { part: "Elektrokimya ve çekirdek", part_en: "Electrochemistry and the nucleus", short: "19–20", items: [
    { id: "electrochemistry", num: 19, exam: "final", title: "Elektrokimya", desc: "Galvanik piller, E°, ΔG° ve K, Nernst, piller ve yakıt hücreleri, korozyon, elektroliz.", title_en: "Electrochemistry", desc_en: "Galvanic cells, E°, ΔG° and K, Nernst, batteries and fuel cells, corrosion, electrolysis." },
    { id: "nuclear", num: 20, exam: "final", title: "Çekirdek tepkimeleri", desc: "Radyoaktif bozunma türleri, çekirdek denklemleri, yarı ömür ve yaş tayini, kütle kaybı.", title_en: "Nuclear reactions", desc_en: "Kinds of radioactive decay, nuclear equations, half-life and dating, mass defect." },
  ] },
  { part: "Alıştırma ve başvuru", part_en: "Practice and reference", items: [
    { id: "drill", title: "Alıştırma üreteci", desc: "Her konudan sınırsız hesap sorusu, cevap denetimi ve adım adım çözüm.", title_en: "Practice generator", desc_en: "Unlimited calculation questions from every topic, with answer checking and step-by-step solutions." },
    { id: "problems-midterm", title: "Soru bankası: ara sınav", desc: "Ara sınav konularından çözümlü sorular.", title_en: "Problem bank: midterm", desc_en: "Solved problems on the midterm topics." },
    { id: "problems-final", title: "Soru bankası: final", desc: "Final konularından çözümlü sorular.", title_en: "Problem bank: final", desc_en: "Solved problems on the final topics." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli bir ara sınav ve bir final denemesi, puanlama ve çözümlerle.", title_en: "Mock exams", desc_en: "A timed mock midterm and final, with marking and solutions." },
    { id: "formulas", title: "Formül kâğıdı", desc: "Bütün formüller, sabitler ve ne zaman kullanılacakları; yazdırılabilir.", title_en: "Formula sheet", desc_en: "Every formula and constant and when to use it; printable." },
    { id: "glossary", title: "Sözlük", desc: "Dersin terimleri, Türkçe ve İngilizce, kısa tanımlarıyla.", title_en: "Glossary", desc_en: "The terms of the course in English and Turkish, with short definitions." },
  ] },
];
