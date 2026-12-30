// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// lec, num: the lecture slide deck and the page's place in it.
export const NAV = [
  { part: "Başlangıç", part_en: "Start", items: [
    { id: "index", title: "Genel bakış", title_en: "Overview", desc: "Dersin konuları ve sitenin kullanımı.", desc_en: "The course topics and how to use the site." },
    { id: "glossary", title: "Sözlük", title_en: "Glossary", desc: "Dersin bütün terimleri, kısa tanımlarla; sayfalarda altı kesikli çizili terimler buraya bağlanır.", desc_en: "Every term of the course with short definitions; the dashed-underlined terms on the pages link here." },
  ] },
  { part: "Lecture 1 · Giriş", part_en: "Lecture 1 · Introduction", lecture: true, items: [
    { id: "l1-intro", title: "Neden paralel? Paralel makine türleri", title_en: "Why parallel? Kinds of parallel machines", lec: "L1", num: "1.1" },
    { id: "l1-performance", title: "Performans ölçümü ve hızlanma yasaları", title_en: "Measuring performance and speedup laws", lec: "L1", num: "1.2" },
    { id: "l1-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L1", num: "1.3" },
  ] },
  { part: "Lecture 2 · Tasarım", part_en: "Lecture 2 · Design", lecture: true, items: [
    { id: "l2-design", title: "PCAM: tasarımın dört adımı", title_en: "PCAM: the four design steps", lec: "L2", num: "2.1" },
    { id: "l2-patterns", title: "Ayrıştırma ve program desenleri", title_en: "Decomposition and program patterns", lec: "L2", num: "2.2" },
    { id: "l2-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L2", num: "2.3" },
  ] },
  { part: "Lecture 3 · Thread'ler", part_en: "Lecture 3 · Threads", lecture: true, items: [
    { id: "l3-threads", title: "Thread'ler, veri yarışları, kilitler", title_en: "Threads, data races, locks", lec: "L3", num: "3.1" },
    { id: "l3-coordination", title: "Deadlock, atomikler, monitörler", title_en: "Deadlock, atomics, monitors", lec: "L3", num: "3.2" },
    { id: "l3-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L3", num: "3.3" },
  ] },
  { part: "Lecture 4 · CUDA'ya giriş", part_en: "Lecture 4 · Introduction to CUDA", lecture: true, items: [
    { id: "l4-cuda-intro", title: "GPU, SIMT ve CUDA yaklaşımı", title_en: "GPUs, SIMT and the CUDA approach", lec: "L4", num: "4.1" },
    { id: "l4-hierarchy", title: "Thread ve bellek hiyerarşisi", title_en: "Thread and memory hierarchy", lec: "L4", num: "4.2" },
    { id: "l4-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L4", num: "4.3" },
  ] },
  { part: "Lecture 5 · CUDA programlama", part_en: "Lecture 5 · CUDA programming", lecture: true, items: [
    { id: "l5-cuda-kernels", title: "Döngüden kernel'e: veri paralelliği ve host kodu", title_en: "From loop to kernel: data parallelism and host code", lec: "L5", num: "5.1" },
    { id: "l5-indexing", title: "Thread indeksleme, senkronizasyon, warp'lar", title_en: "Thread indexing, synchronisation, warps", lec: "L5", num: "5.2" },
    { id: "l5-tiling", title: "CGMA, bellek türleri, shared memory ile tiling", title_en: "CGMA, memory types, tiling with shared memory", lec: "L5", num: "5.3" },
    { id: "l5-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L5", num: "5.4" },
  ] },
  { part: "Lecture 6 · Derleme ve bellek", part_en: "Lecture 6 · Compilation and memory", lecture: true, items: [
    { id: "l6-cuda-memory", title: "nvcc ile derleme ve CUDA başlatma", title_en: "Compiling with nvcc and CUDA initialisation", lec: "L6", num: "6.1" },
    { id: "l6-memory-map", title: "GPU belleği: tek resim ve sınırlar", title_en: "GPU memory: one picture and its limits", lec: "L6", num: "6.2" },
    { id: "l6-memory-types", title: "Global, local, shared, constant bellek", title_en: "Global, local, shared, constant memory", lec: "L6", num: "6.3" },
    { id: "l6-texture", title: "Texture bellek ve bellek türleri özeti", title_en: "Texture memory and a summary of memory types", lec: "L6", num: "6.4" },
    { id: "l6-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L6", num: "6.5" },
    { id: "coalescing", title: "Coalescing: global bellek transaction'ları", title_en: "Coalescing: global memory transactions", lec: "L6", num: "6.6" },
    { id: "coalescing-transpose", title: "Matris transpose: naive ve shared memory", title_en: "Matrix transpose: naive vs shared memory", lec: "L6", num: "6.7" },
    { id: "coalescing-review", title: "Loop unrolling; coalescing özeti ve sınama", title_en: "Loop unrolling; coalescing summary and quiz", lec: "L6", num: "6.8" },
  ] },
  { part: "Lecture 7 · Hata ve dallanma", part_en: "Lecture 7 · Errors and branching", lecture: true, items: [
    { id: "l7-cuda-control", title: "CUDA'da hata kontrolü", title_en: "Error checking in CUDA", lec: "L7", num: "7.1" },
    { id: "l7-branching", title: "Dallanma, predication ve döngüler", title_en: "Branching, predication and loops", lec: "L7", num: "7.2" },
    { id: "l7-review", title: "Özet ve sınama", title_en: "Summary and quiz", lec: "L7", num: "7.3" },
  ] },
  { part: "Lecture 8 · İndirgeme ve stream", part_en: "Lecture 8 · Reduction and streams", lecture: true, items: [
    { id: "l8-reduction", title: "Parallel reduction", title_en: "Parallel reduction", lec: "L8", num: "8.1" },
    { id: "l8-shuffle", title: "Warp shuffle ve warp düzeyi işlemler", title_en: "Warp shuffle and warp-level primitives", lec: "L8", num: "8.2" },
    { id: "l8-streams", title: "CUDA stream'leri ve kopya–hesap örtüşmesi", title_en: "CUDA streams and copy–compute overlap", lec: "L8", num: "8.3" },
  ] },
  { part: "Ek A · GPU algoritmaları", part_en: "Extra A · GPU algorithms", lecture: true, items: [
    { id: "scan", title: "Prefix sum (scan)", title_en: "Prefix sum (scan)", num: "A.1" },
    { id: "compaction", title: "Compaction, histogram ve atomikler", title_en: "Compaction, histograms and atomics", num: "A.2" },
    { id: "sorting", title: "GPU'da sıralama", title_en: "Sorting on a GPU", num: "A.3" },
    { id: "stencil", title: "Stencil ve Laplace denklemi", title_en: "Stencils and the Laplace equation", num: "A.4" },
    { id: "sparse", title: "Seyrek matris–vektör çarpımı", title_en: "Sparse matrix–vector products", num: "A.5" },
    { id: "monte-carlo", title: "Monte Carlo ve kayan nokta hatası", title_en: "Monte Carlo and floating-point error", num: "A.6" },
  ] },
  { part: "Ek B · Gerçek bir uygulama", part_en: "Extra B · A real application", lecture: true, items: [
    { id: "cost-model", title: "GPU'ya değer mi? Maliyet modeli", title_en: "Is the GPU worth it? A cost model", num: "B.1" },
    { id: "debugging", title: "Hata ayıklama ve profil çıkarma", title_en: "Debugging and profiling", num: "B.2" },
    { id: "libraries", title: "Hazır kütüphaneler ve Thrust", title_en: "Libraries and Thrust", num: "B.3" },
    { id: "multi-gpu", title: "Birden fazla GPU, yeni bir uygulama", title_en: "Several GPUs, a new application", num: "B.4" },
  ] },
  { part: "Pratik ve sınav hazırlığı", part_en: "Practice and exam prep", items: [
    { id: "lab", title: "İndeks ve coalescing lab", title_en: "Index & coalescing lab", desc: "Hangi thread hangi elemana dokunur? Kaç transaction?", desc_en: "Which thread touches which element? How many transactions?" },
    { id: "calculations", title: "Hesap soruları ve formüller", title_en: "Calculation questions and formulas", desc: "İndeks, grid, occupancy, coalescing, pitch, bank, CGMA, divergence, reduction, shuffle, stream: formül, çözümlü örnek, alıştırma.", desc_en: "Indexing, grid, occupancy, coalescing, pitch, banks, CGMA, divergence, reduction, shuffle, streams: formula, worked example, exercise." },
    { id: "cuda-review", title: "CUDA tekrarı ve zor sorular", title_en: "CUDA review and hard questions", desc: "Lecture 4–8'i sıfırdan, sırayla anlatan tek sayfa ve konuları birleştiren zor sorular; çözümleri gizli.", desc_en: "Lectures 4–8 taught from zero, in order, on one page, plus hard questions that combine topics; hidden solutions." },
    { id: "mock-exam", title: "Kod yazmalı deneme sınavı", title_en: "Coding mock exam", desc: "120 dakikalık deneme: CUDA kod boşlukları, for döngüsü ve matris çizimi, mutex/semaphore soruları.", desc_en: "A 120-minute mock: CUDA code blanks, for-loop matrix traces, mutex/semaphore questions." },
    { id: "cheatsheet", title: "A4 kopya kâğıdı (CUDA)", title_en: "A4 cheat sheet (CUDA)", desc: "Elle geçirilecek, iki yüzü doldurulmuş A4: indeksten stream'lere bütün CUDA formülleri.", desc_en: "A filled two-sided A4 to copy by hand: every CUDA formula from indexing to streams." },
    { id: "past-exams", title: "Geçmiş sınavlar", title_en: "Past exams", desc: "Dersin geçmiş sınav soruları, çözümleriyle. 2026 finali: RTX 3060 ile SM kaynakları, pinned bellek, 2/3 aşamalı pipeline, shuffle'sız max reduction ve atomic, divergence yüzdesi.", desc_en: "Past exam questions of the course, with solutions. The 2026 final: SM resources with the RTX 3060, pinned memory, 2/3-stage pipeline, max reduction without shuffle and atomics, divergence percentage." },
  ] },
];
