// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve hangi yapının ne işe yaradığı.", title_en: "Overview", desc_en: "A map of the course, how to study it, and which structure is for what." },
    { id: "workshop", title: "Yapı atölyesi", desc: "Dersin bütün yapıları tek yerde: ekleyin, silin, arayın, adım adım izleyin.", title_en: "Structure workshop", desc_en: "Every structure of the course in one place: insert, remove, search and follow each step." },
    { id: "lab", title: "Kod atölyesi", desc: "Kendi veri yapınızı yazın; sayfada derleyin, çalıştırın, nesneleri izleyin.", title_en: "Code lab", desc_en: "Write a data structure of your own; compile it, run it and watch its objects in the page." },
  ] },
  { part: "Temeller", part_en: "Foundations", short: "1–5", items: [
    { id: "arrays", num: 1, exam: "midterm", title: "Diziler", desc: "Bitişik bellek, araya ekleme ve silme, sıralı skor tablosu, iki boyutlu dizi.", title_en: "Arrays", desc_en: "Contiguous memory, inserting and removing in the middle, a sorted scoreboard, two dimensions." },
    { id: "linked-lists", num: 2, exam: "midterm", title: "Tek bağlı listeler", desc: "Düğümler, baş ve son, başa ve sona ekleme, sondan silmenin bedeli, dairesel liste.", title_en: "Singly linked lists", desc_en: "Nodes, head and tail, adding at both ends, the price of removing the last, circular lists." },
    { id: "doubly-linked", num: 3, exam: "midterm", title: "Çift bağlı listeler", desc: "Bekçi düğümler, O(1) silme, geri al–yinele ve palindrom.", title_en: "Doubly linked lists", desc_en: "Sentinel nodes, O(1) removal, undo and redo, palindromes." },
    { id: "analysis", num: 4, exam: "midterm", title: "Algoritma çözümlemesi", desc: "İşlem saymak, yedi büyüme hızı, büyük O, Ω ve Θ, önek ortalamaları.", title_en: "Analysis of algorithms", desc_en: "Counting operations, seven growth rates, big-Oh, Ω and Θ, prefix averages." },
    { id: "recursion", num: 5, exam: "midterm", title: "Özyineleme", desc: "Özyineleme izi, ikili arama, hızlı üs alma, kuyruk özyinelemesi, maliyetini bulmak.", title_en: "Recursion", desc_en: "Recursion traces, binary search, fast powers, tail recursion and finding the cost." },
  ] },
  { part: "Sıralı yapılar", part_en: "Linear structures", short: "6–8", items: [
    { id: "stacks", num: 6, exam: "midterm", title: "Yığıtlar", desc: "Son giren ilk çıkar; ayraç eşleme, postfix hesap, metot yığını.", title_en: "Stacks", desc_en: "Last in, first out; matching brackets, postfix arithmetic, the method stack." },
    { id: "queues", num: 7, exam: "midterm", title: "Kuyruklar", desc: "İlk giren ilk çıkar; dairesel dizi, çift uçlu kuyruk, sırayla paylaştırma.", title_en: "Queues", desc_en: "First in, first out; the circular array, double-ended queues, round robin." },
    { id: "lists", num: 8, exam: "midterm", title: "Listeler ve yineleyiciler", desc: "Büyüyen dizi ve amortize çözümleme, konumsal liste, Iterator ve for-each.", title_en: "Lists and iterators", desc_en: "The growing array and amortised analysis, positional lists, Iterator and for-each." },
  ] },
  { part: "Ağaçlar ve öncelik", part_en: "Trees and priorities", short: "9–11", items: [
    { id: "trees", num: 9, exam: "midterm", title: "Ağaçlar", desc: "Terimler, derinlik ve yükseklik, dolaşmalar, ifade ağaçları, ikili ağaç özellikleri.", title_en: "Trees", desc_en: "Terms, depth and height, traversals, expression trees, properties of binary trees." },
    { id: "priority-queues", num: 10, exam: "midterm", title: "Öncelikli kuyruklar", desc: "Anahtar ve değer, karşılaştırıcı, seçmeli ve eklemeli sıralama.", title_en: "Priority queues", desc_en: "Keys and values, comparators, selection sort and insertion sort." },
    { id: "heaps", num: 11, exam: "midterm", title: "Yığın (heap)", desc: "Yukarı ve aşağı taşıma, dizi gösterimi, O(n) kurulum, heap sort, uyarlanabilir kuyruk.", title_en: "Heaps", desc_en: "Moving up and down, the array representation, building in O(n), heap sort, adaptable queues." },
  ] },
  { part: "Eşlem ve küme", part_en: "Maps and sets", short: "12–14", items: [
    { id: "hash-tables", num: 12, exam: "final", title: "Eşlemler ve hash tabloları", desc: "Hash kodu ve sıkıştırma, zincirleme, açık adresleme, doluluk oranı ve büyütme.", title_en: "Maps and hash tables", desc_en: "Hash codes and compression, chaining, open addressing, load factor and rehashing." },
    { id: "sets", num: 13, exam: "final", title: "Kümeler", desc: "Küme, çoklu küme, çoklu eşlem; birleştirerek birleşim, kesişim ve fark.", title_en: "Sets", desc_en: "Sets, multisets, multimaps; union, intersection and difference by merging." },
    { id: "skip-lists", num: 14, exam: "final", title: "Atlama listeleri", desc: "Yazı tura ile kurulan düzeyler; aramanın beklenen süresi O(log n).", title_en: "Skip lists", desc_en: "Levels built by tossing coins; expected search time O(log n)." },
  ] },
  { part: "Arama ağaçları", part_en: "Search trees", short: "15–19", items: [
    { id: "search-trees", num: 15, exam: "final", title: "İkili arama ağaçları", desc: "Sıralı eşlem, arama, ekleme, üç silme durumu, en yakın anahtar sorguları.", title_en: "Binary search trees", desc_en: "Ordered maps, search, insertion, three cases of removal, nearest-key queries." },
    { id: "avl-trees", num: 16, exam: "final", title: "AVL ağaçları", desc: "Yükseklik dengesi, tekli ve çiftli dönüş, neden O(log n).", title_en: "AVL trees", desc_en: "Height balance, single and double rotations, why it is O(log n)." },
    { id: "two-four-trees", num: 17, exam: "final", title: "(2,4) ağaçları", desc: "Çok yollu arama ağacı, taşma ve bölünme, eksilme, aktarma ve birleşme.", title_en: "(2,4) trees", desc_en: "Multiway search trees, overflow and split, underflow, transfer and fusion." },
    { id: "red-black-trees", num: 18, exam: "final", title: "Kırmızı–siyah ağaçlar", desc: "Dört kural, (2,4) ağacıyla eşlik, çift kırmızı ve çift siyah.", title_en: "Red-black trees", desc_en: "Four rules, the link to (2,4) trees, double red and double black." },
    { id: "b-trees", num: 19, exam: "final", title: "B ağaçları", desc: "Disk blokları, (a,b) ağaçları, G/Ç maliyeti ve derece seçimi.", title_en: "B-trees", desc_en: "Disk blocks, (a,b) trees, the cost of I/O and choosing the order." },
  ] },
  { part: "Metin ve çizge", part_en: "Text and graphs", short: "20–22", items: [
    { id: "tries", num: 20, exam: "final", title: "Trie'ler", desc: "Standart, sıkıştırılmış ve sonek trie'si; önek kodları ve Huffman.", title_en: "Tries", desc_en: "Standard, compressed and suffix tries; prefix codes and Huffman coding." },
    { id: "graphs", num: 21, exam: "final", title: "Çizgeler", desc: "Terimler, derece toplamı, kenar listesi, komşuluk listesi, eşlemi ve matrisi.", title_en: "Graphs", desc_en: "Terms, the sum of degrees, edge list, adjacency list, map and matrix." },
    { id: "graph-traversals", num: 22, exam: "final", title: "Çizge dolaşmaları", desc: "DFS ve BFS, en kısa yol ağacı, bağlı bileşenler, iki adım uzaktakiler.", title_en: "Graph traversals", desc_en: "DFS and BFS, shortest-path trees, connected components, nodes two steps away." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "drill", title: "Soru üreteci", desc: "Her konudan sınırsız soru: adımı bulun, sonucu çizin, maliyeti söyleyin.", title_en: "Practice generator", desc_en: "Unlimited questions on every topic: find the step, draw the result, name the cost." },
    { id: "projects", title: "Programlama ödevleri", desc: "Laboratuvar boyunda ödevler; testler sayfada çalışır.", title_en: "Programming exercises", desc_en: "Exercises the size of a lab, checked by tests in the page." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli ara sınav ve final denemesi, soru soru açıklamayla.", title_en: "Mock exams", desc_en: "A timed midterm and final with an explanation for every question." },
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    { id: "cheatsheet", title: "Maliyet kâğıdı", desc: "Bütün yapıların işlem maliyetleri ve kuralları, yazdırılabilir.", title_en: "Cost sheet", desc_en: "The cost of every operation of every structure, and their rules, ready to print." },
    { id: "glossary", title: "Sözlük", desc: "Dersin terimleri, İngilizce karşılıkları ve kısa tanımları.", title_en: "Glossary", desc_en: "The terms of the course, their Turkish names and short definitions." },
  ] },
];
