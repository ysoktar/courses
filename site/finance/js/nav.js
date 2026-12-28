// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Finans masası", "Hesap tablosu, kredi, tahvil, portföy, opsiyon ve proje: bütün araçlar tek yerde.", "Finance desk", "Spreadsheet, loan, bond, portfolio, option and project: all the tools in one place."),
  ] },
  { part: "Finansın haritası", part_en: "A map of finance", short: "1–4", items: [
    topic(1, M, "decisions", "Finans hangi soruları yanıtlar?", "Gerçek ve finansal varlıklar, şirketin dört kararı, yatırımcının iki kararı.", "What questions does finance answer?", "Real and financial assets, a firm's four decisions, an investor's two."),
    topic(2, M, "system", "Finansal sistem", "Para tasarruf edenden ihtiyacı olana hangi yollarla gider?", "The financial system", "By which roads does money go from savers to those who need it?"),
    topic(3, M, "institutions", "Aracı kurumlar ve denetim", "Bankalar neden var? Ters seçim, ahlaki tehlike ve Türkiye'deki kurumlar.", "Intermediaries and supervision", "Why do banks exist? Adverse selection, moral hazard and the institutions of Türkiye."),
    topic(4, M, "value", "Değerin üç kaynağı", "Nakit, zaman ve risk bir fiyatı nasıl belirler?", "Three sources of value", "How cash, time and risk set a price."),
  ] },
  { part: "Paranın zaman değeri", part_en: "The time value of money", short: "5–11", items: [
    topic(5, M, "compounding", "Gelecek değer", "Basit ve bileşik faiz; süre ile oranın etkisi.", "Future value", "Simple and compound interest; the effect of time and rate."),
    topic(6, M, "discounting", "Bugünkü değer", "İskonto; oranı ve süreyi bulmak.", "Present value", "Discounting; finding the rate and the time."),
    topic(7, M, "streams", "Birden çok nakit akışı", "Zaman çizelgesi, toplama kuralı ve değişen oranlar.", "Several cash flows", "The time line, the rule of adding and changing rates."),
    topic(8, M, "annuities", "Anüite ve sonsuz ödemeler", "Eşit ödemeler: dönem sonu, dönem başı, ertelenmiş, sonsuz.", "Annuities and perpetuities", "Equal payments: ordinary, due, deferred and for ever."),
    topic(9, M, "rates", "Nominal ve efektif faiz", "APR ile EAR: aynı oran neden iki farklı sayı?", "Nominal and effective rates", "APR and EAR: why one loan has two rates."),
    topic(10, M, "loans", "Krediler ve itfa", "İskontolu, yalnız faizli ve taksitli krediler; ödeme planı.", "Loans and amortization", "Discount, interest-only and instalment loans; the payment plan."),
    topic(11, M, "excel", "Hesap tablosuyla finans", "FV, PV, PMT, NPER, RATE, EFFECT ve işaret kuralı.", "Finance in a spreadsheet", "FV, PV, PMT, NPER, RATE, EFFECT and the rule of signs."),
  ] },
  { part: "Piyasalar", part_en: "Markets", short: "12–17", items: [
    topic(12, M, "money-market", "Para piyasası", "Bono, repo, bankalararası piyasa ve finansman bonosu.", "The money market", "Bills, repo, interbank loans and commercial paper."),
    topic(13, M, "bonds", "Tahvil türleri ve derecelendirme", "Kim ihraç eder, ne söz verir, sözünü tutamazsa ne olur?", "Kinds of bonds and ratings", "Who issues them, what is promised, and what if the promise breaks?"),
    topic(14, M, "bond-pricing", "Tahvilin fiyatı ve getirisi", "Kuponlar, vadeye kadar getiri ve faizle ters hareket.", "The price and yield of a bond", "Coupons, yield to maturity and the opposite move of interest."),
    topic(15, M, "stocks", "Hisse senetleri ve endeksler", "Ortaklık hakları, borsa, tezgâh üstü ve endeks hesabı.", "Shares and indexes", "Rights of owners, exchanges, over the counter and how an index is made."),
    topic(16, M, "stock-valuation", "Hisse değerleme", "Bir dönemlik model, Gordon modeli ve F/K.", "Valuing shares", "The one-period model, the Gordon model and P/E."),
    topic(17, M, "fx", "Döviz piyasası", "Kur, alış–satış farkı, çapraz kur ve değer kaybı.", "The foreign exchange market", "Rates, the bid–ask spread, cross rates and depreciation."),
  ] },
  { part: "Para politikası", part_en: "Monetary policy", short: "18–19", items: [
    topic(18, F, "central-bank", "Merkez bankası", "Amaçlar, bağımsızlık ve TCMB'nin tarihi.", "The central bank", "Aims, independence and the history of the CBRT."),
    topic(19, F, "policy-tools", "Para politikası araçları", "Açık piyasa işlemleri, zorunlu karşılık, koridor ve imkânsız üçlü.", "The tools of monetary policy", "Open market operations, reserves, the corridor and the impossible trinity."),
  ] },
  { part: "Risk ve piyasa", part_en: "Risk and the market", short: "20–25", items: [
    topic(20, F, "returns", "Getiri ve risk", "Beklenen getiri, varyans ve standart sapma.", "Return and risk", "Expected return, variance and standard deviation."),
    topic(21, F, "diversification", "Portföy ve çeşitlendirme", "Birlikte hareket azaldıkça risk neden düşer?", "Portfolios and diversification", "Why does risk fall when things move less together?"),
    topic(22, F, "capm", "Beta ve CAPM", "Hangi risk ödüllendirilir? Menkul kıymet piyasa doğrusu.", "Beta and the CAPM", "Which risk is rewarded? The security market line."),
    topic(23, F, "efficiency", "Etkin piyasalar", "Haber, beklenti ve sürpriz; fiyat neyi bilir?", "Efficient markets", "News, expectation and surprise; what does a price know?"),
    topic(24, F, "analysis", "Temel ve teknik analiz", "Oranlar, hareketli ortalama, RSI ve bunların sınırları.", "Fundamental and technical analysis", "Ratios, moving averages, RSI and their limits."),
    topic(25, F, "behaviour", "Davranışsal finans", "Beklenti kuramı ve yatırımcının sık düştüğü tuzaklar.", "Behavioural finance", "Prospect theory and the traps investors often fall into."),
  ] },
  { part: "Türev araçlar", part_en: "Derivatives", short: "26–29", items: [
    topic(26, F, "futures", "Forward, futures ve teminat", "Bugünden anlaşılan fiyat, günlük hesap ve teminat çağrısı.", "Forwards, futures and margin", "A price agreed today, daily settlement and the margin call."),
    topic(27, F, "options", "Opsiyonlar", "Alım ve satım hakkı, prim ve kazanç grafikleri.", "Options", "The right to buy or sell, the premium and pictures of profit."),
    topic(28, F, "hedging", "Korunma, spekülasyon, arbitraj", "Aynı aracın üç kullanımı ve swaplar.", "Hedging, speculation, arbitrage", "Three uses of one tool, and swaps."),
    topic(29, F, "commodities", "Emtia piyasaları", "Sert ve yumuşak emtialar, contango ve backwardation.", "Commodity markets", "Hard and soft commodities, contango and backwardation."),
  ] },
  { part: "Şirket finansı", part_en: "Corporate finance", short: "30–36", items: [
    topic(30, F, "firm", "Şirketin amacı ve yöneticiler", "Değeri en çoklamak, vekâlet sorunu ve finans bölümü.", "The aim of the firm and its managers", "Maximising value, the agency problem and the finance department."),
    topic(31, F, "statements", "Bilanço ve gelir tablosu", "Defter değeri, piyasa değeri, amortisman ve kârın anlamı.", "Balance sheet and income statement", "Book value, market value, depreciation and what profit means."),
    topic(32, F, "cash-flow", "Nakit akışı", "Kâr nakit değildir: varlıklardan sağlanan nakit akışı ve özdeşliği.", "Cash flow", "Profit is not cash: cash flow from assets and its identity."),
    topic(33, F, "npv", "Net bugünkü değer", "Bir yatırım değer yaratıyor mu?", "Net present value", "Does an investment create value?"),
    topic(34, F, "irr", "Geri ödeme süresi ve iç verim oranı", "Öteki ölçütler ve ne zaman yanılttıkları.", "Payback and internal rate of return", "The other measures and when they mislead."),
    topic(35, F, "project", "Projenin nakit akışları", "Batık maliyet, fırsat maliyeti, vergi, amortisman ve işletme sermayesi.", "The cash flows of a project", "Sunk cost, opportunity cost, tax, depreciation and working capital."),
    topic(36, F, "scenarios", "Senaryo ve duyarlılık", "Tahmin tutmazsa ne olur?", "Scenarios and sensitivity", "What if the forecast is wrong?"),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("problems", "Çözümlü problemler", "Sınav düzeyinde otuz problem; adım adım çözüm ve hesap tablosu formülü.", "Problems with solutions", "Thirty problems at exam level with full solutions and spreadsheet formulas."),
    page("drill", "Alıştırma üreteci", "Her basışta yeni sayılarla yeni soru.", "Practice generator", "A new question with new numbers at every press."),
    page("mock-exams", "Deneme sınavları", "İki deneme: 20'şer soru, 40 dakika.", "Mock exams", "Two exams: 20 questions each, 40 minutes."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Formül kâğıdı", "Dersin bütün formülleri ve hangi soruda hangisinin gerektiği.", "Formula sheet", "All formulas of the course and which question needs which."),
    page("glossary", "Sözlük", "Terimler, İngilizceleri ve kısa tanımları.", "Glossary", "The terms with their Turkish equivalents and short definitions."),
  ] },
];
