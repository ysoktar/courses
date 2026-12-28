# PSİ 103 Psikolojiye Giriş: etkileşimli ders çalışma sitesi

Psikolojiye girişin 43 konusu, Türkçe ve İngilizce. Her konu gündelik bir soruyla açılır, kavramı bir deneyle anlatır, yeni
bir olaya uygular ve kısa sınama ile biter. Klasik deneylerin çoğu sayfada denenebilir. Terimler sınavdaki gibi İngilizceleriyle verilir.

| Sayfa | İçerik |
|---|---|
| 1–8. konular | psikoloji nedir, tarih, bakış açıları; araştırma süreci, deney, korelasyon, ölçme, etik |
| 9–15. konular | evrim ve kalıtım, nöron, sinaps, sinir sistemi, beyin ve onu inceleme yolları |
| 16–22. konular | duyum ve algı: eşikler, görme, işitme, dikkat, gruplama, derinlik, tanıma |
| 23–29. konular | öğrenme: klasik ve edimsel koşullanma, tarifeler, bilişsel ve gözlemsel öğrenme |
| 30–36. konular | bellek: çalışma belleği, geri getirme, unutma, çalışma yöntemleri, kavramlar, beyin |
| 37–39. konular | bilinç ve uyku, dil, problem çözme ve karar |
| 40–43. konular | zihin ve makine: Çin odası, Elman ağı, derin ağlar, failler |
| Psikoloji laboratuvarı | kendinizde yapabileceğiniz deneyler ve küçük bir rapor kalıbı |
| Alıştırma | soru üreteci, vaka soruları, süreli iki deneme sınavı |
| Başvuru | kim ne yaptı, sözlük |

## Files

```
site/psychology/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/method.js              correlation, random assignment, heritability, signal detection, error consistency
  js/lib/neuron.js, brain.js    a leaky neuron and what drugs do at a synapse; the regions of the brain map
  js/lib/learning.js            conditioning (Rescorla–Wagner), extinction with recovery, schedules of reinforcement
  js/lib/memory.js              savings, spaced review, word lists
  js/lib/network.js             a small recurrent network, trained in the page
  js/sets.js                    the cards of the matching and sorting tools
  js/tools/*.js                 the tools
  js/drills/*.js, js/drill-data.js, js/mock-data.js, js/glossary-data.js
courses/psychology/test/        tests; journeys.mjs: walk-throughs in a browser
```

The curves come from simple models and say so on the page. The experiments demonstrate an effect; they do not assess anyone.
