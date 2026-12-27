// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", "Overview", "A map of the course, how to study it and what the exams cover."),
    page("lab", "Olasılık atölyesi", "Bütün araçlar bir arada: deneyler, dağılımlar, tablolar, bölgeler, testler.", "Probability workshop", "All the tools in one place: experiments, distributions, tables, regions, tests."),
  ] },
  { part: "Olasılığın temelleri", part_en: "Foundations", short: "1–5", items: [
    topic(1, M, "events", "Olaylar ve olasılık", "Örneklem uzayı, kümelerle olaylar, üç aksiyom ve onlardan çıkan kurallar.", "Events and probability", "Sample spaces, events as sets, the three axioms and what follows from them."),
    topic(2, M, "counting", "Sayma", "Çarpma kuralı, permütasyon, kombinasyon, bölüntüler; eşit olası sonuçlar.", "Counting", "The product rule, permutations, combinations, partitions; equally likely outcomes."),
    topic(3, M, "conditional", "Koşullu olasılık", "Bilgi gelince örneklem uzayı küçülür; çarpma kuralı ve ağaçlar.", "Conditional probability", "Information shrinks the sample space; the multiplication rule and trees."),
    topic(4, M, "bayes", "Toplam olasılık ve Bayes", "Durumlara ayırmak, neden–sonuç yönünü çevirmek, üç kapı problemi.", "Total probability and Bayes", "Splitting into cases, turning cause and effect around, the three doors."),
    topic(5, M, "independence", "Bağımsızlık", "Olayların bağımsızlığı, koşullu bağımsızlık, seri ve paralel sistemler.", "Independence", "Independent events, conditional independence, series and parallel systems."),
  ] },
  { part: "Kesikli rasgele değişkenler", part_en: "Discrete random variables", short: "6–14", items: [
    topic(6, M, "random-variables", "Rasgele değişken, PMF ve CDF", "Sonuçtan sayıya: olasılık kütle fonksiyonu, dağılım fonksiyonu, Y = g(X).", "Random variables, PMF and CDF", "From outcomes to numbers: probability mass function, distribution function, Y = g(X)."),
    topic(7, M, "expectation", "Beklenen değer", "Ağırlık merkezi olarak ortalama, g(X)'in beklenen değeri, doğrusallık.", "Expectation", "The mean as a centre of gravity, the expected value of g(X), linearity."),
    topic(8, M, "variance", "Varyans", "Yayılımı ölçmek: varyans, standart sapma, ölçek değiştirme.", "Variance", "Measuring spread: variance, standard deviation, change of scale."),
    topic(9, M, "binomial", "Bernoulli ve binom", "n denemede başarı sayısı; ne zaman binom, ne zaman değil; çok terimli dağılım.", "Bernoulli and binomial", "Successes in n trials; when it is binomial and when not; the multinomial."),
    topic(10, M, "waiting-times", "Geometrik ve Pascal", "İlk ya da r. başarıyı beklemek; belleksizlik.", "Geometric and Pascal", "Waiting for the first or the r-th success; memorylessness."),
    topic(11, M, "hypergeometric", "Hipergeometrik", "Geri koymadan çekmek; binomla yakınlığı ve farkı.", "Hypergeometric", "Drawing without replacement; how near and how far from the binomial."),
    topic(12, M, "poisson", "Poisson", "Bir aralıkta rastgele gelen olaylar; binomun limiti; oranı ölçeklemek.", "Poisson", "Events arriving at random in an interval; the limit of the binomial; scaling the rate."),
    topic(13, M, "joint-discrete", "İki değişken birlikte", "Birleşik PMF tablosu, marjinaller, bağımsızlık, gösterge değişkenleri.", "Two variables together", "The joint PMF table, margins, independence, indicator variables."),
    topic(14, M, "conditional-expectation", "Koşullu beklenti", "Koşullu PMF, toplam beklenti, yinelemeli beklenti ve toplam varyans.", "Conditional expectation", "Conditional PMFs, total expectation, iterated expectation and total variance."),
  ] },
  { part: "Sürekli rasgele değişkenler", part_en: "Continuous random variables", short: "15–19", items: [
    topic(15, F, "densities", "Yoğunluk fonksiyonu", "PDF ve CDF, alan olarak olasılık, sürekli değişkende ortalama ve varyans.", "Density functions", "PDF and CDF, probability as area, mean and variance of a continuous variable."),
    topic(16, F, "uniform-exponential", "Düzgün, üstel ve gama", "Tercihsiz aralık, bekleme süresi, belleksizlik, Poisson süreciyle bağ.", "Uniform, exponential and gamma", "No preferred place, waiting times, memorylessness, the link with the Poisson process."),
    topic(17, F, "normal", "Normal dağılım", "Standartlaştırma, Φ tablosu, doğrusal işlevler ve toplamlar.", "The normal distribution", "Standardizing, the Φ table, linear functions and sums."),
    topic(18, F, "joint-densities", "Birleşik yoğunluk", "Düzlemde yoğunluk, bölge üzerinde integral, geometrik olasılık, marjinaller.", "Joint densities", "Density on the plane, integrals over regions, geometric probability, margins."),
    topic(19, F, "conditional-densities", "Koşullu yoğunluk", "Dilim almak, sürekli Bayes, gürültülü kanaldan işaret sezmek.", "Conditional densities", "Taking slices, Bayes with densities, detecting a signal in noise."),
  ] },
  { part: "Dönüşümler", part_en: "Transformations", short: "20–22", items: [
    topic(20, F, "derived", "Y = g(X)'in dağılımı", "Önce CDF, sonra türev; tekdüze işlevlerde formül; en küçük ve en büyük.", "The distribution of Y = g(X)", "First the CDF, then the derivative; a formula for monotone functions; minimum and maximum."),
    topic(21, F, "convolution", "Bağımsız toplamlar: katlama", "X + Y'nin PMF'si ve PDF'si; parça parça integral sınırları.", "Independent sums: convolution", "The PMF and PDF of X + Y; limits of integration piece by piece."),
    topic(22, F, "covariance", "Kovaryans ve korelasyon", "Birlikte değişim, toplamın varyansı, korelasyonun söylediği ve söylemediği.", "Covariance and correlation", "Moving together, the variance of a sum, what correlation says and what it does not."),
  ] },
  { part: "Limit teoremleri", part_en: "Limit theorems", short: "23–25", items: [
    topic(23, F, "inequalities", "Olasılık eşitsizlikleri", "Markov, Chebyshev, Chernoff ve Hoeffding: az bilgiyle güvenli sınır.", "Probability inequalities", "Markov, Chebyshev, Chernoff and Hoeffding: safe bounds from little information."),
    topic(24, F, "large-numbers", "Büyük sayılar yasası", "Örneklem ortalamasının yakınsaması; zayıf ve güçlü yasa; anket büyüklüğü.", "The law of large numbers", "Convergence of the sample mean; weak and strong law; the size of a poll."),
    topic(25, F, "central-limit", "Merkezi limit teoremi", "Toplamlar neden normale benzer; yaklaşım, yarım birim düzeltmesi, örneklem büyüklüğü.", "The central limit theorem", "Why sums look normal; approximation, the half-unit correction, sample size."),
  ] },
  { part: "İstatistiksel çıkarım", part_en: "Statistical inference", short: "26–31", items: [
    topic(26, F, "sampling-distributions", "Örneklem dağılımları", "X̄ ve S²'nin kendi dağılımları: normal, ki-kare, t ve F.", "Sampling distributions", "The distributions of X̄ and S² themselves: normal, chi-squared, t and F."),
    topic(27, F, "estimators", "Tahmin ediciler", "Yanlılık, varyans, ortalama karesel hata, tutarlılık; neden n − 1?", "Estimators", "Bias, variance, mean squared error, consistency; why n − 1?"),
    topic(28, F, "maximum-likelihood", "En çok olabilirlik", "Olabilirlik fonksiyonu, logaritması ve tepesi; türevin işe yaramadığı durum.", "Maximum likelihood", "The likelihood, its logarithm and its peak; a case where the derivative is no help."),
    topic(29, F, "confidence-intervals", "Güven aralıkları", "Ortalama için z ve t aralıkları; %95'in gerçek anlamı; örneklem büyüklüğü.", "Confidence intervals", "z and t intervals for a mean; what 95% really means; sample size."),
    topic(30, F, "hypothesis-tests", "Hipotez testleri", "H₀, H₁, iki tür hata, z ve t testleri, p-değeri, tek ve çift yön.", "Hypothesis tests", "H₀, H₁, two kinds of error, z and t tests, p-values, one and two sides."),
    topic(31, F, "likelihood-ratio", "Olabilirlik oranı testi", "İki basit hipotez arasında karar; eşik, yanlış ret, yanlış kabul, Neyman–Pearson.", "The likelihood ratio test", "Deciding between two simple hypotheses; threshold, false rejection and acceptance, Neyman–Pearson."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("drill", "Soru üreteci", "Her konudan, her seferinde yeni sayılarla sorular ve adım adım çözümler.", "Practice generator", "Questions on every topic with new numbers each time, solved step by step."),
    page("problems-midterm", "Ara sınav problemleri", "1–14. konulardan çözümlü yazılı sorular.", "Midterm problems", "Written questions with solutions on topics 1–14."),
    page("problems-final", "Final problemleri", "15–31. konulardan çözümlü yazılı sorular.", "Final problems", "Written questions with solutions on topics 15–31."),
    page("mock-exams", "Deneme sınavları", "Süreli iki deneme, konu konu sonuç.", "Mock exams", "Two timed mock exams with results by topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("tables", "Tablolar", "z, t, ki-kare ve F tabloları: nasıl okunur, nasıl hesaplanır.", "Tables", "The z, t, chi-squared and F tables: how to read them, with a calculator."),
    page("formulas", "Formül kâğıdı", "Bütün dersin formülleri ve hangi dağılımın ne zaman kullanılacağı.", "Formula sheet", "All the formulas of the course and which distribution to use when."),
    page("glossary", "Sözlük", "Terimler, İngilizceleri ve kısa tanımları.", "Glossary", "The terms, their Turkish names and short definitions."),
  ] },
];
