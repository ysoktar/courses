// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Matematik masası", "Dönel cisim, seri, Taylor polinomu, yüzey, gradyan, bölge: bütün araçlar tek yerde.", "Calculus desk", "Solids, series, Taylor polynomials, surfaces, gradients, regions: all the tools in one place."),
  ] },
  { part: "İntegralin uygulamaları", part_en: "Applications of the integral", short: "1–5", items: [
    topic(1, M, "slicing", "Dilimleyerek hacim", "Kesit alanını toplayınca hacim çıkar: karpuz, piramit, tabanı eğri cisimler.", "Volume by slicing", "Adding up the areas of slices gives a volume: a melon, a pyramid, solids on a curved base."),
    topic(2, M, "disks", "Disk ve halka yöntemi", "Bir bölge döner, kesitleri daire olur; ortası boşsa halka.", "Disks and washers", "A region turns and its slices are circles; with a hole, washers."),
    topic(3, M, "shells", "Silindirik kabuk yöntemi", "Dilim eksene paralelse iç içe borular; hangi yöntem ne zaman?", "Cylindrical shells", "If the slice is parallel to the axis, tubes inside tubes; which method when?"),
    topic(4, M, "arc-length", "Yay uzunluğu", "Eğriyi küçük kirişlerle ölçmek; kökün altı neden tam kare çıkar?", "Arc length", "Measuring a curve with short chords; why is there a perfect square under the root?"),
    topic(5, M, "surface-area", "Dönel yüzeyin alanı", "Dönen her küçük parça bir şerit boyar: 2π · yarıçap · ds.", "Area of a surface of revolution", "Each small piece that turns paints a band: 2π · radius · ds."),
  ] },
  { part: "Diziler ve seriler", part_en: "Sequences and series", short: "6–13", items: [
    topic(6, M, "sequences", "Diziler ve limitleri", "Sonsuza giden bir liste nereye yaklaşır? Kurallar ve altı hazır limit.", "Sequences and their limits", "Where does an endless list go? Rules and six limits to know."),
    topic(7, M, "monotone", "Sınırlı monoton diziler", "Limiti bilmeden var olduğunu göstermek; yinelemeli diziler.", "Bounded monotone sequences", "Showing that a limit exists without knowing it; recursive sequences."),
    topic(8, M, "series", "Sonsuz seriler", "Sonsuz tane sayının toplamı: geometrik ve teleskopik seriler.", "Infinite series", "Adding up endlessly many numbers: geometric and telescoping series."),
    topic(9, M, "integral-test", "İntegral testi ve p-serileri", "Terimleri dikdörtgen gibi görmek; kalan toplamı sınırlamak.", "The integral test and p-series", "Seeing the terms as rectangles; bounding what is left over."),
    topic(10, M, "comparison", "Karşılaştırma testleri", "Bilinen bir seriyle kıyaslamak: doğrudan ve limitle.", "Comparison tests", "Measuring against a known series: directly and by a limit."),
    topic(11, M, "ratio-root", "Oran ve kök testleri", "Faktöriyel ve kuvvet görünce: seri uzakta geometrik mi?", "Ratio and root tests", "For factorials and powers: is the series geometric far out?"),
    topic(12, M, "alternating", "Alterne seriler ve mutlak yakınsaklık", "İşaretler birbirini yok edince; mutlak ve şartlı yakınsaklık.", "Alternating series and absolute convergence", "When signs cancel; absolute and conditional convergence."),
    topic(13, M, "series-strategy", "Hangi test? Seri stratejisi", "Bir seriye bakıp testini seçmek.", "Which test? A strategy for series", "Looking at a series and choosing its test."),
  ] },
  { part: "Kuvvet serileri", part_en: "Power series", short: "14–18", items: [
    topic(14, M, "power-series", "Kuvvet serileri", "Hangi x'lerde yakınsar? Yarıçap, aralık ve iki uç nokta.", "Power series", "For which x does it converge? Radius, interval and the two endpoints."),
    topic(15, M, "series-operations", "Serilerle işlem", "Yerine koymak, çarpmak, terim terim türev ve integral.", "Working with series", "Substituting, multiplying, differentiating and integrating term by term."),
    topic(16, M, "taylor", "Taylor ve Maclaurin serileri", "Bir fonksiyonu bir noktadaki türevlerinden yeniden kurmak.", "Taylor and Maclaurin series", "Rebuilding a function from its derivatives at one point."),
    topic(17, M, "taylor-remainder", "Taylor polinomu ve hata", "Kaç terim yeter? Kalan terim ve hata sınırı.", "Taylor polynomials and the error", "How many terms are enough? The remainder and a bound for the error."),
    topic(18, M, "taylor-uses", "Taylor serilerinin kullanımı", "Limit, integral, yaklaşık değer, Euler formülü, binom serisi.", "Using Taylor series", "Limits, integrals, approximations, Euler's formula, the binomial series."),
  ] },
  { part: "Parametrik ve kutupsal eğriler", part_en: "Parametric and polar curves", short: "19–23", items: [
    topic(19, M, "parametric", "Parametrik eğriler", "x ve y birer saat gibi t'ye bağlı: çember, elips, sikloid.", "Parametric curves", "x and y both follow a clock t: circle, ellipse, cycloid."),
    topic(20, M, "parametric-calculus", "Parametrik eğrilerle hesap", "Eğim, ikinci türev, alan, uzunluk ve yüzey alanı.", "Calculus with parametric curves", "Slope, second derivative, area, length and surface area."),
    topic(21, M, "polar", "Kutupsal koordinatlar", "Uzaklık ve yön ile adres vermek; iki dil arasında çeviri.", "Polar coordinates", "Giving an address by distance and direction; translating between the two."),
    topic(22, M, "polar-graphs", "Kutupsal grafikler", "Kardioid, limaçon, gül, lemniskat: simetri ve sıfırlarla çizmek.", "Polar graphs", "Cardioid, limaçon, rose, lemniscate: drawing with symmetry and zeros."),
    topic(23, M, "polar-area", "Kutupsal alan ve uzunluk", "Dikdörtgen yerine dilim: ½ r² dθ.", "Polar area and length", "Slices of pie in place of rectangles: ½ r² dθ."),
  ] },
  { part: "Kısmi türevler", part_en: "Partial derivatives", short: "24–31", items: [
    topic(24, F, "several-variables", "Çok değişkenli fonksiyonlar", "Tanım kümesi, yüzey, seviye eğrileri: haritadaki dağ.", "Functions of several variables", "Domain, surface, level curves: a mountain on a map."),
    topic(25, F, "limits-2d", "İki değişkenli limit ve süreklilik", "Bir noktaya sonsuz yoldan gidilir; iki yol farklıysa limit yok.", "Limits and continuity in two variables", "There are endlessly many ways to a point; if two disagree there is no limit."),
    topic(26, F, "partial", "Kısmi türevler", "Bir değişken durur, öteki yürür; ikinci türevler ve f_xy = f_yx.", "Partial derivatives", "One variable stands still, the other walks; second derivatives and f_xy = f_yx."),
    topic(27, F, "multi-chain", "Çok değişkenli zincir kuralı", "Ağacı çizin, her yolu çarpın, yolları toplayın; kapalı türev.", "The chain rule in several variables", "Draw the tree, multiply along each path, add the paths; implicit derivatives."),
    topic(28, F, "gradient", "Yönlü türev ve gradyan", "En dik yokuş hangi yönde? Gradyan seviye eğrisine diktir.", "Directional derivatives and the gradient", "Which way is steepest? The gradient is perpendicular to the level curve."),
    topic(29, F, "tangent-planes", "Teğet düzlem ve diferansiyel", "Yüzeyi yakından bakınca düz görmek; yaklaşık değer ve hata.", "Tangent planes and differentials", "Seen from close by, a surface is flat; approximations and errors."),
    topic(30, F, "extrema-2d", "Uç değerler ve eyer noktaları", "Tepe, çukur, eyer: ikinci türev testi ve kapalı bölge.", "Extreme values and saddle points", "Peak, pit, saddle: the second derivative test and closed regions."),
    topic(31, F, "lagrange", "Lagrange çarpanları", "Bir koşul altında en iyisi: iki gradyan aynı doğrultuda.", "Lagrange multipliers", "The best under a condition: two gradients along the same line."),
  ] },
  { part: "Katlı integraller", part_en: "Multiple integrals", short: "32–37", items: [
    topic(32, F, "double", "Çift katlı integral", "Bir yüzeyin altındaki hacim; dikdörtgen üzerinde sıra fark etmez.", "Double integrals", "The volume under a surface; over a rectangle the order does not matter."),
    topic(33, F, "regions", "Bölgeler ve sırayı değiştirmek", "Sınırları bölgeden okumak; zor integrali ters sırayla açmak.", "General regions and changing the order", "Reading the limits off the region; opening a hard integral in the other order."),
    topic(34, F, "double-polar", "Kutupsal çift katlı integral", "dA = r dr dθ: o r nereden geliyor?", "Double integrals in polar coordinates", "dA = r dr dθ: where does that r come from?"),
    topic(35, F, "triple", "Üç katlı integral", "Cismin gölgesini bulun, sonra tabandan tavana gidin.", "Triple integrals", "Find the shadow of the solid, then go from floor to ceiling."),
    topic(36, F, "cylindrical", "Silindirik koordinatlar", "Kutupsal taban ve yükseklik: koniler, paraboloitler, borular.", "Cylindrical coordinates", "A polar floor and a height: cones, paraboloids, tubes."),
    topic(37, F, "spherical", "Küresel koordinatlar", "Uzaklık ve iki açı: ρ² sin φ dρ dφ dθ.", "Spherical coordinates", "A distance and two angles: ρ² sin φ dρ dφ dθ."),
  ] },
  { part: "Sınava hazırlık", part_en: "Exam practice", items: [
    page("problems", "Çözümlü problemler", "Sınav biçiminde sorular: önce kendiniz deneyin, sonra adım adım çözümü açın.", "Worked problems", "Exam-style questions: try them first, then open the step-by-step solution."),
    page("drill", "Alıştırma üreteci", "Her konudan, her seferinde yeni soru. Cevabınızı formül olarak yazarsınız.", "Practice generator", "A new question every time, on every topic. You type your answer as a formula."),
    page("mock-exams", "Deneme sınavları", "Süreli bir ara sınav ve bir final denemesi.", "Mock exams", "A timed midterm and a timed final."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Formül kâğıdı", "Hacim ve uzunluk formülleri, seri testleri, Maclaurin serileri, koordinat dönüşümleri tek sayfada.", "Formula sheet", "Volumes and lengths, tests for series, Maclaurin series and changes of coordinates on one page."),
    page("glossary", "Terimler sözlüğü", "Türkçe ve İngilizce terimler, kısa tanımlarıyla.", "Glossary", "Turkish and English terms with short definitions."),
  ] },
];
