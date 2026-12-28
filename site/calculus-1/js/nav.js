// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Matematik masası", "Grafik çizici, adım adım türev, limit, integral ve daha fazlası: bütün araçlar tek yerde.", "Calculus desk", "Graph plotter, derivatives step by step, limits, integrals and more: all the tools in one place."),
  ] },
  { part: "Fonksiyonlar", part_en: "Functions", short: "1–6", items: [
    topic(1, M, "inequalities", "Sayılar, eşitsizlikler, mutlak değer", "Aralıklar, işaret tablosu ve uzaklık olarak mutlak değer.", "Numbers, inequalities, absolute value", "Intervals, sign tables and absolute value as distance."),
    topic(2, M, "functions", "Fonksiyon ve grafiği", "Tanım ve görüntü kümesi, dikey doğru testi, tek–çift, parçalı fonksiyon.", "Functions and their graphs", "Domain and range, the vertical line test, odd and even, piecewise functions."),
    topic(3, M, "transformations", "Temel fonksiyonlar ve dönüşümler", "Doğru, parabol, kök; kaydırma, germe, yansıtma ve bileşke.", "Basic functions and transformations", "Lines, parabolas, roots; shifting, stretching, reflecting and composing."),
    topic(4, M, "trigonometry", "Trigonometrik fonksiyonlar", "Radyan, birim çember, grafikler ve gereken özdeşlikler.", "Trigonometric functions", "Radians, the unit circle, graphs and the identities you need."),
    topic(5, M, "exponentials", "Üstel fonksiyon ve logaritma", "e nereden gelir, logaritma kuralları ve denklemler.", "Exponentials and logarithms", "Where e comes from, the rules of logarithms and equations."),
    topic(6, M, "inverses", "Ters fonksiyonlar", "Birebirlik, tersini bulmak, ters trigonometrik fonksiyonlar.", "Inverse functions", "One-to-one functions, finding an inverse, the inverse trigonometric functions."),
  ] },
  { part: "Limit ve süreklilik", part_en: "Limits and continuity", short: "7–12", items: [
    topic(7, M, "limits", "Limit düşüncesi", "Bir noktaya yaklaşırken ne olur, noktanın kendisinde ne olduğu neden önemsizdir?", "The idea of a limit", "What happens on the way to a point, and why the point itself does not matter."),
    topic(8, M, "limit-methods", "Limit hesaplama yöntemleri", "Yerine koyma, sadeleştirme, eşlenik, sıkıştırma ve sin x / x.", "Methods for limits", "Substitution, cancelling, conjugates, squeezing and sin x / x."),
    topic(9, M, "one-sided", "Tek yanlı limitler", "Soldan ve sağdan yaklaşmak; parçalı fonksiyon, mutlak değer, tam değer.", "One-sided limits", "Coming from the left and from the right; piecewise functions, absolute value, floor."),
    topic(10, M, "epsilon-delta", "Limitin kesin tanımı", "ε–δ bir oyun olarak: siz hata payını söyleyin, ben aralığı bulayım.", "The precise definition of a limit", "ε–δ as a game: you name the error, I find the interval."),
    topic(11, M, "at-infinity", "Sonsuzluk ve asimptotlar", "Sonsuzda limit, sonsuz limit; yatay, düşey ve eğik asimptot.", "Infinity and asymptotes", "Limits at infinity, infinite limits; horizontal, vertical and slant asymptotes."),
    topic(12, M, "continuity", "Süreklilik ve ara değer teoremi", "Süreksizlik türleri ve denklemlerin kökü olduğunu göstermek.", "Continuity and the intermediate value theorem", "Kinds of discontinuity, and proving that an equation has a root."),
  ] },
  { part: "Türev", part_en: "The derivative", short: "13–19", items: [
    topic(13, M, "derivative", "Türev: anlık değişim", "Kesenden teğete; tanımdan türev, teğet ve normal doğrusu.", "The derivative: change in an instant", "From secant to tangent; the derivative from its definition, tangent and normal lines."),
    topic(14, M, "rules", "Türev alma kuralları", "Kuvvet, toplam, çarpım ve bölüm kuralları.", "Rules of differentiation", "The power, sum, product and quotient rules."),
    topic(15, M, "trig-derivatives", "Trigonometrik türevler", "Sinüsün türevi neden kosinüstür?", "Derivatives of trigonometric functions", "Why the derivative of sine is cosine."),
    topic(16, M, "chain-rule", "Zincir kuralı", "İç içe fonksiyonlar: dıştan içe, her halkayı çarparak.", "The chain rule", "Functions inside functions: from the outside in, multiplying link by link."),
    topic(17, M, "implicit", "Kapalı türev", "y yalnız bırakılamıyorsa: eğriler, teğetler ve ikinci türev.", "Implicit differentiation", "When y cannot be isolated: curves, tangents and the second derivative."),
    topic(18, M, "log-derivatives", "Ters, üstel ve logaritmik türevler", "eˣ, ln x, arcsin x, arctan x ve logaritmik türev alma.", "Derivatives of inverses, exponentials and logarithms", "eˣ, ln x, arcsin x, arctan x and logarithmic differentiation."),
    topic(19, M, "hyperbolic", "Hiperbolik fonksiyonlar", "sinh, cosh, tanh: tanımları, özdeşlikleri, türevleri ve tersleri.", "Hyperbolic functions", "sinh, cosh, tanh: definitions, identities, derivatives and inverses."),
  ] },
  { part: "Türevin uygulamaları", part_en: "Using the derivative", short: "20–29", items: [
    topic(20, F, "related-rates", "Bağlı hızlar", "Biri değişirken öteki ne hızla değişir? Beş adımlık yol.", "Related rates", "As one thing changes, how fast does the other? A five-step road."),
    topic(21, F, "linearization", "Doğrusallaştırma ve diferansiyel", "Eğri yerine teğeti kullanmak; dy ile Δy farkı.", "Linear approximation and differentials", "Using the tangent in place of the curve; dy against Δy."),
    topic(22, F, "extrema", "En büyük ve en küçük değer", "Mutlak ve yerel uç değerler, kritik noktalar, kapalı aralık yöntemi.", "Maximum and minimum values", "Absolute and local extreme values, critical points, the closed interval method."),
    topic(23, F, "mean-value", "Rolle ve ortalama değer teoremi", "Rolle teoremi, ortalama hız ile anlık hız, sonuçları.", "Rolle's theorem and the mean value theorem", "Rolle's theorem, average and instant speed, and what follows."),
    topic(24, F, "monotonicity", "Artış, azalış ve birinci türev testi", "f′ işaret tablosundan yerel uç değerlere.", "Increase, decrease and the first derivative test", "From the sign table of f′ to local extreme values."),
    topic(25, F, "concavity", "Bükeylik ve büküm noktası", "Eğri ne yöne bükülür, büküm noktası nedir?", "Concavity and inflection points", "Which way a curve bends, and what an inflection point is."),
    topic(26, F, "sketching", "Eğri çizimi", "Tanım kümesinden asimptota, yedi adımda bir grafik.", "Curve sketching", "From the domain to the asymptotes, a graph in seven steps."),
    topic(27, F, "lhopital", "L'Hôpital kuralı", "0/0, ∞/∞ ve onlara çevrilen beş belirsizlik.", "L'Hôpital's rule", "0/0, ∞/∞ and the five forms that are turned into them."),
    topic(28, F, "optimization", "En iyileme", "Sözle verilen problemi tek değişkenli fonksiyona çevirmek.", "Optimization", "Turning a problem in words into a function of one variable."),
    topic(29, F, "newton", "Newton yöntemi", "Teğetlerle köke inmek ve yöntemin şaştığı yerler.", "Newton's method", "Going down tangents to a root, and where the method fails."),
  ] },
  { part: "İntegral", part_en: "The integral", short: "30–35", items: [
    topic(30, F, "antiderivatives", "Ters türev ve belirsiz integral", "Türevi geri almak, +C ve başlangıç koşulu.", "Antiderivatives and the indefinite integral", "Undoing the derivative, +C and initial conditions."),
    topic(31, F, "riemann", "Alan ve Riemann toplamları", "Toplam işareti, dikdörtgenler ve alanın limiti.", "Area and Riemann sums", "Sigma notation, rectangles and area as a limit."),
    topic(32, F, "definite", "Belirli integral", "İşaretli alan, özellikler, simetri ve ortalama değer.", "The definite integral", "Signed area, properties, symmetry and the average value."),
    topic(33, F, "fundamental", "Kalkülüsün temel teoremi", "Türev ile integral birbirinin tersidir; logaritmanın integralle tanımı.", "The fundamental theorem of calculus", "Derivative and integral undo each other; the logarithm as an integral."),
    topic(34, F, "substitution", "Yerine koyma yöntemi", "Zincir kuralını tersten okumak; sınırları da değiştirmek.", "Substitution", "Reading the chain rule backwards; changing the limits too."),
    topic(35, F, "areas", "Eğriler arasında alan", "Üstteki eksi alttaki; bazen de sağdaki eksi soldaki.", "Area between curves", "Top minus bottom; sometimes right minus left."),
  ] },
  { part: "İntegral alma yöntemleri", part_en: "Techniques of integration", short: "36–41", items: [
    topic(36, F, "by-parts", "Kısmi integrasyon", "Çarpım kuralını geri almak; u'yu nasıl seçmeli?", "Integration by parts", "Undoing the product rule; how to choose u."),
    topic(37, F, "trig-integrals", "Trigonometrik integraller", "Sinüs, kosinüs, tanjant ve sekant kuvvetleri.", "Trigonometric integrals", "Powers of sine, cosine, tangent and secant."),
    topic(38, F, "trig-substitution", "Trigonometrik yerine koyma", "a² − x², a² + x² ve x² − a² için üç dik üçgen.", "Trigonometric substitution", "Three right triangles for a² − x², a² + x² and x² − a²."),
    topic(39, F, "partial-fractions", "Basit kesirlere ayırma", "Rasyonel fonksiyonu integrali bilinen parçalara bölmek.", "Partial fractions", "Splitting a rational function into pieces with known integrals."),
    topic(40, F, "improper", "Genelleştirilmiş integraller", "Sonsuz uzun bir bölgenin alanı sonlu olabilir mi?", "Improper integrals", "Can an endlessly long region have a finite area?"),
    topic(41, F, "strategy", "Hangi yöntem? İntegral stratejisi", "Bir integrale bakıp yolunu seçmek: strateji ve karışık alıştırma.", "Which method? A strategy for integrals", "Looking at an integral and choosing the road: strategy and mixed practice."),
  ] },
  { part: "Sınava hazırlık", part_en: "Exam practice", items: [
    page("problems", "Çözümlü problemler", "Sınav biçiminde sorular: önce kendiniz deneyin, sonra adım adım çözümü açın.", "Worked problems", "Exam-style questions: try them first, then open the step-by-step solution."),
    page("drill", "Alıştırma üreteci", "Her konudan, her seferinde yeni soru. Türev ve integral cevabınızı formül olarak yazarsınız.", "Practice generator", "A new question every time, on every topic. You type derivatives and integrals as formulas."),
    page("mock-exams", "Deneme sınavları", "Süreli bir ara sınav ve bir final denemesi.", "Mock exams", "A timed midterm and a timed final."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Formül kâğıdı", "Türev ve integral tabloları, özdeşlikler, testler: tek sayfada, basılabilir.", "Formula sheet", "Tables of derivatives and integrals, identities and tests on one printable page."),
    page("glossary", "Terimler sözlüğü", "Türkçe ve İngilizce terimler, kısa tanımlarıyla.", "Glossary", "Turkish and English terms with short definitions."),
  ] },
];
