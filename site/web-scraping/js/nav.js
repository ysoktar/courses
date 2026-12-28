// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const L = (num, id, title, desc, title_en, desc_en) => ({ id, num, exam: num <= 12 ? "midterm" : "final", title, desc, title_en, desc_en });
const P = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    P("index", "Genel bakış", "Dersin haritası, deneme ağı ve nasıl çalışılacağı.", "Overview", "A map of the course, the practice web and how to study."),
    P("lab", "Kazıma atölyesi", "Kendi kazıyıcınızı yazın, deneme ağında çalıştırın, gönderdiği istekleri izleyin.", "Scraping lab", "Write your own scraper, run it on the practice web and watch the requests it sends."),
  ] },
  { part: "Zemin", part_en: "The ground", short: "1–4", items: [
    L(1, "scraping", "Veri kazıma nedir?", "İndir, çözümle, sakla; ne zaman API yeğlenir; on beş satırda ilk kazıyıcı.", "What is web scraping?", "Fetch, parse, store; when to prefer an API; a first scraper in fifteen lines."),
    L(2, "http", "HTTP: istek ve yanıt", "Adresin parçaları, yöntemler, durum kodları, başlıklar ve gövde.", "HTTP: request and response", "The parts of an address, methods, status codes, headers and body."),
    L(3, "html", "HTML ağacı", "Etiket, öznitelik, metin; iç içe geçme ve bozuk HTML'nin onarılması.", "The HTML tree", "Tags, attributes and text; nesting, and how broken HTML is repaired."),
    L(4, "permission", "İzin ve görgü", "robots.txt, kullanım koşulları, kişisel veri, telif ve sunucuyu yormamak.", "Permission and manners", "robots.txt, terms of use, personal data, copyright and sparing the server."),
  ] },
  { part: "Sayfadan veriye", part_en: "From page to data", short: "5–9", items: [
    L(5, "fetching", "Sayfayı indirmek", "HttpClient ile istek kurmak, zaman aşımı, durum denetimi, yönlendirme ve karakter kodlaması.", "Fetching a page", "Building requests with HttpClient: timeouts, checking the status, redirects and character encoding."),
    L(6, "parsing", "Sayfayı çözümlemek", "jsoup: Document, Element ve Elements; ağaçta gezinmek ve olmayan öğeyle baş etmek.", "Parsing a page", "jsoup: Document, Element and Elements; moving in the tree and coping with what is not there."),
    L(7, "selectors", "CSS seçicileri", "Etiket, sınıf, öznitelik, yakınlık; dayanıklı seçici yazmak.", "CSS selectors", "Tag, class, attribute and kinship; writing selectors that last."),
    L(8, "cleaning", "Metinden veriye", "1.249,90 TL nasıl sayı olur: boşluklar, düzenli ifadeler, tarihler ve birimler.", "From text to data", "How 1.249,90 TL becomes a number: spaces, regular expressions, dates and units."),
    L(9, "tables", "Tablolar ve kayıtlar", "Satırları nesneye çevirmek, sütunu başlığından bulmak, eksik alanlar.", "Tables and records", "Turning rows into objects, finding a column by its heading, missing fields."),
  ] },
  { part: "Bütün siteyi gezmek", part_en: "Covering a whole site", short: "10–12", items: [
    L(10, "pagination", "Sayfalama", "Sonraki bağlantısı, sayfa numarası, bitişi anlamak ve kopyaları ayıklamak.", "Pagination", "Next links, page numbers, knowing when to stop and dropping duplicates."),
    L(11, "crawling", "Bağlantıları izlemek", "Kuyruk ve görülenler kümesi, adresleri tekleştirmek, sınırlar ve gezgin tuzakları.", "Following links", "A queue and a set of seen pages, normalising addresses, limits and crawler traps."),
    L(12, "errors", "Hatalar ve yeniden deneme", "Hangi hata geçicidir; üstel bekleme, Retry-After ve vazgeçmeyi bilmek.", "Errors and retries", "Which errors pass; exponential backoff, Retry-After and knowing when to give up."),
  ] },
  { part: "Sağlam bir program", part_en: "A sound program", short: "13–16", items: [
    L(13, "layers", "Katmanlara ayırmak", "İndiren, çözümleyen ve saklayan parçalar; arayüzler, ayarlar ve günlük.", "Splitting into layers", "Parts that fetch, parse and store; interfaces, settings and logging."),
    L(14, "files", "Dosyaya yazmak: CSV ve JSON", "Kaçış kuralları, ham sayfayı saklamak, yarım kalan işi sürdürmek.", "Writing files: CSV and JSON", "Escaping, keeping the raw page, resuming interrupted work."),
    L(15, "database", "Veritabanına yazmak", "Tablo tasarımı, PreparedStatement, ekle ya da güncelle, fiyat geçmişi, işlem.", "Writing to a database", "Designing tables, PreparedStatement, insert-or-update, price history, transactions."),
    L(16, "testing", "Kazıyıcıyı sınamak", "Kayıtlı sayfalar, sahte indirici, JUnit ve canlı siteyi denetlemek.", "Testing a scraper", "Saved pages, a fake fetcher, JUnit and checking the live site."),
  ] },
  { part: "Etkileşimli siteler", part_en: "Interactive sites", short: "17–20", items: [
    L(17, "forms", "Formlar", "GET ve POST formları, gizli alanlar ve form belirteci.", "Forms", "GET and POST forms, hidden fields and the form token."),
    L(18, "sessions", "Çerezler ve oturum", "Sunucunun sizi hatırlaması: çerez, giriş ve oturumun bitmesi.", "Cookies and sessions", "How a server remembers you: cookies, logging in and sessions that end."),
    L(19, "headers", "Başlıklar ve kimlik", "Kendini açıkça tanıtmak, koşullu istekler ve engellendiğinde ne yapılır.", "Headers and identity", "Saying openly who you are, conditional requests, and what to do when blocked."),
    L(20, "dynamic", "JavaScript sayfaları ve JSON", "Boş gelen sayfa, arkadaki API'yi bulmak, JSON okumak; tarayıcı ne zaman gerekir.", "JavaScript pages and JSON", "The page that arrives empty, finding the API behind it, reading JSON; when a browser is needed."),
  ] },
  { part: "Ölçek ve süreklilik", part_en: "Scale and upkeep", short: "21–23", items: [
    L(21, "threads", "Eşzamanlı kazıma", "İş parçacığı havuzu, siteler arasında koşutluk, site başına hız sınırı.", "Concurrent scraping", "Thread pools, parallel work across sites, a speed limit for each site."),
    L(22, "distributed", "Dağıtık kazıma", "Ortak kuyruk, kiralama, bir kereden çok yapılmaya dayanıklı işler, bölüşme.", "Distributed scraping", "A shared queue, leases, work that may safely run twice, dividing the web."),
    L(23, "maintenance", "Bakım ve veri kalitesi", "Site değişince anlamak: doğrulama, ölçütler, yapılandırılmış veri ve zamanlama.", "Upkeep and data quality", "Noticing when a site changes: validation, measures, structured data and scheduling."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    P("drill", "Alıştırma üreteci", "Seçiciler, adresler, robots.txt, düzenli ifadeler ve programlar: her seferinde yeni bir soru.", "Practice generator", "Selectors, addresses, robots.txt, regular expressions and programs: a new question every time."),
    P("projects", "Kazıma ödevleri", "Testlerle denetlenen on iki ödev; ipuçları ve çözümleriyle.", "Scraping exercises", "Twelve exercises checked by tests, with hints and solutions."),
    P("mock-exams", "Deneme sınavları", "Süreli ara sınav ve final denemesi; konu konu sonuç.", "Mock exams", "A timed midterm and a timed final, with results by topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    P("cheatsheet", "Kazıma kâğıdı", "HTTP, jsoup, seçiciler, düzenli ifadeler ve kalıplar tek sayfada.", "Scraping sheet", "HTTP, jsoup, selectors, regular expressions and patterns on one page."),
    P("glossary", "Sözlük", "Dersin terimleri, Türkçe ve İngilizce.", "Glossary", "The terms of the course in English and Turkish."),
  ] },
];
