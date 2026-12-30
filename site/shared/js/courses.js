// The courses of the platform. Everything that lists them (hub page, course menu, search, build, tests) reads this file.
// Nothing here touches the DOM, so the build and the tests import it too.

/**
 * layout: where the pages of the two languages live
 *   "folder"  x.html (Turkish) and en/x.html
 *   "suffix"  x.html (Turkish) and x.en.html
 *   "runtime" one x.html that switches language in the browser (?lang=tr | en)
 *   "app"     a single page with #/routes, Turkish only
 */
export const COURSES = [
  {
    id: "graph-theory", code: "BIL489/589", layout: "runtime", accent: ["#15803d", "#2fb36b"],
    title: "Çizge Kuramı ve Ağ Bilimi", title_en: "Graph Theory and Network Science", brand: "Çizge Kuramı", brand_en: "Graph Theory",
    desc: "Rastgele ve ölçekten bağımsız ağlar, derece korelasyonları, dayanıklılık, düğüm gömmeleri ve GNN'ler; kitabın gerçek verisiyle.",
    desc_en: "Random and scale-free networks, degree correlations, robustness, node embeddings and GNNs, on the book's own data.",
    logo: '<g stroke="var(--axis)" stroke-width="1.6"><path d="M14 14 5 6M14 14l9-9M14 14l10 5M14 14l-8 8M14 14l1 11M5 6l18-1"/></g><circle cx="14" cy="14" r="5.2" fill="var(--accent)"/><circle cx="5" cy="6" r="2.6" fill="var(--s2)"/><circle cx="23" cy="5" r="2.6" fill="var(--s1)"/><circle cx="24" cy="19" r="2.3" fill="var(--accent)"/><circle cx="6" cy="22" r="2.3" fill="var(--accent)"/><circle cx="15" cy="25" r="2" fill="var(--accent)"/>',
  },
  {
    id: "database-systems", code: "BIL372/BIL071", layout: "folder", accent: ["#c2410c", "#f0793f"],
    title: "Veritabanı Sistemleri", title_en: "Database Systems", brand: "Veritabanı", brand_en: "Databases",
    desc: "ER modelinden SQL'e, normalizasyondan transaction'lara; her sorgu tarayıcıda gerçek bir MySQL motorunda çalışır.",
    desc_en: "From the ER model to SQL, normalization and transactions; every query runs on a real MySQL engine in the browser.",
    logo: '<ellipse cx="14" cy="6.5" rx="9" ry="3.5" fill="var(--accent)"/><path d="M5 6.5v15c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v-15" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M5 11.5c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5M5 16.5c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5" fill="none" stroke="var(--text-2)" stroke-width="1.8"/>',
  },
  {
    id: "parallel-computing", code: "BİL 455/533", layout: "folder", accent: ["#4d7c0f", "#84cc16"],
    title: "Paralel Hesaplama", title_en: "Parallel Computing", brand: "Paralel", brand_en: "Parallel",
    desc: "Thread'ler, kilitler, CUDA, bellek hiyerarşisi, coalescing, reduction ve stream'ler; canlandırmalar ve deneme sınavıyla.",
    desc_en: "Threads, locks, CUDA, the memory hierarchy, coalescing, reductions and streams, with animations and a mock exam.",
    logo: '<rect x="3" y="3" width="22" height="22" rx="4" fill="none" stroke="var(--accent)" stroke-width="2"/><path fill="var(--accent)" d="M7 7h4v4H7zM12 7h4v4h-4zM17 7h4v4h-4zM7 12h4v4H7zM12 12h4v4h-4zM17 12h4v4h-4z"/><path fill="var(--text-2)" d="M7 17h4v4H7zM12 17h4v4h-4zM17 17h4v4h-4z"/>',
  },
  {
    id: "machine-learning", code: "BİL/YAP 470 · BİL 570", layout: "suffix", accent: ["#0f766e", "#2bb3a3"],
    title: "Yapay Öğrenme", title_en: "Machine Learning", brand: "Yapay Öğrenme", brand_en: "ML",
    desc: "KNN'den dikkat mekanizmasına 49 konu; her yöntem önce elle çözülür, sonra araçta denenir. Açık uçlu ve hesaplı sorularla.",
    desc_en: "49 topics from nearest neighbours to attention; every method is first worked by hand, then tried in a tool. With open and calculation questions.",
    logo: '<path d="M6 8l9-2M6 8l9 6M6 8l9 14M6 20l9-14M6 20l9-6M6 20l9 2M15 6l8.5 8M15 14h8.5M15 22l8.5-8" stroke="var(--text-2)" stroke-width=".9" opacity=".6"/><circle cx="6" cy="8" r="3" fill="var(--accent)"/><circle cx="6" cy="20" r="3" fill="var(--accent)"/><circle cx="15" cy="6" r="2.6" fill="var(--text-2)"/><circle cx="15" cy="14" r="2.6" fill="var(--text-2)"/><circle cx="15" cy="22" r="2.6" fill="var(--text-2)"/><circle cx="23.5" cy="14" r="3" fill="var(--accent)"/>',
  },
  {
    id: "chemistry", code: "KİM 101", layout: "suffix", accent: ["#6d3fc4", "#b39af5"],
    title: "Genel Kimya", title_en: "General Chemistry", brand: "Kimya", brand_en: "Chemistry",
    desc: "Mol kavramından elektrokimyaya yirmi konu; deney gibi oynanan araçlar, çözümlü sorular ve deneme sınavlarıyla.",
    desc_en: "Twenty topics from the mole to electrochemistry, with tools to experiment with, solved problems and mock exams.",
    logo: '<path d="M11 3v7.500L4.600 21.200A2.600 2.600 0 0 0 6.800 25h14.400a2.600 2.600 0 0 0 2.200-3.800L17 10.500V3" fill="none" stroke="var(--text-2)" stroke-width="2" stroke-linejoin="round"/><path d="M8.100 17h11.800l2.300 4a1.400 1.400 0 0 1-1.200 2.100H7a1.400 1.400 0 0 1-1.200-2.100z" fill="var(--accent)"/><path d="M9.300 3h9.400" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="20" r="1.300" fill="var(--accent-ink)"/><circle cx="16.200" cy="18.800" r="1" fill="var(--accent-ink)"/>',
  },
  {
    id: "combinatorics", code: "BİL 133", layout: "suffix", accent: ["#1f5fbf", "#86b1f7"],
    title: "Kombinatorik", title_en: "Combinatorics", brand: "Kombinatorik", brand_en: "Combinatorics",
    desc: "Mantık ve kanıt, algoritma çözümlemesi, yinelemeler ve toplamlar; yazdığınız kanıtı satır satır denetleyen bir atölyeyle.",
    desc_en: "Logic and proof, analysis of algorithms, recurrences and sums, with a workshop that checks your proofs line by line.",
    logo: '<path d="M18.5 5H6.500l6.800 9-6.800 9h12" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="21.500" cy="14" r="2.300" fill="var(--text-2)"/>',
  },
  {
    id: "java", code: "BİL 211", layout: "suffix", accent: ["#be185d", "#f472b6"],
    title: "Nesne Yönelimli Programlama", title_en: "Object-Oriented Programming", brand: "Java", brand_en: "Java",
    desc: "Özyinelemeden iş parçacıklarına Java; sayfada derlenen, satır satır izlenen ve pencere açan programlarla.",
    desc_en: "Java from recursion to threads, with programs that compile, step line by line and open windows right in the page.",
    logo: '<path d="M11 5C8.500 5 7.800 6.100 7.800 8.200v2.900c0 1.800-.9 2.900-2.800 2.900 1.900 0 2.800 1.100 2.800 2.900v2.900C7.800 21.900 8.500 23 11 23M17 5c2.500 0 3.200 1.100 3.200 3.200v2.900c0 1.800.9 2.900 2.800 2.900-1.900 0-2.800 1.100-2.800 2.900v2.900c0 2.100-.7 3.200-3.200 3.200" fill="none" stroke="var(--accent)" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="14" r="2.200" fill="var(--text-2)"/>',
  },
  {
    id: "data-structures", code: "BİL 212", layout: "suffix", accent: ["#0e7490", "#38bdd8"],
    title: "Veri Yapıları", title_en: "Data Structures", brand: "Veri Yapıları", brand_en: "Data Structures",
    desc: "Diziden B ağacına ve çizgelere; kendi elinizle işlettiğiniz yapılar ve yanlarında adım adım ilerleyen Java kodu.",
    desc_en: "From arrays to B-trees and graphs: structures you operate yourself, with the Java code moving beside them.",
    logo: '<path d="M14 6.500 7 14M14 6.500l7 7.500M7 14l-3.200 7.500M7 14l3.600 7.500M21 14l-3.600 7.500" stroke="var(--text-2)" stroke-width="1.700"/><circle cx="14" cy="6" r="3.300" fill="var(--accent)"/><circle cx="7" cy="14" r="2.900" fill="var(--accent)"/><circle cx="21" cy="14" r="2.900" fill="var(--accent)"/><g fill="var(--text-2)"><circle cx="3.800" cy="22" r="2.300"/><circle cx="10.600" cy="22" r="2.300"/><circle cx="17.400" cy="22" r="2.300"/></g>',
  },
  {
    id: "systems-programming", code: "BİL 214", layout: "suffix", accent: ["#1f7a43", "#4cc47a"],
    title: "Sistem Programlama", title_en: "Systems Programming", brand: "Sistem Programlama", brand_en: "Systems Programming",
    desc: "Linux kabuğundan C'ye, bellekten süreçlere; sayfanın içinde çalışan bir uçbirim ve gcc ile.",
    desc_en: "From the Linux shell to C, from memory to processes, with a terminal and gcc that run in the page.",
    logo: '<rect x="2.500" y="4.500" width="23" height="19" rx="3.500" fill="none" stroke="var(--text-2)" stroke-width="1.700"/><path d="M7 11l4 3.500-4 3.500" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 18.500h6.500" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round"/>',
  },
  {
    id: "cpp", code: "C++20", layout: "suffix", accent: ["#4338ca", "#a5b0ff"],
    title: "C++ ile Programlama", title_en: "Programming in C++", brand: "C++", brand_en: "C++",
    desc: "İlk derlemeden kavramlara ve iş parçacıklarına otuz üç konu; programlar gerçek g++ ile derlenir, bellek satır satır izlenir.",
    desc_en: "Thirty-three topics from the first compile to concepts and threads; programs are compiled by the real g++ and memory is shown line by line.",
    logo: '<path d="M14.500 8.200a7 7 0 1 0 0 11.600" fill="none" stroke="var(--text-2)" stroke-width="2.800" stroke-linecap="round"/><path d="M17.500 10.500v7M14 14h7M24 10.500v7M20.500 14h7" stroke="var(--accent)" stroke-width="2.200" stroke-linecap="round"/>',
  },
  {
    id: "algorithms", code: "BİL 331", layout: "suffix", accent: ["#92600a", "#e3b341"],
    title: "Algoritma Analizi", title_en: "Analysis of Algorithms", brand: "Algoritmalar", brand_en: "Algorithms",
    desc: "Böl ve fethetten çizgelere yirmi dokuz konu; sözde kodu gerçekten çalıştıran, adımlarını size soran bir atölyeyle.",
    desc_en: "Twenty-nine topics from divide and conquer to graphs, with a workshop that really runs pseudocode and asks you for the next step.",
    logo: '<path d="M14 6v4.500M14 10.500 6.500 17M14 10.500 21.500 17" stroke="var(--text-2)" stroke-width="1.800" fill="none"/><rect x="8" y="2.500" width="12" height="7" rx="2" fill="var(--accent)"/><rect x="2" y="17" width="9.500" height="7" rx="2" fill="var(--accent)"/><rect x="16.500" y="17" width="9.500" height="7" rx="2" fill="none" stroke="var(--accent)" stroke-width="2"/>',
  },
  {
    id: "probability", code: "BİL 345", layout: "suffix", accent: ["#0f7d77", "#5cc8bf"],
    title: "Olasılık ve İstatistik", title_en: "Probability and Statistics", brand: "Olasılık", brand_en: "Probability",
    desc: "Olaylardan hipotez testlerine otuz bir konu; deneyi binlerce kez yineleyen, tabloyu ve integrali gözünüzün önünde kuran araçlarla.",
    desc_en: "Thirty-one topics from events to hypothesis tests, with tools that repeat an experiment thousands of times and build tables and integrals before your eyes.",
    logo: '<path d="M3.500 22c5.500 0 6-16 10.500-16s5 16 10.500 16" stroke="var(--text-2)" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M14 6c4.500 0 5 16 10.500 16H14z" fill="var(--accent)"/>',
  },
  {
    id: "statistics", code: "END 214", layout: "suffix", accent: ["#4a4fc4", "#a7abf8"],
    title: "Olasılık ve İstatistik II", title_en: "Probability and Statistics II", brand: "İstatistik II", brand_en: "Statistics II",
    desc: "Veriyi özetlemekten regresyona yirmi dokuz konu; kendi verinizle tablo, grafik, güven aralığı ve test kuran araçlarla.",
    desc_en: "Twenty-nine topics from describing data to regression, with tools that build tables, charts, intervals and tests from your own data.",
    logo: '<path d="M4 4v20h20" stroke="var(--text-2)" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M7 21L23 7" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/><g fill="var(--accent)"><circle cx="9" cy="16" r="1.900"/><circle cx="13" cy="19" r="1.900"/><circle cx="16.500" cy="10" r="1.900"/><circle cx="21" cy="12.500" r="1.900"/></g>',
  },
  {
    id: "operations-research", code: "END 294", layout: "suffix", accent: ["#a3490f", "#f0a873"],
    title: "Yöneylem Araştırması I", title_en: "Operations Research I", brand: "Yöneylem", brand_en: "Operations Research",
    desc: "Modellemekten dualiteye yirmi yedi konu; yazdığınız modeli denetleyen, bölgeyi çizen ve simplex tablolarını adım adım kuran araçlarla.",
    desc_en: "Twenty-seven topics from modelling to duality, with tools that check the model you write, draw the region and build the simplex tableaus step by step.",
    logo: '<path d="M4 3.500V24h20.500" stroke="var(--text-2)" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M4 9l8 1.500 6.500 6L20 24H4z" fill="var(--accent)" fill-opacity=".45" stroke="var(--accent)" stroke-width="1.800" stroke-linejoin="round"/><path d="M13 5l11 10" stroke="var(--accent)" stroke-width="1.800" stroke-dasharray="3 2.500" stroke-linecap="round"/><circle cx="18.500" cy="16.500" r="2.300" fill="var(--accent)"/>',
  },
  {
    id: "operations-research-2", code: "END 395", layout: "suffix", accent: ["#8a2f5c", "#e59abf"],
    title: "Yöneylem Araştırması II", title_en: "Operations Research II", brand: "Yöneylem II", brand_en: "Operations Research II",
    desc: "Tam sayılı modellerden ağ akışlarına yirmi sekiz konu; dal–sınır ağacını, kesmeleri, sezgiselleri ve ulaştırma tablolarını adım adım çalıştıran araçlarla.",
    desc_en: "Twenty-eight topics from integer models to network flows, with tools that run branch and bound, cutting planes, heuristics and transportation tables step by step.",
    logo: '<path d="M14 6.500L7.500 14M14 6.500l6.500 7.500M7.500 14L4.500 22M7.500 14l4 8M20.500 14v8" stroke="var(--text-2)" stroke-width="1.800" stroke-linecap="round"/><circle cx="14" cy="6" r="3" fill="var(--accent)"/><circle cx="7.500" cy="14" r="2.700" fill="var(--accent)"/><circle cx="20.500" cy="14" r="2.700" fill="var(--accent)"/><circle cx="4.500" cy="22" r="2.100" fill="var(--accent)" fill-opacity=".45"/><circle cx="11.500" cy="22" r="2.100" fill="var(--accent)"/><circle cx="20.500" cy="22" r="2.100" fill="var(--accent)" fill-opacity=".45"/>',
  },
  {
    id: "web-scraping", code: "Java", layout: "suffix", accent: ["#9a3412", "#fb9a6b"],
    title: "Veri Kazıma", title_en: "Web Scraping", brand: "Veri Kazıma", brand_en: "Web Scraping",
    desc: "HTTP'den dağıtık gezginlere yirmi üç konu; sayfanın içinde derlenen Java kazıyıcıları uydurma bir ağdan veri toplar.",
    desc_en: "Twenty-three topics from HTTP to distributed crawlers; Java scrapers compiled in the page collect data from an invented web.",
    logo: '<rect x="3" y="4" width="22" height="16" rx="3" fill="none" stroke="var(--text-2)" stroke-width="2"/><path d="M3 9h22" stroke="var(--text-2)" stroke-width="2"/><path d="M8 13h7M8 16.500h4" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/><path d="M19 12v11m-3.500-3.500L19 23l3.500-3.500" fill="none" stroke="var(--accent)" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: "artificial-intelligence", code: "YAP 441", layout: "suffix", accent: ["#8b2fa0", "#dc9cec"],
    title: "Yapay Zekâ", title_en: "Artificial Intelligence", brand: "Yapay Zekâ", brand_en: "Artificial Intelligence",
    desc: "Aracılardan arama, oyun, mantık, olasılık ve öğrenmeye otuz iki konu; her yöntem kendi ağacınızda, cümlenizde ya da verinizde adım adım çalışır.",
    desc_en: "Thirty-two topics from agents to search, games, logic, probability and learning; every method runs step by step on your own tree, sentences or data.",
    logo: '<path d="M14 5v5M14 10 6 16M14 10l8 6M6 16l-2.500 6M6 16l3 6" stroke="var(--text-2)" stroke-width="1.800"/><circle cx="14" cy="6" r="3" fill="var(--accent)"/><circle cx="6" cy="15.500" r="2.600" fill="var(--text-2)"/><circle cx="22" cy="16" r="3.600" fill="none" stroke="var(--accent)" stroke-width="2.200"/><circle cx="3.500" cy="22.500" r="2" fill="var(--text-2)"/><circle cx="9.500" cy="22.500" r="2" fill="var(--text-2)"/>',
  },
  {
    id: "revolution-history", code: "AİT 202", layout: "suffix", accent: ["#ab2330", "#f6a09f"],
    title: "Atatürk İlkeleri ve İnkılap Tarihi II", title_en: "History of the Turkish Revolution II", brand: "İnkılap Tarihi II", brand_en: "Turkish Revolution II",
    desc: "Saltanatın kaldırılmasından 1960'a yirmi dokuz konu; olaylar zaman çizelgesinde, haritada, eski takvimde ve sandıkta denenerek öğrenilir.",
    desc_en: "Twenty-nine topics from the end of the sultanate to 1960; learn the events by trying them out on a timeline, on maps, in the old calendar and at the ballot box.",
    logo: '<path d="M4 23h20" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/><path d="M6.500 20v-8M12 20v-8M17 20v-8M21.500 20v-8" stroke="var(--text-2)" stroke-width="2"/><path d="M3.500 11L14 4.500 24.500 11z" fill="var(--accent)"/>',
  },
  {
    id: "finance", code: "İŞL 161", layout: "suffix", accent: ["#5c6600", "#c3cf63"],
    title: "Finansa Giriş", title_en: "Introduction to Finance", brand: "Finansa Giriş", brand_en: "Finance",
    desc: "Paranın zaman değerinden tahvile, portföyden opsiyona, merkez bankasından proje değerlemeye otuz altı konu; her kavram kendi hesap aracıyla.",
    desc_en: "Thirty-six topics from the time value of money to bonds, portfolios, options, central banks and project valuation, each with a tool to calculate with.",
    logo: '<path d="M4 24h20" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/><path d="M7 21v-5M12.500 21v-8M18 21v-11" stroke="var(--text-2)" stroke-width="3"/><path d="M4 12.500C10 11 16 8 23.500 3.500" fill="none" stroke="var(--accent)" stroke-width="2.400" stroke-linecap="round"/><circle cx="23.500" cy="4" r="2.600" fill="var(--accent)"/>',
  },
  {
    id: "calculus-1", code: "MAT 101", layout: "suffix", accent: ["#2f5d8a", "#9cc3ea"],
    title: "Matematik I", title_en: "Calculus I", brand: "Matematik I", brand_en: "Calculus I",
    desc: "Limitten türeve, türevden integrale kırk bir konu; grafikleri sürükleyerek görün, türevi adım adım açın, cevabı formül olarak yazıp denetleyin.",
    desc_en: "Forty-one topics from limits to derivatives to integrals; drag the graphs, open a derivative step by step, type your answer as a formula and have it checked.",
    logo: '<path d="M4 24h20M6 25V4" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/><path d="M6 21C12 21 12 8 23 7" fill="none" stroke="var(--accent)" stroke-width="2.400" stroke-linecap="round"/><path d="M8.500 21.500L20 5.500" stroke="var(--text-2)" stroke-width="1.600" stroke-linecap="round"/><circle cx="14" cy="13.800" r="2.400" fill="var(--accent)"/>',
  },
  {
    id: "calculus-2", code: "MAT 102", layout: "suffix", accent: ["#1d6276", "#8fcbe0"],
    title: "Matematik II", title_en: "Calculus II", brand: "Matematik II", brand_en: "Calculus II",
    desc: "Dönel cisimlerden serilere, yüzeylerden katlı integrallere otuz yedi konu; cisimleri döndürün, serileri toplayın, cevabı formül olarak yazıp denetleyin.",
    desc_en: "Thirty-seven topics from solids of revolution to series, surfaces and multiple integrals; turn the solids, add up the series, type your answer as a formula and have it checked.",
    logo: '<path d="M14 4v13M14 17L4 23M14 17l10 6" stroke="var(--text-2)" stroke-width="1.800" stroke-linecap="round" fill="none"/><path d="M5.500 9c2.500 9 14.500 9 17 0" fill="none" stroke="var(--accent)" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="14" cy="9" rx="8.500" ry="2.800" fill="none" stroke="var(--accent)" stroke-width="2"/>',
  },
  {
    id: "differential-equations", code: "MAT 202", layout: "suffix", accent: ["#a03f1c", "#f7a987"],
    title: "Diferansiyel Denklemler", title_en: "Differential Equations", brand: "Dif. Denklemler", brand_en: "Diff. Equations",
    desc: "Yön alanından Laplace dönüşümüne otuz dokuz konu; eğriyi alana bırakın, yayı titreştirin, faz düzleminde yürüyün, çözümünüzü yazıp denkleme koydurun.",
    desc_en: "Thirty-nine topics from direction fields to the Laplace transform; drop a curve into the field, shake the spring, walk in the phase plane, type your solution and have it put into the equation.",
    logo: '<path d="M4 8l4 2M4 15l4-2M4 22l4-4M12 6.500l4 .500M12 24l4-3M20 5l4-1M20 13l4-.500M20 21l4-1" stroke="var(--text-2)" stroke-width="1.700" stroke-linecap="round"/><path d="M4 24C12 23 11 12 16 10.500S21 9.500 24.500 8.500" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round"/><circle cx="13" cy="15" r="2.400" fill="var(--accent)"/>',
  },
  {
    id: "psychology", code: "PSİ 103", layout: "suffix", accent: ["#8c3f79", "#e2a3d1"],
    title: "Psikolojiye Giriş", title_en: "Introduction to Psychology", brand: "Psikoloji", brand_en: "Psychology",
    desc: "Araştırma yöntemlerinden belleğe, nörondan yapay zekâya kırk üç konu; klasik deneyleri kendi üzerinizde yapın, Skinner kutusunda kola siz basın.",
    desc_en: "Forty-three topics from research methods to memory, from the neuron to artificial intelligence; run the classic experiments on yourself and press the lever in the Skinner box.",
    logo: '<path d="M14 23.500V6M14 19.500C7.500 19.500 5.500 15.500 5.500 8M14 19.500c6.500 0 8.500-4 8.500-11.500" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round"/><circle cx="14" cy="4.500" r="2" fill="var(--text-2)"/><path d="M10.500 24.500h7" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: "spanish", code: "İSP 001–004", layout: "app", accent: ["#27694a", "#8fd3ac"],
    title: "İspanyolca", title_en: "Spanish", brand: "İspanyolca", brand_en: "Spanish",
    desc: "A1–A2 konu anlatımları, fiil çekimleri, kelimeler, testler ve yazma çalışmaları.",
    desc_en: "A1–A2 lessons, verb conjugations, vocabulary, tests and writing practice (explanations in Turkish).",
    logo: '<circle cx="14" cy="14" r="11" fill="var(--accent)"/><circle cx="14" cy="8.5" r="2" fill="var(--accent-ink)"/><path d="M12.6 12h2.800l.6 8.5h-4z" fill="var(--accent-ink)"/>',
  },
];
export const courseOf = (id) => COURSES.find((c) => c.id === id);
export const courseLogo = (c, size = 28) => `<svg class="course-logo" width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">${c.logo}</svg>`;

/** The languages a course is written in. */
export const languagesOf = (c) => (c.layout === "app" ? ["tr"] : ["tr", "en"]);

/** A page's file inside its course folder. */
export function pageFile(course, id, lang) {
  switch (course.layout) {
    case "folder": return `${lang === "en" ? "en/" : ""}${id}.html`;
    case "suffix": return `${id}${lang === "en" ? ".en" : ""}.html`;
    case "app": return id === "index" ? "index.html" : `index.html#/${id}`;
    default: return `${id}.html`;
  }
}
/** The same page from outside the course: a path from the site root that opens in the given language. */
export function pagePath(course, id, lang, hash = "") {
  return `${course.id}/${pageFile(course, id, lang)}${course.layout === "runtime" ? `?lang=${lang}` : ""}${hash ? `#${hash}` : ""}`;
}
/** Every page of a course's site map in order, each with its part's title, in one language. */
export function flattenNav(nav, pick) {
  return nav.flatMap((p) => p.items.map((it) => ({ ...it, title: pick(it, "title"), desc: pick(it, "desc"), part: pick(p, "part"), short: p.short })));
}
