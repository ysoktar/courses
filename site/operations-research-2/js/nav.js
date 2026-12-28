// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", "Overview", "A map of the course, how to study it and what the exams cover."),
    page("lab", "Yöntem atölyesi", "Kendi modelinizi, tablonuzu ya da ağınızı yazın; yöntem adım adım çalışsın.", "Method workshop", "Type your own model, table or network and watch the method work step by step."),
  ] },
  { part: "Tam sayılarla modellemek", part_en: "Modelling with integers", short: "1–8", items: [
    topic(1, M, "integer-programs", "Tam sayılı program nedir?", "Bölünemeyen kararlar; yuvarlamak neden çözüm değildir.", "What is an integer program?", "Decisions that cannot be split; why rounding is no solution."),
    topic(2, M, "binary", "Evet–hayır kararları", "0–1 değişken, sırt çantası, bütçe seçimi ve seçimler arası koşullar.", "Yes-or-no decisions", "0-1 variables, knapsacks, capital budgeting and conditions between choices."),
    topic(3, M, "fixed-charge", "Sabit maliyet ve büyük M", "Üretirsen kira öde: sürekli değişkeni 0–1 değişkene bağlamak.", "Fixed charges and big M", "Pay the rent if you produce: tying a continuous variable to a 0-1 variable."),
    topic(4, M, "either-or", "Ya–ya da, ise ve seçenekli değerler", "Mantığı doğrusal kısıtlara çevirmek.", "Either-or, if-then, lists of values", "Turning logic into linear constraints."),
    topic(5, M, "covering", "Örtme ve yer seçimi", "En az istasyonla herkese yetişmek; küme örtme, paketleme, bölme.", "Covering and location", "Reaching everybody from the fewest stations; covering, packing, partitioning."),
    topic(6, M, "products", "Çarpımları doğrusallaştırmak", "İki 0–1 değişkenin çarpımı, 0–1 ile sürekli değişkenin çarpımı.", "Linearising products", "The product of two 0-1 variables, or of a 0-1 and a continuous one."),
    topic(7, M, "sequencing", "Tek makinede sıralama", "Hangi iş önce? Tamamlanma, gecikme ve üretim süresi modelleri.", "Sequencing one machine", "Which job first? Models for completion times, tardiness and makespan."),
    topic(8, M, "routing", "Gezgin satıcı modeli", "Atama kısıtları neden yetmez; alt turları kırmak.", "The travelling salesman model", "Why assignment constraints are not enough; breaking subtours."),
  ] },
  { part: "Bilgisayarla çözmek", part_en: "Solving by computer", short: "9", items: [
    topic(9, M, "pyomo-integer", "Pyomo ile tam sayılı model", "Tam sayı ve 0–1 değişkenler, sınır, boşluk ve süre; veriyi dosyadan okumak.", "Integer models in Pyomo", "Integer and 0-1 variables, bounds, gaps and time limits; reading data from a file."),
  ] },
  { part: "Kesin çözüm yöntemleri", part_en: "Exact methods", short: "10–16", items: [
    topic(10, M, "relaxations", "Gevşetme ve sınırlar", "Çözmeden bilmek: üst sınır, alt sınır, en iyilik belgesi.", "Relaxations and bounds", "Knowing without solving: upper bounds, lower bounds, proofs of optimality."),
    topic(11, M, "strength", "Güçlü ve zayıf modeller", "Aynı planlar, farklı gevşetmeler; küçük M neden iyidir.", "Strong and weak models", "The same plans, different relaxations; why a small M is better."),
    topic(12, M, "branch-and-bound", "Dal–sınır yöntemi", "Bölgeyi ikiye ayır, sınırla, buda.", "Branch and bound", "Split the region, bound it, prune it."),
    topic(13, M, "search-order", "Hangi düğüm önce?", "Derinlik, genişlik, en iyi sınır; boşluk ve erken durdurma.", "Which node first?", "Depth first, breadth first, best bound; the gap and stopping early."),
    topic(14, M, "special-trees", "Probleme özel dal–sınır", "Sırt çantası, sıralama ve gezgin satıcı için kendi sınırınız.", "Trees made to measure", "Your own bounds for knapsacks, sequencing and the travelling salesman."),
    topic(15, M, "implicit-enumeration", "Örtük sayma", "0–1 programı doğrusal program çözmeden taramak.", "Implicit enumeration", "Searching a 0-1 program without solving linear programs."),
    topic(16, M, "cutting-planes", "Kesme düzlemleri", "Gomory kesmesini tablodan yazmak, dual simplex ile sürdürmek.", "Cutting planes", "Writing a Gomory cut from the tableau and going on with the dual simplex method."),
  ] },
  { part: "Sezgisel yöntemler", part_en: "Heuristics", short: "17–21", items: [
    topic(17, F, "constructive", "Kurucu sezgiseller", "En yakın komşu, araya ekleme, açgözlü seçim, öncelik kuralları.", "Constructive heuristics", "Nearest neighbour, insertion, greedy choice, priority rules."),
    topic(18, F, "local-search", "Yerel arama", "Komşuluk, iyileştirme ve yerel en iyi tuzağı; sezgiseli değerlendirmek.", "Local search", "Neighbourhoods, improvement and the trap of a local optimum; judging a heuristic."),
    topic(19, F, "tabu-search", "Tabu arama", "Kötüleşmeyi göze almak, geri dönüşü yasaklamak.", "Tabu search", "Accepting a worse solution and forbidding the way back."),
    topic(20, F, "annealing", "Tavlama benzetimi", "Kötü adımı bir olasılıkla kabul etmek; sıcaklık ve soğutma.", "Simulated annealing", "Taking a bad step with some probability; temperature and cooling."),
    topic(21, F, "genetic", "Genetik algoritma", "Bir çözüm değil bir topluluk: seçim, çaprazlama, mutasyon.", "Genetic algorithms", "A population instead of one solution: selection, crossover, mutation."),
  ] },
  { part: "Taşıma ve atama", part_en: "Shipping and assigning", short: "22–24", items: [
    topic(22, F, "transportation", "Ulaştırma problemi", "Dengeli tablo ve ilk plan: kuzeybatı köşe, en ucuz hücre, Vogel.", "The transportation problem", "The balanced table and a first plan: northwest corner, cheapest cell, Vogel."),
    topic(23, F, "transportation-simplex", "Ulaştırma simpleksi", "u ve v sayıları, giren hücre, döngü.", "The transportation simplex", "The numbers u and v, the entering cell, the loop."),
    topic(24, F, "assignment", "Atama ve Macar yöntemi", "Satır, sütun, çizgi: sıfırlarla eşleştirmek.", "Assignment and the Hungarian method", "Rows, columns, lines: matching on zeros."),
  ] },
  { part: "Ağlar", part_en: "Networks", short: "25–28", items: [
    topic(25, F, "transshipment", "Aktarmalı taşıma", "Depodan geçen mal; ağ akışını tabloya çevirmek.", "Transshipment", "Goods that pass through a depot; turning a flow into a table."),
    topic(26, F, "shortest-path", "En kısa yol", "Dijkstra algoritması ve doğrusal programı.", "Shortest paths", "Dijkstra's algorithm and its linear program."),
    topic(27, F, "max-flow", "En büyük akış", "Artıran yol, geri akış ve en dar kesit.", "Maximum flow", "Augmenting paths, backward flow and the narrowest cut."),
    topic(28, F, "network-simplex", "Ağ simpleksi", "Ağaç bir tabandır: düğüm fiyatları ve çevrim.", "The network simplex method", "A tree is a basis: node prices and cycles."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("drill", "Soru üreteci", "Her konudan, her seferinde yeni sayılarla sorular ve adım adım çözümler.", "Practice generator", "Questions on every topic with new numbers each time and step-by-step solutions."),
    page("problems-midterm", "Ara sınav problemleri", "1–16. konulardan çözümlü yazılı sorular.", "Midterm problems", "Written questions with solutions from topics 1–16."),
    page("problems-final", "Final problemleri", "17–28. konulardan çözümlü yazılı sorular.", "Final problems", "Written questions with solutions from topics 17–28."),
    page("mock-exams", "Deneme sınavları", "Süreli iki deneme, konu konu sonuç.", "Mock exams", "Two timed exams with results by topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Yöntem kâğıdı", "Bütün yöntemler ve kurallar tek sayfada.", "Method sheet", "All methods and rules on one page."),
    page("glossary", "Sözlük", "Terimler, İngilizceleri ve kısa tanımları.", "Glossary", "Terms, their Turkish names and short definitions."),
  ] },
];
