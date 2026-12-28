// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Tarih masası", "Zaman çizelgesi, sıralama, eşleştirme, kartlar ve haritalar: bütün araçlar tek yerde.", "History desk", "The timeline, ordering, matching, cards and maps: all tools in one place."),
  ] },
  { part: "Yeni devlet", part_en: "The new state", short: "1–3", items: [
    topic(1, M, "sultanate", "Saltanatın kaldırılması", "Lozan'a iki temsilci çağrılınca Meclis altı yüzyıllık saltanatı bir günde bitirdi.", "The end of the sultanate", "When two delegations were invited to Lausanne, the Assembly ended six centuries of sultanate in a day."),
    topic(2, M, "republic", "Cumhuriyet'in ilanı", "Ankara'nın başkent oluşu, hükûmet bunalımı ve 29 Ekim 1923.", "The Republic proclaimed", "Ankara becomes the capital, a government crisis, and 29 October 1923."),
    topic(3, M, "caliphate", "Halifeliğin kaldırılması", "3 Mart 1924'ün üç kanunu ve laik devlete giden yol.", "The end of the caliphate", "The three laws of 3 March 1924 and the road to a laicist state."),
  ] },
  { part: "Siyasal hayat ve hukuk", part_en: "Politics and law", short: "4–8", items: [
    topic(4, M, "parties", "İlk partiler", "Halk Fırkası, Terakkiperver Cumhuriyet Fırkası ve Takrir-i Sükûn.", "The first parties", "The People's Party, the Progressive Republican Party and the law on order."),
    topic(5, M, "trials", "Suikast, ikinci deneme, Menemen", "1926'daki suikast girişimi, 97 günlük Serbest Fırka ve Kubilay olayı.", "A plot, a second try, Menemen", "The plot of 1926, the 97 days of the Free Party and the killing of Kubilay."),
    topic(6, M, "constitutions", "1921 ve 1924 anayasaları", "Güçler birliğinden görevler ayrılığına; Meclis, cumhurbaşkanı, yargı.", "The constitutions of 1921 and 1924", "From unity of powers to separate duties: Assembly, president, courts."),
    topic(7, M, "codes", "Hukuk inkılabı", "Çok hukukluluktan tek yasaya: Medeni Kanun ve ardından gelenler.", "The legal revolution", "From many laws to one: the Civil Code and those that followed."),
    topic(8, M, "women", "Kadın hakları", "Aile hukukundan sandığa: 1926, 1930, 1933, 1934 ve ilk kadınlar.", "Women's rights", "From family law to the ballot box: 1926, 1930, 1933, 1934 and the first women."),
  ] },
  { part: "Kültür ve toplum", part_en: "Culture and society", short: "9–12", items: [
    topic(9, M, "education", "Eğitim inkılabı", "Tevhid-i Tedrisat, yeni okullar ve üniversite reformu.", "The revolution in education", "One school system, new schools and the reform of the university."),
    topic(10, M, "alphabet", "Harf, tarih, dil ve sanat", "Yeni harfler, Millet Mektepleri, iki kurum ve güzel sanatlar.", "Letters, history, language, art", "The new alphabet, the Nation's Schools, two societies and the fine arts."),
    topic(11, M, "society", "Toplumsal hayat", "Şapka, tekkeler ve soyadı: eşit yurttaşın görünüşü ve adı.", "Social life", "Hats, dervish lodges and surnames: how an equal citizen looks and is called."),
    topic(12, M, "measures", "Takvim, saat, ölçü", "Üç ayrı takvimle yaşamak neye benziyordu? Çeviriciyi kendiniz deneyin.", "Calendar, clock, measures", "What was it like to live with three calendars? Try the converter yourself."),
  ] },
  { part: "Ekonomi", part_en: "The economy", short: "13–15", items: [
    topic(13, M, "early-economy", "İktisat Kongresi ve 1920'ler", "Millî ekonomi, İş Bankası, Teşvik-i Sanayi ve kabotaj.", "The Economic Congress and the 1920s", "A national economy, İş Bankası, aid to industry and cabotage."),
    topic(14, M, "land-and-rail", "Tarım ve demir yolu", "Aşarın kaldırılması, köylüye destek ve doğuya uzanan raylar.", "Farming and railways", "The end of the tithe, help for the farmer and rails towards the east."),
    topic(15, M, "industry", "Devletçilik ve sanayi planı", "1929 bunalımı, Sümerbank, birinci beş yıllık plan ve fabrikalar.", "Statism and the industrial plan", "The crisis of 1929, Sümerbank, the first five-year plan and the factories."),
  ] },
  { part: "Dış politika 1923–1938", part_en: "Foreign policy 1923–1938", short: "16–22", items: [
    topic(16, F, "exchange", "İlkeler, mübadele, Yunanistan", "Lozan'dan kalan sorunlar ve düşmanlıktan dostluğa bir komşuluk.", "Principles, exchange, Greece", "Questions left over from Lausanne, and neighbours who went from enemies to friends."),
    topic(17, F, "mosul", "Musul ve yabancı okullar", "Petrol, plebisit isteği ve 5 Haziran 1926 Ankara Antlaşması.", "Mosul and the foreign schools", "Oil, a call for a plebiscite and the Treaty of Ankara of 5 June 1926."),
    topic(18, F, "neighbours", "Sovyetler, Fransa, İtalya, Doğu", "Borçlar, Bozkurt–Lotus davası, dostluk antlaşmaları.", "Soviets, France, Italy, the East", "Debts, the Lotus case, treaties of friendship."),
    topic(19, F, "pacts", "Milletler Cemiyeti ve paktlar", "1932, Balkan Antantı ve Sadabad Paktı: batıda ve doğuda güvenlik.", "The League and the pacts", "1932, the Balkan Entente and the Saadabad Pact: security in the west and east."),
    topic(20, F, "straits", "Montrö ve Boğazlar", "Lozan'ın bıraktığı kısıt 20 Temmuz 1936'da nasıl kalktı?", "Montreux and the Straits", "How the limits left by Lausanne ended on 20 July 1936."),
    topic(21, F, "hatay", "Hatay sorunu", "1921'den 1939'a: sancak, bağımsız devlet, katılma.", "The question of Hatay", "From 1921 to 1939: a sanjak, an independent state, union."),
    topic(22, F, "powers", "Büyük devletler arasında 1930'lar", "İtalyan tehdidi, İngiltere'yle yakınlaşma, Almanya'yla ticaret.", "Among the great powers, the 1930s", "The Italian threat, closeness to Britain, trade with Germany."),
  ] },
  { part: "Atatürk ilkeleri", part_en: "Atatürk's principles", short: "23–24", items: [
    topic(23, F, "principles-1", "Cumhuriyetçilik, milliyetçilik, halkçılık", "İnkılap ile ihtilal farkı ve ilk üç ilke.", "Republicanism, nationalism, populism", "How a revolution differs from an uprising, and the first three principles."),
    topic(24, F, "principles-2", "Devletçilik, laiklik, inkılapçılık", "Diğer üç ilke, bütünleyici ilkeler ve hangi inkılap hangi ilke?", "Statism, laicism, revolutionism", "The other three, the supporting principles, and which reform belongs to which."),
  ] },
  { part: "1938–1960", part_en: "1938–1960", short: "25–29", items: [
    topic(25, F, "war", "Savaşın kıyısında", "Millî Şef dönemi ve İkinci Dünya Savaşı'nda denge politikası.", "On the edge of the war", "The National Chief and the policy of balance in the Second World War."),
    topic(26, F, "war-economy", "Savaş ekonomisi ve Köy Enstitüleri", "Karne, Varlık Vergisi, Toprak Mahsulleri Vergisi ve köyde okul.", "War economy and Village Institutes", "Ration cards, the Wealth Tax, the tax on crops, and schools in the village."),
    topic(27, F, "multiparty", "Çok partili hayata geçiş", "1945–1950: Dörtlü Takrir, Demokrat Parti ve 14 Mayıs.", "The move to several parties", "1945–1950: the Memorandum of the Four, the Democrat Party and 14 May."),
    topic(28, F, "democrats", "Demokrat Parti: ilk yıllar", "Tarımda atılım, Kore, NATO ve 1954'ün büyük zaferi.", "The Democrats: the first years", "A boom in farming, Korea, NATO and the great victory of 1954."),
    topic(29, F, "road-to-may", "1955–1960: gerilim ve darbe", "6–7 Eylül, Kıbrıs, Tahkikat Komisyonu ve 27 Mayıs.", "1955–1960: tension and coup", "6–7 September, Cyprus, the Committee of Inquiry and 27 May."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("sources", "Kaynak okuma", "Kanun maddeleri ve dönem metinleri üzerinde sorular, çözümleriyle.", "Reading sources", "Questions on articles of law and texts of the time, with solutions."),
    page("essays", "Yorum soruları", "Neden, sonuç ve karşılaştırma soruları; örnek yanıtlar ve ölçütler.", "Interpretation questions", "Questions of cause, effect and comparison, with model answers and criteria."),
    page("drill", "Alıştırma üreteci", "Her basışta yeni soru: tarih, neden, sonuç, kişi, kavram.", "Practice generator", "A new question at every press: dates, causes, effects, people, terms."),
    page("mock-exams", "Deneme sınavları", "Gerçek sınav biçiminde iki deneme: 20 soru, 30 dakika.", "Mock exams", "Two exams in the real form: 20 questions, 30 minutes."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("chronology", "Kronoloji", "1920'den 1960'a dersin bütün olayları; süzülebilir, tarihleri gizlenebilir.", "Chronology", "All events of the course from 1920 to 1960; filter them or hide the dates."),
    page("cheatsheet", "Özet kâğıdı", "Tablolarla dersin özü: antlaşmalar, kanunlar, partiler, ilkeler.", "Summary sheet", "The core of the course in tables: treaties, laws, parties, principles."),
    page("glossary", "Sözlük", "Dönemin kavramları, bugünkü karşılıkları ve kısa tanımları.", "Glossary", "The terms of the period with short definitions."),
  ] },
];
