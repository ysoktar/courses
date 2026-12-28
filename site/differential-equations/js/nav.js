// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Denklem masası", "Yön alanı, yay, faz düzlemi, Laplace, seri: bütün araçlar tek yerde.", "Equation desk", "Direction fields, springs, phase planes, Laplace, series: all the tools in one place."),
  ] },
  { part: "Temeller", part_en: "Foundations", short: "1–3", items: [
    topic(1, M, "what-is-ode", "Diferansiyel denklem nedir?", "Bilinmeyen bir sayı değil, bir fonksiyon; mertebe, lineerlik, başlangıç koşulu.", "What is a differential equation?", "The unknown is a function and not a number; order, linearity, initial conditions."),
    topic(2, M, "direction-fields", "Yön alanları", "Çözmeden görmek: her noktaya eğimi çizin, eğri kendini belli eder. Euler yöntemi.", "Direction fields", "Seeing without solving: draw the slope at every point and the curve shows itself. Euler's method."),
    topic(3, M, "modelling", "Matematiksel modelleme", "Bir cümleden bir denkleme: orantı, denge, giren eksi çıkan.", "Mathematical modelling", "From a sentence to an equation: proportion, balance, in minus out."),
  ] },
  { part: "Birinci mertebe", part_en: "First order", short: "4–14", items: [
    topic(4, M, "linear", "Lineer denklemler", "İntegral çarpanı sol yanı tek bir türeve çevirir.", "Linear equations", "The integrating factor turns the left side into one derivative."),
    topic(5, M, "separable", "Ayrılabilir denklemler", "y'ler bir yana, x'ler öteki yana; kaybolan çözümlere dikkat.", "Separable equations", "The y's on one side, the x's on the other; watch for lost solutions."),
    topic(6, M, "homogeneous", "Homogen denklemler", "Yalnız y/x'e bağlıysa v = y/x denklemi ayırır.", "Homogeneous equations", "If only y/x matters, v = y/x separates the equation."),
    topic(7, M, "exact", "Tam denklemler", "Denklem bir yüzeyin seviye eğrisi mi? Tek bir türev karşılaştırması söyler.", "Exact equations", "Is the equation a level curve of a surface? One comparison of derivatives tells."),
    topic(8, M, "integrating-factors", "Tam olmayanı tam yapmak", "Yalnız x'e ya da yalnız y'ye bağlı bir çarpan aramak.", "Making an equation exact", "Looking for a factor that depends on x alone or on y alone."),
    topic(9, M, "bernoulli", "Bernoulli denklemi", "Sağdaki yⁿ'yi v = y¹⁻ⁿ yok eder; geriye lineer denklem kalır.", "Bernoulli's equation", "v = y¹⁻ⁿ removes the yⁿ on the right and leaves a linear equation."),
    topic(10, M, "substitutions", "Dönüşümle çözülenler", "ax + by + c, Riccati ve Clairaut: doğru değişkeni seçmek.", "Substitutions", "ax + by + c, Riccati and Clairaut: choosing the right variable."),
    topic(11, M, "existence", "Varlık ve teklik", "Çözüm var mı, tek mi, nereye kadar yaşar?", "Existence and uniqueness", "Is there a solution, is it the only one, how far does it live?"),
    topic(12, M, "which-type", "Hangi tür?", "Bir denkleme bakıp yöntemini seçmek.", "Which type?", "Looking at an equation and choosing its method."),
    topic(13, M, "mixing", "Karışım, soğuma, çürüme", "Tuzlu su deposu, soğuyan çay, eriyen şeker: aynı lineer denklem.", "Mixing, cooling, decay", "A tank of brine, cooling tea, dissolving sugar: one linear equation."),
    topic(14, M, "autonomous", "Otonom denklemler", "Sağ yanda yalnız y: denge noktaları, kararlılık, lojistik büyüme.", "Autonomous equations", "Only y on the right: equilibria, stability, logistic growth."),
  ] },
  { part: "Yüksek mertebe", part_en: "Higher order", short: "15–24", items: [
    topic(15, M, "second-order", "Sabit katsayılı homogen denklem", "eʳˣ deneyin: denklem bir ikinci derece polinoma iner.", "Homogeneous equations with constant coefficients", "Try eʳˣ: the equation comes down to a quadratic."),
    topic(16, M, "wronskian", "Wronskian ve temel çözümler", "İki çözüm gerçekten iki tane mi? Bir determinant karar verir.", "The Wronskian and fundamental solutions", "Are two solutions really two? A determinant decides."),
    topic(17, M, "complex-roots", "Karmaşık kökler", "Kök α ± iβ ise çözüm salınır: zarf α, hız β.", "Complex roots", "If the roots are α ± iβ the solution oscillates: envelope α, speed β."),
    topic(18, M, "repeated-roots", "Çakışık kök ve mertebe düşürme", "Bir çözüm biliniyorsa ikincisi v(x)y₁(x) içinde saklıdır.", "Repeated roots and reduction of order", "If one solution is known, the second hides in v(x)y₁(x)."),
    topic(19, M, "undetermined", "Belirsiz katsayılar", "Sağ yana bakıp özel çözümün biçimini tahmin etmek; çakışma varsa x ile çarpmak.", "Undetermined coefficients", "Guessing the form of a particular solution from the right side; multiplying by x on overlap."),
    topic(20, M, "variation", "Parametrelerin değişimi", "Sağ yan ne olursa olsun çalışan yöntem: sabitler fonksiyon olur.", "Variation of parameters", "The method that works for every right side: constants become functions."),
    topic(21, M, "cauchy-euler", "Cauchy–Euler denklemi", "x²y″ + bxy′ + cy = 0 için xʳ deneyin.", "The Cauchy–Euler equation", "For x²y″ + bxy′ + cy = 0 try xʳ."),
    topic(22, M, "higher-order", "Yüksek mertebeli homogen denklem", "n kök, n çözüm: katlı ve karmaşık kökler birlikte.", "Homogeneous equations of higher order", "n roots, n solutions: repeated and complex roots together."),
    topic(23, M, "higher-nonhomogeneous", "Yüksek mertebeli homogen olmayan denklem", "Özel çözümün biçimi, D operatörleri ve n mertebede değişim.", "Nonhomogeneous equations of higher order", "The form of a particular solution, D operators and variation in order n."),
    topic(24, M, "vibrations", "Titreşimler ve rezonans", "Yay, amortisör, dış kuvvet: üç terimli denklemin üç yüzü.", "Vibrations and resonance", "Spring, damper, outside force: three faces of one equation."),
  ] },
  { part: "Denklem sistemleri", part_en: "Systems", short: "25–31", items: [
    topic(25, M, "elimination", "Sistemler ve yok etme yöntemi", "İki denklemi tek bir ikinci mertebe denkleme indirmek.", "Systems and elimination", "Bringing two equations down to one of second order."),
    topic(26, F, "matrix-systems", "Matris dili", "x′ = Ax: vektörler, determinant, özdeğer ve özvektör.", "The language of matrices", "x′ = Ax: vectors, determinants, eigenvalues and eigenvectors."),
    topic(27, F, "real-eigenvalues", "Gerçel özdeğerler", "Özvektör boyunca hareket düzdür; faz düzleminde düğüm ve eyer.", "Real eigenvalues", "Along an eigenvector the motion is straight; nodes and saddles in the phase plane."),
    topic(28, F, "complex-eigenvalues", "Karmaşık özdeğerler", "Bir karmaşık çözümden iki gerçel çözüm; sarmallar ve merkezler.", "Complex eigenvalues", "Two real solutions out of one complex one; spirals and centres."),
    topic(29, F, "repeated-eigenvalues", "Çakışık özdeğerler", "Özvektör yetmezse genelleştirilmiş özvektör.", "Repeated eigenvalues", "When eigenvectors run out: generalised eigenvectors."),
    topic(30, F, "fundamental-matrix", "Temel matris ve matris üsteli", "Bütün çözümler tek bir matriste.", "Fundamental matrix and matrix exponential", "All solutions in one matrix."),
    topic(31, F, "nonhomogeneous-systems", "Homogen olmayan sistemler", "Belirsiz katsayılar ve parametrelerin değişimi, bu kez vektörlerle.", "Nonhomogeneous systems", "Undetermined coefficients and variation of parameters, now with vectors."),
  ] },
  { part: "Laplace dönüşümü", part_en: "The Laplace transform", short: "32–36", items: [
    topic(32, F, "laplace", "Laplace dönüşümü", "Bir fonksiyonu s'ye bağlı tek bir integralle özetlemek.", "The Laplace transform", "Summing up a function in one integral that depends on s."),
    topic(33, F, "inverse-laplace", "Ters dönüşüm", "Basit kesirler, kareye tamamlama ve kaydırma ile geri dönmek.", "The inverse transform", "Going back with partial fractions, completing the square and shifting."),
    topic(34, F, "laplace-ivp", "Laplace ile başlangıç değer problemi", "Türev, s ile çarpmaya döner; diferansiyel denklem cebire iner.", "Initial value problems by Laplace", "A derivative becomes a multiplication by s; the equation comes down to algebra."),
    topic(35, F, "step-functions", "Adım ve darbe fonksiyonları", "Açılıp kapanan kuvvet: birim adım, kaydırma ve Dirac deltası.", "Step and impulse functions", "Forces that switch on and off: the unit step, shifting and Dirac's delta."),
    topic(36, F, "convolution", "Konvolüsyon", "Çarpımın ters dönüşümü çarpım değildir: kayan bir integraldir.", "Convolution", "The inverse of a product is not a product: it is a sliding integral."),
  ] },
  { part: "Seri çözümleri", part_en: "Series solutions", short: "37–39", items: [
    topic(37, F, "power-series", "Adi noktada kuvvet serisi", "Katsayılar bir yineleme bağıntısıyla birbirini doğurur.", "Power series at an ordinary point", "The coefficients produce one another by a recurrence."),
    topic(38, F, "frobenius", "Tekil noktalar ve Frobenius", "Noktaları sınıflandırmak; xʳ ile başlayan seri ve indis denklemi.", "Singular points and Frobenius", "Classifying points; a series that starts with xʳ and the indicial equation."),
    topic(39, F, "fourier", "Ek: Fourier serileri", "Periyodik bir fonksiyonu sinüs ve kosinüslerden kurmak.", "Extra: Fourier series", "Building a periodic function from sines and cosines."),
  ] },
  { part: "Sınava hazırlık", part_en: "Exam practice", items: [
    page("problems", "Çözümlü problemler", "Sınav biçiminde sorular: önce kendiniz deneyin, sonra adım adım çözümü açın.", "Worked problems", "Exam-style questions: try them first, then open the step-by-step solution."),
    page("drill", "Alıştırma üreteci", "Her konudan, her seferinde yeni soru. Çözüm fonksiyonunu formül olarak yazarsınız.", "Practice generator", "A new question every time, on every topic. You type the solution as a formula."),
    page("mock-exams", "Deneme sınavları", "Süreli bir ara sınav ve bir final denemesi.", "Mock exams", "A timed midterm and a timed final."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Formül kâğıdı", "Yöntem seçme tablosu, kök tablosu, özel çözüm biçimleri, Laplace tablosu tek sayfada.", "Formula sheet", "Choosing a method, tables of roots and trial forms, the Laplace table on one page."),
    page("glossary", "Terimler sözlüğü", "Türkçe ve İngilizce terimler, kısa tanımlarıyla.", "Glossary", "Turkish and English terms with short definitions."),
  ] },
];
