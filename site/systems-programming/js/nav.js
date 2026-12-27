// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin haritası, nasıl çalışılacağı ve takıldığınızda bakılacak yer.", title_en: "Overview", desc_en: "A map of the course, how to study it, and where to look when you are stuck." },
    { id: "terminal", title: "Uçbirim", desc: "Sayfada çalışan bir Linux: komutlar, dosyalar, betikler ve gcc.", title_en: "Terminal", desc_en: "A Linux that runs in the page: commands, files, scripts and gcc." },
    { id: "lab", title: "C atölyesi", desc: "Kendi programınızı yazın; derleyin, belleğini adım adım izleyin.", title_en: "C lab", desc_en: "Write a program of your own, compile it and watch its memory step by step." },
  ] },
  { part: "Linux ve kabuk", part_en: "Linux and the shell", short: "1–6", items: [
    { id: "linux", num: 1, exam: "midterm", title: "Linux'a giriş", desc: "Sistem programlama nedir, çekirdek ve kabuk ne yapar, komut nasıl okunur, yollar.", title_en: "Introduction to Linux", desc_en: "What systems programming is, what the kernel and the shell do, how to read a command, paths." },
    { id: "files", num: 2, exam: "midterm", title: "Dosyalar ve yönlendirme", desc: "Kopyala, taşı, bul; >, <, | ve xargs; inode, bağlar ve izinler.", title_en: "Files and redirection", desc_en: "Copy, move, find; >, <, | and xargs; inodes, links and permissions." },
    { id: "patterns", num: 3, exam: "midterm", title: "Joker karakterler ve düzenli ifadeler", desc: "Kabuğun desenleri, tırnaklar, egrep ile arama, tr ile dönüştürme.", title_en: "Wildcards and regular expressions", desc_en: "The patterns of the shell, quoting, searching with egrep, translating with tr." },
    { id: "scripts", num: 4, exam: "midterm", title: "Kabuk betikleri", desc: "PATH ve export, değişkenler, expr, printf ve read; betik neden dizini değiştirmez.", title_en: "Shell scripts", desc_en: "PATH and export, variables, expr, printf and read; why a script does not change your directory." },
    { id: "control", num: 5, exam: "midterm", title: "Kabukta koşul, döngü ve dizi", desc: "Çıkış kodu, test, case, for ve while, argümanlar, (( )), diziler.", title_en: "Conditions, loops and arrays in the shell", desc_en: "Exit status, test, case, for and while, arguments, (( )), arrays." },
    { id: "jobs", num: 6, exam: "midterm", title: "Fonksiyonlar ve arka plan işleri", desc: "return ile exit, yerel değişken, &, jobs, wait ve kill.", title_en: "Functions and background jobs", desc_en: "return and exit, local variables, &, jobs, wait and kill." },
  ] },
  { part: "C dili", part_en: "The C language", short: "7–14", items: [
    { id: "c-basics", num: 7, exam: "midterm", title: "C'ye giriş", desc: "Derlemenin dört adımı, türler ve boyutları, char, printf ve scanf, dönüşümler.", title_en: "Introduction to C", desc_en: "The four steps of compiling, types and their sizes, char, printf and scanf, conversions." },
    { id: "c-control", num: 8, exam: "midterm", title: "Karar ve döngü", desc: "Doğruluk değeri, kısa devre, = ile ==, switch, getchar döngüsü, break ve continue.", title_en: "Decisions and loops", desc_en: "Truth values, short circuit, = and ==, switch, the getchar loop, break and continue." },
    { id: "c-functions", num: 9, exam: "midterm", title: "Fonksiyonlar ve saklama sınıfları", desc: "Prototip, çağrı yığını, kapsam ile ömür, static ve extern, rasgele sayı.", title_en: "Functions and storage classes", desc_en: "Prototypes, the call stack, scope and lifetime, static and extern, random numbers." },
    { id: "arrays", num: 10, exam: "midterm", title: "Diziler", desc: "Başlatma, sınır aşımı, fonksiyona dizi vermek, iki boyut.", title_en: "Arrays", desc_en: "Initialising, going out of bounds, passing arrays to functions, two dimensions." },
    { id: "pointers", num: 11, exam: "midterm", title: "İşaretçiler", desc: "& ve *, adresle çağrı, işaretçi aritmetiği, const, argv, fonksiyon işaretçileri.", title_en: "Pointers", desc_en: "& and *, passing addresses, pointer arithmetic, const, argv, function pointers." },
    { id: "strings", num: 12, exam: "final", title: "Karakter dizileri", desc: "'\\0' ile biten metin; kopyalama, karşılaştırma, arama, strtok, sprintf.", title_en: "Strings", desc_en: "Text that ends with '\\0'; copying, comparing, searching, strtok, sprintf." },
    { id: "structures", num: 13, exam: "final", title: "Yapılar", desc: "struct, hizalama ve dolgu, -> işleci, typedef, enum ve union.", title_en: "Structures", desc_en: "struct, alignment and padding, the -> operator, typedef, enum and union." },
    { id: "c-files", num: 14, exam: "final", title: "C'de dosyalar", desc: "Akımlar ve kipler, satır satır okuma, ikili kayıtlar, fseek ile doğrudan erişim.", title_en: "Files in C", desc_en: "Streams and modes, reading line by line, binary records, direct access with fseek." },
  ] },
  { part: "Bellek", part_en: "Memory", short: "15–16", items: [
    { id: "memory", num: 15, exam: "final", title: "Dinamik bellek", desc: "Yığın ile heap, malloc ve free, realloc, 2B diziler, dört klasik hata.", title_en: "Dynamic memory", desc_en: "Stack and heap, malloc and free, realloc, 2D arrays, the four classic mistakes." },
    { id: "linked", num: 16, exam: "final", title: "Bağlı yapılar", desc: "Bağlı liste, Node ** ile ekleme ve silme, yığıt, kuyruk, ikili arama ağacı.", title_en: "Linked structures", desc_en: "Linked lists, inserting and deleting with Node **, stacks, queues, binary search trees." },
  ] },
  { part: "Süreçler", part_en: "Processes", short: "17–20", items: [
    { id: "processes", num: 17, exam: "final", title: "Süreçler", desc: "Sistem çağrısı, fork, exec ve wait; zombi ile yetim; bir kabuk nasıl komut çalıştırır.", title_en: "Processes", desc_en: "System calls, fork, exec and wait; zombies and orphans; how a shell runs a command." },
    { id: "signals", num: 18, exam: "final", title: "Sinyaller", desc: "kill, alarm, işleyici yazmak, bekleyen ve engellenen sinyaller.", title_en: "Signals", desc_en: "kill, alarm, writing a handler, pending and blocked signals." },
    { id: "pipes", num: 19, exam: "final", title: "Borular", desc: "pipe ve fork, hangi uç neden kapatılır, dup2 ile yönlendirme, adlı boru.", title_en: "Pipes", desc_en: "pipe and fork, which end to close and why, redirection with dup2, named pipes." },
    { id: "threads", num: 20, exam: "final", title: "İş parçacıkları", desc: "Süreçten farkı, pthread_create ve join, yarış ve kilit.", title_en: "Threads", desc_en: "How they differ from processes, pthread_create and join, races and locks." },
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    { id: "shell-exercises", title: "Kabuk alıştırmaları", desc: "Tek satırlık komutlar, egrep desenleri ve betikler; her biri çalıştırılarak denetlenir.", title_en: "Shell exercises", desc_en: "One-line commands, egrep patterns and scripts, each checked by running it." },
    { id: "c-exercises", title: "C alıştırmaları", desc: "İşaretçiler, dosyalar, bellek, listeler ve süreçler; testli ve kısıtlı sorular.", title_en: "C exercises", desc_en: "Pointers, files, memory, lists and processes: tasks with tests and restrictions." },
    { id: "drill", title: "Soru üreteci", desc: "Yirmi konunun her birinden sınırsız soru.", title_en: "Practice generator", desc_en: "Unlimited questions on each of the twenty topics." },
    { id: "mock-exams", title: "Deneme sınavları", desc: "Süreli bir ara sınav ve bir final; her sorunun açıklamasıyla.", title_en: "Mock exams", desc_en: "A timed midterm and final, with an explanation for every question." },
    { id: "cheatsheet", title: "Özet kâğıdı", desc: "Komutlar, desenler, C fonksiyonları ve sistem çağrıları tek sayfada.", title_en: "Cheat sheet", desc_en: "Commands, patterns, C functions and system calls on one page." },
    { id: "glossary", title: "Sözlük", desc: "Derste geçen terimler, kısa tanımları ve Türkçe–İngilizce karşılıkları.", title_en: "Glossary", desc_en: "The terms of the course, short definitions, and the Turkish for each." },
  ] },
];
