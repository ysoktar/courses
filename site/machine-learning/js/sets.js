// The cards of the tools: matching pairs, and groups to sort into. Texts are [Turkish, English].
export const MATCHES = {
  measures: { title: ["Durum ile ölçü", "Situations and measures"], pairs: [
    [["Sağlam kargoyu şüpheli diye açmak çok pahalı.", "Opening a harmless parcel as suspicious is very expensive."], ["hassasiyet", "precision"]], [["Hasta birini kaçırmak kabul edilemez.", "Missing a sick person is unacceptable."], ["geri çağırma", "recall"]], [["İki hata da önemli, sınıflar dengesiz.", "Both errors matter and the classes are unbalanced."], ["F1", "F1"]], [["Eşik henüz seçilmedi, sıralamanın kalitesi soruluyor.", "No threshold yet; how good is the ranking?"], ["AUC", "AUC"]], [["Bütçe, müşterilerin %20'sine yetiyor.", "The budget covers 20% of the customers."], ["lift", "lift"]], [["Tahmin edilen şey bir fiyat.", "The thing predicted is a price."], ["RMSE", "RMSE"]]] },
  remedies: { title: ["Sorun ile çare", "Problems and remedies"], pairs: [
    [["Derin ağda ilk katmanlar öğrenmiyor.", "The first layers of a deep network do not learn."], ["ReLU ve kısa yol bağlantısı", "ReLU and skip connections"]], [["RNN 50 adım önceki kelimeyi unutuyor.", "An RNN forgets the word 50 steps back."], ["LSTM", "LSTM"]], [["Doğrulama kaybı bir süredir artıyor.", "The validation loss has been rising for a while."], ["erken durdurma", "early stopping"]], [["Yalnız 500 röntgen var.", "There are only 500 X-rays."], ["aktarımlı öğrenme", "transfer learning"]], [["KNN'de geliri milyonla, yaşı onla ölçüyoruz.", "KNN sees income in millions and age in tens."], ["ölçekleme", "scaling"]], [["Tek bir karar ağacı her veri değişiminde başkalaşıyor.", "A single tree changes with every change of the data."], ["bagging", "bagging"]]] },
  formulas: { title: ["Ad ile formül", "Names and formulas"], pairs: [
    [["sigmoid", "sigmoid"], "1 / (1 + e⁻ᶻ)"], [["entropi", "entropy"], "−Σ p log₂ p"], ["Gini", "1 − Σ p²"], [["hassasiyet", "precision"], "TP / (TP + FP)"], [["geri çağırma", "recall"], "TP / (TP + FN)"], [["evrişim çıktısının boyutu", "output size of a convolution"], "(W − F + 2P) / S + 1"], [["sokağın genişliği (SVM)", "width of the street (SVM)"], "2 / ‖w‖"]] },
};
export const BUCKETS = {
  types: { title: ["Hangi öğrenme türü?", "Which type of learning?"], ask: ["Bu problem…", "This problem is…"], groups: [["sınıflandırma", "classification"], ["regresyon", "regression"], ["kümeleme", "clustering"], ["pekiştirmeli", "reinforcement"]], items: [
    [["Etiketlenmiş yaprak fotoğraflarından bitkinin türünü bulmak", "Finding the species of a plant from labelled photos of leaves"], 0, ["Etiket var ve bir kategori.", "There are labels, and they are categories."]],
    [["Bir uçuşun kaç dakika rötar yapacağını tahmin etmek", "Predicting by how many minutes a flight will be late"], 1, ["Etiket bir sayı.", "The label is a number."]],
    [["Dinleyicileri çaldıkları şarkılara göre, önceden grup vermeden ayırmak", "Dividing listeners by the songs they play, with no groups given"], 2, ["Etiket yok; benzerler bir araya gelir.", "No labels; similar ones come together."]],
    [["Bir dronun, düşmeden uzun kaldıkça puan alarak dengede durmayı öğrenmesi", "A drone learning to balance by scoring points the longer it stays up"], 3, ["Doğru hareket söylenmiyor, yalnız ödül geliyor.", "Nobody tells it the right move; only a reward arrives."]],
    [["Bir kredinin geri ödenip ödenmeyeceğini eski kayıtlardan söylemek", "Saying from old records whether a loan will be repaid"], 0, ["İki sınıf: ödenir, ödenmez.", "Two classes: repaid or not."]],
    [["Benzer haberleri aynı başlık altında toplamak", "Collecting similar news stories under one heading"], 2, ["Hangi başlıkların çıkacağı önceden bilinmiyor.", "The headings are not known in advance."]],
    [["Yarınki en yüksek sıcaklığı tahmin etmek", "Predicting tomorrow's highest temperature"], 1, ["Derece bir sayıdır.", "Degrees are numbers."]],
    [["Tavla programının kendi kendine oynayarak gelişmesi", "A backgammon program that improves by playing itself"], 3, ["Ödül oyunun sonunda gelir.", "The reward comes at the end of the game."]]] },
  datatypes: { title: ["Bu öznitelik ne tür?", "What kind of feature is this?"], ask: ["Bu öznitelik…", "This feature is…"], groups: [["sayısal", "numerical"], ["sıralı", "ordinal"], ["sırasız (nominal)", "nominal"]], items: [
    [["odanın alanı (m²)", "area of a room (m²)"], 0, ["Farkı ve oranı anlamlıdır.", "Differences and ratios make sense."]],
    [["beden: S, M, L, XL", "size: S, M, L, XL"], 1, ["Sırası var, ama S ile M arasındaki fark ölçülmüş değil.", "There is an order, but the distance from S to M is not measured."]],
    [["kan grubu", "blood group"], 2, ["A, B'den büyük değildir.", "A is not larger than B."]],
    [["posta kodu", "postcode"], 2, ["Rakamlardan oluşur ama bir addır; ortalaması anlamsızdır.", "It is made of digits but is a name; its mean says nothing."]],
    [["eğitim düzeyi: ilkokul, lise, üniversite", "education: primary, secondary, university"], 1, ["Sırası var.", "It has an order."]],
    [["bir ayda açılan destek kaydı sayısı", "support tickets opened in a month"], 0, ["Sayım da sayısaldır.", "A count is numerical too."]],
    [["telefonun rengi", "colour of the phone"], 2, ["Renklerin doğal bir sırası yok.", "Colours have no natural order here."]],
    [["yorum yıldızı: 1–5", "stars of a review: 1–5"], 1, ["4 yıldız 2'nin iki katı memnuniyet demek değildir.", "4 stars does not mean twice as happy as 2."]]] },
  bias: { title: ["Yanlılık mı, varyans mı?", "Bias or variance?"], ask: ["Bu değişiklik modeli…", "This change makes the model…"], groups: [["daha esnek yapar (varyans ↑)", "more flexible (variance ↑)"], ["daha yalın yapar (yanlılık ↑)", "simpler (bias ↑)"]], items: [
    [["KNN'de K'yi 25'ten 3'e indirmek", "KNN: K from 25 down to 3"], 0, ["Az komşu, her noktaya duyarlı sınır.", "Few neighbours, a border sensitive to every point."]],
    [["Karar ağacının en büyük derinliğini 12'den 3'e indirmek", "Tree: maximum depth from 12 down to 3"], 1, ["Az soru, az yaprak.", "Fewer questions, fewer leaves."]],
    [["SVM'de ceza C'yi 1'den 1000'e çıkarmak", "SVM: penalty C from 1 up to 1000"], 0, ["İhlal pahalılaşır, sokak daralır.", "Violations get expensive and the street narrows."]],
    [["Gauss çekirdeğinde σ'yı büyütmek", "Gaussian kernel: a larger σ"], 1, ["Uzak noktalar da etkili olur, sınır düzleşir.", "Distant points matter and the border straightens."]],
    [["MLP'ye bir gizli katman eklemek", "MLP: one more hidden layer"], 0, ["Daha çok parametre.", "More parameters."]],
    [["Dropout oranını 0,2'den 0,5'e çıkarmak", "Dropout from 0.2 to 0.5"], 1, ["Her adımda daha az nöron çalışır.", "Fewer neurons work at each step."]],
    [["CNN'e bir havuzlama katmanı eklemek", "CNN: one more pooling layer"], 1, ["Ayrıntı atılır.", "Detail is thrown away."]],
    [["RBF ağında tepecik sayısını artırmak", "RBF network: more bumps"], 0, ["Eğri daha çok kıvrılabilir.", "The curve can bend more."]],
    [["Rastgele ormanda ağaç başına bakılan öznitelik sayısı p'yi küçültmek", "Random forest: fewer features p per split"], 1, ["Tek tek ağaçlar zayıflar; birbirlerine de daha az benzerler.", "Each tree gets weaker, and they resemble each other less."]]] },
};
