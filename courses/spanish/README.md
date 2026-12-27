# İspanyolca 001–004 çalışma sitesi

Türkçe anlatımlı çalışma sitesi: [Siteyi aç](https://ysoktar.github.io/courses/spanish/).

- Kronolojik konu anlatımları (001 temelleri, 002'nin 11 haftası): her derste adım adım anlatım, çekim tabloları, sık yapılan hatalar ve o konuya ait defter ve slayt örneklerinin tamamı.
- **Defter notları:** ders defterinin 54 sayfası metne aktarıldı; kurallar, tablolar ve her cümlenin Türkçesi. Defterdeki hatalar düzeltildi ve “Dikkat” kutularında belirtildi. Fotoğraflar yayımlanmaz.
- **Slayt notları:** “002 semana 1–11” sunumlarında olup defterde olmayan içerik: kültür kutuları (tapas, öğün saatleri), diyaloglar, ek fiil tabloları ve alıştırmaların cevap anahtarı.
- **İSP 003 ve 004 (A2):** 43 ders, Nuevo Prisma A2’nin (Edinumen, 2013) ünite sırasıyla; 12 ünitenin her biri için iki kelime grubu ve bir yazma görevi (003 = Ünite 1–6, 004 = Ünite 7–12). Anlatım ve alıştırmalar özgündür, kitap metni yoktur. Slaytlar gelince güncellenecek.
- **Kitap üniteleri:** Nuevo Prisma A1 (Edición ampliada) ve Nuevo Prisma A2 ünite haritası, her ünitenin sitedeki dersleriyle. Kitabın metni yer almaz.
- **Hafta 9:** pretérito perfectonun kuruluşu (haber + participio, düzensiz participiolar, dönüşlüler), zaman belirteçleri, Lucía’nın günü ve diyalog; alıştırmaların cevapları.
- **Hafta 10:** pretérito perfecto (ya / todavía no, Madrid), pretérito indefinido (düzenli, dönüşlü, zaman belirteçleri) ve düzensiz indefinido fiillerinin beş grubu; slayttaki alıştırmaların cevap anahtarı.
- **Hafta 11:** Prisma A1 Ünite 12 “Por Andalucía en primavera”: Iria’nın gezi blogu, indefinido biçimlerinin sınıflandırılması, zaman belirteçlerinin sırası ve “¿Qué hiciste el verano pasado?” yazma görevi (örnek metinle).
- **Son konular (slayt bekleniyor):** nesne zamirleri, işaret sözcükleri, karşılaştırma ve üstünlük; genel dil bilgisine dayanır, slayt gelince güncellenecek.
- **Dersler:** kurs seçici (001–004), kurs ilerlemesi, sıradaki ders ve hafta/gruplara atlama. Ders sayfasında bölüm şeridi (telefonda üstte, masaüstünde yanda), okuma çubuğu, bütün örnek cümleler, hatırlama alıştırması ve “Tamamladım, sıradakine geç”.
- **Fiil çekimleri:** “Tek fiil” görünümü seçilen fiilin her zamanını kendi küçük tablosunda verir; “Tüm fiiller” görünümü seçilen zamanı bütün fiillerle gösterir. Zamanların öğretildiği kurs etiketlidir; kurs seçilince yalnızca o kursa kadar öğrenilen çekimler görünür.
- **Gramer kuralları:** her konu açılır satırda: kurallar, sık yapılan hatalar (✗ → ✓) ve ipucu. Kurs seçici, bütün kurslarda arama, “Hepsini aç”.
- **Kelimeler:** konu gruplu liste (Türkçeyi gizleme) ve karıştırılabilen kartlar. **Test:** kurs, ders ya da yanlışlar; klavye kısayolları (A–D / 1–4, Enter). **Yazma:** taslak kendiliğinden kaydedilir.
- **Telefon:** alt gezinme çubuğu, kaydırınca beliren sayfa adı, dar ekrana sığmayan tablolarda satır kartları. Ana ekrana eklenebilir (PWA); çevrimdışı da açılır.
- İlerleme, test sonuçları ve yazma taslakları yalnızca tarayıcıda saklanır. Sitenin harici bağlantısı veya izleme kodu yoktur.

## Geliştirme

Komutlar, yayın ve ortak kod için depo kökündeki [README](../../README.md). Dosyalar `site/spanish/` altındadır:

| Dosya | Görev |
| --- | --- |
| `content.js` | Dersler, fiiller, kelimeler, sorular, yazma görevleri |
| `notebook.js` | Defter notları (sayfa numaralarıyla) |
| `slides.js` | Slayt notları (hafta numaralarıyla) |
| `conjugations.js` | Çekim motoru: 10 zamanın biçimleri (indefinido, imperfecto, futuro, condicional, subjuntivo, emirler…) ve düzensiz participiolar |
| `lessons-detail.js` | Derslerin ayrıntılı anlatımı ve her derse bağlı defter/slayt notları |
| `conjugation-table.js` | Çekim tablolarını tanır; düzensiz kısmı, eki, zamiri ve haber’i işaretler |
| `learning.js` | Test oturumu, kişisel tekrar ve hatırlama karşılaştırması |
| `app.js`, `index.html`, `styles.css` | Arayüz |

İçerik testleri `test/`, gerçek tarayıcıda gezme adımları (320 px, kontrast, klavye, test çözme, çevrimdışı) `journeys.mjs` içindedir.
