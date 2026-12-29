// The open questions of the mock exams; every step of a solution is one point.
export const OPEN = {
  midterm: { minutes: 50, open: [
    { page: "experiments", q: "“Sabah sporu sınav notunu yükseltir” hipotezi için bir deney tasarlayın.", q_en: "Design an experiment for the hypothesis “Morning exercise raises exam marks”.",
      steps: [
        ["Bağımsız değişken: spor / spor yok (örneğin dört hafta, sabah 20 dakika yürüyüş).", "Independent variable: exercise / no exercise (for example a 20-minute walk every morning for four weeks)."],
        ["Bağımlı değişken: aynı sınavdan alınan puan.", "Dependent variable: the mark in the same exam."],
        ["Gönüllüler gruplara rastgele atanır (random assignment).", "Volunteers are assigned to the groups at random (random assignment)."],
        ["En az bir karıştırıcı ve önlemi: örneğin uyku süresi ya da araştırmacı ilgisi; kontrol grubu da sabah aynı saatte buluşup başka bir iş yapar.", "At least one confound and its remedy: for example sleep or the researchers' attention; the control group also meets at the same time and does something else."],
        ["Puanı veren kişi grupları bilmez.", "The marker does not know the groups."],
      ] },
    { page: "correlation", q: "Bir araştırma, çok kitap okuyan çocukların söz dağarcığının geniş olduğunu buldu (r = +0,55). İlişkinin üç olası açıklamasını yazın.", q_en: "A study found that children who read a lot have a large vocabulary (r = +0.55). Write three possible explanations.",
      steps: [
        ["Okumak söz dağarcığını genişletir (A → B).", "Reading enlarges vocabulary (A → B)."],
        ["Çok sözcük bilen çocuk okumayı kolay bulur ve daha çok okur (B → A).", "Children who know many words find reading easy and read more (B → A)."],
        ["Üçüncü değişken: örneğin ailenin eğitimi ya da evde konuşulan dil ikisini de artırır.", "A third variable: for example the parents' education or the talk at home increases both."],
      ] },
    { page: "synapses", q: "Asetilkolini parçalayan enzimi durduran bir madde kaslarda ne yapar? Adım adım açıklayın.", q_en: "What does a substance that stops the enzyme breaking down acetylcholine do to muscles? Explain step by step.",
      steps: [
        ["Asetilkolin sinir–kas bağlantısında “kasıl” mesajını taşır.", "Acetylcholine carries the message “contract” at the junction of nerve and muscle."],
        ["Enzim durunca haberci boşluktan temizlenemez.", "Without the enzyme the messenger is not cleared from the gap."],
        ["Reseptörler uyarılmayı sürdürür; kas gevşeyemez, kasılıp kalır (soluk kasları için tehlikelidir).", "The receptors go on being stimulated; the muscle cannot relax and stays contracted (dangerous for the breathing muscles)."],
      ] },
    { page: "signal-detection", q: "40 sinyalli denemenin 32'sinde, 60 sinyalsiz denemenin 15'inde “var” dendi. Oranları hesaplayın. Aynı kişi her isabete ödül verilince ne yapar?", q_en: "“Yes” was said in 32 of 40 trials with a signal and in 15 of 60 without. Compute the rates. What does the same person do when each hit is rewarded?",
      steps: [
        ["İsabet oranı 32/40 = %80.", "Hit rate 32/40 = 80%."],
        ["Yanlış alarm oranı 15/60 = %25.", "False-alarm rate 15/60 = 25%."],
        ["Ölçüt gevşer: isabet de yanlış alarm da artar.", "The criterion becomes looser: both hits and false alarms increase."],
        ["Duyarlılık (d′) değişmez.", "Sensitivity (d′) does not change."],
      ] },
    { page: "hemispheres", q: "Bölünmüş beyinli bir hastanın yalnız sağ görme alanına ANAHTAR yazısı gösteriliyor. Ne söyler, sol eliyle örtünün altından seçebilir mi? Yolu yazın.", q_en: "The word KEY is shown only in the right visual field of a split-brain patient. What do they say, and can they pick it out with the left hand under a cloth? Give the path.",
      steps: [
        ["Sağ görme alanı → sol yarımküre.", "Right visual field → left hemisphere."],
        ["Konuşma solda olduğundan “anahtar” der.", "Speech is on the left, so they say “key”."],
        ["Sol eli sağ yarımküre yönetir ve o yazıyı görmemiştir: seçimi şans düzeyindedir.", "The left hand is run by the right hemisphere, which has not seen the word: the choice is at chance."],
      ] },
  ] },
  final: { minutes: 50, open: [
    { page: "classical", q: "Bir kedi, konserve açacağının sesini duyunca mutfağa koşuyor. UCS, UCR, CS ve CR'yi yazın; tepkinin sönmesi için ne yapılmalı ve sönmenin silme olmadığını hangi gözlem gösterir?", q_en: "A cat runs to the kitchen, mouth watering, at the sound of the tin opener. Write UCS, UCR, CS and CR; what must be done for extinction, and which observation shows that extinction is not erasing?",
      steps: [
        ["UCS: mama; UCR: mamaya salya ve yaklaşma.", "UCS: food; UCR: salivation and approach to food."],
        ["CS: açacağın sesi; CR: sese salya ve yaklaşma.", "CS: the sound of the opener; CR: salivation and approach to the sound."],
        ["Sönme: ses, mama verilmeden defalarca yinelenir.", "Extinction: the sound is repeated many times without food."],
        ["Birkaç gün ara verildikten sonra tepkinin dönmesi (spontaneous recovery) ya da yeniden öğrenmenin hızlı olması.", "The return of the response after a break of a few days (spontaneous recovery), or fast relearning."],
      ] },
    { page: "operant", q: "Negative reinforcement ile punishment arasındaki farkı, aynı ev ödevi durumundan alınmış iki örnekle açıklayın.", q_en: "Explain the difference between negative reinforcement and punishment with two examples from the same homework situation.",
      steps: [
        ["Negative reinforcement: hoş olmayan bir şey kaldırılır, davranış <em>artar</em>.", "Negative reinforcement: something unpleasant is removed and the behaviour <em>increases</em>."],
        ["Örnek: ödevi bitirince babası söylenmeyi bırakıyor; çocuk ödevi daha sık bitiriyor.", "Example: the father stops nagging when the homework is done; the child finishes it more often."],
        ["Punishment: sonuç davranışı <em>azaltır</em>.", "Punishment: the consequence makes the behaviour <em>decrease</em>."],
        ["Örnek: ödevi kopyalayınca oyun hakkı alınıyor; kopyalama azalıyor.", "Example: copying the homework costs game time; copying decreases."],
      ] },
    { page: "retrieval", q: "Bir öğrenci hep şarkı dinleyerek ve yalnız test çözerek çalıştı. Sınav sessiz bir salonda ve açık uçlu. İki ayrı ilkeyle neden zorlanabileceğini ve ne değiştirmesi gerektiğini yazın.", q_en: "A student always studied with songs playing and only did multiple-choice questions. The exam is in a silent hall with open questions. Use two principles to explain why it may be hard, and say what to change.",
      steps: [
        ["Kodlama özgüllüğü: öğrenirken var olan ipuçları (müzik) sınavda yok.", "Encoding specificity: the cues present while learning (music) are absent in the exam."],
        ["Aktarıma uygun işleme: testte tanıma çalışıldı, sınav hatırlama istiyor.", "Transfer-appropriate processing: recognition was practised, but the exam asks for recall."],
        ["Değişiklik: sessiz ortamda çalışmak ya da yerleri çeşitlendirmek.", "Change: study in silence, or vary the places."],
        ["Değişiklik: tanımdan terimi ve yanıtı yazarak kendini sınamak.", "Change: test yourself by writing the term and the answer from memory."],
      ] },
    { page: "forgetting", q: "Proactive ve retroactive interference'ı tanımlayın; arka arkaya İngilizce ve Almanca çalışan biri için birer örnek verin.", q_en: "Define proactive and retroactive interference; give an example of each for someone who studies English and German back to back.",
      steps: [
        ["Proactive: önce öğrenilen, yeni bilgiyi bozar.", "Proactive: what was learnt first disturbs new information."],
        ["Örnek: Almanca sözcüğü sorulunca önce çalıştığı İngilizcesi geliyor.", "Example: asked for the German word, the English one studied earlier comes to mind."],
        ["Retroactive: sonra öğrenilen, eski bilgiyi bozar.", "Retroactive: what was learnt later disturbs old information."],
        ["Örnek: Almancayı çalıştıktan sonra o sabah öğrendiği İngilizce sözcükleri hatırlayamıyor.", "Example: after studying German, the English words learnt that morning cannot be recalled."],
      ] },
    { page: "chinese-room", q: "Searle'ün Çin odası savını özetleyin, sistem itirazını ve Searle'ün buna yanıtını yazın.", q_en: "Summarise Searle's Chinese room argument, the systems reply and Searle's answer to it.",
      steps: [
        ["Odadaki kişi kural kitabıyla Çince sorulara doğru yanıt verir ama Çince anlamaz.", "The person in the room answers Chinese questions correctly with a rule book but understands no Chinese."],
        ["Program da yalnız simgeleri biçimine göre işler (syntax); bu, anlam (semantics) için yetmez.", "A program too only handles symbols by form (syntax); this is not enough for meaning (semantics)."],
        ["Sistem itirazı: kişi değil, kişi + kitap + simgeler bütünü anlar.", "Systems reply: not the person but the whole of person + book + symbols understands."],
        ["Searle: her şeyi ezberlesem bütün ben olurum ve yine anlamam.", "Searle: if I memorise everything I am the whole system, and I still do not understand."],
      ] },
  ] },
};
