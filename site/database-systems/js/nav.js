// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// ch: the chapter of Elmasri & Navathe; slides: the range of the course slides.
export const NAV = [
  { part: "Başlangıç", part_en: "Start", items: [
    { id: "index", title: "Genel bakış", title_en: "Overview", desc_en: "The topics, how they connect and how to use the site.", desc: "Konular, aralarındaki bağ ve sitenin kullanımı." },
    { id: "zero-to-final", title: "Baştan sona ders", title_en: "The course from zero", desc: "Hiç bilmeyen biri için dersin ana konuları sırayla: sade anlatım, adım adım çözümlü sorular ve kısa kontrol soruları.", desc_en: "The main topics of the course in order for someone starting from nothing: plain explanations, step-by-step solved questions and short checks." },
  ] },
  { part: "Bölüm I · Kavramlar", part_en: "Part I · Concepts", short: "Ch 1–2", items: [
    { id: "ch1-intro", title: "Veritabanı ve DBMS", title_en: "Databases and DBMS", desc_en: "Characteristics of the database approach, actors, advantages.", ch: "Ch 1", desc: "Veritabanı yaklaşımının özellikleri, aktörler, avantajlar." },
    { id: "ch2-architecture", title: "Mimari ve veri modelleri", title_en: "Architecture and data models", desc_en: "Schema/state, three-schema architecture, data independence, languages.", ch: "Ch 2", desc: "Şema/durum, üç-şema mimarisi, veri bağımsızlığı, diller." },
  ] },
  { part: "Bölüm II · Kavramsal modelleme", part_en: "Part II · Conceptual modelling", short: "Ch 3–4", items: [
    { id: "ch3-er", title: "ER modeli", title_en: "The ER model", desc_en: "Entity, attribute, key, relationship, cardinality, participation, weak entity.", ch: "Ch 3", desc: "Varlık, öznitelik, anahtar, ilişki, kardinalite, katılım, zayıf varlık." },
    { id: "ch4-eer", title: "EER modeli", title_en: "The EER model", desc_en: "Subclass/superclass, specialization, disjoint/overlap, total/partial, category.", ch: "Ch 4", desc: "Alt/üst sınıf, özelleştirme, disjoint/overlap, total/partial, kategori." },
  ] },
  { part: "Bölüm III · İlişkisel model", part_en: "Part III · Relational model", short: "Ch 5", items: [
    { id: "ch5-relational", title: "İlişkisel model ve kısıtlar", title_en: "Relational model and constraints", desc_en: "Keys, integrity constraints, update operations and violations.", ch: "Ch 5", desc: "Anahtarlar, bütünlük kısıtları, güncelleme işlemleri ve ihlaller." },
  ] },
  { part: "Bölüm IV · SQL", part_en: "Part IV · SQL", short: "Ch 6–7", items: [
    { id: "ch6-sql", title: "Temel SQL", title_en: "Basic SQL", desc_en: "CREATE TABLE, SELECT-FROM-WHERE, LIKE, ORDER BY, INSERT/UPDATE/DELETE.", ch: "Ch 6", desc: "CREATE TABLE, SELECT-FROM-WHERE, LIKE, ORDER BY, INSERT/UPDATE/DELETE." },
    { id: "ch7-nested", title: "NULL ve iç içe sorgular", title_en: "NULL and nested queries", desc_en: "Three-valued logic, IN/ANY/ALL, correlated queries, EXISTS, division.", ch: "Ch 7.1", desc: "Üç değerli mantık, IN/ANY/ALL, correlated sorgu, EXISTS, bölme." },
    { id: "ch7-joins", title: "Join, gruplama, WITH", title_en: "Joins, grouping, WITH", desc_en: "Outer joins, aggregates, GROUP BY/HAVING, CASE, WITH RECURSIVE.", ch: "Ch 7.1", desc: "Outer join, aggregate, GROUP BY/HAVING, CASE, WITH RECURSIVE." },
    { id: "ch7-views", title: "Kısıtlar, trigger, view, ALTER", title_en: "Constraints, triggers, views, ALTER", desc_en: "ASSERTION, triggers, views and updatability, schema change.", ch: "Ch 7.2–7.4", desc: "ASSERTION, trigger, view ve güncellenebilirlik, şema değişikliği." },
  ] },
  { part: "Bölüm V · İlişkisel cebir", part_en: "Part V · Relational algebra", short: "Ch 8", items: [
    { id: "ch8-algebra", title: "İlişkisel cebir", title_en: "Relational algebra", desc_en: "σ, π, ρ, set operations, joins, division, query trees, aggregates, outer joins.", ch: "Ch 8", slides: "1–67", desc: "σ, π, ρ, küme işlemleri, join'ler, bölme, sorgu ağaçları, aggregate, outer join." },
  ] },
  { part: "Bölüm VI · Veritabanı tasarımı", part_en: "Part VI · Database design", short: "Ch 9, 14", items: [
    { id: "ch9-mapping", title: "ER'den tablolara eşleme", title_en: "ER-to-relational mapping", desc_en: "The mapping algorithm: Steps 1–7 for ER, 8A–8D for specializations, 9 for categories.", ch: "Ch 9", slides: "1–38", desc: "Eşleme algoritması: ER için Adım 1–7, özelleştirme için 8A–8D, kategoriler için Adım 9." },
    { id: "ch14-normalization", title: "Fonksiyonel bağımlılık ve normalizasyon", title_en: "Functional dependencies and normalization", desc_en: "Design guidelines and anomalies, FDs, keys, 1NF, 2NF, 3NF, BCNF, lossless decomposition.", ch: "Ch 14", slides: "1–55", desc: "Tasarım kuralları ve anomaliler, FD'ler, anahtarlar, 1NF, 2NF, 3NF, BCNF, kayıpsız ayrıştırma." },
  ] },
  { part: "Bölüm VII · Depolama ve indeksleme", part_en: "Part VII · Storage and indexing", short: "Ch 16, 17", items: [
    { id: "ch16-files", title: "Disk depolama, dosyalar ve hashing", title_en: "Disk storage, files and hashing", desc_en: "Storage hierarchy, disks, buffer management, blocking, heap and sorted files, hashing, RAID.", ch: "Ch 16", slides: "1–41", desc: "Depolama hiyerarşisi, diskler, tampon yönetimi, bloklama, heap ve sıralı dosyalar, hashing, RAID." },
    { id: "ch17-indexing", title: "İndeks yapıları", title_en: "Indexing structures", desc_en: "Primary, clustering and secondary indexes, multilevel indexes, B-trees and B+-trees.", ch: "Ch 17", slides: "1–41", desc: "Birincil, kümeleme ve ikincil indeksler, çok seviyeli indeksler, B-ağaçları ve B+-ağaçları." },
  ] },
  { part: "Bölüm VIII · Transaction'lar ve programlama", part_en: "Part VIII · Transactions and programming", short: "Ch 11, 20", items: [
    { id: "ch11-php", title: "PHP ile web veritabanı programlama", title_en: "Web database programming with PHP", desc_en: "Three-tier web architecture, PHP basics, arrays, forms, PEAR DB, placeholders, fetchRow and getAll.", ch: "Ch 11", slides: "1–35", desc: "Üç katmanlı web mimarisi, PHP temelleri, diziler, formlar, PEAR DB, placeholder'lar, fetchRow ve getAll." },
    { id: "ch20-transactions", title: "Transaction işleme", title_en: "Transaction processing", desc_en: "Concurrency problems, transaction states and the log, ACID, recoverable and serializable schedules, isolation levels.", ch: "Ch 20", slides: "1–44", desc: "Eşzamanlılık sorunları, transaction durumları ve log, ACID, kurtarılabilir ve serileştirilebilir çizelgeler, izolasyon seviyeleri." },
  ] },
  { part: "Uygulama ve başvuru", part_en: "Practice and reference", items: [
    { id: "er-studio", title: "ER stüdyosu", title_en: "ER studio", desc_en: "Draw ER/EER, map to tables, turn tables back into ER; design exercises.", desc: "ER/EER çiz, tablolara dönüştür, tablolardan ER'e geri dön; tasarım alıştırmaları." },
    { id: "notebook", title: "Notebook alıştırmaları", title_en: "Notebook exercises", desc_en: "The 10 SQL exercises of the Colab notebook, with the same checker.", desc: "Colab notebook'undaki 10 SQL alıştırması, aynı kontrolcüyle." },
    { id: "lab", title: "SQL laboratuvarı", title_en: "SQL lab", desc_en: "A free query console on COMPANY and a schema browser.", desc: "COMPANY üzerinde serbest sorgu konsolu ve şema tarayıcı." },
    { id: "cheatsheet", title: "Özet kâğıdı ve sözlük", title_en: "Cheat sheet and glossary", desc_en: "SQL syntax, ER notation, algebra, normal forms, file and index formulas, transactions, Turkish–English terms.", desc: "SQL sözdizimi, ER gösterimi, cebir, normal formlar, dosya ve indeks formülleri, transaction'lar, Türkçe–İngilizce terimler." },
  ] },
  { part: "Sınava hazırlık", part_en: "Exam preparation", items: [
    { id: "exam-midterm", title: "Arasınav çalışma rehberi", title_en: "Midterm study guide", desc_en: "What to know chapter by chapter, worked problems, a practice set.", desc: "Bölüm bölüm bilinmesi gerekenler, çözümlü sorular, deneme seti." },
    { id: "exam-final", title: "Final çalışma rehberi", title_en: "Final exam study guide", desc_en: "All topics: a scope map, a study plan, an end-to-end worked problem from requirements to transactions, a mixed practice set.", desc: "Bütün konular: kapsam haritası, çalışma planı, gereksinimden transaction'a uçtan uca çözümlü problem, karışık deneme seti." },
  ] },
];
