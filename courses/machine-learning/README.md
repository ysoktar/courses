# Yapay Öğrenme: etkileşimli ders çalışma sitesi

BİL/YAP 470 – BİL 570 Yapay Öğrenme dersinin baştan sona çalışma sitesi. Site hiçbir döneme
bağlı değildir. Dersin 12 haftası
tek bir akış olarak anlatılır: her hafta bir önceki haftanın eksiğini kapatır ve bir sonrakine bağlanır. Sınavlar kâğıt
üzerinde ve hesap makinesizdir; site bu yüzden her elle hesabı adım adım öğretir ve sınırsız alıştırma üretir.

## Ne var?

**Konular (12 hafta, tek bölüm).** Giriş ve temel kavramlar; veri, öznitelik ve değerlendirme (PCA, ROC-AUC); kNN ve
model seçimi; doğrusal modeller (en küçük kareler, gradyan inişi, lojistik regresyon, perceptron); karar ağaçları;
topluluk yöntemleri; SVM; yapay sinir ağları; derin öğrenme pratiği ve CNN; diziler, dikkat ve Transformer (RNN, LSTM,
GRU, gömmeler, LLM); gözetimsiz öğrenme ve Naive Bayes (k-ortalamalar, dendrogram, DBSCAN, GMM/EM, otokodlayıcı);
pekiştirmeli öğrenme (MDP, değer yinelemesi, Q-öğrenme) ve güvenilir makine öğrenmesi.

Her hafta sayfası aynı akışı izler:

1. **Nereden geldik, nereye gidiyoruz?** Konunun neden şimdi geldiği ve sonraki haftaya bağı.
2. **Özün özü.** Bütün sayfa beş cümlede; geri kalanı bu cümlelerin açılımı.
3. **Anlatım.** Sezgi kutusu, bağlantılı Türkçe metin, her formülün altında bütün sembolleri açıklayan bir “Burada:”
   kutusu, çizimler; sınavda istenmeyen türetmeler kapalı kutularda.
4. **Etkileşimli araçlar.** Öğrenci kendi verisini, filtresini, ağırlıklarını yazar ya da tıklayarak çizer; ön ayarlar
   ders örneklerini yükler. Her araç sonucu numaralı adımlarla (ne yapılıyor, formül, sayılar, sonuç) ve bir çizimle verir.
   Örnekler: 1B/2B evrişimi konum konum izlemek, kendi görüntüne ve filtrene öznitelik haritası, katman katman CNN
   çizimi, sorguyu taşıyarak dikkat ağırlıkları, koridorda Q-öğrenme ajanı eğitmek, ID3'ün kurduğu ağacın çizimi,
   sürüklenebilir noktalarla kNN, perceptron ve SVM, Boole ifadesinden MLP şeması.
5. **Sınav tipi problemler.** Her çözüm “kullanılan formüller” kutusu ve kısa adımlarla.
6. **Sınırsız alıştırma.** O haftanın hesap kalıplarından her basışta yeni soru, cevap denetimi ve adım adım çözüm.
7. **Sık hatalar, hiperparametre tablosu, kısa sorular** (her yanlış şık için neden yanlış olduğu yazar).
8. **Kontrol listesi.** Haftanın sonunda kâğıtta yapılabilmesi gerekenler; işaretler tarayıcıda saklanır.

**Alıştırma ve başvuru.** Alıştırma üreteci (her basışta yeni hesap sorusu), soru bankası (beş türde numaralı ve çözümlü
sorular, terim provası), hiperparametre tablosu, formül kâğıdı, terim ve formül sözlüğü (terimler sayfalarda altı çizili;
üzerine gelince tanım ve İngilizce karşılık çıkar) ve matematik ön bilgisi.

**Arama ve ilerleme.** Üstteki arama (`/` ya da Ctrl+K) terimlerde, bölümlerde ve bütün sayfaların metninde arar. Ana sayfa
kalınan yeri ve çalışılan haftaları gösterir; soru bankasına ve deneme sınavına yazılan cevaplar saklanır; ilerleme bir
dosyayla başka bir cihaza taşınabilir. Her sayfa yazdırılabilir, formül kâğıdı iki sütunlu çıkar.

**Sınavlar.** Her sınav için tek sayfa vardır. Ara sınav sayfasında kâğıdın biçimi, sık hatalar, kısa sorular
ve örnek sınavın çözümü; final sayfasında kâğıdın biçimi, elle çözülecek kalıplar, örnek finalin çözümü ve sayaçlı, tam
uzunlukta bir deneme bulunur.

1–11. hafta sayfaları ders slaytlarını izler; 12. hafta sayfası izlencedeki konu listesine ve alıştırma sorularına dayanır.

## İçerik güncelleme

Sitede dönem adı, sınav tarihi, sınıf ya da ödev takvimi yoktur ve testler bunların geri gelmesini engeller. Sınavın
biçimi değişirse yalnız `exam-midterm.html` ve `exam-final.html` sayfalarının başındaki açıklama ve bölüm tablosu
güncellenir.

Her Türkçe sayfanın yanında aynı başlıkları taşıyan bir İngilizce kopya (`<sayfa>.en.html`) vardır; ikisi birlikte
güncellenir ve ardından `node courses/machine-learning/scripts/en-ids.mjs` çalıştırılır. Kaldırılan sayfaların eski adresleri
`site/404.html` içinden yeni yerlerine yönlendirilir.

Bu resmî bir ders sitesi değildir ve ders slaytlarını içermez; anlatımlar yeniden yazılmıştır. Tarih ve kurallar için
ders platformunu ve izlenceyi esas alın. Site statiktir, bağımlılığı yoktur; hiçbir veri tarayıcıdan çıkmaz
(“çalıştım” işaretleri, yazılan cevaplar ve alıştırma skoru yalnız tarayıcının yerel deposunda).

## Geliştirme

Komutlar, yayın ve ortak kod için depo kökündeki [README](../../README.md). Sayfalar `site/machine-learning/` altındadır:

| Yol | İçerik |
|---|---|
| `w1-intro.html` … `w12-rl.html` | hafta sayfaları (`.en.html`: İngilizce) |
| `js/nav.js`, `layout.js` | site haritası; bu derse özgü sayfa parçaları (“çalıştım” işaretleri, İngilizce karşılıklar) |
| `js/widgets.js`, `interactive.js` | araçlar ve alıştırma üreteci (`<div data-widget="…">`) |
| `js/figures.js`, `guides.js` | açıklayıcı çizimler; her aracın kullanım kutusu |
| `js/glossary-data.js` | terimler ve tanımları |
| `js/lib/ml.js` | hesaplar (DOM yok, `test/ml.test.mjs` ile denetlenir) |
| `js/lib/tex.js` | formüller: sayfalardaki `\( … \)` derlemede dizilir |
