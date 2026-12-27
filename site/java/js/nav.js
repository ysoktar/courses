// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve ihtiyaca göre konular.", title_en: "Overview", desc_en: "A map of the course, how to study it, and which topic answers which question." },
    { id: "lab", title: "Kod atölyesi", desc: "Kendi Java programınızı sayfada derleyin, çalıştırın ve satır satır izleyin.", title_en: "Code lab", desc_en: "Compile, run and step through your own Java program right in the page." },
  ] },
  { part: "Nesneler ve kalıtım", part_en: "Objects and inheritance", short: "1–8", items: [
    { id: "recursion", num: 1, exam: "midterm", title: "Özyineleme", desc: "Taban durumu, çağrı yığını, kuyruk özyinelemesi, ikili arama ve parantez denetimi.", title_en: "Recursion", desc_en: "Base case, call stack, tail recursion, binary search and checking brackets." },
    { id: "classes", num: 2, exam: "midterm", title: "Sınıflar ve nesneler", desc: "Alan, yapıcı, this, static, başvuru ve kapsülleme; bir nesne hangi sırayla kurulur.", title_en: "Classes and objects", desc_en: "Fields, constructors, this, static, references and encapsulation; the order in which an object is built." },
    { id: "inheritance", num: 3, exam: "midterm", title: "Kalıtım", desc: "extends, super, ezme, erişim düzeyleri ve yapıcı zinciri.", title_en: "Inheritance", desc_en: "extends, super, overriding, access levels and the chain of constructors." },
    { id: "object", num: 4, exam: "midterm", title: "Object, equals ve final", desc: "Her sınıfın atası, doğru bir equals ve hashCode, toString, final ve değişmezlik.", title_en: "Object, equals and final", desc_en: "The ancestor of every class, a correct equals and hashCode, toString, final and immutability." },
    { id: "polymorphism", num: 5, exam: "midterm", title: "Çok biçimlilik", desc: "Bildirilen tür ve gerçek tür, geç bağlama, aşırı yükleme, dönüşüm, instanceof ve clone.", title_en: "Polymorphism", desc_en: "Declared type and actual type, late binding, overloading, casts, instanceof and clone." },
    { id: "abstract", num: 6, exam: "midterm", title: "Soyut sınıflar", desc: "Yarım bırakılmış sınıflar, soyut metotlar ve şablon metot kalıbı.", title_en: "Abstract classes", desc_en: "Classes left half open, abstract methods and the template-method pattern." },
    { id: "interfaces", num: 7, exam: "midterm", title: "Arayüzler", desc: "Sözleşme olarak arayüz, default metotlar, Comparable ve Comparator, strateji kalıbı.", title_en: "Interfaces", desc_en: "The interface as a contract, default methods, Comparable and Comparator, the strategy pattern." },
    { id: "inner-classes", num: 8, exam: "midterm", title: "İç sınıflar", desc: "Üye, static, yerel ve adsız sınıflar; dıştaki nesneye bağ; builder kalıbı.", title_en: "Inner classes", desc_en: "Member, static, local and anonymous classes; the link to the outer object; the builder pattern." },
  ] },
  { part: "Hatalar ve dosyalar", part_en: "Errors and files", short: "9–11", items: [
    { id: "exceptions", num: 9, exam: "midterm", title: "Özel durumlar", desc: "try, catch, finally; denetlenen ve denetlenmeyen; kendi özel durumunuz; kaynakları kapatmak.", title_en: "Exceptions", desc_en: "try, catch, finally; checked and unchecked; your own exceptions; closing resources." },
    { id: "text-files", num: 10, exam: "midterm", title: "Metin dosyaları", desc: "PrintWriter, Scanner ve BufferedReader; ekleme, File sınıfı, satırdan nesneye.", title_en: "Text files", desc_en: "PrintWriter, Scanner and BufferedReader; appending, the File class, from a line to an object." },
    { id: "binary-files", num: 11, exam: "midterm", title: "İkili dosyalar", desc: "Baytlar, DataOutputStream, nesne serileştirme ve RandomAccessFile ile kayıt erişimi.", title_en: "Binary files", desc_en: "Bytes, DataOutputStream, object serialization and record access with RandomAccessFile." },
  ] },
  { part: "Üreysel türler ve koleksiyonlar", part_en: "Generics and collections", short: "12–17", items: [
    { id: "generics", num: 12, exam: "final", title: "Üreysel türler", desc: "Tür parametresi, üreysel sınıf ve metot, tür silinmesi ve getirdiği yasaklar.", title_en: "Generics", desc_en: "Type parameters, generic classes and methods, erasure and what it forbids." },
    { id: "wildcards", num: 13, exam: "final", title: "Sınırlar ve jokerler", desc: "extends ile sınırlamak, List<Integer> neden List<Number> değildir, ? extends ve ? super.", title_en: "Bounds and wildcards", desc_en: "Bounding with extends, why List<Integer> is no List<Number>, ? extends and ? super." },
    { id: "linked-structures", num: 14, exam: "final", title: "Bağlı yapılar", desc: "Bağlı liste, düğüm ekleme ve silme, yığın, kuyruk ve ikili arama ağacı.", title_en: "Linked structures", desc_en: "Linked lists, inserting and removing nodes, stacks, queues and binary search trees." },
    { id: "hashing", num: 15, exam: "final", title: "Hash tabloları", desc: "hashCode, kova, çakışma, zincirleme, doluluk oranı ve büyüme.", title_en: "Hash tables", desc_en: "hashCode, buckets, collisions, chaining, load factor and growth." },
    { id: "collections", num: 16, exam: "final", title: "Koleksiyonlar", desc: "List, Set, Map ve Queue; yineleyiciler; doğru yapıyı seçmek ve maliyetler.", title_en: "Collections", desc_en: "List, Set, Map and Queue; iterators; choosing the right structure and what it costs." },
    { id: "streams", num: 17, exam: "final", title: "Lambda ve akışlar", desc: "Fonksiyonel arayüzler, lambda, metot başvurusu; filter, map, reduce ve collect.", title_en: "Lambdas and streams", desc_en: "Functional interfaces, lambdas, method references; filter, map, reduce and collect." },
  ] },
  { part: "Pencereler ve iş parçacıkları", part_en: "Windows and threads", short: "18–21", items: [
    { id: "gui", num: 18, exam: "final", title: "Pencereler ve olaylar", desc: "JFrame, bileşenler, dinleyiciler ve yerleşim yöneticileri.", title_en: "Windows and events", desc_en: "JFrame, components, listeners and layout managers." },
    { id: "drawing", num: 19, exam: "final", title: "Çizim ve etkileşim", desc: "paintComponent, koordinatlar, fare ve klavye, Timer ile hareket, menüler.", title_en: "Drawing and interaction", desc_en: "paintComponent, coordinates, mouse and keyboard, motion with a Timer, menus." },
    { id: "threads", num: 20, exam: "final", title: "İş parçacıkları", desc: "Thread ve Runnable, join, sleep, yarış durumu ve araya girmeler.", title_en: "Threads", desc_en: "Thread and Runnable, join, sleep, race conditions and interleavings." },
    { id: "synchronization", num: 21, exam: "final", title: "Eşzamanlama", desc: "synchronized, kilitler, wait ve notifyAll, üretici–tüketici ve kilitlenme.", title_en: "Synchronization", desc_en: "synchronized, locks, wait and notifyAll, producer–consumer and deadlock." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "drill", title: "Çıktı tahmini", desc: "Her seferinde yeni bir program: ne yazdırır, derlenir mi?", title_en: "Predict the output", desc_en: "A new program every time: what does it print, does it compile?" },
    { id: "projects", title: "Programlama ödevleri", desc: "Sayfada yazılan ve testlerle denetlenen programlar; çözümleriyle.", title_en: "Programming exercises", desc_en: "Programs you write in the page and check with tests; with solutions." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli ara sınav ve final denemesi; konu konu sonuç.", title_en: "Mock exams", desc_en: "A timed midterm and a timed final, with results by topic." },
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    { id: "cheatsheet", title: "Java kâğıdı", desc: "Bütün konuların söz dizimi ve kuralları tek sayfada; yazdırılabilir.", title_en: "Java sheet", desc_en: "The syntax and rules of every topic on one page; printable." },
    { id: "glossary", title: "Sözlük", desc: "Dersin terimleri, Türkçe ve İngilizce.", title_en: "Glossary", desc_en: "The terms of the course in English and Turkish." },
  ] },
];
