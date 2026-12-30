// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve takıldığınızda bakılacak yer.", title_en: "Overview", desc_en: "A map of the course, how to study it, and where to look when you are stuck." },
    { id: "lab", title: "C++ atölyesi", desc: "Kendi programınızı yazın; gerçek g++ derleyip çalıştırsın.", title_en: "C++ lab", desc_en: "Write a program of your own and let the real g++ compile and run it." },
  ] },
  { part: "Temeller", part_en: "Fundamentals", short: "1–9", items: [
    { id: "start", num: 1, exam: "midterm", title: "İlk program ve derleme", desc: "Kaynaktan çalışan programa giden yol, main, cout ve cin, hata iletisi okumak.", title_en: "First program and compiling", desc_en: "From source to a running program, main, cout and cin, reading error messages." },
    { id: "types", num: 2, exam: "midterm", title: "Türler ve değişkenler", desc: "Tam ve ondalıklı sayılar, başlatma, auto, const, sınırlar ve yuvarlama.", title_en: "Types and variables", desc_en: "Integers and floating point, initialisation, auto, const, limits and rounding." },
    { id: "expressions", num: 3, exam: "midterm", title: "İşleçler ve dönüşümler", desc: "Öncelik, tam sayı bölmesi, işaretli ve işaretsiz, bit işleçleri, static_cast.", title_en: "Operators and conversions", desc_en: "Precedence, integer division, signed and unsigned, bit operators, static_cast." },
    { id: "control", num: 4, exam: "midterm", title: "Karar ve döngü", desc: "if, switch, for, while, aralık tabanlı for; kapsam ve break.", title_en: "Decisions and loops", desc_en: "if, switch, for, while, range-based for; scope and break." },
    { id: "functions", num: 5, exam: "midterm", title: "Fonksiyonlar ve başvurular", desc: "Değerle, & ile ve const & ile geçirmek; aşırı yükleme, varsayılan değer.", title_en: "Functions and references", desc_en: "Passing by value, by & and by const &; overloading, default arguments." },
    { id: "strings", num: 6, exam: "midterm", title: "Metin ve akımlar", desc: "std::string, string_view, getline, stringstream ve çıktıyı biçimlemek.", title_en: "Text and streams", desc_en: "std::string, string_view, getline, stringstream and formatting output." },
    { id: "vectors", num: 7, exam: "midterm", title: "vector ve array", desc: "Büyüyen dizi, size ile capacity, geçersiz kalan başvurular, ilk algoritmalar.", title_en: "vector and array", desc_en: "The growing array, size and capacity, references that become invalid, first algorithms." },
    { id: "exceptions", num: 8, exam: "midterm", title: "Hatalar ve istisnalar", desc: "throw, try, catch; yığının çözülmesi, istisna türleri, noexcept.", title_en: "Errors and exceptions", desc_en: "throw, try, catch; stack unwinding, exception types, noexcept." },
    { id: "headers", num: 9, exam: "midterm", title: "Dosyalara bölmek", desc: "Başlık ve kaynak dosyası, bağlayıcı hataları, ad alanları, static, modüller.", title_en: "Splitting into files", desc_en: "Header and source file, linker errors, namespaces, static, modules." },
  ] },
  { part: "Sınıflar ve bellek", part_en: "Classes and memory", short: "10–17", items: [
    { id: "classes", num: 10, exam: "midterm", title: "Sınıflar", desc: "Üyeler, kurucular, private, const metotlar, static; değişmezi korumak.", title_en: "Classes", desc_en: "Members, constructors, private, const methods, static; keeping an invariant." },
    { id: "operators", num: 11, exam: "midterm", title: "İşleçleri tanımlamak", desc: "+, ==, <=>, [] ve << kendi türlerinizde; friend ve explicit.", title_en: "Defining operators", desc_en: "+, ==, <=>, [] and << for your own types; friend and explicit." },
    { id: "pointers", num: 12, exam: "midterm", title: "İşaretçiler", desc: "Adres, *, ->, nullptr, const'un yeri, diziler ve işaretçi aritmetiği.", title_en: "Pointers", desc_en: "Addresses, *, ->, nullptr, where const goes, arrays and pointer arithmetic." },
    { id: "lifetime", num: 13, exam: "midterm", title: "Nesnelerin ömrü", desc: "Kurucu ile yıkıcının sırası, yığın ile heap, geçici nesneler, RAII.", title_en: "The life of objects", desc_en: "The order of constructors and destructors, stack and heap, temporaries, RAII." },
    { id: "copying", num: 14, exam: "midterm", title: "Kopyalamak", desc: "Kopya kurucu ve atama, yüzeysel ile derin kopya, üç kuralı.", title_en: "Copying", desc_en: "Copy constructor and assignment, shallow and deep copies, the rule of three." },
    { id: "moving", num: 15, exam: "midterm", title: "Taşımak", desc: "Sağ değer, std::move, taşıma kurucusu, atlanan kopyalar, beş ve sıfır kuralı.", title_en: "Moving", desc_en: "Rvalues, std::move, move constructors, elided copies, the rules of five and zero." },
    { id: "smart-pointers", num: 16, exam: "midterm", title: "Akıllı işaretçiler", desc: "unique_ptr, shared_ptr, weak_ptr: kim siler, sahiplik nasıl devredilir.", title_en: "Smart pointers", desc_en: "unique_ptr, shared_ptr, weak_ptr: who deletes, and how ownership is handed over." },
    { id: "pitfalls", num: 17, exam: "midterm", title: "Tanımsız davranış", desc: "Sarkan başvuru, sınır aşımı, çift silme; denetleyicilerle yakalamak.", title_en: "Undefined behaviour", desc_en: "Dangling references, out of bounds, double delete; catching them with sanitizers." },
  ] },
  { part: "Kalıtım ve tasarım", part_en: "Inheritance and design", short: "18–21", items: [
    { id: "inheritance", num: 18, exam: "final", title: "Kalıtım", desc: "Taban ve türemiş sınıf, kurucu sırası, protected, dilimlenme.", title_en: "Inheritance", desc_en: "Base and derived classes, order of constructors, protected, slicing." },
    { id: "polymorphism", num: 19, exam: "final", title: "Çok biçimlilik", desc: "virtual, override, soyut sınıf, sanal tablo, sanal yıkıcı, dynamic_cast.", title_en: "Polymorphism", desc_en: "virtual, override, abstract classes, the virtual table, virtual destructors, dynamic_cast." },
    { id: "hierarchies", num: 20, exam: "final", title: "Çoklu kalıtım ve enum class", desc: "Arayüzler, elmas sorunu, private kalıtım, kapsamlı numaralandırma.", title_en: "Multiple inheritance and enum class", desc_en: "Interfaces, the diamond problem, private inheritance, scoped enumerations." },
    { id: "design", num: 21, exam: "final", title: "Tasarım ve test", desc: "SOLID ilkeleri, kalıtım yerine bileşim, birim testi, okunur kod.", title_en: "Design and testing", desc_en: "The SOLID principles, composition over inheritance, unit tests, readable code." },
  ] },
  { part: "Şablonlar", part_en: "Templates", short: "22–26", items: [
    { id: "function-templates", num: 22, exam: "final", title: "Fonksiyon şablonları", desc: "Tür çıkarımı, örnekleme, özelleştirme, auto parametre, değişken sayıda argüman.", title_en: "Function templates", desc_en: "Type deduction, instantiation, specialisation, auto parameters, variadic arguments." },
    { id: "class-templates", num: 23, exam: "final", title: "Sınıf şablonları", desc: "Kendi kabınız, tür olmayan parametre, varsayılanlar, kısmi özelleştirme.", title_en: "Class templates", desc_en: "A container of your own, non-type parameters, defaults, partial specialisation." },
    { id: "lambdas", num: 24, exam: "final", title: "Lambda ve fonksiyon nesneleri", desc: "Yakalama listesi, operator(), std::function, sarkan yakalama.", title_en: "Lambdas and function objects", desc_en: "Capture lists, operator(), std::function, dangling captures." },
    { id: "concepts", num: 25, exam: "final", title: "Kavramlar", desc: "requires ve concept ile şablonun beklentisini yazmak, okunur hatalar.", title_en: "Concepts", desc_en: "Stating what a template expects with requires and concept; readable errors." },
    { id: "compile-time", num: 26, exam: "final", title: "Derleme anında hesap", desc: "constexpr, consteval, static_assert, if constexpr ve önişlemci.", title_en: "Compile-time computation", desc_en: "constexpr, consteval, static_assert, if constexpr and the preprocessor." },
  ] },
  { part: "Standart kütüphane", part_en: "The standard library", short: "27–33", items: [
    { id: "containers", num: 27, exam: "final", title: "Kaplar", desc: "map, set, unordered_map, deque, list; hangisi ne zaman, maliyetleriyle.", title_en: "Containers", desc_en: "map, set, unordered_map, deque, list: which one when, and what they cost." },
    { id: "algorithms", num: 28, exam: "final", title: "Yineleyiciler ve algoritmalar", desc: "begin ile end, sort, find, accumulate, transform, erase; döngü yerine ad.", title_en: "Iterators and algorithms", desc_en: "begin and end, sort, find, accumulate, transform, erase; names instead of loops." },
    { id: "ranges", num: 29, exam: "final", title: "Aralıklar ve görünümler", desc: "std::ranges, | ile zincirleme, tembel hesap, izdüşüm.", title_en: "Ranges and views", desc_en: "std::ranges, chaining with |, lazy evaluation, projections." },
    { id: "values", num: 30, exam: "final", title: "optional, variant, tuple", desc: "Olmayabilen değer, birkaç türden biri, birden çok sonuç, expected.", title_en: "optional, variant, tuple", desc_en: "A value that may be missing, one of several types, several results, expected." },
    { id: "files", num: 31, exam: "final", title: "Dosya, zaman, rastgelelik", desc: "fstream ve akım durumu, filesystem, chrono, random, regex.", title_en: "Files, time, randomness", desc_en: "fstream and stream states, filesystem, chrono, random, regex." },
    { id: "threads", num: 32, exam: "final", title: "İş parçacıkları", desc: "jthread, veri yarışı, mutex, kilitlenme, koşul değişkeni.", title_en: "Threads", desc_en: "jthread, data races, mutex, deadlock, condition variables." },
    { id: "tasks", num: 33, exam: "final", title: "async, atomic, eş yordam", desc: "future ve promise, atomik işlemler, co_yield ile üreteç.", title_en: "async, atomic, coroutines", desc_en: "future and promise, atomic operations, generators with co_yield." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "exercises", title: "Kod alıştırmaları", desc: "Fonksiyondan sınıfa, şablondan kaba; gerçek g++ ile testlenen sorular.", title_en: "Coding exercises", desc_en: "From functions to classes, templates and containers, tested with the real g++." },
    { id: "drill", title: "Soru üreteci", desc: "Otuz üç konunun her birinden sınırsız soru.", title_en: "Practice generator", desc_en: "Unlimited questions on each of the thirty-three topics." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli bir ara sınav ve bir final; test ve yazılı sorular, çözümleriyle.", title_en: "Mock exams", desc_en: "A timed midterm and final with choice and written questions and their solutions." },
    { id: "cheatsheet", title: "Özet kâğıdı", desc: "Söz dizimi, kurallar, kaplar ve algoritmalar tek sayfada.", title_en: "Cheat sheet", desc_en: "Syntax, rules, containers and algorithms on one page." },
    { id: "glossary", title: "Sözlük", desc: "Derste geçen terimler, kısa tanımları ve Türkçe–İngilizce karşılıkları.", title_en: "Glossary", desc_en: "The terms of the course, short definitions, and the Turkish for each." },
  ] },
];
