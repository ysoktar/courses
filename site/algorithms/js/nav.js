// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve bir algoritma sorusunun nasıl yanıtlanacağı.", title_en: "Overview", desc_en: "A map of the course, how to study it, and how to answer a question about an algorithm." },
    { id: "workshop", title: "Algoritma atölyesi", desc: "Dersin bütün algoritmaları tek yerde: girdiyi siz verin, adım adım izleyin.", title_en: "Algorithm workshop", desc_en: "Every algorithm of the course in one place: give your own input and follow each step." },
    { id: "lab", title: "Sözde kod atölyesi", desc: "Sınavdaki gibi sözde kod yazın; sayfa onu gerçekten çalıştırsın ve satırları saysın.", title_en: "Pseudocode workshop", desc_en: "Write pseudocode as in the exam; the page really runs it and counts its lines." },
  ] },
  { part: "Temeller", part_en: "Foundations", short: "1–3", items: [
    { id: "algorithms", num: 1, exam: "midterm", title: "Algoritma ve doğruluk", desc: "Bir algoritmayı anlatmanın dört parçası, döngü değişmezi, en kötü durum.", title_en: "Algorithms and correctness", desc_en: "The four parts of presenting an algorithm, loop invariants, the worst case." },
    { id: "loops", num: 2, exam: "midterm", title: "Döngü çözümlemesi", desc: "Toplamlar, iç içe döngüler, yarılanan sayaçlar ve toplu sayma.", title_en: "Analysing loops", desc_en: "Sums, nested loops, counters that halve, and counting all at once." },
    { id: "asymptotics", num: 3, exam: "midterm", title: "Asimptotik gösterim", desc: "O, Ω, Θ, o, ω; sabit seçerek ispat ve limit kuralı.", title_en: "Asymptotic notation", desc_en: "O, Ω, Θ, o, ω; proofs by choosing constants and the limit rule." },
  ] },
  { part: "Böl ve fethet", part_en: "Divide and conquer", short: "4–10", items: [
    { id: "merge-sort", num: 4, exam: "midterm", title: "Birleştirmeli sıralama", desc: "Böl, fethet, birleştir; merge ve evirme sayma.", title_en: "Merge sort", desc_en: "Divide, conquer, combine; merging and counting inversions." },
    { id: "recurrences", num: 5, exam: "midterm", title: "Özyineleme bağıntıları", desc: "Yerine koyma, özyineleme ağacı, tümevarım ve ana teorem.", title_en: "Recurrences", desc_en: "Substitution, the recursion tree, induction and the master theorem." },
    { id: "closest-pair", num: 6, exam: "midterm", title: "En yakın nokta çifti", desc: "Düzlemde O(n log n): şerit ve kutular.", title_en: "Closest pair of points", desc_en: "O(n log n) in the plane: the strip and the boxes." },
    { id: "quicksort", num: 7, exam: "midterm", title: "Quicksort", desc: "Partition, rastgele pivot, en kötü ve beklenen durum.", title_en: "Quicksort", desc_en: "Partition, the random pivot, the worst and the expected case." },
    { id: "selection", num: 8, exam: "midterm", title: "k'ıncı küçüğü bulma", desc: "Rastgele seçim ve en kötü durumda doğrusal, medyanların medyanı.", title_en: "Selection", desc_en: "Random selection, and linear time in the worst case with the median of medians." },
    { id: "linear-sorting", num: 9, exam: "midterm", title: "Karşılaştırmanın sınırı", desc: "Karar ağacı, Ω(n log n), sayarak ve basamak basamak sıralama.", title_en: "The limit of comparing", desc_en: "Decision trees, Ω(n log n), counting sort and radix sort." },
    { id: "divide-design", num: 10, exam: "midterm", title: "Böl–fethet tasarlamak", desc: "Birleştirme adımına ne lazım? Yöntem ve testli problemler.", title_en: "Designing divide and conquer", desc_en: "What does the combine step need? A method and problems with tests." },
  ] },
  { part: "Açgözlü algoritmalar", part_en: "Greedy algorithms", short: "11–14", items: [
    { id: "greedy", num: 11, exam: "midterm", title: "Aralık seçimi", desc: "Açgözlü düşünmek, karşı örnek bulmak, en erken bitenin neden doğru olduğu.", title_en: "Interval scheduling", desc_en: "Thinking greedily, finding counterexamples, why the earliest finish is right." },
    { id: "interval-partitioning", num: 12, exam: "midterm", title: "Odalar ve kesirli çanta", desc: "Aralıkları en az odaya bölme, derinlik sınırı, kesirli sırt çantası.", title_en: "Rooms and the fractional knapsack", desc_en: "Intervals in as few rooms as possible, the depth bound, the fractional knapsack." },
    { id: "exchange-arguments", num: 13, exam: "midterm", title: "Değiş tokuş ispatı", desc: "En büyük gecikmeyi azaltma ve açgözlü ispatların ortak kalıbı.", title_en: "Exchange arguments", desc_en: "Minimising lateness, and the pattern shared by greedy proofs." },
    { id: "huffman", num: 14, exam: "midterm", title: "Huffman kodları", desc: "Önek kodları, ağaç maliyeti, en seyrek ikiyi birleştirmek.", title_en: "Huffman codes", desc_en: "Prefix codes, the cost of a tree, joining the two rarest." },
  ] },
  { part: "Dinamik programlama", part_en: "Dynamic programming", short: "15–20", items: [
    { id: "dynamic-programming", num: 15, exam: "final", title: "Dinamik programlamanın fikri", desc: "Tekrarlanan alt problemler, bellekli özyineleme, para üstü.", title_en: "The idea of dynamic programming", desc_en: "Repeated subproblems, recursion with a memory, making change." },
    { id: "lcs", num: 16, exam: "final", title: "En uzun ortak alt dizi", desc: "Önek alt problemleri, tablo doldurma, geri izleme.", title_en: "Longest common subsequence", desc_en: "Subproblems on prefixes, filling the table, tracing back." },
    { id: "matrix-chain", num: 17, exam: "final", title: "Matris zinciri", desc: "Aralık alt problemleri ve köşegen köşegen doldurma.", title_en: "Matrix chain multiplication", desc_en: "Subproblems on intervals, filled diagonal by diagonal." },
    { id: "weighted-intervals", num: 18, exam: "final", title: "Ağırlıklı aralıklar", desc: "Al ya da alma: p(j), bellekli ve yinelemeli çözüm.", title_en: "Weighted intervals", desc_en: "Take it or leave it: p(j), the memoised and the iterative solution." },
    { id: "knapsack", num: 19, exam: "final", title: "0-1 sırt çantası", desc: "Neden ikinci bir değişken gerekir; O(nW) neden polinom değildir.", title_en: "0-1 knapsack", desc_en: "Why a second variable is needed, and why O(nW) is not polynomial." },
    { id: "dp-design", num: 20, exam: "final", title: "Dinamik program tasarlamak", desc: "Beş adımlık yöntem ve testli problemler.", title_en: "Designing dynamic programs", desc_en: "A method in five steps, and problems with tests." },
  ] },
  { part: "Çizge algoritmaları", part_en: "Graph algorithms", short: "21–24", items: [
    { id: "graph-search", num: 21, exam: "final", title: "BFS ve DFS", desc: "Gösterimler, uzaklık katmanları, zaman damgaları ve kenar türleri.", title_en: "BFS and DFS", desc_en: "Representations, layers of distance, time stamps and kinds of edges." },
    { id: "topological-sort", num: 22, exam: "final", title: "Topolojik sıralama", desc: "DAG'ler, biten sırayla sıralama ve DAG üzerinde sayma.", title_en: "Topological sort", desc_en: "DAGs, sorting by finishing times, and counting on a DAG." },
    { id: "cut-vertices", num: 23, exam: "final", title: "Kesme köşeleri ve köprüler", desc: "Low değeri: alt ağaçtan yukarı kaçış var mı?", title_en: "Cut vertices and bridges", desc_en: "The value Low: can a subtree escape upwards?" },
    { id: "strong-components", num: 24, exam: "final", title: "Güçlü bağlı bileşenler", desc: "İki DFS, ters çizge ve bileşen DAG'i.", title_en: "Strongly connected components", desc_en: "Two searches, the reversed graph and the component DAG." },
  ] },
  { part: "Ağaçlar ve yollar", part_en: "Trees and paths", short: "25–29", items: [
    { id: "spanning-trees", num: 25, exam: "final", title: "En küçük yayılan ağaç", desc: "Kesim özelliği, Kruskal, Prim ve birleşim–bul.", title_en: "Minimum spanning trees", desc_en: "The cut property, Kruskal, Prim and union–find." },
    { id: "dijkstra", num: 26, exam: "final", title: "Dijkstra", desc: "Gevşetme, neden doğru olduğu ve negatif ağırlıkta neden bozulduğu.", title_en: "Dijkstra", desc_en: "Relaxation, why it is right, and why negative weights break it." },
    { id: "bellman-ford", num: 27, exam: "final", title: "Bellman–Ford", desc: "Kenarları tur tur gevşetmek ve negatif çevrimi yakalamak.", title_en: "Bellman–Ford", desc_en: "Relaxing edges round by round, and catching a negative cycle." },
    { id: "floyd-warshall", num: 28, exam: "final", title: "Floyd–Warshall", desc: "Bütün çiftler: izin verilen ara köşeler üzerinden dinamik programlama.", title_en: "Floyd–Warshall", desc_en: "All pairs: dynamic programming over the vertices allowed in between." },
    { id: "hard-problems", num: 29, exam: "final", title: "Zor problemler: NP", desc: "Hızlı denetlenen ama hızlı çözülemeyenler; indirgeme ve NP-tamlık.", title_en: "Hard problems: NP", desc_en: "Quick to check but not to solve; reductions and NP-completeness." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "drill", title: "Soru üreteci", desc: "Her konudan sınırsız soru: adımı bulun, tabloyu okuyun, hızı söyleyin.", title_en: "Practice generator", desc_en: "Unlimited questions on every topic: find the step, read the table, name the rate." },
    { id: "problems", title: "Tasarım problemleri", desc: "Hangi yöntem olduğu söylenmeyen problemler; sözde kodunuz testlerle denenir.", title_en: "Design problems", desc_en: "Problems that do not say which method to use; your pseudocode is tried with tests." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli ara sınav ve kapsamlı final denemesi, soru soru açıklamayla.", title_en: "Mock exams", desc_en: "A timed midterm and a comprehensive final with an explanation for every question." },
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    { id: "cheatsheet", title: "Özet kâğıdı", desc: "Hızlar, bağıntılar, ispat kalıpları ve bütün algoritmaların süreleri; yazdırılabilir.", title_en: "Summary sheet", desc_en: "Rates, recurrences, proof patterns and the running times of all algorithms, ready to print." },
    { id: "glossary", title: "Sözlük", desc: "Dersin terimleri, İngilizce karşılıkları ve kısa tanımları.", title_en: "Glossary", desc_en: "The terms of the course, their Turkish names and short definitions." },
  ] },
];
