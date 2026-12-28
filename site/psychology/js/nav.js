// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların biçimi.", "Overview", "A map of the course, how to study it and the form of the exams."),
    page("lab", "Psikoloji laboratuvarı", "Kendi üzerinizde yapabileceğiniz deneyler ve küçük bir rapor kalıbı.", "Psychology lab", "Experiments you can run on yourself, and a form for a small report."),
  ] },
  { part: "Bir bilim olarak psikoloji", part_en: "Psychology as a science", short: "1–8", items: [
    topic(1, M, "psychology", "Psikoloji nedir?", "Davranış ve zihinsel süreçlerin bilimsel incelemesi; dört amaç.", "What is psychology?", "The scientific study of behaviour and mental processes, and its four goals."),
    topic(2, M, "history", "Psikolojinin tarihi", "Wundt'un laboratuvarından yapısalcılık ile işlevselcilik tartışmasına.", "The history of psychology", "From Wundt's laboratory to the debate of structuralism and functionalism."),
    topic(3, M, "perspectives", "Yedi bakış açısı", "Aynı davranışa psikodinamikten sosyokültürele yedi ayrı soru.", "Seven perspectives", "Seven different questions about the same behaviour, from psychodynamic to sociocultural."),
    topic(4, M, "research", "Araştırma süreci", "Kuram, hipotez, işlevsel tanım, değişkenler ve gözlemci yanlılığı.", "The research process", "Theory, hypothesis, operational definition, variables and observer bias."),
    topic(5, M, "experiments", "Deney ve denetim", "Neden-sonuç iddiasının bedeli: karıştırıcılar, rastgele atama, çift kör.", "Experiments and control", "The price of claiming a cause: confounds, random assignment, double blind."),
    topic(6, M, "correlation", "Korelasyon", "İki değişken birlikte oynuyor; bu neden sebep demek değil?", "Correlation", "Two variables move together; why is that not a cause?"),
    topic(7, M, "measurement", "Psikolojik ölçüm", "Güvenirlik, geçerlik ve ölçme yolları.", "Psychological measurement", "Reliability, validity and the ways to measure."),
    topic(8, M, "ethics", "Araştırma etiği", "Aydınlatılmış onam, risk ve kazanç, aldatma, bilgilendirme, hayvanlar.", "Research ethics", "Informed consent, risk and gain, deception, debriefing, animals."),
  ] },
  { part: "Biyoloji ve davranış", part_en: "Biology and behaviour", short: "9–15", items: [
    topic(9, M, "genes", "Evrim ve kalıtım", "Doğal seçilim, genotip ile fenotip, ikizler ve kalıtım oranı.", "Evolution and heredity", "Natural selection, genotype and phenotype, twins and heritability."),
    topic(10, M, "neurons", "Nöron ve aksiyon potansiyeli", "Bir hücre nasıl “evet” der? Eşik, ya hep ya hiç, dinlenme.", "The neuron and the action potential", "How does a cell say “yes”? Threshold, all-or-none, rest."),
    topic(11, M, "synapses", "Sinaps ve nörotransmiterler", "Boşluğu geçen haberciler ve ilaçların araya girdiği yerler.", "Synapses and neurotransmitters", "The messengers that cross the gap, and where drugs step in."),
    topic(12, M, "nervous-system", "Sinir ve endokrin sistemi", "Merkezî, çevresel, otonom; hormonlarla gelen yavaş mesajlar.", "The nervous and endocrine systems", "Central, peripheral, autonomic; and the slow messages of hormones."),
    topic(13, M, "brain", "Beynin yapıları", "Beyin sapından loblara, limbik sistemden kortekse bir gezi.", "The structures of the brain", "A tour from brain stem to lobes, from limbic system to cortex."),
    topic(14, M, "brain-methods", "Beyni dinlemek", "Lezyon, rTMS, EEG, PET, MRI ve fMRI ne gösterir, neyi gösteremez?", "Eavesdropping on the brain", "Lesions, rTMS, EEG, PET, MRI and fMRI: what each shows and cannot show."),
    topic(15, M, "hemispheres", "İki yarımküre ve plastisite", "Bölünmüş beyin, yanallaşma ve değişen beyin.", "Two hemispheres and plasticity", "The split brain, lateralization and a brain that changes."),
  ] },
  { part: "Duyum ve algı", part_en: "Sensation and perception", short: "16–22", items: [
    topic(16, M, "thresholds", "Duyum ve eşikler", "Uyarıcıdan sinir sinyaline; en zayıf ışık ve en küçük fark.", "Sensation and thresholds", "From stimulus to neural signal; the faintest light and the smallest difference."),
    topic(17, M, "signal-detection", "Sinyal algılama kuramı", "“Var” demek yalnız duymak değildir: duyarlılık ve ölçüt.", "Signal detection theory", "Saying “yes” is more than hearing: sensitivity and criterion."),
    topic(18, M, "hearing", "Duyma", "Frekans, genlik, koklea ve perdenin üç açıklaması.", "Hearing", "Frequency, amplitude, the cochlea and three accounts of pitch."),
    topic(19, M, "attention", "Dikkat", "Neye bakacağınızı siz mi seçersiniz, uyarıcı mı?", "Attention", "Do you choose what to look at, or does the stimulus?"),
    topic(20, M, "grouping", "Algısal gruplama", "Gestalt yasaları, şekil ve zemin.", "Perceptual grouping", "The Gestalt laws, figure and ground."),
    topic(21, M, "depth", "Derinlik, değişmezlik, yanılsama", "Düz bir retinadan üç boyutlu ve kararlı bir dünya.", "Depth, constancy, illusion", "A stable world in three dimensions from a flat retina."),
    topic(22, M, "recognition", "Tanıma ve bağlam", "Aşağıdan yukarı veri, yukarıdan aşağı beklenti.", "Recognition and context", "Data from the bottom up, expectation from the top down."),
  ] },
  { part: "Öğrenme", part_en: "Learning", short: "23–29", items: [
    topic(23, F, "learning", "Öğrenme nedir?", "Alışma, duyarlılaşma ve davranışçılığın iddiası.", "What is learning?", "Habituation, sensitization and the claim of behaviorism."),
    topic(24, F, "classical", "Klasik koşullanma", "Pavlov'un zili: kazanma, sönme, kendiliğinden geri gelme.", "Classical conditioning", "Pavlov's bell: acquisition, extinction, spontaneous recovery."),
    topic(25, F, "contingency", "Koşullanmanın koşulları", "Zamanlama, genelleme, ayırt etme; haber vermeyen uyarıcı öğretmez.", "What conditioning needs", "Timing, generalization, discrimination; a stimulus with no news teaches nothing."),
    topic(26, F, "conditioning-life", "Korku, ilaç, tat", "Küçük Albert, ilaç toleransı ve tek denemelik tiksinti.", "Fear, drugs and taste", "Little Albert, drug tolerance and aversion in one trial."),
    topic(27, F, "operant", "Edimsel koşullanma", "Etki yasası, pekiştirme ve ceza: iki soruyla dört durum.", "Operant conditioning", "The law of effect, reinforcement and punishment: four cases from two questions."),
    topic(28, F, "schedules", "Pekiştirme tarifeleri", "Kumar makinesi neden bırakılmaz? FR, VR, FI, VI.", "Schedules of reinforcement", "Why is a slot machine hard to leave? FR, VR, FI, VI."),
    topic(29, F, "cognitive-learning", "Biyoloji, biliş ve gözlem", "İçgüdüsel kayma, bilişsel harita ve Bobo bebeği.", "Biology, cognition, observation", "Instinctual drift, cognitive maps and the Bobo doll."),
  ] },
  { part: "Bellek", part_en: "Memory", short: "30–36", items: [
    topic(30, F, "memory", "Bellek nedir?", "Kodlama, depolama, geri getirme; belleğin türleri ve ikonik bellek.", "What is memory?", "Encoding, storage, retrieval; the kinds of memory and iconic memory."),
    topic(31, F, "working-memory", "Kısa süreli ve çalışma belleği", "Dört yer, dört bileşen, gruplama.", "Short-term and working memory", "Four places, four components, chunking."),
    topic(32, F, "retrieval", "Kodlama ve geri getirme", "Bağlam, sıra etkisi, işleme düzeyi.", "Encoding and retrieval", "Context, serial position, levels of processing."),
    topic(33, F, "forgetting", "Neden unuturuz?", "Ebbinghaus'un eğrisi ve bozucu etkiler.", "Why do we forget?", "Ebbinghaus's curve and interference."),
    topic(34, F, "study-smart", "Belleği iyi kullanmak", "Anımsatıcılar, üstbellek ve sınama etkisi.", "Using memory well", "Mnemonics, metamemory and the testing effect."),
    topic(35, F, "concepts", "Kavramlar ve yeniden kurma", "Prototip, örnek, şema; görgü tanığı neden yanılır?", "Concepts and reconstruction", "Prototype, exemplar, schema; why eyewitnesses go wrong."),
    topic(36, F, "memory-brain", "Belleğin biyolojisi", "Engram, amnezi ve beyin görüntüleri.", "The biology of memory", "The engram, amnesia and brain images."),
  ] },
  { part: "Bilinç, dil, düşünme", part_en: "Consciousness, language, thought", short: "37–39", items: [
    topic(37, F, "consciousness", "Bilinç ve uyku", "Bilincin işlevleri, uyku evreleri ve rüyalar.", "Consciousness and sleep", "The functions of consciousness, the stages of sleep and dreams."),
    topic(38, F, "language", "Dil", "Belirsiz cümleler, dinleyiciye göre konuşmak, dil ve düşünce.", "Language", "Ambiguous sentences, speaking for a listener, language and thought."),
    topic(39, F, "problem-solving", "Problem çözme ve karar", "Problem uzayı, akıl yürütme ve kestirme yollar.", "Problem solving and decisions", "Problem space, reasoning and shortcuts."),
  ] },
  { part: "Zihin ve makine: makaleler", part_en: "Mind and machine: the papers", short: "40–43", items: [
    topic(40, F, "chinese-room", "Çin odası", "Searle: Kurala göre işaret dizmek anlamak mıdır?", "The Chinese room", "Searle: is shuffling signs by rule the same as understanding?"),
    topic(41, F, "recurrent-nets", "Elman'ın yinelemeli ağı", "Sıradaki sözcüğü tahmin ederek dilbilgisi öğrenmek.", "Elman's recurrent network", "Learning grammar by guessing the next word."),
    topic(42, F, "machine-vision", "Derin ağlar ve insan görmesi", "Aynı başarı, ayrı yanlışlar: Wichmann ve Geirhos'un ölçütleri.", "Deep networks and human vision", "Equal scores, different errors: the measures of Wichmann and Geirhos."),
    topic(43, F, "agents", "Doğal ve yapay failler", "Tomasello: amaçtan üstbilişe, oradan ortak failliğe.", "Natural and artificial agents", "Tomasello: from goals to metacognition to shared agency."),
  ] },
  { part: "Alıştırma ve sınav", part_en: "Practice and exams", items: [
    page("drill", "Alıştırma üreteci", "Her konudan çoktan seçmeli sorular, doğru-yanlış ve terim soruları.", "Practice generator", "Multiple choice, true or false and term questions from every topic."),
    page("cases", "Vaka soruları", "Kısa vakalar ve yazılı sorular; önce siz yanıtlayın, sonra çözümü açın.", "Case questions", "Short cases and written questions: answer first, then open the solution."),
    page("mock-exams", "Deneme sınavları", "Süreli ara sınav ve final denemesi.", "Mock exams", "A timed mock midterm and mock final."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("people", "Kim, ne yaptı?", "Dersteki kişiler ve klasik deneyler tek sayfada.", "Who did what?", "The people and the classic studies of the course on one page."),
    page("glossary", "Sözlük", "Sınavda geçen İngilizce terimler ve Türkçe karşılıkları.", "Glossary", "The key terms of the exams with their Turkish names."),
  ] },
];
