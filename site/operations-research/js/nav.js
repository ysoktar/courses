// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", "Overview", "A map of the course, how to study it and what the exams cover."),
    page("lab", "Model atölyesi", "Kendi modelinizi yazın: bölge, simplex tabloları, dual ve duyarlılık tek sayfada.", "Model workshop", "Type your own model: region, simplex tableaus, dual and sensitivity on one page."),
  ] },
  { part: "Modellemek", part_en: "Modelling", short: "1–7", items: [
    topic(1, M, "linear-programs", "Doğrusal program nedir?", "Karar değişkeni, amaç, kısıt; bir modelin doğrusal sayılması için dört varsayım.", "What is a linear program?", "Decision variables, objective, constraints; the four assumptions behind linearity."),
    topic(2, M, "product-mix", "Üretim karması", "İlk modeli cümle cümle kurmak; birim denetimi ve sık yapılan hatalar.", "Product mix", "Building a first model sentence by sentence; checking units and common mistakes."),
    topic(3, M, "blending", "Beslenme ve harmanlama", "En ucuz karışım; oran kısıtlarını doğrusal yazmak.", "Diets and blends", "The cheapest mixture; writing ratio constraints linearly."),
    topic(4, M, "scheduling", "Vardiya çizelgeleme", "Kaç kişi değil, kaç kişi hangi gün başlıyor: döngüsel çizelgeler.", "Shift scheduling", "Not how many work but how many start on each day: cyclic schedules."),
    topic(5, M, "planning", "Çok dönemli planlama", "Stok denge denklemi, fazla mesai, işe alma ve çıkarma.", "Planning over several periods", "The inventory balance, overtime, hiring and laying off."),
    topic(6, M, "flows", "Taşıma, süreç ve nakit akışı", "Kim nereye ne kadar gönderir; giren eşittir çıkan ilkesi.", "Shipping, processes and cash", "Who sends how much where; what goes in must come out."),
    topic(7, M, "linearising", "Doğrusallaştırma", "Mutlak değer, en büyüğü küçültmek, parça parça doğrusal maliyet.", "Making it linear", "Absolute values, minimising a maximum, piecewise linear costs."),
  ] },
  { part: "Geometri", part_en: "Geometry", short: "8–10", items: [
    topic(8, M, "graphical", "Grafik çözüm", "Uygun bölge, eş kâr doğrusu, köşeler; iki değişkenli modeli kâğıtta çözmek.", "The graphical method", "Feasible region, isoprofit line, corners; solving two variables on paper."),
    topic(9, M, "special-cases", "Özel durumlar", "Birden çok en iyi çözüm, sınırsızlık, uygunsuzluk, gereksiz kısıt.", "Special cases", "Several optima, unbounded and infeasible programs, redundant constraints."),
    topic(10, M, "convexity", "Dışbükeylik ve uç noktalar", "En iyi çözüm neden bir köşede bulunur; yönler ve sınırsız bölgeler.", "Convexity and extreme points", "Why an optimum sits at a corner; directions and unbounded regions."),
  ] },
  { part: "Bilgisayarla çözmek", part_en: "Solving by computer", short: "11–12", items: [
    topic(11, M, "pyomo", "Pyomo ile ilk model", "Veri, değişken, amaç, kısıt, çözücü; çıktıyı okumak.", "A first model in Pyomo", "Data, variables, objective, constraints, solver; reading the output."),
    topic(12, M, "pyomo-indexed", "İndisli modeller", "Kümeler ve kurallarla büyüyen model; hataları bulmak.", "Indexed models", "Models that grow with sets and rules; finding mistakes."),
  ] },
  { part: "Simplex yöntemi", part_en: "The simplex method", short: "13–18", items: [
    topic(13, M, "standard-form", "Standart biçim", "Aylak ve artık değişken, serbest değişkeni ayırmak, negatif sağ taraf.", "Standard form", "Slack and excess variables, splitting a free variable, negative right sides."),
    topic(14, M, "basic-solutions", "Temel çözümler", "Cebirsel köşe: bazı değişkenleri sıfırlayıp ötekileri çözmek.", "Basic solutions", "The algebra of a corner: set some variables to zero, solve for the rest."),
    topic(15, M, "simplex", "Simplex algoritması", "Giren, çıkan, pivot: köşeden köşeye üç adım.", "The simplex algorithm", "Entering, leaving, pivoting: three steps from corner to corner."),
    topic(16, M, "tableau-cases", "Tabloda özel durumlar", "Seçenek çözüm, sınırsızlık, yozlaşma, döngü ve Bland kuralı.", "Special cases in the tableau", "Alternative optima, unboundedness, degeneracy, cycling and Bland's rule."),
    topic(17, M, "big-m", "Büyük M yöntemi", "Başlangıç tabanı yoksa yapay değişken; M'nin görevi.", "The big M method", "Artificial variables when there is no starting basis; what M is for."),
    topic(18, M, "two-phase", "İki aşamalı yöntem", "Önce uygun bir köşe, sonra en iyisi; M'siz hesap.", "The two-phase method", "First a feasible corner, then the best one; no M needed."),
  ] },
  { part: "Duyarlılık çözümlemesi", part_en: "Sensitivity analysis", short: "19–22", items: [
    topic(19, F, "sensitivity-graph", "Duyarlılığa grafikle bakmak", "Kâr ya da kapasite değişirse köşe kalır mı; gölge fiyat.", "Sensitivity on a graph", "Does the corner survive a change of profit or capacity; shadow prices."),
    topic(20, F, "matrix-form", "Tablonun matrisi", "B⁻¹ ile tablonun her sayısını doğrudan hesaplamak.", "The matrices behind the tableau", "Computing every number of the tableau straight from B⁻¹."),
    topic(21, F, "ranges", "Geçerlilik aralıkları", "Amaç katsayısı ve sağ taraf ne kadar değişebilir?", "Ranges", "How far may an objective coefficient or a right side move?"),
    topic(22, F, "changes", "Yeni ürün, yeni kısıt, yeni rapor", "İndirgenmiş maliyet, fiyatlandırma ve çözücünün duyarlılık raporu.", "New product, new constraint, solver report", "Reduced cost, pricing out and the sensitivity report of a solver."),
  ] },
  { part: "Dualite", part_en: "Duality", short: "23–27", items: [
    topic(23, F, "dual", "Dual problemi yazmak", "En iyi üst sınırı aramak; işaret tablosu.", "Writing the dual", "Looking for the best upper bound; the table of signs."),
    topic(24, F, "duality-theorems", "Zayıf ve güçlü dualite", "Her dual değer bir sınırdır; en iyilerde ikisi eşit.", "Weak and strong duality", "Every dual value is a bound; at the optimum the two are equal."),
    topic(25, F, "slackness", "Tümler gevşeklik", "Birinin çözümünden ötekini bulmak; çözümü sınamak.", "Complementary slackness", "Finding one solution from the other; testing a candidate."),
    topic(26, F, "dual-simplex", "Dual simplex", "En iyi görünen ama uygun olmayan tablodan başlamak.", "The dual simplex method", "Starting from a tableau that looks optimal but is infeasible."),
    topic(27, F, "economics", "Dualin ekonomik yorumu", "Kaynakları satın almak isteyen biri ne öder?", "The economics of the dual", "What would somebody pay to buy the resources?"),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("drill", "Soru üreteci", "Her konudan, her seferinde yeni sayılarla sorular ve adım adım çözümler.", "Practice generator", "Questions on every topic with new numbers each time and step-by-step solutions."),
    page("problems-midterm", "Ara sınav problemleri", "1–18. konulardan çözümlü yazılı sorular.", "Midterm problems", "Written questions with solutions from topics 1–18."),
    page("problems-final", "Final problemleri", "19–27. konulardan çözümlü yazılı sorular.", "Final problems", "Written questions with solutions from topics 19–27."),
    page("mock-exams", "Deneme sınavları", "Süreli iki deneme, konu konu sonuç.", "Mock exams", "Two timed exams with results by topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Yöntem kâğıdı", "Bütün yöntemler ve kurallar tek sayfada.", "Method sheet", "All methods and rules on one page."),
    page("glossary", "Sözlük", "Terimler, İngilizceleri ve kısa tanımları.", "Glossary", "Terms, their Turkish names and short definitions."),
  ] },
];
