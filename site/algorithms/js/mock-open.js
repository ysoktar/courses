// The open questions of the mock exams; every step of a solution is one point.
export const OPEN = {
  midterm: { minutes: 80, open: [
    { page: "loops", q: "Programın süresini bir toplam yazarak bulun, sonra $\\Theta$ ile verin. Son satırdaki döngü olmasaydı ne değişirdi?", q_en: "Find the running time of the program by writing a sum, then give it as $\\Theta$. What would change without the last loop?", code: "i = 1\nwhile i ≤ n\n  for j = 1 to i\n    k = 1\n    while k ≤ n:  k = 2·k\n  i = 2·i\nfor i = 1 to n:  print(i)",
      steps: [
        ["En içteki while: $\\lfloor\\log_2 n\\rfloor + 1$ adım, $j$'ye bağlı değil.", "The innermost while: $\\lfloor\\log_2 n\\rfloor + 1$ steps, independent of $j$."],
        ["Dıştaki $i = 1, 2, 4, \\dots$: iç işin yinelenme sayısı $1 + 2 + 4 + \\dots \\lt 2n$.", "The outer $i = 1, 2, 4, \\dots$: the inner work is repeated $1 + 2 + 4 + \\dots \\lt 2n$ times."],
        ["Toplam $\\Theta(n) \\cdot \\Theta(\\log n) = \\Theta(n\\log n)$; $\\log^2 n$ demek $i$ kadar işi unutmaktır.", "Total $\\Theta(n) \\cdot \\Theta(\\log n) = \\Theta(n\\log n)$; saying $\\log^2 n$ forgets the $i$ repetitions."],
        ["Son döngü $\\Theta(n)$; büyük terimi değiştirmez, çıkarılması sonucu etkilemez.", "The last loop is $\\Theta(n)$; it does not change the larger term, so removing it has no effect."],
      ] },
    { page: "recurrences", q: "$T(n) = 3T(n/3) + 2n$, $T(1) = 1$. (a) Ağacı çizip düzeylerin işini yazın. (b) $n = 3^k$ için kesin çözümü bulun. (c) Tümevarımla doğrulayın.", q_en: "$T(n) = 3T(n/3) + 2n$, $T(1) = 1$. (a) Draw the tree and write the work of each level. (b) Find the exact solution for $n = 3^k$. (c) Verify it by induction.",
      steps: [
        ["(a) $i$. düzeyde $3^i$ düğüm, her biri $2n/3^i$: düzey başına $2n$; $\\log_3 n$ iç düzey.", "(a) Level $i$ has $3^i$ nodes with $2n/3^i$ each: $2n$ per level; $\\log_3 n$ inner levels."],
        ["Yapraklar: $n$ tane, her biri 1.", "Leaves: $n$ of them, 1 each."],
        ["(b) $T(n) = 2n\\log_3 n + n$.", "(b) $T(n) = 2n\\log_3 n + n$."],
        ["(c) $T(1) = 1$ doğru. $3\\left(2\\frac n3(\\log_3 n - 1) + \\frac n3\\right) + 2n = 2n\\log_3 n - 2n + n + 2n = 2n\\log_3 n + n$.", "(c) $T(1) = 1$ holds. $3\\left(2\\frac n3(\\log_3 n - 1) + \\frac n3\\right) + 2n = 2n\\log_3 n - 2n + n + 2n = 2n\\log_3 n + n$."],
      ] },
    { page: "divide-design", q: "Artan sıralı iki dizi $A[1..n]$ ve $B[1..n]$ verili (öğeler farklı). $2n$ öğenin $n$'inci en küçüğünü $O(\\log n)$'de bulan bir algoritma tasarlayın. Bir parçayı atmanın neden güvenli olduğunu gösterin.", q_en: "Two increasing arrays $A[1..n]$ and $B[1..n]$ are given (distinct elements). Design an $O(\\log n)$ algorithm for the $n$-th smallest of the $2n$ elements. Show why throwing a part away is safe.",
      steps: [
        ["Fikir: genel $k$ için çöz; $i = \\lfloor k/2\\rfloor$ ve iki parçanın kalanlarında $A[i]$ ile $B[i]$'yi karşılaştır.", "Idea: solve it for general $k$; let $i = \\lfloor k/2\\rfloor$ and compare $A[i]$ with $B[i]$ in what is left of both arrays."],
        ["$A[i] \\lt B[i]$ ise $A$'nın ilk $i$ öğesinden küçük en çok $(i-1) + (i-1) \\lt k - 1$ öğe vardır; hiçbiri $k$'ıncı olamaz, atılır.", "If $A[i] \\lt B[i]$, at most $(i-1) + (i-1) \\lt k - 1$ elements are smaller than any of the first $i$ of $A$; none of them can be the $k$-th, throw them away."],
        ["$k$'dan $i$ düş, yinele; $k = 1$ iken yanıt iki baştan küçüğü, bir dizi biterse ötekinin $k$'ıncısı.", "Subtract $i$ from $k$ and repeat; at $k = 1$ the answer is the smaller head; if one array is empty, the $k$-th of the other."],
        ["Her adımda $k$ yarıya iner: $O(\\log k) = O(\\log n)$. Kopyalama yapılmaz, yalnız başlangıç yerleri ilerler.", "$k$ halves every time: $O(\\log k) = O(\\log n)$. Nothing is copied; only the starting positions move."],
      ] },
    { page: "quicksort", q: "(a) $[4, 8, 1, 7, 3, 6, 5]$ dizisinde pivotu son öğe olan Partition'ı yürütüp sonucu yazın. (b) Pivotu hep sondan alan quicksort'un en kötü girdisini ve süresini verin. (c) Rastgele pivotta $z_2$ ile $z_6$'nın karşılaştırılma olasılığı nedir?", q_en: "(a) Carry out Partition with the last element as pivot on $[4, 8, 1, 7, 3, 6, 5]$ and write the result. (b) Give the worst input and the time of quicksort that always takes the last element. (c) With a random pivot, what is the probability that $z_2$ and $z_6$ are compared?",
      steps: [
        ["(a) 4 kalır; 1 ↔ 8: $[4, 1, 8, 7, 3, 6, 5]$; 3 ↔ 8: $[4, 1, 3, 7, 8, 6, 5]$.", "(a) 4 stays; 1 ↔ 8: $[4, 1, 8, 7, 3, 6, 5]$; 3 ↔ 8: $[4, 1, 3, 7, 8, 6, 5]$."],
        ["Pivot 7 ile değişir: $[4, 1, 3, 5, 8, 6, 7]$, dönen yer 4.", "The pivot swaps with 7: $[4, 1, 3, 5, 8, 6, 7]$, returned position 4."],
        ["(b) Zaten sıralı (ya da ters sıralı) dizi: $T(n) = T(n-1) + n = \\Theta(n^2)$.", "(b) An array already sorted (or reversed): $T(n) = T(n-1) + n = \\Theta(n^2)$."],
        ["(c) $z_2, \\dots, z_6$ içinde ilk pivot iki uçtan biri olmalı: $\\frac{2}{5}$.", "(c) The first pivot among $z_2, \\dots, z_6$ must be one of the two ends: $\\frac{2}{5}$."],
      ] },
    { page: "exchange-arguments", q: "$n$ çift ayakkabı ve $n$ kişi; $i$. kişinin ayağı $a_i$, $j$. ayakkabı $b_j$. $\\sum |a_i - b_{\\sigma(i)}|$ en az olacak eşlemeyi veren açgözlü algoritmayı yazın ve değiş tokuşla ispatlayın.", q_en: "There are $n$ pairs of shoes and $n$ people; person $i$ has foot size $a_i$, shoe $j$ has size $b_j$. Write a greedy algorithm for the matching that minimises $\\sum |a_i - b_{\\sigma(i)}|$ and prove it by exchange.",
      steps: [
        ["İki diziyi de sırala, $i$'inciyi $i$'inciyle eşle: $O(n\\log n)$.", "Sort both arrays and match the $i$-th with the $i$-th: $O(n\\log n)$."],
        ["En iyi bir eşleme böyle değilse $a_1 \\le a_2$ iken $a_1 \\to b_2$, $a_2 \\to b_1$, $b_1 \\lt b_2$ olan bir çift vardır.", "If a best matching is not like this, there is a pair with $a_1 \\le a_2$ but $a_1 \\to b_2$, $a_2 \\to b_1$, $b_1 \\lt b_2$."],
        ["$|a_1 - b_1| + |a_2 - b_2| \\le |a_1 - b_2| + |a_2 - b_1|$: çapraz gidişte $[a_1, a_2]$ ile $[b_1, b_2]$'nin ortak bölümü iki kez yürünür; sayı doğrusunda altı sıralanış denetlenir.", "$|a_1 - b_1| + |a_2 - b_2| \\le |a_1 - b_2| + |a_2 - b_1|$: going crosswise, the common part of $[a_1, a_2]$ and $[b_1, b_2]$ is walked twice; check the six orders on the number line."],
        ["Değiştirmek toplamı artırmaz ve ters çift sayısını azaltır; sonlu adımda açgözlünün eşlemesine varılır.", "The exchange does not raise the sum and lowers the number of crossed pairs; after finitely many steps we reach the greedy matching."],
      ] },
  ] },
  final: { minutes: 100, open: [
    { page: "dp-design", q: "Bir merdivenin $n$ basamağının her birinde $c_i$ liralık ücret var; bir adımda 1, 2 ya da 3 basamak çıkılır, yalnız basılan basamağın ücreti ödenir ve $n$'inciye basmak zorunludur. En ucuz çıkışı bulan dinamik programı beş adımda yazın; $c = 4, 1, 7, 6, 2, 3$ için hesaplayın.", q_en: "Each of the $n$ steps of a staircase costs $c_i$ lira; you climb 1, 2 or 3 steps at a time, pay only for the steps you set foot on, and must step on the $n$-th. Write the dynamic program for the cheapest climb in five steps; compute it for $c = 4, 1, 7, 6, 2, 3$.",
      steps: [
        ["$K[i]$: $i$. basamağa basarak ulaşmanın en az ücreti; $K[0] = 0$.", "$K[i]$: the least cost of reaching step $i$ and standing on it; $K[0] = 0$."],
        ["Son adımdan önce $i-1$, $i-2$ ya da $i-3$'teydik: $K[i] = c_i + \\min(K[i-1], K[i-2], K[i-3])$ (olanlar).", "Before the last move we were on $i-1$, $i-2$ or $i-3$: $K[i] = c_i + \\min(K[i-1], K[i-2], K[i-3])$ (those that exist)."],
        ["Sıra $1..n$, $\\Theta(n)$; yanıt $K[n]$; seçileni saklayınca yol geri izlenir.", "Order $1..n$, $\\Theta(n)$; the answer is $K[n]$; storing the choice lets you trace the path."],
        ["$K = 4, 1, 7, 7, 3, 6$: örneğin $K[3] = 7 + \\min(1, 4, 0)$, $K[5] = 2 + \\min(7, 7, 1)$. Yol 2 → 5 → 6, toplam 6.", "$K = 4, 1, 7, 7, 3, 6$: for example $K[3] = 7 + \\min(1, 4, 0)$, $K[5] = 2 + \\min(7, 7, 1)$. Path 2 → 5 → 6, total 6."],
      ] },
    { page: "knapsack", q: "Kapasite 6; eşyalar (ağırlık, değer): (1, 2), (2, 5), (3, 7), (4, 10). (a) Tabloyu doldurun. (b) Alınan eşyaları tablodan çıkarın. (c) $\\Theta(nW)$'nin neden polinom sayılmadığını iki cümleyle anlatın.", q_en: "Capacity 6; items (weight, value): (1, 2), (2, 5), (3, 7), (4, 10). (a) Fill in the table. (b) Read the items taken from it. (c) Explain in two sentences why $\\Theta(nW)$ does not count as polynomial.",
      steps: [
        ["(a) $k = 1$: 0, 2, 2, 2, 2, 2, 2; $k = 2$: 0, 2, 5, 7, 7, 7, 7.", "(a) $k = 1$: 0, 2, 2, 2, 2, 2, 2; $k = 2$: 0, 2, 5, 7, 7, 7, 7."],
        ["$k = 3$: 0, 2, 5, 7, 9, 12, 14; $k = 4$: 0, 2, 5, 7, 10, 12, 15.", "$k = 3$: 0, 2, 5, 7, 9, 12, 14; $k = 4$: 0, 2, 5, 7, 10, 12, 15."],
        ["(b) $15 \\ne 14$: 4 alınır, $c = 2$; $5 = 5$: 3 alınmaz; $5 \\ne 2$: 2 alınır. {2, 4}, değer 15.", "(b) $15 \\ne 14$: take 4, $c = 2$; $5 = 5$: not 3; $5 \\ne 2$: take 2. {2, 4}, value 15."],
        ["(c) $W$, girdide yalnız $\\log_2 W$ bit yer tutar; girdiye bir bit eklemek tabloyu iki katına çıkarır. Süre sayının değerinde polinomdur, uzunluğunda değil.", "(c) $W$ takes only $\\log_2 W$ bits of the input; one more bit doubles the table. The time is polynomial in the value of the number, not in its length."],
      ] },
    { page: "graph-search", q: "Bir ilaç firmasında bazı madde çiftleri aynı dolapta duramaz. (a) İki dolabın yetip yetmediğini anlamayı bir çizge problemine çevirip algoritmayı yazın. (b) Yetmiyorsa kısa bir kanıt nasıl verilir? (c) Üç dolap için aynı şey yapılabilir mi?", q_en: "In a pharmacy some pairs of substances must not be in the same cabinet. (a) Turn “are two cabinets enough?” into a graph problem and write the algorithm. (b) If not, how can you give a short proof? (c) Can the same be done for three cabinets?",
      steps: [
        ["(a) Köşe: madde; kenar: birlikte duramayan çift. Soru: çizge iki renge boyanabilir mi?", "(a) Vertex: substance; edge: a pair that must be apart. Question: can the graph be coloured with two colours?"],
        ["Her bağlı parçada BFS; komşuya karşı rengi ver, aynı renkli komşu görülürse “hayır”. $O(n + m)$.", "BFS in every connected part; give neighbours the opposite colour, answer “no” if a neighbour has the same one. $O(n + m)$."],
        ["(b) Aynı katmandaki kenarın iki ucundan ortak ataya çıkınca bulunan tek uzunluklu çevrim: herkes elle denetleyebilir.", "(b) The cycle of odd length found by going up from both ends of the edge inside a layer to their common ancestor: anyone can check it by hand."],
        ["(c) 3 renkle boyama NP-tamdır; bilinen hızlı bir yöntem yoktur, küçük girdilerde arama yapılır.", "(c) Colouring with 3 colours is NP-complete; no fast method is known, one searches on small inputs."],
      ] },
    { page: "dijkstra", q: "Kenarlar: s → a 4, s → b 1, b → a 2, a → c 1, b → c 5, c → t 3, a → t 6. (a) Dijkstra'yı yürütüp her adımda $d$'leri yazın. (b) b → a'nın ağırlığı −4 olsaydı Dijkstra yine doğru bulur muydu? (c) Genel olarak neden negatif kenarda ispat bozulur?", q_en: "Edges: s → a 4, s → b 1, b → a 2, a → c 1, b → c 5, c → t 3, a → t 6. (a) Carry out Dijkstra and write $d$ at each step. (b) If b → a weighed −4, would Dijkstra still be right? (c) Why does the proof break in general with a negative edge?",
      steps: [
        ["(a) s: a 4, b 1. b: a 3, c 6. a: c 4, t 9. c: t 7. t 7, yol s → b → a → c → t.", "(a) s: a 4, b 1. b: a 3, c 6. a: c 4, t 9. c: t 7. t 7, path s → b → a → c → t."],
        ["(b) Burada evet: b (1) a'dan (4) önce çıkar ve a henüz kuyruktayken $-3$ olur. Şans eseri.", "(b) Here yes: b (1) comes out before a (4), and a becomes $-3$ while still in the queue. By luck."],
        ["s → b 5 olsaydı a 4 ile kesinleşir, sonra 5 − 4 = 1'lik yol bulunurdu: yanlış.", "With s → b 5, a would be final with 4 and then a path of length 5 − 4 = 1 would appear: wrong."],
        ["(c) İspat “$y$'den $u$'ya kalan yol $\\ge 0$” der; negatif kenarla kalan yol uzaklığı düşürebilir. Bellman–Ford kullanılır.", "(c) The proof says “the rest of the path from $y$ to $u$ is $\\ge 0$”; with a negative edge the rest can lower the distance. Use Bellman–Ford."],
      ] },
    { page: "hard-problems", q: "KLİK: çizgede her ikisi birbirine komşu $k$ köşe var mı? Bağımsız kümenin NP-tam olduğunu kullanarak KLİK'in NP-tam olduğunu gösterin. Sonra $k = 3$ sabitken problemin neden kolay olduğunu açıklayın.", q_en: "CLIQUE: does a graph have $k$ vertices, every two of which are neighbours? Use the NP-completeness of independent set to show that CLIQUE is NP-complete. Then explain why it is easy when $k = 3$ is fixed.",
      steps: [
        ["NP'de: belge $k$ köşe; $\\binom k2$ çifti denetlemek polinom.", "In NP: the certificate is $k$ vertices; checking $\\binom k2$ pairs is polynomial."],
        ["Çeviri: $G$'nin tümleyeni $\\bar G$ (kenar olmayan yerlere kenar), $k$ aynı; $O(n^2)$.", "Translation: the complement $\\bar G$ (an edge where $G$ has none), the same $k$; $O(n^2)$."],
        ["$S$, $G$'de bağımsız $\\iff$ hiçbir çifti $G$'de komşu değil $\\iff$ her çifti $\\bar G$'de komşu $\\iff$ $S$, $\\bar G$'de klik.", "$S$ is independent in $G$ $\\iff$ no pair is adjacent in $G$ $\\iff$ every pair is adjacent in $\\bar G$ $\\iff$ $S$ is a clique in $\\bar G$."],
        ["Yön: bilinen zor problem (bağımsız küme) KLİK'e çevrildi; istenen buydu.", "Direction: the known hard problem (independent set) was turned into CLIQUE, as required."],
        ["$k = 3$: bütün üçlüler $\\binom n3 = O(n^3)$: polinom. Zorluk $k$'nin girdiyle büyümesinden gelir.", "$k = 3$: all triples, $\\binom n3 = O(n^3)$: polynomial. The hardness comes from $k$ growing with the input."],
      ] },
  ] },
};
