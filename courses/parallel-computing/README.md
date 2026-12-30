# Paralel Hesaplama: ders notları ve sınav hazırlığı

BİL 455/533 Paralel Hesaplama için iki dilli (Türkçe/İngilizce) etkileşimli bir çalışma sitesi. Ders
slaytlarını (Lecture 1–8), alıştırmaları ve ders notlarını sırasıyla izler.

**Site:** https://ysoktar.github.io/courses/parallel-computing/ (İngilizcesi: `/en/`)

## İçerik

| Bölüm | Sayfalar |
|---|---|
| Başlangıç | genel bakış, sözlük (sayfalardaki altı kesikli çizili terimler buraya bağlanır) |
| Lecture 1–3 | çok çekirdekli sistemler ve performans yasaları, PCAM ve program desenleri, C++ thread'leri ve senkronizasyon |
| Lecture 4–8 (CUDA) | GPU ve SIMT, indeksleme ve warp'lar, tiling, bellek türleri, texture, coalescing ve transpose, hata kontrolü ve dallanma, reduction, warp shuffle, stream'ler ve managed bellek |
| Ek A · GPU algoritmaları | scan, compaction ve histogram, sıralama, stencil, seyrek matris, Monte Carlo (slaytların ötesi) |
| Ek B · Gerçek bir uygulama | GPU'ya değer mi (maliyet hesabı), hata ayıklama ve profil, kütüphaneler, birden fazla GPU (slaytların ötesi) |
| Pratik ve sınav hazırlığı | indeks ve coalescing lab, hesap soruları ve formüller, CUDA tekrarı ve zor sorular, kod yazmalı deneme sınavı, A4 kopya kâğıdı (CUDA), geçmiş sınavlar |

Her ders birkaç alt sayfadan oluşur. Her alt sayfa yazarak çözülen sorular ve kısa bir testle biter, her dersin son sayfası da özet ve açık
uçlu sorulardır. Sınav hazırlığında her türden yalnızca bir sayfa var; tarihli bilgiler (hangi sınavda ne çıktı,
sınavın biçimi) yalnızca **Geçmiş sınavlar** sayfasında bulunur.

## Özellikler

- **Arama**: sağ üstteki düğme, `/` ya da `Ctrl+K` bütün sayfalarda, bölüm başlıklarında ve sözlükte arar. Türkçe
  karakterler ve büyük/küçük harf fark etmez.
- **Etkileşimli araçlar**: Amdahl, halo, race condition, thread–matris indeksi, tiled matmul, pitch, coalescing, bank,
  transpose, bariyer; kodla bağlantılı vurgulama.
- **Kod çalıştırma**: aşağıya bakın.
- **Çevrimdışı**: site bir kez açıldıktan sonra uygulama olarak yüklenebilir ve internetsiz çalışır. Ana sayfadaki
  bağlantıdan bütün site ZIP olarak indirilebilir; açıp `index.html`'e çift tıklamak yeter.
- **İki dil**: EN/TR düğmesi aynı sayfanın diğer dildeki hâline, aynı bölüme gider.
- **Eski adresler**: adı değişen sayfaların eski adresleri (ör. `final-calc.html`) 404 sayfası üzerinden yeni adrese
  yönlenir.

## Kodları çalıştırma

Sitedeki her kod bloğu `site/parallel-computing/code/` altındaki tam bir programa bağlıdır (blokta gösterilen kod programda satır satır
vardır; testler bunu kontrol eder). ▶ Çalıştır düğmesi programı **sayfayı görüntüleyen bilgisayarda** derleyip
çalıştırır: `site/parallel-computing/tools/runner.py` (Python 3, bağımlılıksız) indirilip `python3 runner.py` ile başlatılır;
127.0.0.1:7457'yi dinler ve sadece sitenin kendi isteklerini kabul eder. C/C++ `g++`/`clang++` ile CPU'da, CUDA `nvcc`
ile GPU'da çalışır. ✎ Düzenle ile kaynak, derleyici bayrakları ve program argümanları değiştirilebilir.

## Geliştirme

Komutlar, yayın ve ortak kod için depo kökündeki [README](../../README.md). A4 kopya kâğıdı
`scripts/cheatsheet/cards.mjs` dosyasından üretilir: `npm run cheatsheet`. Güncel değilse `npm test` hata verir.

### Yeni sayfa eklemek

1. `site/parallel-computing/js/nav.js` içindeki `NAV` listesine `{ id, title, title_en, ... }` girdisini ekleyin.
2. `site/parallel-computing/<id>.html` ve `site/parallel-computing/en/<id>.html` dosyalarını mevcut bir sayfadan kopyalayıp `data-page="<id>"` verin. İki
   dilde h2/h3 başlıkları, sınama soruları ve araçlar aynı sayıda olmalı (testler kontrol eder).
3. Kod bloğu ekliyorsanız `data-run` ile `site/parallel-computing/code/` altındaki bir programa bağlayın.
4. `npm test`.

Bir sayfanın adını değiştirirseniz eski adını `site/404.html` içindeki `MOVED` listesine ekleyin.

## Yerleşim

| Yol | İçerik |
|---|---|
| `site/parallel-computing/*.html`, `site/parallel-computing/en/*.html` | Türkçe ve İngilizce sayfalar (aynı dosya adları) |
| `site/parallel-computing/js/nav.js`, `layout.js` | site haritası; bu derse özgü sayfa parçaları (kod kutuları, ders adımları) |
| `site/parallel-computing/js/widgets.js`, `learning-widgets.js` | etkileşimli araçlar |
| `site/parallel-computing/js/pattern-model.js`, `pattern-widgets.js` | GPU algoritması sayfalarının hesapları ve şekilleri |
| `site/parallel-computing/js/glossary-data.js` | sözlük: terimler, tanımlar, sayfalarda eşleşme kalıpları |
| `site/parallel-computing/js/mock-exam*.js`, `exam-*.js` | deneme sınavı ve lab |
| `site/parallel-computing/code/` | sayfalardaki kod bloklarının tam programları |
| `scripts/cheatsheet/` | kopya kâğıdı üreticisi |
| `test/`, `journeys.mjs` | testler ve gerçek tarayıcıda gezme adımları |
