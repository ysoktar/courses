// The open questions of the mock exams; every step of a solution is one point.
export const OPEN = {
  midterm: { minutes: 90, open: [
    { page: "agents", q: "Bir üniversite kütüphanesi, iade edilen kitapları raflara dizen bir robot istiyor. PEAS'i yazın, çevreyi sınıflandırın ve robotu yanlış davranmaya özendirecek bir başarım ölçüsü örneği verip düzeltin.", q_en: "A university library wants a robot that puts returned books back on the shelves. Write PEAS, classify the environment, and give an example of a performance measure that would tempt the robot into bad behaviour; repair it.",
      steps: [
        ["PEAS: P doğru yere konan kitap, süre, zarar; E raflar, kitaplar, okurlar, asansör; A tekerlekler, kol, tutucu; S kamera, barkod okuyucu, uzaklık algılayıcı.", "PEAS: P books in the right place, time, damage; E shelves, books, readers, a lift; A wheels, arm, gripper; S camera, barcode reader, distance sensor."],
        ["Çevre: kısmen gözlenebilir, rastlantısal, ardışık, dinamik (okurlar dolaşır), sürekli, tek aracılı.", "Environment: partially observable, stochastic, sequential, dynamic (readers walk about), continuous, single agent."],
        ["Kötü ölçü: “saatte rafa konan kitap sayısı”. Robot kitapları en yakın rafa tıkar, hatta aynı kitabı alıp yeniden koyar.", "A bad measure: “books put on shelves per hour”. The robot stuffs books into the nearest shelf, or even takes the same book out and puts it back."],
        ["Düzeltme: dünyanın istenen durumunu ölçmek: gün sonunda doğru yerinde duran kitap oranı, eksi okurlara çarpma ve zarar cezası.", "Repair: measure the state of the world you want: the share of books in their right place at the end of the day, minus penalties for bumping into readers and for damage."],
      ] },
    { page: "heuristics", q: "8-taş bulmacasında yanlış yerdeki taş sayısı $h_1$, taşların yerlerine Manhattan uzaklıklarının toplamı $h_2$. İkisinin kabul edilebilir olduğunu, $h_2$'nin baskın olduğunu ispatlayın. $h_1 + h_2$ kabul edilebilir mi?", q_en: "In the 8-puzzle let $h_1$ be the number of misplaced tiles and $h_2$ the sum of the Manhattan distances of the tiles to their places. Prove that both are admissible and that $h_2$ dominates. Is $h_1 + h_2$ admissible?",
      steps: [
        ["Bir hamle tek bir taşı bir kare oynatır. Yanlış yerdeki her taş en az bir kez oynar: gerçek maliyet en az $h_1$.", "A move shifts one tile by one square. Every misplaced tile moves at least once: the true cost is at least $h_1$."],
        ["Bir hamle $h_2$'yi en çok 1 azaltır; amaçta 0'dır, öyleyse en az $h_2$ hamle gerekir.", "A move lowers $h_2$ by at most 1, and it is 0 at the goal, so at least $h_2$ moves are needed."],
        ["Yanlış yerdeki her taşın uzaklığı en az 1'dir: $h_2 \\ge h_1$ her durumda; $h_2$ baskındır.", "The distance of every misplaced tile is at least 1: $h_2 \\ge h_1$ in every state, so $h_2$ dominates."],
        ["$h_1 + h_2$ değil: amaçtan bir hamle uzakta $h_1 = h_2 = 1$, toplam 2, gerçek maliyet 1.", "$h_1 + h_2$ is not: one move from the goal $h_1 = h_2 = 1$, the sum is 2 and the true cost 1."],
      ] },
    { page: "csp", q: "A, B, C, D sınavları 1, 2, 3 numaralı saatlere konacak. Ortak öğrencisi olanlar: A–B, A–C, B–C, C–D. D ancak 1'de olabilir. Kısıt çizgesini çizin, ileri denetim ve “en az değer kalan” kuralıyla çözün. Kaç çözüm vardır?", q_en: "Exams A, B, C, D are to be placed in slots 1, 2, 3. Pairs with common students: A–B, A–C, B–C, C–D. D can only be in slot 1. Draw the constraint graph and solve it with forward checking and “fewest remaining values”. How many solutions are there?",
      steps: [
        ["Çizge: A, B, C bir üçgen; D yalnız C'ye bağlı.", "The graph: A, B, C form a triangle; D is connected to C only."],
        ["Önce D (tek değer): D = 1. İleri denetim: C ∈ {2, 3}.", "D first (one value): D = 1. Forward checking: C ∈ {2, 3}."],
        ["Sonra C (iki değer): C = 2 → A, B ∈ {1, 3}; A = 1 → B = 3. Geri dönüş olmadan çözüldü.", "Then C (two values): C = 2 → A, B ∈ {1, 3}; A = 1 → B = 3. Solved without backtracking."],
        ["Sayı: C için 2, kalan iki saat A ile B'ye 2 biçimde: 4 çözüm.", "The count: 2 for C, and the two remaining slots go to A and B in 2 ways: 4 solutions."],
      ] },
    { page: "alpha-beta", q: "Kökte en büyükleyen oyuncu var; üç çocuğu en küçükler, yaprakları soldan sağa (5, 8), (3, 9), (7, 6). Minimax değerini bulun, alfa–beta'nın hangi yaprakları atladığını gösterin. Çocukların sırasını, en az yaprağa bakılacak biçimde yeniden düzenleyin.", q_en: "The root is a maximiser; its three children minimise, with leaves from left to right (5, 8), (3, 9), (7, 6). Find the minimax value and show which leaves alpha–beta skips. Reorder children and leaves so that as few leaves as possible are examined.",
      steps: [
        ["En küçükler: 5, 3, 6. Kök $\\max(5, 3, 6) = 6$.", "The minima: 5, 3, 6. The root: $\\max(5, 3, 6) = 6$."],
        ["İlk çocuktan sonra $\\alpha = 5$. İkincide ilk yaprak $3 \\le 5$: 9'a bakılmaz. Üçüncüde 7, sonra 6'ya bakılır. Toplam 5 yaprak.", "After the first child $\\alpha = 5$. In the second the first leaf is $3 \\le 5$: 9 is skipped. In the third 7 and then 6 are examined. 5 leaves in all."],
        ["En iyi sıra: (6, 7) önce: $\\alpha = 6$. Sonra (5, 8): 5'te kes. Sonra (3, 9): 3'te kes. Toplam 4 yaprak.", "The best order: (6, 7) first: $\\alpha = 6$. Then (5, 8): cut at 5. Then (3, 9): cut at 3. 4 leaves in all."],
        ["Daha azı olmaz: kökün değerinden emin olmak için bir çocuk bütünüyle, ötekiler en az bir yaprakla görülmelidir.", "Fewer is impossible: to be sure of the value of the root one child must be seen completely and each of the others with at least one leaf."],
      ] },
    { page: "local-search", q: "Tepe tırmanma bir ders programını iyileştiriyor ve çakışma 3'te takılıyor. Yerel tepe, plato ve sırtı birer cümleyle açıklayın; tavlama benzetiminin takılmayı nasıl aştığını $\\Delta = -2$, $T = 4$ ve $T = 0.5$ için olasılık hesaplayarak gösterin.", q_en: "Hill climbing improves a timetable and gets stuck at 3 clashes. Explain local maximum, plateau and ridge in a sentence each, and show how simulated annealing gets past the obstacle by computing the probabilities for $\\Delta = -2$ with $T = 4$ and $T = 0.5$.",
      steps: [
        ["Yerel tepe: bütün komşular daha kötü ama en iyi değil. Plato: komşular eşit, yön yok. Sırt: iyileşme iki değişikliği birden ister, tek tek ikisi de kötüleştirir.", "Local maximum: all neighbours are worse, yet it is not the best. Plateau: the neighbours are equal, no direction. Ridge: improvement needs two changes at once, and either one alone makes things worse."],
        ["Kötü adım $e^{\\Delta/T}$ olasılıkla kabul edilir: $T = 4$ için $e^{-0.5} = 0.61$; $T = 0.5$ için $e^{-4} = 0.018$.", "A bad step is accepted with probability $e^{\\Delta/T}$: $e^{-0.5} = 0.61$ for $T = 4$, $e^{-4} = 0.018$ for $T = 0.5$."],
        ["Başta sıcak: çukurlardan çıkıp geniş alanı gezer. Sonda soğuk: neredeyse tepe tırmanmadır ve bulunan tepeye yerleşir. Çok hızlı soğutmak yine takılır.", "Hot at first: it climbs out of hollows and explores widely. Cold at the end: it is almost hill climbing and settles on the peak it found. Cooling too fast gets stuck again."],
      ] },
  ] },
  final: { minutes: 100, open: [
    { page: "first-order-resolution", q: "“Her köpek sahibi hayvan severdir.” “Hiçbir hayvan sever hayvan öldürmez.” “Ya Can ya Merak, Tuna adlı kediyi öldürdü.” “Can'ın bir köpeği var.” “Kediler hayvandır.” Tuna'yı Merak'ın öldürdüğünü çözünürlükle ispatlayın.", q_en: "“Every dog owner is an animal lover.” “No animal lover kills an animal.” “Either Can or Merak killed the cat called Tuna.” “Can has a dog.” “Cats are animals.” Prove by resolution that Merak killed Tuna.",
      steps: [
        ["Tümceler: 1. $\\lnot K(y) \\lor \\lnot S(x, y) \\lor L(x)$; 2. $\\lnot L(x) \\lor \\lnot H(y) \\lor \\lnot O(x, y)$; 3. $O(\\text{Can}, \\text{Tuna}) \\lor O(\\text{Merak}, \\text{Tuna})$; 4. $K(d)$; 5. $S(\\text{Can}, d)$; 6. $\\text{Kedi}(\\text{Tuna})$; 7. $\\lnot \\text{Kedi}(x) \\lor H(x)$. ($d$ Skolem sabiti: Can'ın köpeği.)", "Clauses (K dog, S owns, L animal lover, H animal, O killed): 1. $\\lnot K(y) \\lor \\lnot S(x, y) \\lor L(x)$; 2. $\\lnot L(x) \\lor \\lnot H(y) \\lor \\lnot O(x, y)$; 3. $O(Can, Tuna) \\lor O(Merak, Tuna)$; 4. $K(d)$; 5. $S(Can, d)$; 6. $Cat(Tuna)$; 7. $\\lnot Cat(x) \\lor H(x)$. ($d$ is a Skolem constant: Can's dog.)"],
        ["Sonucun değili: 8. $\\lnot O(\\text{Merak}, \\text{Tuna})$. 8 + 3: $O(\\text{Can}, \\text{Tuna})$.", "The negated conclusion: 8. $\\lnot O(Merak, Tuna)$. 8 + 3: $O(Can, Tuna)$."],
        ["2 ile: $\\lnot L(\\text{Can}) \\lor \\lnot H(\\text{Tuna})$. 6 + 7: $H(\\text{Tuna})$, öyleyse $\\lnot L(\\text{Can})$.", "With 2: $\\lnot L(Can) \\lor \\lnot H(Tuna)$. 6 + 7: $H(Tuna)$, hence $\\lnot L(Can)$."],
        ["1 + 4 + 5: $L(\\text{Can})$. İkisi birlikte boş tümceyi verir.", "1 + 4 + 5: $L(Can)$. The two together give the empty clause."],
      ] },
    { page: "probability", q: "Bir hastalık 1000 kişiden 2'sinde görülüyor. Test hastaların %95'ini yakalıyor, sağlamların %3'ünde yanlış alarm veriyor. Testi pozitif çıkan biri size “demek ki %95 hastayım” diyor. Hesaplayın, yanlışı 10 000 kişilik bir tabloyla anlatın, testin yine de neden yararlı olduğunu yazın.", q_en: "A disease occurs in 2 of 1000 people. A test catches 95% of the ill and gives a false alarm for 3% of the healthy. Someone with a positive test tells you: “So I am ill with 95%.” Compute, explain the mistake with a table of 10 000 people, and say why the test is useful all the same.",
      steps: [
        ["10 000 kişide 20 hasta: 19 pozitif, 1 negatif. 9980 sağlam: yaklaşık 299 pozitif, 9681 negatif.", "Among 10 000 people 20 are ill: 19 positive, 1 negative. 9980 are healthy: about 299 positive, 9681 negative."],
        ["$P(\\text{hasta} \\mid +) = 19/(19 + 299) = 0.06$.", "$P(\\text{ill} \\mid +) = 19/(19 + 299) = 0.06$."],
        ["Yanlış: $P(+ \\mid \\text{hasta}) = 0.95$ ile $P(\\text{hasta} \\mid +)$ karıştırılmış; ön olasılık unutulmuş.", "The mistake: $P(+ \\mid \\text{ill}) = 0.95$ was confused with $P(\\text{ill} \\mid +)$; the prior was forgotten."],
        ["Yararı: olasılığı binde 2'den yüzde 6'ya, 30 katına çıkarır; negatif çıkanlar ise 1/9682 ile neredeyse kesin sağlamdır. Pozitifler için ikinci, başka türden bir test yapılır.", "The use: it raises the probability from 0.2% to 6%, thirty times; and those who test negative are almost certainly healthy, with 1 in 9682 ill. The positives get a second test of another kind."],
      ] },
    { page: "decision-trees", q: "10 örnek (6+, 4−). $X$ üç dala böler: (4+, 0−), (2+, 1−), (0+, 3−). $Y$ ikiye böler: (3+, 2−), (3+, 2−). İki kazancı hesaplayın ve ağacın kökünü seçin. $Y$'nin kazancının neden tam bu değer olduğunu açıklayın.", q_en: "10 examples (6+, 4−). $X$ splits into three: (4+, 0−), (2+, 1−), (0+, 3−). $Y$ into two: (3+, 2−), (3+, 2−). Compute both gains and choose the root. Explain why the gain of $Y$ has exactly this value.",
      steps: [
        ["Başlangıç: $H(0.6) = 0.971$.", "At the start: $H(0.6) = 0.971$."],
        ["$X$: yalnız ikinci dal karışık, $\\tfrac{3}{10} \\cdot H(1/3) = 0.3 \\cdot 0.918 = 0.275$; kazanç $0.971 - 0.275 = 0.695$.", "$X$: only the second branch is mixed, $\\tfrac{3}{10} \\cdot H(1/3) = 0.3 \\cdot 0.918 = 0.275$; gain $0.971 - 0.275 = 0.695$."],
        ["$Y$: iki dalda da $H(0.6) = 0.971$; kazanç 0. Kök $X$.", "$Y$: $H(0.6) = 0.971$ in both branches; gain 0. The root is $X$."],
        ["$Y$'yi bilmek + oranını değiştirmez: örneklerde sınıftan bağımsızdır, bu yüzden belirsizlik hiç azalmaz.", "Knowing $Y$ does not change the share of +: in these examples it is independent of the class, so no uncertainty is removed."],
      ] },
    { page: "networks", q: "İki girdili, iki gizli birimli, bir çıktılı bir ağın XOR'u nasıl hesapladığını basamak hücreleriyle gösterin (ağırlıkları yazıp dört girdiyi denetleyin). Sonra aynı ağı öğretirken neden sigmoid kullanıldığını ve neden bütün ağırlıkların 0'dan başlatılmadığını açıklayın.", q_en: "Show with step cells how a network with two inputs, two hidden units and one output computes XOR (write weights and check all four inputs). Then explain why sigmoid cells are used when the same network is trained, and why the weights do not all start at 0.",
      steps: [
        ["$h_1$ = VEYA $(-0.5, 1, 1)$, $h_2$ = VE DEĞİL $(1.5, -1, -1)$, çıktı = VE $(-1.5, 1, 1)$.", "$h_1$ = OR $(-0.5, 1, 1)$, $h_2$ = NAND $(1.5, -1, -1)$, output = AND $(-1.5, 1, 1)$."],
        ["Denetim ($h_1, h_2$ → çıktı): (0,0): 0, 1 → 0; (0,1): 1, 1 → 1; (1,0): 1, 1 → 1; (1,1): 1, 0 → 0.", "Check ($h_1, h_2$ → output): (0,0): 0, 1 → 0; (0,1): 1, 1 → 1; (1,0): 1, 1 → 1; (1,1): 1, 0 → 0."],
        ["Basamağın eğimi her yerde 0'dır: ağırlığı biraz oynatmanın hataya etkisi görünmez. Sigmoidin eğimi $o(1 - o)$ olduğundan gradyan hesaplanabilir.", "The slope of a step is 0 everywhere: a small change of a weight shows no effect on the error. The sigmoid has the slope $o(1 - o)$, so a gradient can be computed."],
        ["Eşit başlangıçta iki gizli birim aynı çıktıyı ve aynı güncellemeyi alır, hep ikiz kalır; ağ tek gizli birimliymiş gibi davranır ve XOR'u öğrenemez.", "With equal starting weights the two hidden units get the same output and the same update and remain twins; the network behaves as if it had one hidden unit and cannot learn XOR."],
      ] },
    { page: "hidden-markov", q: "Bir robot dört gözlü bir koridorda: 1 ve 3'te kapı var. Algılayıcı kapıyı 0,9 doğrulukla görür (kapı yokken 0,2 “kapı” der). Robot nerede olduğunu bilmiyor; “kapı” gördü, bir göz sağa gitti (kesin; 4'ten sağa gidince 4'te kalır), “kapı yok” gördü. Son inancı bulun.", q_en: "A robot is in a corridor of four cells with doors at 1 and 3. The sensor sees a door with 0.9 (and says “door” with 0.2 where there is none). The robot does not know where it is; it saw “door”, moved one cell to the right (for certain; at 4 it stays at 4) and saw “no door”. Find the final belief.",
      steps: [
        ["Başta hepsi 0,25. “Kapı”: $0.25 \\cdot (0.9, 0.2, 0.9, 0.2)$, toplam 0,55; inanç $(0.409, 0.091, 0.409, 0.091)$.", "At first 0.25 everywhere. “Door”: $0.25 \\cdot (0.9, 0.2, 0.9, 0.2)$, sum 0.55; belief $(0.409, 0.091, 0.409, 0.091)$."],
        ["Sağa git: 1 → 2, 2 → 3, 3 ve 4 → 4: $(0, 0.409, 0.091, 0.5)$.", "Move right: 1 → 2, 2 → 3, 3 and 4 → 4: $(0, 0.409, 0.091, 0.5)$."],
        ["“Kapı yok” olasılıkları $(0.1, 0.8, 0.1, 0.8)$: $(0, 0.327, 0.009, 0.4)$, toplam 0,736.", "The probabilities of “no door” are $(0.1, 0.8, 0.1, 0.8)$: $(0, 0.327, 0.009, 0.4)$, sum 0.736."],
        ["İnanç: $(0, 0.444, 0.012, 0.543)$. Robot 2'de mi 4'te mi olduğunu ayıramaz: iki yerin çevresi aynı görünür; ayıran şey bir kez daha sağa gidip bakmaktır (2'den 3'e geçerse kapı görür, 4'te kalırsa görmez).", "Belief: $(0, 0.444, 0.012, 0.543)$. The robot cannot tell cell 2 from cell 4: they look alike; moving right once more and looking separates them (from 2 it reaches 3 and sees a door, at 4 it sees none)."],
      ] },
  ] },
};
