// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", "Overview", "A map of the course, how to study it and what the exams cover."),
    page("lab", "Veri atölyesi", "Kendi verinizi yapıştırın: özet, grafik, aralık, test ve regresyon tek sayfada.", "Data workshop", "Paste your own data: summary, chart, interval, test and regression on one page."),
  ] },
  { part: "Veriyi özetlemek", part_en: "Describing data", short: "1–7", items: [
    topic(1, M, "data", "Ana kütle, örneklem ve veri türleri", "Kimi ölçtük, ne ölçtük: örneklem seçimi, parametre ve istatistik, dört ölçme düzeyi.", "Population, sample and kinds of data", "Whom we measured and what: choosing a sample, parameters and statistics, four levels of measurement."),
    topic(2, M, "frequency", "Frekans tablosu", "Ham veriden sınıflara: açıklık, sınıf sayısı, sınıf genişliği; göreli ve birikimli frekans.", "Frequency tables", "From raw data to classes: range, number and width of classes; relative and cumulative frequency."),
    topic(3, M, "charts", "Histogram ve öteki grafikler", "Alan mı yükseklik mi, eşit olmayan sınıflar, çubuk ve daire grafiği, yanıltan eksenler.", "Histograms and other charts", "Area or height, unequal classes, bar and pie charts, misleading axes."),
    topic(4, M, "center", "Ortalama, medyan, mod", "Üç merkez ölçüsü, sınıflandırılmış veride hesapları ve çarpıklıkla ilişkileri.", "Mean, median, mode", "Three measures of the centre, for raw and grouped data, and what they say about skew."),
    topic(5, M, "spread", "Yayılım ölçüleri", "Açıklık, çeyrek ayrılış, ortalama ayrılış, varyans ve değişim katsayısı.", "Measures of spread", "Range, quartile deviation, mean deviation, variance and the coefficient of variation."),
    topic(6, M, "boxplot", "Kutu grafiği ve uç değerler", "Beş sayıyla özet, 1,5 × IQR kuralı, grupları yan yana karşılaştırmak.", "Box plots and outliers", "Five numbers as a summary, the 1.5 × IQR rule, comparing groups side by side."),
    topic(7, M, "python", "Veriyi Python'la özetlemek", "pandas ve seaborn ile ilk bakış: describe, groupby, histogram, kutu grafiği.", "Describing data with Python", "A first look with pandas and seaborn: describe, groupby, histograms, box plots."),
  ] },
  { part: "Noktasal tahmin", part_en: "Point estimation", short: "8–14", items: [
    topic(8, M, "models", "Model dağılımlar ve momentler", "Tahminde kullanacağımız dağılımlar, momentleri, en küçük ve en büyüğün yoğunluğu.", "Model distributions and moments", "The distributions we shall estimate, their moments, the density of the smallest and the largest."),
    topic(9, M, "sampling", "Örneklem dağılımları", "Örneklem ortalamasının, varyansının ve oranının kendi dağılımı; standart hata.", "Sampling distributions", "The distributions of a sample mean, variance and proportion; the standard error."),
    topic(10, M, "likelihood", "En çok olabilirlik yöntemi", "Gözlenen veriyi en olası kılan parametre; dört adım ve türevin yetmediği durum.", "The method of maximum likelihood", "The parameter that makes the observed data most likely; four steps and a case where derivatives fail."),
    topic(11, M, "moments", "Momentler yöntemi", "Kuramsal momenti örneklem momentine eşitlemek; iki parametre, iki denklem.", "The method of moments", "Setting theoretical moments equal to sample moments; two parameters, two equations."),
    topic(12, M, "unbiased", "Yansızlık", "Beklenen değeri hedefi tutan tahmin edici; yanlılığı düzeltmek; n − 1'in nedeni.", "Unbiasedness", "Estimators whose expected value hits the target; correcting a bias; why n − 1."),
    topic(13, M, "consistency", "Tutarlılık", "Örneklem büyüdükçe hedefe yaklaşmak; varyans ölçütü.", "Consistency", "Coming closer to the target as the sample grows; the variance criterion."),
    topic(14, M, "efficiency", "Etkinlik ve Cramér–Rao sınırı", "Yansızlar içinde en az oynayan; varyansın inemeyeceği taban.", "Efficiency and the Cramér–Rao bound", "The steadiest among the unbiased; the floor no variance can go below."),
  ] },
  { part: "Güven aralıkları", part_en: "Confidence intervals", short: "15–18", items: [
    topic(15, F, "interval-mean", "Ortalama için aralık", "z ile t arasında seçim, %95'in anlamı, tek yanlı sınır.", "An interval for a mean", "Choosing between z and t, what 95% means, one-sided bounds."),
    topic(16, F, "interval-proportion", "Oran için aralık ve örneklem büyüklüğü", "Anketler, hata payı ve “kaç kişi sormalı?” sorusu.", "An interval for a proportion and sample size", "Polls, margins of error and the question “how many should we ask?”."),
    topic(17, F, "interval-difference", "İki ortalamanın farkı için aralık", "Bağımsız örneklemler, birleştirilmiş varyans, eşleştirilmiş ölçümler.", "An interval for a difference of means", "Independent samples, pooled variance, paired measurements."),
    topic(18, F, "interval-variance", "Varyans için aralık", "Ki-kare ile varyans, F ile iki varyansın oranı; aralık neden simetrik değil?", "An interval for a variance", "The variance with chi-squared, the ratio of two with F; why the interval is not symmetric."),
  ] },
  { part: "Hipotez testleri", part_en: "Hypothesis tests", short: "19–24", items: [
    topic(19, F, "testing", "Testin mantığı", "H₀ ve H₁, iki tür hata, p-değeri, güç ve örneklem büyüklüğü.", "The logic of a test", "H₀ and H₁, two kinds of error, p-values, power and sample size."),
    topic(20, F, "test-mean", "Bir ortalama için test", "z ve t testi; yön seçmek; sonucu sorunun diliyle yazmak.", "Testing one mean", "The z and t tests; choosing a side; stating the result in the words of the question."),
    topic(21, F, "test-proportion", "Oran testleri", "Bir oran, iki oran; standart hatada neden π₀ kullanılır?", "Testing proportions", "One proportion, two proportions; why the standard error uses π₀."),
    topic(22, F, "test-two-means", "İki bağımsız ortalama", "Varyanslar biliniyor, bilinmiyor ama eşit, bilinmiyor ve farklı.", "Two independent means", "Variances known, unknown but equal, unknown and different."),
    topic(23, F, "test-paired", "Eşleştirilmiş test", "Aynı birim, önce ve sonra: farkların tek örneklemi.", "The paired test", "The same unit before and after: one sample of differences."),
    topic(24, F, "test-variance", "Varyans testleri", "Süreç daha mı oynak? Ki-kare ve F testleri.", "Testing variances", "Has the process become less steady? The chi-squared and F tests."),
  ] },
  { part: "Regresyon ve korelasyon", part_en: "Regression and correlation", short: "25–29", items: [
    topic(25, F, "regression", "En küçük kareler doğrusu", "Noktalara en yakın doğru, normal denklemler, eğimin okunuşu.", "The least squares line", "The line nearest to the points, the normal equations, reading the slope."),
    topic(26, F, "r-squared", "Belirleme katsayısı", "Toplam değişimin ne kadarı açıklandı? TKT = RKT + AKT.", "The coefficient of determination", "How much of the variation is explained? SST = SSR + SSE."),
    topic(27, F, "slope-inference", "Eğim üzerine çıkarım ve öngörü", "Eğim testi, güven bandı, öngörü bandı, artıkların denetimi.", "Inference on the slope and prediction", "Testing the slope, confidence and prediction bands, checking the residuals."),
    topic(28, F, "nonlinear", "Doğrusal olmayan modeller", "Üstel, kuvvet, logaritmik ve ikinci derece modeller; dönüşümle doğrusallaştırma.", "Nonlinear models", "Exponential, power, logarithmic and quadratic models; making them linear."),
    topic(29, F, "correlation", "Korelasyon", "r katsayısı, testi, sıra korelasyonu; ilişki nedensellik değildir.", "Correlation", "The coefficient r, its test, rank correlation; correlation is not causation."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("drill", "Soru üreteci", "Her konudan, her seferinde yeni sayılarla sorular ve adım adım çözümler.", "Practice generator", "Questions on every topic with new numbers each time, solved step by step."),
    page("problems-midterm", "Ara sınav problemleri", "1–14. konulardan çözümlü yazılı sorular.", "Midterm problems", "Written questions with solutions on topics 1–14."),
    page("problems-final", "Final problemleri", "15–29. konulardan çözümlü yazılı sorular.", "Final problems", "Written questions with solutions on topics 15–29."),
    page("mock-exams", "Deneme sınavları", "Süreli iki deneme, konu konu sonuç.", "Mock exams", "Two timed mock exams with results by topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("chooser", "Hangi yöntem?", "Birkaç soruyla doğru aralığı ya da testi bulun.", "Which method?", "Find the right interval or test by answering a few questions."),
    page("tables", "Tablolar", "z, t, ki-kare ve F tabloları: nasıl okunur, nasıl hesaplanır.", "Tables", "The z, t, chi-squared and F tables: how to read them, with a calculator."),
    page("formulas", "Formül kâğıdı", "Bütün dersin formülleri konu konu.", "Formula sheet", "All the formulas of the course by topic."),
    page("glossary", "Sözlük", "Terimler, İngilizceleri ve kısa tanımları.", "Glossary", "The terms, their Turkish names and short definitions."),
  ] },
];
