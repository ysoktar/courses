// The question types of the practice generator. The answer comes from the formula of the solution; `check` works the same number
// out another way (raw data, the procedures of the tools, an integral, the distribution itself), and the tests compare the two.
import { t } from "../../shared/js/ui.js";
import { G, choose as oneOf } from "../../shared/js/questions.js";
import { fmt } from "../../shared/js/stats/plot.js";
import * as D from "../../shared/js/stats/dist.js";
import { integral } from "../../shared/js/stats/num.js";
import * as S from "./lib/describe.js";
import * as I from "./lib/infer.js";
import { fit, slopeTest, spearman } from "./lib/regress.js";

const n4 = (x) => fmt(x, 4), n5 = (x) => fmt(x, 5), T = (tr, en) => t(tr, en), sq = Math.sqrt, Z = D.normal(0, 1), up = (d, a) => D.quantile(d, 1 - a);
/** With a fixed number of decimals, as in a table. */
const dec = (x, k = 3) => { const v = x.toFixed(k).replace("-", "−"); return t(v.replace(".", ","), v); };
const list = (x) => x.map((v) => n5(v)).join("; "), pct = (p) => t(`%${n4(100 * p)}`, `${n4(100 * p)}%`), sgn = (x) => (x < 0 ? `(${n5(x)})` : n5(x));
/** A number; the last step is work = answer. */
const value = (q, answer, steps, work, check, unit = "") => ({ q, answer, unit, tol: Math.abs(answer) < 40 ? 0.015 : 0.4 / Math.abs(answer), tolAbs: 0.0006, steps: [...steps, `${work} = ${n5(answer)}${unit ? ` ${unit}` : ""}`], check });
const whole = (q, answer, steps, work, check) => ({ q, answer, unit: "", tol: 0, steps: [...steps, `${work} = ${answer}`], check });
const choose = (r, q, right, wrong, steps) => oneOf(r, q, undefined, right, wrong, steps);
/** Facts: [question tr, en, right, wrong options, why tr, why en]; an option is a string or [tr, en]. */
const facts = (rows, ask = "", askE = "") => (r) => { const [q, e, right, wrong, why, whyE] = r.pick(rows), say = (o) => (Array.isArray(o) ? t(...o) : o); return choose(r, t(`${q} ${ask}`, `${e} ${askE}`).trim(), say(right), wrong.map(say), [t(why, whyE)]); };
const claims = (rows) => (r) => { const [q, e, yes, why, whyE] = r.pick(rows), o = [T("doğru", "true"), T("yanlış", "false")]; return { q: t(`Doğru mu? ${q}`, `True or false? ${e}`), options: o, answer: yes ? 0 : 1, steps: [t(why, whyE), yes ? o[0] : o[1]] }; };
/** The decision of a test: the statistic and the verdict, next to a wrong statistic. */
const verdict = (r, q, name, stat, bad, reject, steps) => { const say = (s, no) => `${name} = ${dec(s)}, ${no ? t("H₀ reddedilir", "reject H₀") : t("H₀ reddedilmez", "do not reject H₀")}`; return choose(r, q, say(stat, reject), [say(stat, !reject), say(bad, reject), say(bad, !reject)], steps); };
const some = (r, n, lo, hi, step = 1) => Array.from({ length: n }, () => r.num(lo, hi, step));
/** Grouped data with a peak inside: { rows, text } */
const table = (r) => { const w = r.pick([5, 10, 20]), a = r.pick([0, 10, 20, 50]), f = [r.num(2, 6, 1), r.num(7, 12, 1), r.num(14, 20, 1), r.num(5, 11, 1), r.num(1, 4, 1)], rows = f.map((v, i) => ({ a: a + i * w, b: a + (i + 1) * w, f: v })); return { rows, w, N: S.grouped.n(rows), text: rows.map((q) => `${q.a}–${q.b}: ${q.f}`).join("; ") }; };
const NOTE = () => T("Sınıflar a ≤ x < b.", "Classes a ≤ x < b."), SIDES = [["≠", "two"], [">", "more"], ["<", "less"]];
/** What to compare with, in words */
const limit = (name, d, side, a) => (side === "two" ? `|${name}| > ${dec(up(d, a / 2), 3)}` : side === "more" ? `${name} > ${dec(up(d, a), 3)}` : `${name} < −${dec(up(d, a), 3)}`);

const TYPES = [
  // ---- 1 data
  G("data", "Ölçme düzeyi", "Level of measurement", facts([
    ["Bir kafede verilen siparişlerin türü (çay, kahve, su).", "The kind of drink ordered in a café (tea, coffee, water).", ["sınıflayıcı", "nominal"], [["sıralayıcı", "ordinal"], ["aralıklı", "interval"], ["oranlı", "ratio"]], "Yalnız ad var; sıralamanın anlamı yok.", "Only names; an order has no meaning."],
    ["Bir uygulamanın 1–5 yıldızlı değerlendirmesi.", "The 1–5 star rating of an app.", ["sıralayıcı", "ordinal"], [["sınıflayıcı", "nominal"], ["aralıklı", "interval"], ["oranlı", "ratio"]], "Sıra var ama 1 ile 2 arası, 4 ile 5 arasına eşit olmayabilir.", "There is an order, but the step from 1 to 2 need not equal that from 4 to 5."],
    ["Celsius cinsinden sıcaklık.", "Temperature in degrees Celsius.", ["aralıklı", "interval"], [["sınıflayıcı", "nominal"], ["sıralayıcı", "ordinal"], ["oranlı", "ratio"]], "Farklar anlamlı, ama 0 °C “sıcaklık yok” demek değil; 20 °C, 10 °C'nin iki katı değil.", "Differences make sense, but 0 °C is not “no temperature”; 20 °C is not twice 10 °C."],
    ["Bir paketin kütlesi.", "The mass of a parcel.", ["oranlı", "ratio"], [["sınıflayıcı", "nominal"], ["sıralayıcı", "ordinal"], ["aralıklı", "interval"]], "Gerçek bir sıfır var: 4 kg, 2 kg'ın iki katıdır.", "There is a true zero: 4 kg is twice 2 kg."],
    ["Posta kodları.", "Postal codes.", ["sınıflayıcı", "nominal"], [["sıralayıcı", "ordinal"], ["aralıklı", "interval"], ["oranlı", "ratio"]], "Rakamla yazılsalar da birer addır; ortalamaları anlamsızdır.", "Written in digits, yet they are names; their mean is meaningless."],
    ["Takvim yılı.", "The calendar year.", ["aralıklı", "interval"], [["sınıflayıcı", "nominal"], ["sıralayıcı", "ordinal"], ["oranlı", "ratio"]], "Fark anlamlı (10 yıl sonra), oran anlamsız: sıfır yılı seçilmiş bir başlangıçtır.", "Differences make sense (10 years later), ratios do not: year zero was a choice."],
    ["Bitirme derecesi (birinci, ikinci, üçüncü).", "Finishing place (first, second, third).", ["sıralayıcı", "ordinal"], [["sınıflayıcı", "nominal"], ["aralıklı", "interval"], ["oranlı", "ratio"]], "Kimin önde olduğunu söyler, ne kadar önde olduğunu söylemez.", "It tells who is ahead, not by how much."],
  ], "Ölçme düzeyi?", "The level of measurement?")),
  G("data", "Örnekleme yöntemi", "Way of sampling", facts([
    ["Her fakülteden, öğrenci sayısıyla orantılı sayıda kişi kurayla seçiliyor.", "From each faculty people are drawn by lot, in proportion to its size.", ["tabakalı", "stratified"], [["küme", "cluster"], ["sistematik", "systematic"], ["basit rastgele", "simple random"]], "Önce tabaka, sonra her tabakadan rastgele seçim.", "First strata, then a random draw from every stratum."],
    ["Kurayla 6 apartman seçiliyor ve içlerindeki herkese soruluyor.", "Six buildings are drawn by lot and everyone in them is asked.", ["küme", "cluster"], [["tabakalı", "stratified"], ["sistematik", "systematic"], ["basit rastgele", "simple random"]], "Kurayla seçilen kişi değil, bütün bir küme.", "What is drawn is not a person but a whole cluster."],
    ["Banttan çıkan her 40. ürün denetleniyor; ilki ilk 40 içinden kurayla.", "Every 40th item on the belt is inspected; the first is drawn from the first 40.", ["sistematik", "systematic"], [["tabakalı", "stratified"], ["küme", "cluster"], ["basit rastgele", "simple random"]], "Rastgele bir başlangıç, sonra sabit adım.", "A random start, then a constant step."],
    ["Bütün üyelerin listesinden bilgisayar 200 numara çekiyor.", "A computer draws 200 numbers from the list of all members.", ["basit rastgele", "simple random"], [["tabakalı", "stratified"], ["küme", "cluster"], ["sistematik", "systematic"]], "200 kişilik her grup eşit olasıdır.", "Every group of 200 is equally likely."],
    ["Bir site, ziyaretçilerinden isteyenlerin doldurduğu anketi yayımlıyor.", "A site publishes a poll filled in by those visitors who felt like it.", ["rastgele değil: gönüllüler", "not random: volunteers"], [["basit rastgele", "simple random"], ["küme", "cluster"], ["sistematik", "systematic"]], "Kimin katılacağını kura değil, isteyen belirliyor; güçlü görüşü olanlar fazla görünür.", "Not a lot but the willing decide who takes part; strong opinions are over-represented."],
    ["Bir firma, en kolay ulaştığı kendi çalışanlarına soruyor.", "A firm asks its own staff, as they are easiest to reach.", ["rastgele değil: kolayda", "not random: convenience"], [["tabakalı", "stratified"], ["küme", "cluster"], ["basit rastgele", "simple random"]], "Seçilme olasılıkları bilinmiyor.", "The probabilities of being chosen are unknown."],
  ], "Bu hangi örneklemedir?", "What kind of sampling is this?")),
  G("data", "Parametre mi, istatistik mi?", "Parameter or statistic?", claims([
    ["Örneklem ortalaması bir istatistiktir.", "The sample mean is a statistic.", true, "Yalnız örneklemden hesaplanır; örneklem değişince değişir.", "It is computed from the sample alone; another sample gives another value."],
    ["Bir parametre, örneklem büyüdükçe değişir.", "A parameter changes as the sample grows.", false, "Parametre ana kütlenin sabit sayısıdır; değişen onun tahminidir.", "A parameter is a fixed number of the population; what changes is its estimate."],
    ["Bir ülkedeki bütün hanelerin ortalama büyüklüğü bir parametredir.", "The mean size of all households of a country is a parameter.", true, "Bütün ana kütleden hesaplanır.", "It is computed from the whole population."],
    ["Çok büyük bir örneklem, yanlı seçimi düzeltir.", "A very large sample cures biased selection.", false, "Büyüklük yalnız rastgele hatayı küçültür; yanlılık aynı kalır.", "Size reduces only the random error; the bias stays."],
    ["Tam sayımda örnekleme hatası yoktur.", "A census has no sampling error.", true, "Herkes ölçüldü. Ölçme hatası ise hâlâ olabilir.", "Everybody was measured. There may still be errors of measurement."],
    ["Örneklemde 400 kişiden 90'ı evet dedi; 0,225 bir parametredir.", "In a sample 90 of 400 said yes; 0.225 is a parameter.", false, "Örneklemden hesaplandı: istatistik, p.", "It was computed from a sample: a statistic, p."],
  ])),
  // ---- 2 frequency
  G("frequency", "Kaç sınıf, ne genişlikte?", "How many classes, how wide?", (r) => {
    const n = r.num(24, 90, 1), lo = r.num(10, 60, 1), R = r.num(21, 95, 1), m = Math.ceil(sq(n) - 1e-9), c = Math.ceil(R / m - 1e-9);
    return whole(t(`${n} tam sayının en küçüğü ${lo}, en büyüğü ${lo + R}. √n kuralıyla sınıf sayısını yukarı yuvarlayın. Tam sayı olarak en küçük sınıf genişliği (c ≥ R/m)?`, `The smallest of ${n} whole numbers is ${lo}, the largest ${lo + R}. Round the number of classes from the √n rule up. The smallest whole class width (c ≥ R/m)?`), c, [`R = ${lo + R} − ${lo} = ${R}`, `m ≥ √${n} = ${fmt(sq(n), 3)} → m = ${m}`, `c ≥ ${R}/${m} = ${fmt(R / m, 3)}`], "c", () => { let k = 1; while (k * m < R) k++; return k; });
  }),
  G("frequency", "Göreli ve birikimli frekans", "Relative and cumulative frequency", (r) => {
    const g = table(r), i = r.num(1, 3, 1), k = r.pick(["rel", "cum", "above"]), f = g.rows.map((q) => q.f), below = S.total(f.slice(0, i)), x = { rel: f[i], cum: below + f[i], above: g.N - below - f[i] }[k], q = g.rows[i];
    const ask = { rel: [`${q.a}–${q.b} sınıfının göreli frekansı?`, `The relative frequency of the class ${q.a}–${q.b}?`], cum: [`Verilerin ne kadarı ${q.b}'den küçük (oran olarak)?`, `What share of the data is below ${q.b}?`], above: [`Verilerin ne kadarı ${q.b} ya da daha büyük (oran olarak)?`, `What share of the data is ${q.b} or more?`] }[k];
    return value(t(`${g.text}. ${NOTE()} ${ask[0]}`, `${g.text}. ${NOTE()} ${ask[1]}`), x / g.N, [`N = ${f.join(" + ")} = ${g.N}`, k === "rel" ? t(`Sınıfın frekansı ${x}`, `The class has ${x}`) : `${(k === "cum" ? f.slice(0, i + 1) : f.slice(i + 1)).join(" + ")} = ${x}`], `${x}/${g.N}`, () => { const all = g.rows.flatMap((c) => Array(c.f).fill((c.a + c.b) / 2)); return all.filter((v) => (k === "rel" ? v >= q.a && v < q.b : k === "cum" ? v < q.b : v >= q.b)).length / all.length; });
  }),
  G("frequency", "Sınıfı bulmak", "Finding the class", (r) => {
    const a = r.num(0, 50, 5), c = r.pick([4, 5, 8, 10]), i = r.num(1, 4, 1), edge = r.pick([0, 1]), v = a + i * c + (edge ? 0 : r.num(1, c - 1, 1)), say = (k) => `${a + k * c}–${a + (k + 1) * c}`;
    return choose(r, t(`Sınıflar ${a} değerinden başlıyor, genişlik ${c}, kural a ≤ x < b. ${v} hangi sınıfta sayılır?`, `The classes start at ${a}, width ${c}, rule a ≤ x < b. In which class does ${v} count?`), say(i), [say(i - 1), say(i + 1), say(i + 2)], [edge ? T("Sınırdaki değer, başladığı sınıfa yazılır.", "A value on the border goes into the class that starts there.") : `${a + i * c} ≤ ${v} < ${a + (i + 1) * c}`]);
  }),
  // ---- 3 charts
  G("charts", "Eşit olmayan sınıflar", "Unequal classes", (r) => {
    const w = r.pick([5, 10]), k = r.pick([2, 3, 4]), a = r.num(0, 40, 10), f1 = r.num(12, 30, 1), f2 = k * r.num(4, 12, 1), ask = r.pick([0, 1]);
    const q0 = t(`Bir histogramda ${a}–${a + w} sınıfında ${f1}, ${a + w}–${a + w + k * w} sınıfında ${f2} gözlem var.`, `In a histogram the class ${a}–${a + w} holds ${f1} observations, the class ${a + w}–${a + w + k * w} holds ${f2}.`);
    return ask ? value(`${q0} ${T("Birinci çubuğun boyu, ikincinin kaç katı olmalı?", "How many times as tall as the second bar must the first be?")}`, f1 / (f2 / k), [T("Boy = frekans/genişlik: alan frekansı göstermeli.", "Height = frequency/width: the area must show the frequency."), `${f1}/${w} ; ${f2}/${k * w}`], `(${f1}/${w})/(${f2}/${k * w})`, () => (f1 * k * w) / (w * f2))
      : value(`${q0} ${T("İkinci çubuğun boyu (frekans/genişlik) nedir?", "The height of the second bar (frequency/width)?")}`, f2 / (k * w), [t(`Genişlik: ${k * w}`, `Width: ${k * w}`)], `${f2}/${k * w}`);
  }),
  G("charts", "Daire grafiğinin açısı", "The angle in a pie chart", (r) => {
    const f = some(r, 4, 5, 45, 1), i = r.num(0, 3, 1), N = S.total(f), nm = [["A", "B", "C", "D"][i]];
    return value(t(`Dört grubun büyüklükleri A: ${f[0]}, B: ${f[1]}, C: ${f[2]}, D: ${f[3]}. Daire grafiğinde ${nm} diliminin açısı kaç derece?`, `Four groups have the sizes A: ${f[0]}, B: ${f[1]}, C: ${f[2]}, D: ${f[3]}. The angle of slice ${nm} in a pie chart, in degrees?`), (360 * f[i]) / N, [`N = ${N}`], `360·${f[i]}/${N}`, () => 360 - S.total(f.filter((_, k) => k !== i).map((v) => (360 * v) / N)), "°");
  }),
  G("charts", "Hangi grafik?", "Which chart?", facts([
    ["500 siparişin teslim süresinin dağılımı.", "The distribution of the delivery times of 500 orders.", ["histogram", "histogram"], [["çubuk grafiği", "bar chart"], ["saçılım grafiği", "scatter plot"], ["daire grafiği", "pie chart"]], "Sürekli tek bir değişken: sınıflar ve alanlar.", "One continuous variable: classes and areas."],
    ["Beş şubenin satış sayılarının karşılaştırılması.", "Comparing the sales of five branches.", ["çubuk grafiği", "bar chart"], [["histogram", "histogram"], ["saçılım grafiği", "scatter plot"], ["kutu grafiği", "box plot"]], "Kategoriler: çubuklar ayrık durur, sıraları değişebilir.", "Categories: the bars stand apart and may be reordered."],
    ["Evlerin alanı ile fiyatı arasındaki ilişki.", "The link between the area and the price of homes.", ["saçılım grafiği", "scatter plot"], [["histogram", "histogram"], ["daire grafiği", "pie chart"], ["çubuk grafiği", "bar chart"]], "İki sürekli değişken: her ev bir nokta.", "Two continuous variables: each home is a point."],
    ["Altı sınıfın not dağılımını tek bakışta yan yana koymak.", "Putting the grades of six classes side by side at a glance.", ["kutu grafikleri", "box plots"], [["altı daire grafiği", "six pie charts"], ["tek bir histogram", "a single histogram"], ["saçılım grafiği", "scatter plot"]], "Kutu, merkezi ve yayılımı az yerde gösterir.", "A box shows centre and spread in little space."],
    ["Bir kentin aylık ortalama sıcaklığının on yıllık seyri.", "Ten years of a city's monthly mean temperature.", ["çizgi grafiği", "line chart"], [["daire grafiği", "pie chart"], ["histogram", "histogram"], ["kutu grafiği", "box plot"]], "Zaman yatay eksende; ardışık noktalar birleştirilir.", "Time on the horizontal axis; consecutive points are joined."],
    ["Bir bütçenin üç kaleme bölünüşü.", "The split of a budget into three parts.", ["daire grafiği", "pie chart"], [["histogram", "histogram"], ["saçılım grafiği", "scatter plot"], ["kutu grafiği", "box plot"]], "Az sayıda parça ve anlamlı bir bütün.", "A few parts and a meaningful whole."],
  ], "En uygun grafik?", "The best chart?")),
  // ---- 4 center
  G("center", "Eksik değer", "The missing value", (r) => {
    const x = some(r, 4, 5, 30, 1), m = r.num(12, 24, 1), v = 5 * m - S.total(x); if (v < 1 || v > 60) return value(t(`${list(x)} sayılarının ortalaması?`, `The mean of ${list(x)}?`), S.mean(x), [`Σx = ${S.total(x)}`], `${S.total(x)}/4`, () => x.reduce((a, b) => a + b / 4, 0));
    return whole(t(`Beş sayının ortalaması ${m}. Dördü ${list(x)}. Beşincisi?`, `Five numbers have the mean ${m}. Four of them are ${list(x)}. The fifth?`), v, [`Σx = 5·${m} = ${5 * m}`], `${5 * m} − ${S.total(x)}`, () => { let k = 0; while (S.mean([...x, k]) < m - 1e-9) k++; return k; });
  }),
  G("center", "Medyan", "The median", (r) => {
    const x = some(r, r.pick([7, 8, 9, 10]), 2, 40, 1), a = S.sorted(x), n = x.length, h = n >> 1;
    return value(t(`Medyan: ${list(x)}`, `The median: ${list(x)}`), S.median(x), [t(`Sıralı: ${list(a)}`, `In order: ${list(a)}`), n % 2 ? t(`n = ${n} tek: ${h + 1}. değer`, `n = ${n} is odd: value number ${h + 1}`) : t(`n = ${n} çift: ${h}. ve ${h + 1}. değerin ortası`, `n = ${n} is even: halfway between values ${h} and ${h + 1}`)], n % 2 ? "M" : `(${a[h - 1]} + ${a[h]})/2`, () => { const at = [...a]; while (at.length > 2) { at.pop(); at.shift(); } return S.mean(at); });
  }),
  G("center", "Sınıflandırılmış veride ortalama", "The mean of grouped data", (r) => {
    const g = table(r), mid = g.rows.map((q) => (q.a + q.b) / 2), s = S.total(g.rows.map((q, i) => q.f * mid[i]));
    return value(t(`${g.text}. Aritmetik ortalama?`, `${g.text}. The arithmetic mean?`), s / g.N, [t(`Sınıf ortaları: ${list(mid)}`, `Class midpoints: ${list(mid)}`), `Σfm = ${n5(s)}, N = ${g.N}`], `${n5(s)}/${g.N}`, () => S.mean(g.rows.flatMap((q, i) => Array(q.f).fill(mid[i]))));
  }),
  G("center", "Sınıflandırılmış veride medyan", "The median of grouped data", (r) => {
    const g = table(r), m = S.grouped.median(g.rows);
    return value(t(`${g.text}. Medyan (sınıf içinde düzgün dağıldığı varsayılıyor)?`, `${g.text}. The median (assuming an even spread inside the class)?`), m.value, [`N/2 = ${n5(g.N / 2)}`, t(`Medyan sınıfı ${m.L}–${m.L + m.c}: altında ${m.d} gözlem var, içinde ${m.f}`, `Median class ${m.L}–${m.L + m.c}: ${m.d} observations below it, ${m.f} inside`)], `${m.L} + (${m.c}/${m.f})·(${n5(g.N / 2)} − ${m.d})`, () => { const F = (x) => S.total(g.rows.map((q) => q.f * Math.min(1, Math.max(0, (x - q.a) / (q.b - q.a))))); let lo = g.rows[0].a, hi = g.rows.at(-1).b; for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if (F(x) < g.N / 2) lo = x; else hi = x; } return lo; });
  }),
  G("center", "Sınıflandırılmış veride mod", "The mode of grouped data", (r) => {
    const g = table(r), m = S.grouped.mode(g.rows);
    return value(t(`${g.text}. Mod: L + f₊/(f₋ + f₊)·c?`, `${g.text}. The mode: L + f₊/(f₋ + f₊)·c?`), m.value, [t(`En yüksek sınıf ${m.L}–${m.L + m.c}; önceki sınıf f₋ = ${m.before}, sonraki f₊ = ${m.after}`, `The tallest class is ${m.L}–${m.L + m.c}; before it f₋ = ${m.before}, after it f₊ = ${m.after}`)], `${m.L} + ${m.after}/(${m.before} + ${m.after})·${m.c}`);
  }),
  G("center", "Merkez ölçülerinin davranışı", "How the centres behave", claims([
    ["Sağa çarpık veride ortalama genellikle medyandan büyüktür.", "In right-skewed data the mean usually exceeds the median.", true, "Uzun kuyruk ortalamayı kendine çeker, medyanı çekmez.", "The long tail pulls the mean, not the median."],
    ["En büyük değer on katına çıkarsa medyan değişir (n ≥ 3).", "If the largest value grows tenfold, the median changes (n ≥ 3).", false, "Medyan yalnız sıraya bakar.", "The median looks only at the order."],
    ["Her değere 5 eklenirse ortalama, medyan ve mod 5 artar.", "Adding 5 to every value raises mean, median and mode by 5.", true, "Bütün veri kayar.", "All the data shift."],
    ["Ortalamadan sapmaların toplamı sıfırdır.", "The deviations from the mean add up to zero.", true, "Σ(x − x̄) = Σx − n·x̄ = 0.", "Σ(x − x̄) = Σx − n·x̄ = 0."],
    ["İki sınıfın ortalaması 60 ve 80 ise birleşik ortalama 70'tir.", "If two classes have means 60 and 80, the overall mean is 70.", false, "Yalnız sınıflar eşit büyüklükteyse; yoksa ağırlıklı ortalama alınır.", "Only if the classes are of equal size; otherwise a weighted mean is needed."],
    ["Bir veri kümesinin birden çok modu olabilir.", "A data set can have more than one mode.", true, "En sık değer birkaç tane olabilir.", "Several values may share the highest frequency."],
  ])),
  // ---- 5 spread
  G("spread", "Standart sapma", "The standard deviation", (r) => {
    const x = some(r, 5, 2, 20, 1), pop = r.pick([0, 1]); if (S.squares(x) === 0) x[0]++;
    const q = S.squares(x), a = pop ? sq(q / 5) : sq(q / 4);
    return value(t(`${list(x)}. ${pop ? "Bu beş değer ana kütlenin tamamı: σ?" : "Bu bir örneklem: s?"}`, `${list(x)}. ${pop ? "These five values are the whole population: σ?" : "This is a sample: s?"}`), a, [`x̄ = ${n5(S.mean(x))}`, `Σ(x − x̄)² = ${n5(q)}`, pop ? "N = 5" : "n − 1 = 4"], `√(${n5(q)}/${pop ? 5 : 4})`, () => { let s = 0; for (const u of x) for (const v of x) s += (u - v) ** 2; return sq(s / 2 / 5 / (pop ? 5 : 4)); });
  }),
  G("spread", "Toplamlardan varyans", "The variance from sums", (r) => {
    const x = some(r, r.pick([8, 10, 12]), 3, 25, 1), n = x.length, a = S.total(x), b = S.total(x.map((v) => v * v));
    return value(t(`n = ${n}, Σx = ${a}, Σx² = ${b}. s²?`, `n = ${n}, Σx = ${a}, Σx² = ${b}. s²?`), (b - (a * a) / n) / (n - 1), [`Σ(x − x̄)² = Σx² − (Σx)²/n = ${b} − ${n5((a * a) / n)} = ${n5(b - (a * a) / n)}`], `${n5(b - (a * a) / n)}/${n - 1}`, () => S.variance(x));
  }),
  G("spread", "Birim değişince", "When the unit changes", (r) => {
    const s = r.num(2, 12, 0.5), a = r.pick([-3, -2, 1.8, 2, 10, 0.5]), b = r.num(3, 40, 1), v = r.pick([0, 1]);
    return value(t(`x'in standart sapması ${n4(s)}. y = ${n4(a)}·x + ${b}. y'nin ${v ? "varyansı" : "standart sapması"}?`, `The standard deviation of x is ${n4(s)}. y = ${n4(a)}·x + ${b}. The ${v ? "variance" : "standard deviation"} of y?`), v ? a * a * s * s : Math.abs(a) * s, [T("Eklenen sayı yayılımı değiştirmez; çarpan mutlak değeriyle, varyansta karesiyle girer.", "Adding a number leaves the spread alone; the factor enters by its absolute value, in the variance by its square.")], v ? `${sgn(a)}²·${n4(s)}²` : `|${n4(a)}|·${n4(s)}`, () => { const x = [-s / sq(2), s / sq(2)].map((u) => a * u + b); return v ? S.variance(x) : S.sd(x); });
  }),
  G("spread", "Değişim katsayısı", "The coefficient of variation", (r) => {
    const m = [r.num(20, 90, 5), r.num(200, 900, 50)], s = [r.num(2, 9, 0.5), r.num(10, 60, 2)], i = r.pick([0, 1]);
    return value(t(`A: ortalama ${m[0]}, standart sapma ${n4(s[0])}. B: ortalama ${m[1]}, standart sapma ${s[1]}. ${i ? "B'nin" : "A'nın"} değişim katsayısı yüzde kaç?`, `A: mean ${m[0]}, standard deviation ${n4(s[0])}. B: mean ${m[1]}, standard deviation ${s[1]}. The coefficient of variation of ${i ? "B" : "A"}, in percent?`), (100 * s[i]) / m[i], [T("Birimsizdir: farklı ölçekleri karşılaştırır.", "It has no unit: it compares different scales.")], `100·${n4(s[i])}/${m[i]}`, undefined, "%");
  }),
  // ---- 6 boxplot
  G("boxplot", "Çeyrekler", "Quartiles", (r) => {
    const x = some(r, r.pick([8, 9, 10, 11]), 5, 60, 1), a = S.sorted(x), h = a.length >> 1, [q1, , q3] = S.quartiles(x), k = r.pick(["Q₁", "Q₃", "IQR"]), v = { "Q₁": q1, "Q₃": q3, IQR: q3 - q1 }[k];
    return value(t(`Sıralı veri: ${list(a)}. ${k}? (Çeyrekler, yarıların medyanı; n tekse ortadaki iki yarıya da girmez.)`, `Sorted data: ${list(a)}. ${k}? (Quartiles are the medians of the halves; for odd n the middle value belongs to neither.)`), v, [t(`Alt yarı: ${list(a.slice(0, h))}`, `Lower half: ${list(a.slice(0, h))}`), t(`Üst yarı: ${list(a.slice(-h))}`, `Upper half: ${list(a.slice(-h))}`)], k === "IQR" ? `${n4(q3)} − ${n4(q1)}` : k);
  }),
  G("boxplot", "Çitler", "Fences", (r) => {
    const q1 = r.num(20, 60, 1), i = r.num(6, 24, 2), q3 = q1 + i, top = r.pick([0, 1]);
    return value(t(`Q₁ = ${q1}, Q₃ = ${q3}. ${top ? "Hangi değerin üstündekiler" : "Hangi değerin altındakiler"} uç değer sayılır?`, `Q₁ = ${q1}, Q₃ = ${q3}. ${top ? "Above" : "Below"} which value is an observation an outlier?`), top ? q3 + 1.5 * i : q1 - 1.5 * i, [`IQR = ${i}, 1,5·IQR = ${1.5 * i}`.replace("1,5", n4(1.5))], top ? `${q3} + ${1.5 * i}` : `${q1} − ${1.5 * i}`, () => (top ? q3 + (3 * (q3 - q1)) / 2 : (5 * q1 - 3 * q3) / 2));
  }),
  G("boxplot", "Kutuyu okumak", "Reading the box", claims([
    ["Kutunun içinde verilerin yaklaşık yarısı vardır.", "About half of the data lie inside the box.", true, "Q₁ ile Q₃ arası, ortadaki %50'dir.", "From Q₁ to Q₃ lies the middle 50%."],
    ["Kutunun uzun yanında daha çok gözlem vardır.", "The longer side of the box holds more observations.", false, "Her parçada %25 vardır; uzun parça daha seyrektir.", "Each part holds 25%; the longer one is just sparser."],
    ["Kutu grafiği iki tepeli bir dağılımı gösterir.", "A box plot shows that a distribution has two peaks.", false, "Tepeler kutunun içinde kaybolur; histogram çizin.", "Peaks vanish inside the box; draw a histogram."],
    ["Bıyık, çitin içindeki son gözlemde biter.", "A whisker ends at the last observation inside the fence.", true, "Çitin kendisinde değil: çitte bir gözlem olmayabilir.", "Not at the fence itself: there may be no observation there."],
    ["Uç değer olarak işaretlenen nokta hatalıdır, silinmelidir.", "A point marked as an outlier is a mistake and must be deleted.", false, "Yalnızca incelenmesi gerektiğini söyler; bazen en ilginç gözlemdir.", "It only says “look at me”; sometimes it is the most interesting observation."],
    ["Çok uçta bir değer IQR'yi neredeyse hiç etkilemez.", "One extreme value hardly affects the IQR.", true, "IQR sıraya bakar, en uçtaki %25'lerin büyüklüğüne değil.", "The IQR looks at the order, not at the size of the outer quarters."],
  ])),
  // ---- 7 python
  G("python", "Hangi komut?", "Which command?", facts([
    ["df'deki sayısal sütunların n, ortalama, s ve çeyreklerini tek seferde yazdırmak.", "Print n, mean, s and quartiles of the numeric columns of df at once.", "df.describe()", ["df.info()", "df.head()", "df.groupby()"], "describe sayıları özetler; info türleri ve eksikleri gösterir.", "describe summarises numbers; info shows types and gaps."],
    ["Her şubenin ortalama süresi.", "The mean time of each branch.", 'df.groupby("sube")["sure"].mean()', ['df["sure"].mean()', 'df["sube"].value_counts()', 'df.sort_values("sure")'], "Önce gruplayın, sonra sütunu seçip özetleyin.", "Group first, then choose the column and summarise."],
    ["Her şubeden kaç satır olduğu.", "How many rows each branch has.", 'df["sube"].value_counts()', ['df["sube"].sum()', 'df["sube"].unique()', "len(df)"], "unique yalnız adları verir, sayıları vermez.", "unique gives only the names, not the counts."],
    ["Süresi 40'tan uzun olan satırlar.", "The rows with a time above 40.", 'df[df["sure"] > 40]', ['df["sure"] > 40', 'df["sure"].max()', "df.head(40)"], "İçteki ifade True/False listesi verir; dıştaki köşeli ayraç satırları süzer.", "The inner expression gives True/False; the outer brackets filter the rows."],
    ["Eksik değerlerin sütun sütun sayısı.", "The number of missing values in each column.", "df.isna().sum()", ["df.dropna()", "df.describe()", "df.count().sum()"], "isna True/False verir, sum True'ları sayar.", "isna gives True/False, sum counts the Trues."],
    ["Şubelere göre sürelerin kutu grafiği.", "Box plots of the times by branch.", 'sns.boxplot(data=df, x="sube", y="sure")', ['sns.histplot(data=df, x="sure")', 'sns.scatterplot(data=df, x="sube")', 'plt.pie(df["sure"])'], "Kategori x'e, sayı y'ye.", "The category goes to x, the number to y."],
    ["numpy ile örneklem standart sapması (n − 1 ile).", "The sample standard deviation (with n − 1) in numpy.", "np.std(x, ddof=1)", ["np.std(x)", "np.var(x)", "np.std(x, ddof=0)"], "numpy'nin varsayılanı n'dir; pandas'ın .std() yöntemi n − 1 kullanır.", "numpy divides by n unless told otherwise; the .std() of pandas uses n − 1."],
  ])),
  // ---- 8 models
  G("models", "İkinci moment", "The second moment", (r) => {
    const k = r.num(0, 3, 1), l = r.num(1, 6, 1), a = r.num(1, 4, 1), b = a + r.num(2, 8, 1), n = r.num(4, 12, 1), p = r.num(0.2, 0.8, 0.1), [tr, en, d] = [[`Poisson(${l})`, `Poisson(${l})`, D.poisson(l)], [`(${a}; ${b}) aralığında düzgün`, `uniform on (${a}; ${b})`, D.uniform(a, b)], [`Binom(${n}; ${n4(p)})`, `binomial(${n}; ${n4(p)})`, D.binomial(n, p)], [`ortalaması ${l} olan üstel`, `exponential with mean ${l}`, D.exponential(1 / l)]][k];
    return value(t(`X, ${tr}. E[X²]?`, `X is ${en}. E[X²]?`), d.var + d.mean ** 2, [`E[X] = ${n5(d.mean)}, Var(X) = ${n5(d.var)}`, "E[X²] = Var(X) + E[X]²"], `${n5(d.var)} + ${n5(d.mean)}²`, () => (d.discrete ? Array.from({ length: 80 }, (_, i) => i * i * (i >= d.lo && i <= d.hi ? d.p(i) : 0)).reduce((s, x) => s + x, 0) : integral((x) => x * x * d.p(x), k === 1 ? a : 0, k === 1 ? b : 40 * l, 400)));
  }),
  G("models", "En büyük ve en küçük", "The largest and the smallest", (r) => {
    const n = r.num(2, 6, 1), q = r.num(6, 20, 1), x = r.num(2, q - 1, 1), max = r.pick([0, 1]), u = x / q;
    return value(t(`X₁, …, X${n === 2 ? "₂" : "ₙ"} bağımsız ve (0; ${q}) aralığında düzgün, n = ${n}. ${max ? `P(en büyük ≤ ${x})` : `P(en küçük > ${x})`}?`, `X₁, …, X${n === 2 ? "₂" : "ₙ"} are independent and uniform on (0; ${q}), n = ${n}. ${max ? `P(largest ≤ ${x})` : `P(smallest > ${x})`}?`), max ? u ** n : (1 - u) ** n, [max ? T("En büyük küçükse hepsi küçüktür.", "The largest is small only if all are.") : T("En küçük büyükse hepsi büyüktür.", "The smallest is large only if all are.")], max ? `(${x}/${q})^${n}` : `(1 − ${x}/${q})^${n}`, () => (max ? integral((v) => (n / q) * (v / q) ** (n - 1), 0, x) : integral((v) => (n / q) * (1 - v / q) ** (n - 1), x, q)));
  }),
  G("models", "Yoğunluktan ortalama", "The mean from a density", (r) => {
    const k = r.num(0, 2, 1), a = r.num(1, 5, 1), [tr, en, f, hi, v, w] = [[`f(x) = ${a + 1}·x^${a}, 0 < x < 1`, `f(x) = ${a + 1}·x^${a}, 0 < x < 1`, (x) => (a + 1) * x ** a, 1, (a + 1) / (a + 2), `${a + 1}/${a + 2}`], [`f(x) = 2x/${(a + 1) ** 2}, 0 < x < ${a + 1}`, `f(x) = 2x/${(a + 1) ** 2}, 0 < x < ${a + 1}`, (x) => (2 * x) / (a + 1) ** 2, a + 1, (2 * (a + 1)) / 3, `2·${a + 1}/3`], [`f(x) = 1/${2 * a}, 0 < x < ${2 * a}`, `f(x) = 1/${2 * a}, 0 < x < ${2 * a}`, () => 1 / (2 * a), 2 * a, a, `${2 * a}/2`]][k];
    return value(t(`${tr}. E[X]?`, `${en}. E[X]?`), v, [`E[X] = ∫ x·f(x) dx`], w, () => integral((x) => x * f(x), 0, hi));
  }),
  // ---- 9 sampling
  G("sampling", "Ortalamanın olasılığı", "A probability for the mean", (r) => {
    const m = r.num(40, 200, 10), s = r.pick([6, 8, 10, 12, 15, 20]), n = r.pick([9, 16, 25, 36, 64, 100]), se = s / sq(n), z = r.pick([-1.5, -1, -0.5, 0.5, 1, 1.5, 2]), x = m + z * se, more = r.pick([0, 1]);
    return value(t(`X ~ N(${m}; ${s}²), n = ${n}. P(X̄ ${more ? ">" : "<"} ${n5(x)})?`, `X ~ N(${m}; ${s}²), n = ${n}. P(X̄ ${more ? ">" : "<"} ${n5(x)})?`), more ? 1 - Z.cdf(z) : Z.cdf(z), [`σ/√n = ${s}/${sq(n)} = ${n4(se)}`, `z = (${n5(x)} − ${m})/${n4(se)} = ${n4(z)}`], more ? `1 − Φ(${n4(z)})` : `Φ(${n4(z)})`, () => { const c = D.normal(n * m, s * sq(n)).cdf(n * x); return more ? 1 - c : c; });
  }),
  G("sampling", "Standart hata", "The standard error", (r) => {
    const k = r.pick(["mean", "prop", "four"]), s = r.num(4, 30, 1), n = r.num(20, 200, 5), p = r.num(0.1, 0.9, 0.1);
    if (k === "mean") return value(t(`σ = ${s}, n = ${n}. X̄'nın standart hatası?`, `σ = ${s}, n = ${n}. The standard error of X̄?`), s / sq(n), [], `${s}/√${n}`, () => sq((n * s * s) / n ** 2));
    if (k === "prop") return value(t(`π = ${n4(p)}, n = ${n}. Örneklem oranının standart hatası?`, `π = ${n4(p)}, n = ${n}. The standard error of the sample proportion?`), sq((p * (1 - p)) / n), [], `√(${n4(p)}·${n4(1 - p)}/${n})`, () => sq(D.binomial(n, p).var) / n);
    const f = r.pick([2, 3, 4]); return whole(t(`Standart hatanın ${f} kat küçülmesi için n = ${n} kaça çıkmalı?`, `What must n = ${n} become to make the standard error ${f} times smaller?`), n * f * f, [t(`√n ${f} katına çıkmalı`, `√n must become ${f} times as large`)], `${n}·${f}²`, () => { let m = n; while (sq(m / n) < f - 1e-12) m++; return m; });
  }),
  G("sampling", "Hangi dağılım?", "Which distribution?", facts([
    ["Normal ana kütle, σ biliniyor: (X̄ − μ)/(σ/√n).", "A normal population, σ known: (X̄ − μ)/(σ/√n).", "N(0, 1)", ["t(n − 1)", "χ²(n − 1)", "F(n − 1, n − 1)"], "σ sabit: yalnız X̄ rastgele.", "σ is constant: only X̄ is random."],
    ["Normal ana kütle: (X̄ − μ)/(S/√n).", "A normal population: (X̄ − μ)/(S/√n).", "t(n − 1)", ["N(0, 1)", "t(n)", "χ²(n − 1)"], "Paydadaki S de rastgele; kuyruklar kalınlaşır.", "S in the denominator is random too; the tails get heavier."],
    ["Normal ana kütle: (n − 1)S²/σ².", "A normal population: (n − 1)S²/σ².", "χ²(n − 1)", ["χ²(n)", "t(n − 1)", "N(0, 1)"], "n kare vardır ama ortalama için bir serbestlik derecesi harcanmıştır.", "There are n squares, but one degree of freedom went into the mean."],
    ["Eşit varyanslı iki normal ana kütle, n₁ = 9, n₂ = 13: S₁²/S₂².", "Two normal populations of equal variance, n₁ = 9, n₂ = 13: S₁²/S₂².", "F(8, 12)", ["F(9, 13)", "F(12, 8)", "χ²(20)"], "Payın serbestlik derecesi önce yazılır.", "The degrees of freedom of the numerator come first."],
    ["Normal ana kütle, μ ve σ biliniyor: Σ(Xᵢ − μ)²/σ².", "A normal population, μ and σ known: Σ(Xᵢ − μ)²/σ².", "χ²(n)", ["χ²(n − 1)", "t(n)", "N(0, n)"], "μ bilindiğinden n bağımsız kare toplanır.", "μ is known, so n independent squares are added."],
    ["Çarpık bir ana kütle, n = 200: X̄ yaklaşık olarak…", "A skewed population, n = 200: X̄ is roughly…", "N(μ, σ²/n)", [["ana kütle gibi çarpık", "skewed like the population"], "N(μ, σ²)", "χ²(199)"], "Merkezî limit teoremi: toplamlar normale yaklaşır.", "The central limit theorem: sums approach the normal."],
  ], "Dağılımı?", "Its distribution?")),
  G("sampling", "Örneklem varyansı", "The sample variance", (r) => {
    const s = r.num(2, 9, 1), n = r.num(6, 21, 1), k = r.pick([0, 1]);
    return value(t(`Normal ana kütle, σ² = ${s * s}, n = ${n}. ${k ? "S²'nin varyansı" : "E[Σ(Xᵢ − X̄)²]"}?`, `A normal population, σ² = ${s * s}, n = ${n}. ${k ? "The variance of S²" : "E[Σ(Xᵢ − X̄)²]"}?`), k ? (2 * s ** 4) / (n - 1) : (n - 1) * s * s, [`(n − 1)S²/σ² ~ χ²(${n - 1})`, k ? `Var(χ²) = 2(n − 1)` : `E[χ²] = n − 1`], k ? `2·${s}⁴/${n - 1}` : `${n - 1}·${s * s}`, () => { const d = D.chi2(n - 1); return k ? (d.var * s ** 4) / (n - 1) ** 2 : d.mean * s * s; });
  }),
  // ---- 10 likelihood
  G("likelihood", "Tahmini hesaplayın", "Compute the estimate", (r) => {
    const k = r.num(0, 3, 1), x = k === 0 ? some(r, 5, 0, 6, 1) : k === 1 ? some(r, 4, 1, 9, 1) : k === 2 ? some(r, 4, 0.5, 9, 0.5) : some(r, 5, 1, 12, 0.5), m = S.mean(x);
    if (m === 0) x[0] = 3;
    const a = S.mean(x), [tr, en, v, w, lnL] = [
      ["Poisson(λ)", "Poisson(λ)", a, `λ̂ = x̄ = ${n5(S.total(x))}/5`, (q) => S.total(x.map((v) => v * Math.log(q) - q))], ["geometrik P(X = k) = (1 − p)ᵏ⁻¹p", "geometric P(X = k) = (1 − p)ᵏ⁻¹p", 1 / a, `p̂ = 1/x̄ = 4/${S.total(x)}`, (q) => S.total(x.map((v) => Math.log(q) + (v - 1) * Math.log(1 - q)))],
      ["üstel f(x) = (1/λ)e^(−x/λ)", "exponential f(x) = (1/λ)e^(−x/λ)", a, `λ̂ = x̄ = ${n5(S.total(x))}/4`, (q) => S.total(x.map((v) => -Math.log(q) - v / q))], ["(0; θ) aralığında düzgün", "uniform on (0; θ)", Math.max(...x), T("θ̂ = en büyük x", "θ̂ = the largest x"), (q) => (q < Math.max(...x) - 1e-9 ? -1e9 : -5 * Math.log(q))]][k];
    return value(t(`Model: ${tr}. Gözlemler: ${list(x)}. En çok olabilirlik tahmini?`, `Model: ${en}. Observations: ${list(x)}. The maximum likelihood estimate?`), v, [k === 3 ? T("L(θ) = θ⁻ⁿ azalandır; θ hiçbir gözlemden küçük olamaz.", "L(θ) = θ⁻ⁿ decreases; θ cannot be below any observation.") : T("ln L'nin türevini sıfıra eşitleyin.", "Set the derivative of ln L to zero.")], w, () => { if (k === 1 && a === 1) return 1; let best = 0, at = 0; const hi = k === 1 ? 0.9999 : 1.6 * v; for (let i = 1; i <= 40000; i++) { const q = (hi * i) / 40000, l = lnL(q); if (!at || l > best) { best = l; at = q; } } return at; });
  }),
  G("likelihood", "Fonksiyonun tahmini", "Estimating a function", (r) => {
    const m = r.num(0.5, 4, 0.25), k = r.pick([0, 1, 2]), c = r.num(1, 4, 1);
    const [tr, en, v, w] = [[`Poisson modelinde λ̂ = ${n4(m)}. P(X = 0)'ın`, `In a Poisson model λ̂ = ${n4(m)}. The maximum likelihood estimate of P(X = 0)`, Math.exp(-m), `e^(−${n4(m)})`], [`Ortalaması λ olan üstel modelde λ̂ = ${n4(m)}. P(X > ${c})'nin`, `In an exponential model with mean λ, λ̂ = ${n4(m)}. The maximum likelihood estimate of P(X > ${c})`, Math.exp(-c / m), `e^(−${c}/${n4(m)})`], [`Ortalaması λ olan üstel modelde λ̂ = ${n4(m)}. Varyansın`, `In an exponential model with mean λ, λ̂ = ${n4(m)}. The maximum likelihood estimate of the variance`, m * m, `${n4(m)}²`]][k];
    return value(t(`${tr} en çok olabilirlik tahmini?`, `${en}?`), v, [T("Değişmezlik: g(θ)'nın tahmini g(θ̂).", "Invariance: the estimate of g(θ) is g(θ̂).")], w, () => [D.poisson(m).p(0), 1 - D.exponential(1 / m).cdf(c), D.exponential(1 / m).var][k]);
  }),
  G("likelihood", "Kuvvet modeli", "The power model", (r) => {
    const x = some(r, 3, 0.2, 0.95, 0.05), s = S.total(x.map(Math.log));
    return value(t(`f(x) = θ·x^(θ − 1), 0 < x < 1. Gözlemler: ${list(x)}. θ'nın en çok olabilirlik tahmini?`, `f(x) = θ·x^(θ − 1), 0 < x < 1. Observations: ${list(x)}. The maximum likelihood estimate of θ?`), -3 / s, ["ln L = n·ln θ + (θ − 1)·Σ ln xᵢ", `Σ ln xᵢ = ${n5(s)}`, "n/θ + Σ ln xᵢ = 0"], `−3/(${n5(s)})`, () => { const g = (q) => 3 / q + s; let lo = 0.01, hi = 1000; for (let i = 0; i < 100; i++) { const q = (lo + hi) / 2; if (g(q) > 0) lo = q; else hi = q; } return lo; });
  }),
  // ---- 11 moments
  G("moments", "Bir denklem", "One equation", (r) => {
    const k = r.num(0, 3, 1), x = k === 2 ? some(r, 5, 0.2, 0.9, 0.05) : k === 3 ? some(r, 5, 1, 9, 1) : some(r, 5, 1, 12, 0.5), m = S.mean(x);
    const [tr, en, E, v, w] = [["(0; θ) aralığında düzgün", "uniform on (0; θ)", "θ/2", 2 * m, `2·${n5(m)}`], ["f(x) = 2x/θ², 0 < x < θ", "f(x) = 2x/θ², 0 < x < θ", "2θ/3", 1.5 * m, `3·${n5(m)}/2`], ["f(x) = θ·x^(θ − 1), 0 < x < 1", "f(x) = θ·x^(θ − 1), 0 < x < 1", "θ/(θ + 1)", m / (1 - m), `${n5(m)}/(1 − ${n5(m)})`], ["(θ; θ + 4) aralığında düzgün", "uniform on (θ; θ + 4)", "θ + 2", m - 2, `${n5(m)} − 2`]][k];
    return value(t(`Model: ${tr}. Gözlemler: ${list(x)}. θ'nın momentler yöntemiyle tahmini?`, `Model: ${en}. Observations: ${list(x)}. The estimate of θ by the method of moments?`), v, [`E[X] = ${E}`, `x̄ = ${n5(m)}`, `${E} = ${n5(m)}`], w, () => { const E1 = [(q) => q / 2, (q) => (2 * q) / 3, (q) => q / (q + 1), (q) => q + 2][k]; let lo = -10, hi = 1000; if (k === 2) lo = 0; for (let i = 0; i < 100; i++) { const q = (lo + hi) / 2; if (E1(q) < m) lo = q; else hi = q; } return lo; });
  }),
  G("moments", "İki denklem", "Two equations", (r) => {
    const m = r.num(6, 20, 1), v = r.pick([3, 4, 12, 9, 6]), k = r.pick([0, 1, 2]), h = sq(3 * v);
    const [tr, en, a, st, w] = [["(a; b) aralığında düzgün. b'nin", "uniform on (a; b). The estimate of b", m + h, ["(a + b)/2 = x̄, (b − a)²/12 = σ̂²", `b − a = √(12·${v}) = ${n4(2 * h)}`], `${m} + ${n4(h)}`], ["gama, E[X] = α/β, Var(X) = α/β². α'nın", "gamma, E[X] = α/β, Var(X) = α/β². The estimate of α", (m * m) / v, ["β = x̄/σ̂²", "α = x̄·β = x̄²/σ̂²"], `${m}²/${v}`], ["binom(n; p), ikisi de bilinmiyor. p'nin", "binomial(n; p), both unknown. The estimate of p", 1 - v / m, ["np = x̄, np(1 − p) = σ̂²", "1 − p = σ̂²/x̄"], `1 − ${v}/${m}`]][k];
    if (k === 2 && v >= m) return value(t(`Normal modelde x̄ = ${m}, Σx²/n = ${m * m + v}. σ²'nin momentler tahmini?`, `In a normal model x̄ = ${m}, Σx²/n = ${m * m + v}. The moment estimate of σ²?`), v, ["σ² = E[X²] − E[X]²"], `${m * m + v} − ${m}²`);
    return value(t(`Örneklemde x̄ = ${m}, σ̂² = Σ(x − x̄)²/n = ${v}. Model: ${tr} momentler yöntemiyle tahmini?`, `In a sample x̄ = ${m}, σ̂² = Σ(x − x̄)²/n = ${v}. Model: ${en} by the method of moments?`), a, st, w, () => (k === 0 ? (() => { const d = D.uniform(2 * m - a, a); return d.mean + sq(d.var * 3); })() : k === 1 ? (() => { const d = D.gamma(a, m / v); return d.mean ** 2 / d.var; })() : 1 - v / m));
  }),
  G("moments", "İki yöntem", "Two methods", claims([
    ["Momentler yöntemi, gözlemlerle çelişen bir tahmin verebilir.", "The method of moments can give an estimate that contradicts the data.", true, "Düzgün (0; θ)'da 2x̄, en büyük gözlemden küçük çıkabilir.", "For uniform (0; θ), 2x̄ can be smaller than the largest observation."],
    ["Poisson modelinde iki yöntem de x̄ verir.", "In the Poisson model both methods give x̄.", true, "E[X] = λ; olabilirlik de x̄'te en büyüktür.", "E[X] = λ; the likelihood too peaks at x̄."],
    ["Düzgün (0; θ) modelinde iki yöntem aynı tahmini verir.", "In the uniform (0; θ) model both methods agree.", false, "Biri 2x̄, öteki en büyük gözlem.", "One gives 2x̄, the other the largest observation."],
    ["Bilinmeyen kaç parametre varsa o kadar moment denklemi gerekir.", "You need as many moment equations as unknown parameters.", true, "İki bilinmeyen için E[X] ve E[X²].", "For two unknowns use E[X] and E[X²]."],
    ["E[X] parametreye bağlı değilse yöntem uygulanamaz.", "If E[X] does not depend on the parameter, the method fails.", false, "Bir sonraki moment, E[X²], kullanılır.", "Use the next moment, E[X²]."],
    ["Momentler tahmini her zaman yansızdır.", "Moment estimates are always unbiased.", false, "x̄/(1 − x̄) gibi eğri fonksiyonlar yanlıdır.", "Curved functions such as x̄/(1 − x̄) are biased."],
  ])),
  // ---- 12 unbiased
  G("unbiased", "Yansız yapan katsayı", "The factor that removes the bias", (r) => {
    const n = r.num(3, 12, 1), k = r.num(0, 3, 1), [tr, en, v, w, s] = [["T = c·max(Xᵢ), X düzgün (0; θ)", "T = c·max(Xᵢ), X uniform on (0; θ)", (n + 1) / n, `(${n} + 1)/${n}`, `E[max] = ${n}θ/${n + 1}`], ["T = c·Σ(Xᵢ − X̄)², σ² için", "T = c·Σ(Xᵢ − X̄)², for σ²", 1 / (n - 1), `1/${n - 1}`, `E[Σ(Xᵢ − X̄)²] = ${n - 1}σ²`], ["T = c·ΣXᵢ, μ için", "T = c·ΣXᵢ, for μ", 1 / n, `1/${n}`, `E[ΣXᵢ] = ${n}μ`], ["T = c·X̄, X'in yoğunluğu 2x/θ², 0 < x < θ", "T = c·X̄, X with density 2x/θ², 0 < x < θ", 1.5, "3/2", "E[X̄] = 2θ/3"]][k];
    return value(t(`n = ${n}. ${tr}. T'yi yansız yapan c?`, `n = ${n}. ${en}. Which c makes T unbiased?`), v, [s], `c = ${w}`, () => [1 / integral((u) => n * u ** n, 0, 1), 1 / D.chi2(n - 1).mean, 1 / n, 1 / integral((u) => 2 * u * u, 0, 1)][k]);
  }),
  G("unbiased", "Yanlılık", "The bias", (r) => {
    const n = r.num(4, 20, 1), s = r.num(2, 8, 1), k = r.pick([0, 1, 2]), q = r.num(5, 20, 1);
    const [tr, en, v, w, st] = [[`σ² = ${s * s}, n = ${n}. Σ(Xᵢ − X̄)²/n tahmin edicisinin yanlılığı (E[T] − σ²)?`, `σ² = ${s * s}, n = ${n}. The bias (E[T] − σ²) of Σ(Xᵢ − X̄)²/n?`, (-s * s) / n, `−${s * s}/${n}`, "E[T] = (n − 1)σ²/n"], [`X düzgün (0; ${q}), n = ${n}. En büyük gözlemin θ = ${q} için yanlılığı?`, `X uniform on (0; ${q}), n = ${n}. The bias of the largest observation as an estimator of θ = ${q}?`, -q / (n + 1), `−${q}/${n + 1}`, "E[max] = nθ/(n + 1)"], [`σ² = ${s * s}, n = ${n}. X̄², μ² için kullanılırsa yanlılığı?`, `σ² = ${s * s}, n = ${n}. The bias of X̄² as an estimator of μ²?`, (s * s) / n, `${s * s}/${n}`, "E[X̄²] = Var(X̄) + μ²"]][k];
    return value(t(tr, en), v, [st], w, () => [((n - 1) * s * s) / n - s * s, integral((u) => (n * u * (u / q) ** (n - 1)) / q, 0, q) - q, D.normal(3, s / sq(n)).var + 9 - 9][k]);
  }),
  G("unbiased", "Yansız mı?", "Is it unbiased?", claims([
    ["(X₁ + X₂)/2, n = 10 olsa da μ için yansızdır.", "(X₁ + X₂)/2 is unbiased for μ even when n = 10.", true, "E = (μ + μ)/2 = μ. Yansız ama savurgan: sekiz gözlem kullanılmadı.", "E = (μ + μ)/2 = μ. Unbiased but wasteful: eight observations are ignored."],
    ["S² yansızsa S de σ için yansızdır.", "As S² is unbiased, S is unbiased for σ.", false, "Karekök eğridir: E[S] < σ.", "The square root is curved: E[S] < σ."],
    ["(X₁ + 2X₂)/3, μ için yansızdır.", "(X₁ + 2X₂)/3 is unbiased for μ.", true, "Ağırlıkların toplamı 1.", "The weights add up to 1."],
    ["Yansız bir tahmin edici her örneklemde doğru değeri verir.", "An unbiased estimator gives the right value in every sample.", false, "Yalnız ortalamada tutar; tek tek ıskalar.", "It is right only on average; single estimates miss."],
    ["Yanlı bir tahmin edici, yansız birinden daha isabetli olabilir.", "A biased estimator can be closer to the target than an unbiased one.", true, "Ortalama kare hata = varyans + yanlılık².", "Mean squared error = variance + bias²."],
    ["(X₁ + … + Xₙ)/(n + 1), μ için yansızdır.", "(X₁ + … + Xₙ)/(n + 1) is unbiased for μ.", false, "E = nμ/(n + 1).", "E = nμ/(n + 1)."],
  ])),
  G("unbiased", "Ortalama kare hata", "Mean squared error", (r) => {
    const v = r.num(1, 9, 0.5), b = r.pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
    return value(t(`Bir tahmin edicinin varyansı ${n4(v)}, yanlılığı ${n4(b)}. Ortalama kare hatası?`, `An estimator has variance ${n4(v)} and bias ${n4(b)}. Its mean squared error?`), v + b * b, [T("OKH = Var(T) + yanlılık²", "MSE = Var(T) + bias²")], `${n4(v)} + ${sgn(b)}²`, () => { const d = D.normal(b, sq(v)); return integral((x) => x * x * d.p(x), b - 9 * sq(v), b + 9 * sq(v), 200); });
  }),
  // ---- 13 consistency
  G("consistency", "Tutarlı mı?", "Is it consistent?", claims([
    ["X̄, μ için tutarlıdır (σ² sonlu).", "X̄ is consistent for μ (finite σ²).", true, "Yansız ve Var = σ²/n → 0.", "Unbiased, and Var = σ²/n → 0."],
    ["Yalnız X₁'i kullanan tahmin edici μ için tutarlıdır.", "The estimator that uses only X₁ is consistent for μ.", false, "Yansızdır ama varyansı σ²'de kalır.", "It is unbiased, but its variance stays σ²."],
    ["X̄ + 1/n, μ için tutarlıdır.", "X̄ + 1/n is consistent for μ.", true, "Yanlılık 1/n → 0, varyans → 0.", "The bias 1/n → 0 and the variance → 0."],
    ["X̄ + 1, μ için tutarlıdır.", "X̄ + 1 is consistent for μ.", false, "Yanlılık kaybolmaz: μ + 1'e yaklaşır.", "The bias does not fade: it approaches μ + 1."],
    ["Σ(Xᵢ − X̄)²/n, σ² için tutarlıdır.", "Σ(Xᵢ − X̄)²/n is consistent for σ².", true, "Yanlıdır, ama yanlılığı −σ²/n → 0.", "It is biased, but its bias −σ²/n → 0."],
    ["Düzgün (0; θ)'da en büyük gözlem θ için tutarlıdır.", "For uniform (0; θ) the largest observation is consistent for θ.", true, "P(max ≤ θ − ε) = (1 − ε/θ)ⁿ → 0.", "P(max ≤ θ − ε) = (1 − ε/θ)ⁿ → 0."],
    ["(X₁ + Xₙ)/2, μ için tutarlıdır.", "(X₁ + Xₙ)/2 is consistent for μ.", false, "Hep iki gözlem: varyans σ²/2'de kalır.", "Always two observations: the variance stays σ²/2."],
  ])),
  G("consistency", "Kaç gözlem?", "How many observations?", (r) => {
    const s = r.num(2, 12, 1), e = r.pick([0.5, 1, 1.5, 2]), p = r.pick([0.1, 0.05, 0.2]), n = Math.ceil((s * s) / (e * e * p) - 1e-9);
    return whole(t(`σ = ${s}. Chebyshev eşitsizliğiyle P(|X̄ − μ| ≥ ${n4(e)}) ≤ ${n4(p)} olmasını sağlayan en küçük n?`, `σ = ${s}. The smallest n for which Chebyshev's inequality guarantees P(|X̄ − μ| ≥ ${n4(e)}) ≤ ${n4(p)}?`), n, ["σ²/(n·ε²) ≤ α", `n ≥ ${s * s}/(${n4(e)}²·${n4(p)}) = ${n5((s * s) / (e * e * p))}`], "n", () => { let k = 1; while ((s * s) / k / (e * e) > p + 1e-12) k++; return k; });
  }),
  G("consistency", "Hedefi ıskalamak", "Missing the target", (r) => {
    const q = r.num(5, 15, 1), e = r.pick([0.5, 1, 2]), n = r.num(5, 25, 1);
    return value(t(`X düzgün (0; ${q}), n = ${n}. En büyük gözlemin, θ = ${q} değerinin ${n4(e)} birimden çok altında kalma olasılığı?`, `X uniform on (0; ${q}), n = ${n}. The probability that the largest observation is more than ${n4(e)} below θ = ${q}?`), (1 - e / q) ** n, [t(`Bütün gözlemler ${n4(q - e)} değerinin altında olmalı`, `All observations must be below ${n4(q - e)}`)], `(${n4(q - e)}/${q})^${n}`, () => integral((v) => (n / q) * (v / q) ** (n - 1), 0, q - e));
  }),
  // ---- 14 efficiency
  G("efficiency", "Ağırlıklı ortalamanın varyansı", "The variance of a weighted mean", (r) => {
    const w = r.pick([[1, 2], [1, 3], [2, 3], [1, 1, 2], [1, 2, 3], [2, 1, 2]]), s = r.num(2, 9, 1), W = S.total(w), c = S.total(w.map((x) => x * x));
    return value(t(`X₁, X₂${w.length > 2 ? ", X₃" : ""} bağımsız, varyansları ${s * s}. T = (${w.map((k, i) => `${k === 1 ? "" : k}X${"₁₂₃"[i]}`).join(" + ")})/${W}. Var(T)?`, `X₁, X₂${w.length > 2 ? ", X₃" : ""} are independent with variance ${s * s}. T = (${w.map((k, i) => `${k === 1 ? "" : k}X${"₁₂₃"[i]}`).join(" + ")})/${W}. Var(T)?`), (c * s * s) / W ** 2, [T("Katsayılar varyansa kareleriyle girer.", "The coefficients enter the variance squared.")], `(${w.map((k) => `${k}²`).join(" + ")})·${s * s}/${W}²`, () => S.total(w.map((k) => ((k / W) * s) ** 2)));
  }),
  G("efficiency", "Göreli etkinlik", "Relative efficiency", (r) => {
    const n = r.num(4, 20, 1), k = r.pick([0, 1]);
    return k ? value(t(`X düzgün (0; θ), n = ${n}. T₁ = 2X̄ (varyansı θ²/(3n)), T₂ = (n + 1)·max/n (varyansı θ²/(n(n + 2))). Var(T₁)/Var(T₂)?`, `X uniform on (0; θ), n = ${n}. T₁ = 2X̄ (variance θ²/(3n)), T₂ = (n + 1)·max/n (variance θ²/(n(n + 2))). Var(T₁)/Var(T₂)?`), (n + 2) / 3, ["Var(T₁)/Var(T₂) = (n + 2)/3"], `(${n} + 2)/3`, () => { const m1 = integral((u) => n * u ** n, 0, 1), m2 = integral((u) => n * u ** (n + 1), 0, 1); return 1 / (3 * n) / ((m2 - m1 * m1) * ((n + 1) / n) ** 2); })
      : value(t(`T₁ ${n} gözlemin, T₂ aynı ana kütleden ${n + 6} gözlemin ortalaması. T₁'in T₂'ye göre etkinliği, Var(T₂)/Var(T₁)?`, `T₁ is the mean of ${n} observations, T₂ of ${n + 6} from the same population. The efficiency of T₁ relative to T₂, Var(T₂)/Var(T₁)?`), n / (n + 6), ["Var(X̄) = σ²/n"], `${n}/${n + 6}`);
  }),
  G("efficiency", "Cramér–Rao sınırı", "The Cramér–Rao bound", (r) => {
    const n = r.num(10, 60, 5), k = r.num(0, 3, 1), l = r.num(2, 9, 1), p = r.num(0.1, 0.9, 0.1);
    const [tr, en, v, w, inf] = [[`N(μ; ${l * l}), μ için`, `N(μ; ${l * l}), for μ`, (l * l) / n, `${l * l}/${n}`, `I(μ) = 1/σ² = 1/${l * l}`], [`Poisson(λ), λ = ${l}, λ için`, `Poisson(λ), λ = ${l}, for λ`, l / n, `${l}/${n}`, `I(λ) = 1/λ = 1/${l}`], [`Bernoulli(p), p = ${n4(p)}, p için`, `Bernoulli(p), p = ${n4(p)}, for p`, (p * (1 - p)) / n, `${n4(p)}·${n4(1 - p)}/${n}`, "I(p) = 1/(p(1 − p))"], [`ortalaması λ = ${l} olan üstel, λ için`, `exponential with mean λ = ${l}, for λ`, (l * l) / n, `${l}²/${n}`, `I(λ) = 1/λ² = 1/${l * l}`]][k];
    return value(t(`Model ${tr}, n = ${n}. Yansız tahmin edicilerin varyansı için alt sınır?`, `Model ${en}, n = ${n}. The lower bound for the variance of unbiased estimators?`), v, [inf, "Var(T) ≥ 1/(n·I)"], w, () => {
      // the information as the variance of the score
      if (k === 0) { const d = D.normal(0, l); return 1 / (n * integral((x) => (x / l ** 2) ** 2 * d.p(x), -9 * l, 9 * l, 200)); }
      if (k === 1) { let s = 0; for (let x = 0; x < 90; x++) s += (x / l - 1) ** 2 * D.poisson(l).p(x); return 1 / (n * s); }
      if (k === 2) return 1 / (n * (p / p ** 2 + (1 - p) / (1 - p) ** 2));
      return 1 / (n * integral((x) => (x / l ** 2 - 1 / l) ** 2 * (Math.exp(-x / l) / l), 0, 40 * l, 400));
    });
  }),
  // ---- 15 interval-mean
  G("interval-mean", "Hata payı, σ biliniyor", "The margin, σ known", (r) => {
    const x = r.num(40, 300, 5), s = r.num(4, 20, 1), n = r.pick([16, 25, 36, 49, 64, 100]), L = r.pick([0.9, 0.95, 0.99]), z = up(Z, (1 - L) / 2), hi = r.pick([0, 1, 2]), e = (z * s) / sq(n);
    return value(t(`x̄ = ${x}, σ = ${s}, n = ${n}. ${pct(L)} güven aralığının ${["hata payı", "üst ucu", "alt ucu"][hi]}?`, `x̄ = ${x}, σ = ${s}, n = ${n}. The ${["margin", "upper end", "lower end"][hi]} of the ${pct(L)} confidence interval?`), [e, x + e, x - e][hi], [`z = ${dec(z)}`, `E = ${dec(z)}·${s}/${sq(n)} = ${n4(e)}`], ["E", `${x} + ${n4(e)}`, `${x} − ${n4(e)}`][hi], () => { const o = I.interval("meanZ", { xbar: x, sigma: s, n }, L); return [o.e, o.hi, o.lo][hi]; });
  }),
  G("interval-mean", "Hata payı, σ bilinmiyor", "The margin, σ unknown", (r) => {
    const s = r.num(2, 15, 0.5), n = r.num(6, 26, 1), L = r.pick([0.9, 0.95, 0.99]), a = (1 - L) / 2, c = up(D.student(n - 1), a);
    return value(t(`Normal ana kütle, s = ${n4(s)}, n = ${n}. ${pct(L)} aralığın hata payı? (t değeri, α = ${n4(a)}, ν = ${n - 1}: ${dec(c)}; z değeri ${dec(up(Z, a), 3)})`, `A normal population, s = ${n4(s)}, n = ${n}. The margin of the ${pct(L)} interval? (t value, α = ${n4(a)}, ν = ${n - 1}: ${dec(c)}; z value ${dec(up(Z, a), 3)})`), (c * s) / sq(n), [T("σ bilinmiyor: t.", "σ is unknown: t.")], `${dec(c)}·${n4(s)}/√${n}`, () => I.interval("meanT", { xbar: 0, s, n }, L).hi);
  }),
  G("interval-mean", "Aralığın anlamı", "What the interval means", claims([
    ["%95'lik yöntem, uzun vadede 100 aralığın yaklaşık 95'inde μ'yü yakalar.", "In the long run the 95% method catches μ in about 95 of 100 intervals.", true, "Güven, yöntemin başarı oranıdır.", "Confidence is the success rate of the method."],
    ["Güven düzeyini artırmak aralığı daraltır.", "Raising the confidence level narrows the interval.", false, "Daha emin olmak için daha geniş ağ gerekir.", "To be surer you need a wider net."],
    ["n'yi 4 katına çıkarmak aralığı yarıya indirir (σ biliniyor).", "Making n four times as large halves the interval (σ known).", true, "Genişlik 1/√n ile gider.", "The width goes with 1/√n."],
    ["%95 aralık, gözlemlerin %95'ini içerir.", "A 95% interval contains 95% of the observations.", false, "Aralık μ içindir, tek tek gözlemler için değil; n büyüdükçe daralır.", "It is about μ, not single observations; it shrinks as n grows."],
    ["Aynı veride %99 aralık, %95 aralığı içerir.", "For the same data the 99% interval contains the 95% interval.", true, "Aynı merkez, daha büyük çarpan.", "The same centre, a larger factor."],
    ["σ bilinmiyor ve n küçükse, z kullanmak aralığı gereğinden dar yapar.", "With σ unknown and n small, using z makes the interval too narrow.", true, "t değeri her zaman z'den büyüktür.", "The t value always exceeds z."],
  ])),
  G("interval-mean", "Aralıktan geriye", "Back from the interval", (r) => {
    const m = r.num(30, 200, 2), e = r.num(1, 9, 0.5), k = r.pick([0, 1]), n = r.pick([25, 36, 64, 100]);
    return k ? value(t(`n = ${n} ile %95 aralık [${n5(m - e)}; ${n5(m + e)}], z = ${n4(1.96)} ile kurulmuş. σ?`, `With n = ${n} the 95% interval, built with z = 1.96, is [${n5(m - e)}; ${n5(m + e)}]. σ?`), (e * sq(n)) / 1.96, [t(`E = yarı genişlik = ${n4(e)}`, `E = half the width = ${n4(e)}`), "E = z·σ/√n"], `${n4(e)}·${sq(n)}/${n4(1.96)}`, () => { let lo = 0, hi = 1000; for (let i = 0; i < 80; i++) { const s = (lo + hi) / 2; if (I.interval("meanZ", { xbar: 0, sigma: s, n }).hi < e) lo = s; else hi = s; } return lo; })
      : value(t(`Güven aralığı [${n5(m - e)}; ${n5(m + e)}]. x̄?`, `The confidence interval is [${n5(m - e)}; ${n5(m + e)}]. x̄?`), m, [T("x̄ aralığın ortasıdır.", "x̄ is the middle of the interval.")], `(${n5(m - e)} + ${n5(m + e)})/2`);
  }),
  // ---- 16 interval-proportion
  G("interval-proportion", "Oran için aralık", "An interval for a proportion", (r) => {
    const n = r.num(150, 900, 50), x = Math.round(n * r.num(0.15, 0.8, 0.01)), p = x / n, se = sq((p * (1 - p)) / n), k = r.pick([0, 1, 2]), e = 1.96 * se;
    return value(t(`${n} kişiden ${x} kişi evet dedi. %95 aralığın ${["hata payı", "üst ucu", "alt ucu"][k]} (z = ${n4(1.96)})?`, `${x} of ${n} people said yes. The ${["margin", "upper end", "lower end"][k]} of the 95% interval (z = 1.96)?`), [e, p + e, p - e][k], [`p = ${x}/${n} = ${n4(p)}`, `√(${n4(p)}·${n4(1 - p)}/${n}) = ${n5(se)}`], [`${n4(1.96)}·${n5(se)}`, `${n4(p)} + ${n4(e)}`, `${n4(p)} − ${n4(e)}`][k], () => { const o = I.interval("prop", { x, n }); return [o.e, o.hi, o.lo][k]; });
  }),
  G("interval-proportion", "Kaç kişi sormalı?", "How many to ask?", (r) => {
    const e = r.pick([0.02, 0.025, 0.03, 0.04, 0.05]), p = r.pick([0.5, 0.5, 0.2, 0.3, 0.1]), n = Math.ceil((1.96 ** 2 * p * (1 - p)) / e ** 2 - 1e-9);
    return whole(t(`Hata payı en çok ${n4(e)}, güven %95 (z = ${n4(1.96)}). ${p === 0.5 ? "Oran hakkında hiçbir bilgi yok." : `Oranın yaklaşık ${n4(p)} olduğu biliniyor.`} En küçük n?`, `Margin at most ${n4(e)}, confidence 95% (z = 1.96). ${p === 0.5 ? "Nothing is known about the proportion." : `The proportion is known to be about ${n4(p)}.`} The smallest n?`), n, [p === 0.5 ? T("En kötü durum: π = 0,5.", "The worst case: π = 0.5.") : `π(1 − π) = ${n4(p * (1 - p))}`, `n ≥ ${n4(1.96)}²·${n4(p * (1 - p))}/${n4(e)}² = ${n5((1.96 ** 2 * p * (1 - p)) / e ** 2)}`], "n", () => { let k = 1; while (1.96 * sq((p * (1 - p)) / k) > e + 1e-12) k++; return k; });
  }),
  G("interval-proportion", "Ortalama için örneklem büyüklüğü", "Sample size for a mean", (r) => {
    const s = r.num(5, 40, 1), e = r.pick([1, 1.5, 2, 3, 4, 5]), [L, z] = r.pick([[0.9, 1.645], [0.95, 1.96], [0.99, 2.576]]), n = Math.ceil(((z * s) / e) ** 2 - 1e-9);
    return whole(t(`σ = ${s}. ${pct(L)} güvenle (z = ${n4(z)}) hata payı en çok ${n4(e)} olsun. En küçük n?`, `σ = ${s}. With ${pct(L)} confidence (z = ${n4(z)}) the margin should be at most ${n4(e)}. The smallest n?`), n, [`n ≥ (${n4(z)}·${s}/${n4(e)})² = ${n5(((z * s) / e) ** 2)}`, T("Hep yukarı yuvarlanır.", "Always round up.")], "n", () => { let k = 1; while ((z * s) / sq(k) > e + 1e-12) k++; return k; });
  }),
  // ---- 17 interval-difference
  G("interval-difference", "Birleştirilmiş varyans", "The pooled variance", (r) => {
    const n1 = r.num(5, 15, 1), n2 = r.num(5, 15, 1), a = r.num(2, 9, 0.5), b = r.num(2, 9, 0.5);
    return value(t(`n₁ = ${n1}, s₁ = ${n4(a)}; n₂ = ${n2}, s₂ = ${n4(b)}. Varyanslar eşit sayılıyor. Birleştirilmiş varyans?`, `n₁ = ${n1}, s₁ = ${n4(a)}; n₂ = ${n2}, s₂ = ${n4(b)}. The variances are taken as equal. The pooled variance?`), ((n1 - 1) * a * a + (n2 - 1) * b * b) / (n1 + n2 - 2), [T("Ağırlıklar serbestlik dereceleridir.", "The weights are the degrees of freedom.")], `(${n1 - 1}·${n4(a * a)} + ${n2 - 1}·${n4(b * b)})/${n1 + n2 - 2}`, () => I.PROCEDURES.diffPooled.of({ xbar1: 0, s1: a, n1, xbar2: 0, s2: b, n2 }).sp2);
  }),
  G("interval-difference", "Bilinen varyanslarla aralık", "An interval with known variances", (r) => {
    const x1 = r.num(60, 90, 0.5), x2 = r.num(55, 85, 0.5), a = r.num(3, 9, 1), b = r.num(3, 9, 1), n1 = r.num(20, 60, 5), n2 = r.num(20, 60, 5), se = sq((a * a) / n1 + (b * b) / n2), hi = r.pick([0, 1]), d = x1 - x2;
    return value(t(`x̄₁ = ${n4(x1)}, σ₁ = ${a}, n₁ = ${n1}; x̄₂ = ${n4(x2)}, σ₂ = ${b}, n₂ = ${n2}. μ₁ − μ₂ için %95 aralığın ${hi ? "üst" : "alt"} ucu (z = ${n4(1.96)})?`, `x̄₁ = ${n4(x1)}, σ₁ = ${a}, n₁ = ${n1}; x̄₂ = ${n4(x2)}, σ₂ = ${b}, n₂ = ${n2}. The ${hi ? "upper" : "lower"} end of the 95% interval for μ₁ − μ₂ (z = 1.96)?`), d + (hi ? 1 : -1) * 1.96 * se, [t(`fark = ${n4(d)}`, `difference = ${n4(d)}`), `√(${a * a}/${n1} + ${b * b}/${n2}) = ${n4(se)}`], `${n4(d)} ${hi ? "+" : "−"} ${n4(1.96)}·${n4(se)}`, () => I.interval("diffZ", { xbar1: x1, sigma1: a, n1, xbar2: x2, sigma2: b, n2 })[hi ? "hi" : "lo"]);
  }),
  G("interval-difference", "Eşleştirilmiş fark", "Paired differences", (r) => {
    const n = r.num(6, 9, 1), y = some(r, n, 20, 50, 1), d = some(r, n, -2, 7, 1); if (S.squares(d) === 0) d[0]++;
    const x = y.map((v, i) => v + d[i]), s = S.sd(d), c = up(D.student(n - 1), 0.025);
    return value(t(`${n} kişinin önceki değerleri ${list(x)}; sonraki değerleri ${list(y)}. Ortalama fark için %95 hata payı (t = ${dec(c)})?`, `Before, ${n} people scored ${list(x)}; after, ${list(y)}. The 95% margin for the mean difference (t = ${dec(c)})?`), (c * s) / sq(n), [`d: ${list(d)}`, `d̄ = ${n4(S.mean(d))}, s_d = ${n4(s)}`], `${dec(c)}·${n4(s)}/√${n}`, () => I.interval("paired", { dbar: 0, sd: sq((S.total(d.map((v) => v * v)) - S.total(d) ** 2 / n) / (n - 1)), n }).hi);
  }),
  G("interval-difference", "Bağımsız mı, eşleştirilmiş mi?", "Independent or paired?", facts([
    ["Aynı 20 sürücü, iki lastikle birer kez fren yapıyor.", "The same 20 drivers brake once with each of two tyres.", ["eşleştirilmiş, ν = 19", "paired, ν = 19"], [["bağımsız, ν = 38", "independent, ν = 38"], ["bağımsız, ν = 19", "independent, ν = 19"], ["eşleştirilmiş, ν = 38", "paired, ν = 38"]], "Her sürücü iki ölçüm veriyor; 20 fark.", "Each driver gives two measurements; 20 differences."],
    ["Kurayla iki gruba ayrılan 12 ve 12 bitki, iki ayrı gübre; varyanslar eşit.", "12 and 12 plants put into two groups by lot, two fertilisers; equal variances.", ["bağımsız, ν = 22", "independent, ν = 22"], [["eşleştirilmiş, ν = 11", "paired, ν = 11"], ["bağımsız, ν = 11", "independent, ν = 11"], ["eşleştirilmiş, ν = 22", "paired, ν = 22"]], "Gruplar arasında bitkileri eşleyen bir bağ yok.", "Nothing links a plant of one group to one of the other."],
    ["10 ikiz çiftinin biri A, öteki B yöntemiyle çalışıyor.", "In each of 10 pairs of twins one learns by method A, the other by B.", ["eşleştirilmiş, ν = 9", "paired, ν = 9"], [["bağımsız, ν = 18", "independent, ν = 18"], ["bağımsız, ν = 9", "independent, ν = 9"], ["eşleştirilmiş, ν = 18", "paired, ν = 18"]], "Çift, doğal bir eşleşmedir; 10 fark.", "A pair of twins is a natural match; 10 differences."],
    ["İki fabrikadan rastgele 15'er ampul; varyanslar eşit.", "15 random bulbs from each of two factories; equal variances.", ["bağımsız, ν = 28", "independent, ν = 28"], [["eşleştirilmiş, ν = 14", "paired, ν = 14"], ["bağımsız, ν = 30", "independent, ν = 30"], ["eşleştirilmiş, ν = 28", "paired, ν = 28"]], "Sayıların eşit olması eşleştirme değildir.", "Equal numbers do not make a pairing."],
    ["8 yaprağın her birinin yarısına A, öteki yarısına B ilacı sürülüyor.", "On each of 8 leaves one half gets spray A, the other half spray B.", ["eşleştirilmiş, ν = 7", "paired, ν = 7"], [["bağımsız, ν = 14", "independent, ν = 14"], ["bağımsız, ν = 16", "independent, ν = 16"], ["eşleştirilmiş, ν = 14", "paired, ν = 14"]], "Yaprak kendi karşılaştırmasıdır.", "Each leaf is its own comparison."],
    ["Aynı 25 öğrencinin iki dersteki notu karşılaştırılıyor.", "The grades of the same 25 students in two courses are compared.", ["eşleştirilmiş, ν = 24", "paired, ν = 24"], [["bağımsız, ν = 48", "independent, ν = 48"], ["bağımsız, ν = 24", "independent, ν = 24"], ["eşleştirilmiş, ν = 48", "paired, ν = 48"]], "İki not aynı öğrencinin.", "Both grades belong to the same student."],
  ], "Yöntem?", "The method?")),
  // ---- 18 interval-variance
  G("interval-variance", "Varyansın aralığı", "An interval for the variance", (r) => {
    const n = r.num(8, 26, 1), s = r.num(1, 9, 0.5), d = D.chi2(n - 1), b = up(d, 0.025), a = up(d, 0.975), k = r.pick([0, 1, 2]);
    return value(t(`Normal ana kütle, n = ${n}, s = ${n4(s)}. χ² değerleri ${dec(a, 2)} ve ${dec(b, 2)}. %95 aralıkta ${["σ²'nin alt ucu", "σ²'nin üst ucu", "σ'nın üst ucu"][k]}?`, `A normal population, n = ${n}, s = ${n4(s)}. The χ² values are ${dec(a, 2)} and ${dec(b, 2)}. In the 95% interval, the ${["lower end for σ²", "upper end for σ²", "upper end for σ"][k]}?`), [((n - 1) * s * s) / b, ((n - 1) * s * s) / a, sq(((n - 1) * s * s) / a)][k], [`(n − 1)s² = ${n - 1}·${n4(s * s)} = ${n5((n - 1) * s * s)}`, T("Büyük tablo değeri alt ucu verir.", "The larger table value gives the lower end.")], [`${n5((n - 1) * s * s)}/${dec(b, 2)}`, `${n5((n - 1) * s * s)}/${dec(a, 2)}`, `√(${n5((n - 1) * s * s)}/${dec(a, 2)})`][k], () => { const o = I.interval("variance", { s, n }); return [o.lo, o.hi, sq(o.hi)][k]; });
  }),
  G("interval-variance", "Varyansların oranı", "The ratio of variances", (r) => {
    const n1 = r.pick([9, 11, 13, 16]), n2 = r.pick([9, 11, 13, 16]), a = r.num(3, 9, 0.5), b = r.num(2, 7, 0.5), lo = r.pick([0, 1]), f1 = up(D.fisher(n1 - 1, n2 - 1), 0.025), f2 = up(D.fisher(n2 - 1, n1 - 1), 0.025), R = (a * a) / (b * b);
    return value(t(`s₁ = ${n4(a)}, n₁ = ${n1}; s₂ = ${n4(b)}, n₂ = ${n2}. F₀.₀₂₅(${n1 - 1}; ${n2 - 1}) = ${dec(f1)}, F₀.₀₂₅(${n2 - 1}; ${n1 - 1}) = ${dec(f2)}. σ₁²/σ₂² için %95 aralığın ${lo ? "alt" : "üst"} ucu?`, `s₁ = ${n4(a)}, n₁ = ${n1}; s₂ = ${n4(b)}, n₂ = ${n2}. F₀.₀₂₅(${n1 - 1}; ${n2 - 1}) = ${dec(f1)}, F₀.₀₂₅(${n2 - 1}; ${n1 - 1}) = ${dec(f2)}. The ${lo ? "lower" : "upper"} end of the 95% interval for σ₁²/σ₂²?`), lo ? R / f1 : R * f2, [`s₁²/s₂² = ${n4(R)}`, lo ? T("Alt uç: F(ν₁; ν₂)'ye bölün.", "Lower end: divide by F(ν₁; ν₂).") : T("Üst uç: F(ν₂; ν₁) ile çarpın.", "Upper end: multiply by F(ν₂; ν₁).")], lo ? `${n4(R)}/${dec(f1)}` : `${n4(R)}·${dec(f2)}`, () => I.interval("varRatio", { s1: a, n1, s2: b, n2 })[lo ? "lo" : "hi"]);
  }),
  G("interval-variance", "Aralığın özellikleri", "Properties of the interval", claims([
    ["Varyans aralığının tam ortasında s² bulunur.", "s² lies exactly in the middle of the interval for the variance.", false, "Ki-kare simetrik değildir; üst taraf daha uzundur.", "Chi-squared is not symmetric; the upper side is longer."],
    ["Bu aralık normallikten sapmaya ortalama aralığından daha duyarlıdır.", "This interval is more sensitive to non-normality than that of the mean.", true, "Merkezî limit teoremi burada yardım etmez.", "The central limit theorem does not help here."],
    ["σ için aralık, σ² aralığının uçlarının karekökleridir.", "The interval for σ has the square roots of the ends of that for σ².", true, "Karekök artandır; uçlar yer değiştirmez.", "The square root is increasing; the ends keep their places."],
    ["σ₁²/σ₂² aralığı 1'i içeriyorsa varyansların eşit olduğu kanıtlanmıştır.", "If the interval for σ₁²/σ₂² contains 1, the variances are proved equal.", false, "Yalnız farklı oldukları gösterilememiştir.", "We have only failed to show that they differ."],
    ["Aralığın alt ucu negatif çıkabilir.", "The lower end of the interval can be negative.", false, "Pozitif bir sayı pozitif bir tablo değerine bölünür.", "A positive number is divided by a positive table value."],
    ["F₀.₉₇₅(8; 12) = 1/F₀.₀₂₅(12; 8).", "F₀.₉₇₅(8; 12) = 1/F₀.₀₂₅(12; 8).", true, "Oranı ters çevirince serbestlik dereceleri de yer değiştirir.", "Turning the ratio over swaps the degrees of freedom."],
  ])),
  // ---- 19 testing
  G("testing", "Hipotezleri kurmak", "Setting up the hypotheses", (r) => {
    const m = r.num(10, 90, 5), [tr, en, k] = r.pick([[`Yeni pilin ömrünün ${m} saatten uzun olduğu gösterilmek isteniyor.`, `The aim is to show that a new battery lasts more than ${m} hours.`, ">"], [`Paketlerin ortalama ${m} g'dan az doldurulduğundan kuşkulanılıyor.`, `One suspects that packets hold less than ${m} g on average.`, "<"], [`Makinenin ${m} mm'lik ayarından sapıp sapmadığı denetleniyor.`, `One checks whether a machine has drifted from its setting of ${m} mm.`, "≠"], [`Yeni ilacın iyileşme süresini ${m} günün altına indirdiği iddia ediliyor.`, `A new drug is claimed to bring recovery below ${m} days.`, "<"], [`Trafiğin ortalama hızı ${m} km/sa sınırını aşıyor mu?`, `Does the mean speed of traffic exceed the limit of ${m} km/h?`, ">"]]), say = (a, b) => `H₀: μ ${a} ${m}, H₁: μ ${b} ${m}`;
    return choose(r, t(tr, en), say("=", k), [...["<", ">", "≠"].filter((x) => x !== k).map((x) => say("=", x)), say(k, "=")], [T("Eşitlik H₀'dadır; gösterilmek istenen H₁'dedir.", "The equality belongs to H₀; what is to be shown to H₁.")]);
  }),
  G("testing", "Testin gücü", "The power of a test", (r) => {
    const s = r.pick([6, 8, 10, 12, 20]), n = r.pick([9, 16, 25, 36, 64]), d = r.num(1, 8, 1), a = r.pick([0.05, 0.01]), z = up(Z, a), k = (d * sq(n)) / s, beta = r.pick([0, 1]), P = 1 - Z.cdf(z - k);
    return value(t(`H₀: μ = 100, H₁: μ > 100, σ = ${s}, n = ${n}, α = ${n4(a)} (z = ${dec(z)}). Gerçekte μ = ${100 + d}. ${beta ? "II. tür hata olasılığı β" : "Testin gücü"}?`, `H₀: μ = 100, H₁: μ > 100, σ = ${s}, n = ${n}, α = ${n4(a)} (z = ${dec(z)}). In fact μ = ${100 + d}. ${beta ? "The probability β of a type II error" : "The power of the test"}?`), beta ? 1 - P : P, [t(`Ret sınırı: x̄ > 100 + ${dec(z)}·${s}/${sq(n)} = ${n5(100 + (z * s) / sq(n))}`, `Reject if x̄ > 100 + ${dec(z)}·${s}/${sq(n)} = ${n5(100 + (z * s) / sq(n))}`), `(${n5(100 + (z * s) / sq(n))} − ${100 + d})/${n4(s / sq(n))} = ${n4(z - k)}`], beta ? `Φ(${n4(z - k)})` : `1 − Φ(${n4(z - k)})`, () => { const p = I.power({ delta: d, sigma: s, n, alpha: a, side: "more" }); return beta ? 1 - p : p; });
  }),
  G("testing", "Yeterli güç için n", "Enough observations for the power", (r) => {
    const s = r.num(4, 20, 1), d = r.num(2, 8, 1), za = 1.645, [P, zb] = r.pick([[0.8, 0.842], [0.9, 1.282]]), v = (((za + zb) * s) / d) ** 2, n = Math.ceil(v - 1e-9);
    return whole(t(`Tek yanlı z testi, α = ${n4(0.05)} (z = ${n4(za)}), σ = ${s}. ${d} birimlik farkı ${pct(P)} olasılıkla yakalamak için (z = ${n4(zb)}) en küçük n?`, `A one-sided z test, α = 0.05 (z = 1.645), σ = ${s}. The smallest n that notices a difference of ${d} with probability ${pct(P)} (z = ${n4(zb)})?`), n, [`n ≥ ((z_α + z_β)·σ/δ)² = (${n4(za + zb)}·${s}/${d})² = ${n5(v)}`], "n", () => { let k = 1; while ((d * sq(k)) / s < za + zb - 1e-12) k++; return k; });
  }),
  G("testing", "Doğru yorum", "The right reading", claims([
    ["p = 0,02 ise H₀'ın doğru olma olasılığı %2'dir.", "If p = 0.02, H₀ is true with probability 2%.", false, "p, H₀ doğru sayılarak hesaplanır; H₀'ın olasılığı değildir.", "p is worked out assuming H₀; it is not the probability of H₀."],
    ["H₀, α = 0,01'de reddediliyorsa 0,05'te de reddedilir.", "If H₀ is rejected at α = 0.01, it is rejected at 0.05 too.", true, "p < 0,01 < 0,05.", "p < 0.01 < 0.05."],
    ["H₀ reddedilmediyse doğru olduğu kanıtlanmıştır.", "If H₀ is not rejected, it has been proved.", false, "Kanıt yetersiz kalmıştır; örneklem küçük olabilir.", "The evidence was not enough; the sample may be small."],
    ["n sabitken α'yı küçültmek β'yı büyütür.", "With n fixed, a smaller α makes β larger.", true, "Ret sınırı uzaklaşır; gerçek fark daha sık kaçar.", "The limit moves away; a true difference is missed more often."],
    ["Çok büyük örneklemde önemsiz bir fark da küçük p verebilir.", "In a very large sample a trivial difference can give a small p.", true, "Standart hata sıfıra gider. Farkın büyüklüğüne de bakın.", "The standard error goes to zero. Look at the size of the difference too."],
    ["Güç, H₀ doğruyken onu reddetmeme olasılığıdır.", "Power is the probability of not rejecting a true H₀.", false, "O 1 − α'dır. Güç, H₀ yanlışken reddetme olasılığı 1 − β'dır.", "That is 1 − α. Power is the probability 1 − β of rejecting a false H₀."],
    ["%95 aralık μ₀'ı içermiyorsa iki yanlı test α = 0,05'te reddeder.", "If the 95% interval does not contain μ₀, the two-sided test rejects at α = 0.05.", true, "Aynı hesabın iki yazılışı.", "Two ways of writing the same computation."],
  ])),
  // ---- 20 test-mean
  G("test-mean", "Test istatistiği", "The test statistic", (r) => {
    const m = r.num(20, 120, 5), n = r.pick([9, 16, 25, 36, 49]), s = r.num(3, 12, 0.5), x = m + r.pick([-1, 1]) * r.num(0.5, 5, 0.5), z = r.pick([0, 1]);
    return value(t(`H₀: μ = ${m}. x̄ = ${n5(x)}, ${z ? "σ" : "s"} = ${n4(s)}, n = ${n}. ${z ? "z" : "t"}?`, `H₀: μ = ${m}. x̄ = ${n5(x)}, ${z ? "σ" : "s"} = ${n4(s)}, n = ${n}. ${z ? "z" : "t"}?`), (x - m) / (s / sq(n)), [t(`Standart hata: ${n4(s)}/${sq(n)} = ${n4(s / sq(n))}`, `Standard error: ${n4(s)}/${sq(n)} = ${n4(s / sq(n))}`)], `(${n5(x)} − ${m})/${n4(s / sq(n))}`, () => I.test(z ? "meanZ" : "meanT", { xbar: x, sigma: s, s, n }, { null0: m }).stat);
  }),
  G("test-mean", "Karar", "The decision", (r) => {
    const m = r.num(20, 120, 5), n = r.num(8, 25, 1), s = r.num(3, 12, 0.5), [w, side] = r.pick(SIDES), x = Math.round((m + (r.pick([-1, 1, 1]) * (side === "less" ? -1 : 1) * r.num(0.6, 3.6, 0.3) * s) / sq(n)) * 10) / 10, o = I.test("meanT", { xbar: x, s, n }, { null0: m, side });
    if (x === m) return TYPES.find((d) => d.page === "test-mean").make(r);
    return verdict(r, t(`Normal ana kütle. H₀: μ = ${m}, H₁: μ ${w} ${m}, α = ${n4(0.05)}. x̄ = ${n5(x)}, s = ${n4(s)}, n = ${n}. (t${side === "two" ? "₀.₀₂₅" : "₀.₀₅"}, ν = ${n - 1}: ${dec(up(o.d, side === "two" ? 0.025 : 0.05), 3)})`, `A normal population. H₀: μ = ${m}, H₁: μ ${w} ${m}, α = 0.05. x̄ = ${n5(x)}, s = ${n4(s)}, n = ${n}. (t${side === "two" ? "₀.₀₂₅" : "₀.₀₅"}, ν = ${n - 1}: ${dec(up(o.d, side === "two" ? 0.025 : 0.05), 3)})`), "t", o.stat, (x - m) / s, o.reject, [`t = (${n5(x)} − ${m})/(${n4(s)}/√${n}) = ${dec(o.stat)}`, t(`Ret: ${limit("t", o.d, side, 0.05)}`, `Reject if ${limit("t", o.d, side, 0.05)}`)]);
  }),
  G("test-mean", "p-değeri", "The p-value", (r) => {
    const z = r.num(0.8, 2.9, 0.05) * r.pick([-1, 1]), [w, side] = r.pick(SIDES), low = Z.cdf(z), p = side === "two" ? 2 * Math.min(low, 1 - low) : side === "more" ? 1 - low : low;
    return value(t(`z testinde z = ${n4(z)}, H₁: μ ${w} μ₀. p-değeri?`, `In a z test z = ${n4(z)}, H₁: μ ${w} μ₀. The p-value?`), p, [side === "two" ? T("İki kuyruk: küçük alanın iki katı.", "Two tails: twice the smaller area.") : side === "more" ? T("Sağdaki alan.", "The area to the right.") : T("Soldaki alan.", "The area to the left.")], side === "two" ? `2·(1 − Φ(${n4(Math.abs(z))}))` : side === "more" ? `1 − Φ(${n4(z)})` : `Φ(${n4(z)})`, () => I.test("meanZ", { xbar: z, sigma: 1, n: 1 }, { side }).p);
  }),
  // ---- 21 test-proportion
  G("test-proportion", "Bir oran", "One proportion", (r) => {
    const n = r.num(100, 600, 50), p0 = r.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6]), x = Math.round(n * p0 + r.num(-2.8, 2.8, 0.2) * sq(n * p0 * (1 - p0))), o = I.test("prop", { x, n }, { null0: p0 });
    return value(t(`${n} denemede ${x} başarı. H₀: π = ${n4(p0)}. z?`, `${x} successes in ${n} trials. H₀: π = ${n4(p0)}. z?`), (x / n - p0) / sq((p0 * (1 - p0)) / n), [`p = ${x}/${n} = ${n4(x / n)}`, `√(${n4(p0)}·${n4(1 - p0)}/${n}) = ${n5(o.se)}`], `(${n4(x / n)} − ${n4(p0)})/${n5(o.se)}`, () => (x - n * p0) / sq(D.binomial(n, p0).var));
  }),
  G("test-proportion", "İki oran", "Two proportions", (r) => {
    const n1 = r.num(100, 400, 50), n2 = r.num(100, 400, 50), x1 = Math.round(n1 * r.num(0.2, 0.5, 0.01)), x2 = Math.round(n2 * r.num(0.2, 0.5, 0.01)), p = (x1 + x2) / (n1 + n2), k = r.pick([0, 1]), se = sq(p * (1 - p) * (1 / n1 + 1 / n2)), q = t(`Birinci grupta ${x1}/${n1}, ikincide ${x2}/${n2}. H₀: π₁ = π₂.`, `The first group has ${x1}/${n1}, the second ${x2}/${n2}. H₀: π₁ = π₂.`);
    return k ? value(`${q} ${T("Ortak oran p?", "The pooled proportion p?")}`, p, [T("İki örneklemi birleştirin.", "Put the samples together.")], `(${x1} + ${x2})/(${n1} + ${n2})`, () => (n1 * (x1 / n1) + n2 * (x2 / n2)) / (n1 + n2)) : value(`${q} z?`, (x1 / n1 - x2 / n2) / se, [`p = ${x1 + x2}/${n1 + n2} = ${n4(p)}`, t(`Standart hata: ${n5(se)}`, `Standard error: ${n5(se)}`)], `(${n4(x1 / n1)} − ${n4(x2 / n2)})/${n5(se)}`, () => I.test("propTwo", { x1, n1, x2, n2 }).stat);
  }),
  G("test-proportion", "Karar", "The decision", (r) => {
    const n = r.num(100, 500, 20), p0 = r.pick([0.1, 0.2, 0.3, 0.5]), [w, side] = r.pick(SIDES), z0 = r.pick([-1, 1, 1]) * (side === "less" ? -1 : 1) * r.num(0.6, 3, 0.3), x = Math.round(n * p0 + z0 * sq(n * p0 * (1 - p0))), o = I.test("prop", { x, n }, { null0: p0, side }), bad = (x / n - p0) / (p0 * (1 - p0));
    if (Math.abs(o.stat) < 0.15) return TYPES.find((d) => d.page === "test-proportion").make(r);
    return verdict(r, t(`${n} üründe ${x} kusurlu. H₀: π = ${n4(p0)}, H₁: π ${w} ${n4(p0)}, α = ${n4(0.05)}. (z₀.₀₅ = ${n4(1.645)}, z₀.₀₂₅ = ${n4(1.96)})`, `${x} of ${n} items are faulty. H₀: π = ${n4(p0)}, H₁: π ${w} ${n4(p0)}, α = 0.05. (z₀.₀₅ = 1.645, z₀.₀₂₅ = 1.96)`), "z", o.stat, bad, o.reject, [`p = ${n4(x / n)}, z = (${n4(x / n)} − ${n4(p0)})/${n5(o.se)} = ${dec(o.stat)}`, t(`Ret: ${limit("z", Z, side, 0.05)}`, `Reject if ${limit("z", Z, side, 0.05)}`)]);
  }),
  // ---- 22 test-two-means
  G("test-two-means", "Eşit varyanslarla t", "t with equal variances", (r) => {
    const n1 = r.num(6, 15, 1), n2 = r.num(6, 15, 1), x1 = r.num(40, 60, 0.5), x2 = x1 + r.pick([-1, 1]) * r.num(1, 6, 0.5), a = r.num(2, 6, 0.5), b = r.num(2, 6, 0.5), sp = ((n1 - 1) * a * a + (n2 - 1) * b * b) / (n1 + n2 - 2), se = sq(sp * (1 / n1 + 1 / n2));
    return value(t(`x̄₁ = ${n4(x1)}, s₁ = ${n4(a)}, n₁ = ${n1}; x̄₂ = ${n4(x2)}, s₂ = ${n4(b)}, n₂ = ${n2}. Varyanslar eşit sayılıyor. H₀: μ₁ = μ₂. t?`, `x̄₁ = ${n4(x1)}, s₁ = ${n4(a)}, n₁ = ${n1}; x̄₂ = ${n4(x2)}, s₂ = ${n4(b)}, n₂ = ${n2}. Equal variances are assumed. H₀: μ₁ = μ₂. t?`), (x1 - x2) / se, [t(`Birleştirilmiş varyans: ${n4(sp)}`, `Pooled variance: ${n4(sp)}`), `√(${n4(sp)}·(1/${n1} + 1/${n2})) = ${n4(se)}`], `(${n4(x1)} − ${n4(x2)})/${n4(se)}`, () => I.test("diffPooled", { xbar1: x1, s1: a, n1, xbar2: x2, s2: b, n2 }).stat);
  }),
  G("test-two-means", "Welch", "Welch", (r) => {
    const n1 = r.num(6, 12, 1), n2 = r.num(15, 30, 1), a = r.num(6, 12, 0.5), b = r.num(1, 4, 0.5), k = r.pick([0, 1]), u = (a * a) / n1, v = (b * b) / n2, df = (u + v) ** 2 / (u ** 2 / (n1 - 1) + v ** 2 / (n2 - 1));
    return value(t(`s₁ = ${n4(a)}, n₁ = ${n1}; s₂ = ${n4(b)}, n₂ = ${n2}. Varyanslar eşit sayılmıyor. ${k ? "Welch serbestlik derecesi" : "Farkın standart hatası"}?`, `s₁ = ${n4(a)}, n₁ = ${n1}; s₂ = ${n4(b)}, n₂ = ${n2}. Equal variances are not assumed. ${k ? "Welch's degrees of freedom" : "The standard error of the difference"}?`), k ? df : sq(u + v), [`s₁²/n₁ = ${n4(u)}, s₂²/n₂ = ${n4(v)}`], k ? `(${n4(u)} + ${n4(v)})²/(${n4(u)}²/${n1 - 1} + ${n4(v)}²/${n2 - 1})` : `√(${n4(u)} + ${n4(v)})`, () => { const o = I.PROCEDURES.diffWelch.of({ xbar1: 0, s1: a, n1, xbar2: 0, s2: b, n2 }); return k ? o.df : o.se; });
  }),
  G("test-two-means", "Fark en az δ₀ mı?", "Is the difference more than δ₀?", (r) => {
    const n1 = r.num(30, 60, 5), n2 = r.num(30, 60, 5), a = r.num(3, 9, 1), b = r.num(3, 9, 1), d0 = r.num(1, 3, 1), x2 = r.num(40, 60, 0.5), x1 = x2 + d0 + r.num(0.5, 5, 0.5), se = sq((a * a) / n1 + (b * b) / n2), z = (x1 - x2 - d0) / se, no = z > 1.645, bad = (x1 - x2) / se;
    return verdict(r, t(`σ₁ = ${a}, σ₂ = ${b} biliniyor; x̄₁ = ${n4(x1)} (n₁ = ${n1}), x̄₂ = ${n4(x2)} (n₂ = ${n2}). H₀: μ₁ − μ₂ = ${d0}, H₁: μ₁ − μ₂ > ${d0}, α = ${n4(0.05)} (z = ${n4(1.645)}).`, `σ₁ = ${a}, σ₂ = ${b} are known; x̄₁ = ${n4(x1)} (n₁ = ${n1}), x̄₂ = ${n4(x2)} (n₂ = ${n2}). H₀: μ₁ − μ₂ = ${d0}, H₁: μ₁ − μ₂ > ${d0}, α = 0.05 (z = 1.645).`), "z", z, bad, no, [t(`Standart hata: ${n4(se)}`, `Standard error: ${n4(se)}`), `z = (${n4(x1 - x2)} − ${d0})/${n4(se)} = ${dec(z)}`]);
  }),
  G("test-two-means", "Hangi test?", "Which test?", facts([
    ["İki makinenin varyansları yıllardır bilinir; 40'ar parça ölçülür.", "The variances of two machines have been known for years; 40 pieces of each are measured.", "z", [["t, ν = 78", "t, ν = 78"], ["Welch t", "Welch t"], ["eşleştirilmiş t", "paired t"]], "σ₁ ve σ₂ biliniyor.", "σ₁ and σ₂ are known."],
    ["8 ve 10 gözlem, varyanslar bilinmiyor ama eşit sayılıyor.", "8 and 10 observations, variances unknown but taken as equal.", "t, ν = 16", ["t, ν = 18", "t, ν = 17", "z"], "ν = 8 + 10 − 2.", "ν = 8 + 10 − 2."],
    ["12 ve 30 gözlem, s₁ = 9, s₂ = 2.", "12 and 30 observations, s₁ = 9, s₂ = 2.", ["Welch t", "Welch t"], ["t, ν = 40", "z", ["eşleştirilmiş t", "paired t"]], "Varyanslar açıkça farklı; birleştirmek yanıltır.", "The variances clearly differ; pooling would mislead."],
    ["Aynı 15 kişinin sabah ve akşam nabzı.", "The pulse of the same 15 people in the morning and in the evening.", "t, ν = 14", ["t, ν = 28", "z", ["Welch t", "Welch t"]], "Eşleştirilmiş: 15 fark.", "Paired: 15 differences."],
    ["Normal iki ana kütle, soru: varyanslar farklı mı?", "Two normal populations; do the variances differ?", "F", ["z", "χ²", ["Welch t", "Welch t"]], "İki örneklem varyansının oranı.", "The ratio of two sample variances."],
    ["Bir süreçte σ = 2 sözü verilmiş; 20 ölçüm var. Söz tutuluyor mu?", "A process is promised to have σ = 2; there are 20 measurements. Is the promise kept?", "χ²", ["F", "z", "t, ν = 19"], "Tek varyans: (n − 1)s²/σ₀².", "One variance: (n − 1)s²/σ₀²."],
  ])),
  // ---- 23 test-paired
  G("test-paired", "Farklardan t", "t from the differences", (r) => {
    const n = r.num(5, 9, 1), y = some(r, n, 30, 60, 1), d = some(r, n, -2, 8, 1); if (S.squares(d) === 0) d[0]++;
    const x = y.map((v, i) => v + d[i]), m = S.mean(d), s = S.sd(d);
    return value(t(`Önce: ${list(x)}. Sonra: ${list(y)}. H₀: μ_D = 0, d = önce − sonra. t?`, `Before: ${list(x)}. After: ${list(y)}. H₀: μ_D = 0, d = before − after. t?`), m / (s / sq(n)), [`d: ${list(d)}`, `d̄ = ${n4(m)}, s_d = ${n4(s)}`], `${n4(m)}/(${n4(s)}/√${n})`, () => { const e = x.map((v, i) => v - y[i]); return (S.mean(x) - S.mean(y)) / sq(S.squares(e) / (n * (n - 1))); });
  }),
  G("test-paired", "Özet sayılarla karar", "Deciding from the summary", (r) => {
    const n = r.num(8, 20, 1), s = r.num(2, 8, 0.5), m = Math.round(((r.num(0.6, 3.6, 0.3) * s) / sq(n)) * 10) / 10 || 0.5, o = I.test("paired", { dbar: m, sd: s, n }, { side: "more" });
    return verdict(r, t(`${n} çift; farkların ortalaması ${n4(m)}, standart sapması ${n4(s)}. H₁: μ_D > 0, α = ${n4(0.05)} (t₀.₀₅, ν = ${n - 1}: ${dec(up(o.d, 0.05), 3)}).`, `${n} pairs; the differences have mean ${n4(m)} and standard deviation ${n4(s)}. H₁: μ_D > 0, α = 0.05 (t₀.₀₅, ν = ${n - 1}: ${dec(up(o.d, 0.05), 3)}).`), "t", o.stat, m / s, o.reject, [`t = ${n4(m)}/(${n4(s)}/√${n}) = ${dec(o.stat)}`, t(`Ret: ${limit("t", o.d, "more", 0.05)}`, `Reject if ${limit("t", o.d, "more", 0.05)}`)]);
  }),
  G("test-paired", "Farkın varyansı", "The variance of the difference", (r) => {
    const a = r.num(4, 9, 1), b = r.num(4, 9, 1), rho = r.num(0, 0.9, 0.1), k = r.pick([0, 1]), n = r.num(8, 20, 1), v = a * a + b * b - 2 * rho * a * b;
    return value(t(`σ_X = ${a}, σ_Y = ${b}, iki ölçüm arasındaki korelasyon ${n4(rho)}. ${k ? `n = ${n} çift için D̄'nin standart hatası` : "Var(X − Y)"}?`, `σ_X = ${a}, σ_Y = ${b}, the correlation of the two measurements is ${n4(rho)}. ${k ? `The standard error of D̄ for n = ${n} pairs` : "Var(X − Y)"}?`), k ? sq(v / n) : v, [`Cov = ${n4(rho)}·${a}·${b} = ${n4(rho * a * b)}`, `Var(X − Y) = ${a * a} + ${b * b} − 2·${n4(rho * a * b)}`], k ? `√(${n4(v)}/${n})` : "Var(X − Y)", () => { const w = (a - rho * b) ** 2 + (1 - rho * rho) * b * b; return k ? sq(w / n) : w; });
  }),
  // ---- 24 test-variance
  G("test-variance", "Ki-kare istatistiği", "The chi-squared statistic", (r) => {
    const n = r.num(8, 30, 1), s = r.num(1, 8, 0.5), s0 = r.num(1, 8, 0.5);
    return value(t(`n = ${n}, s = ${n4(s)}. H₀: σ = ${n4(s0)}. χ²?`, `n = ${n}, s = ${n4(s)}. H₀: σ = ${n4(s0)}. χ²?`), ((n - 1) * s * s) / (s0 * s0), [T("Standart sapmaların karelerini alın.", "Square the standard deviations.")], `${n - 1}·${n4(s * s)}/${n4(s0 * s0)}`, () => I.test("variance", { s, n }, { null0: s0 * s0 }).stat);
  }),
  G("test-variance", "Oynaklık arttı mı?", "Has the spread grown?", (r) => {
    const n = r.num(10, 26, 1), v0 = r.pick([4, 9, 16, 25]), v = Math.round(v0 * r.num(0.8, 2.6, 0.1) * 10) / 10, o = I.test("variance", { s: sq(v), n }, { null0: v0, side: "more" });
    return verdict(r, t(`Normal ana kütle, n = ${n}, s² = ${n4(v)}. H₀: σ² = ${v0}, H₁: σ² > ${v0}, α = ${n4(0.05)} (χ²₀.₀₅, ν = ${n - 1}: ${dec(up(o.d, 0.05), 2)}).`, `A normal population, n = ${n}, s² = ${n4(v)}. H₀: σ² = ${v0}, H₁: σ² > ${v0}, α = 0.05 (χ²₀.₀₅, ν = ${n - 1}: ${dec(up(o.d, 0.05), 2)}).`), "χ²", o.stat, (n * v) / v0, o.reject, [`χ² = ${n - 1}·${n4(v)}/${v0} = ${dec(o.stat)}`, t(`Ret: χ² > ${dec(up(o.d, 0.05), 2)}`, `Reject if χ² > ${dec(up(o.d, 0.05), 2)}`)]);
  }),
  G("test-variance", "F testi", "The F test", (r) => {
    const n1 = r.pick([9, 11, 13, 16, 21]), n2 = r.pick([8, 10, 12, 15]), b = r.num(2, 5, 0.5), a = b + r.num(0.5, 4, 0.5), d = D.fisher(n1 - 1, n2 - 1), c = up(d, 0.025), F = (a * a) / (b * b);
    return verdict(r, t(`s₁ = ${n4(a)} (n₁ = ${n1}), s₂ = ${n4(b)} (n₂ = ${n2}). H₁: σ₁² ≠ σ₂², α = ${n4(0.05)}. F₀.₀₂₅(${n1 - 1}; ${n2 - 1}) = ${dec(c, 2)}.`, `s₁ = ${n4(a)} (n₁ = ${n1}), s₂ = ${n4(b)} (n₂ = ${n2}). H₁: σ₁² ≠ σ₂², α = 0.05. F₀.₀₂₅(${n1 - 1}; ${n2 - 1}) = ${dec(c, 2)}.`), "F", F, a / b, I.test("varRatio", { s1: a, n1, s2: b, n2 }, { null0: 1 }).reject, [`F = ${n4(a * a)}/${n4(b * b)} = ${dec(F)}`, T("Büyük varyans üstte olduğu için yalnız sağ sınıra bakmak yeter.", "With the larger variance on top only the right limit matters."), `${dec(F)} ${F > c ? ">" : "<"} ${dec(c, 2)}`]);
  }),
  // ---- 25 regression
  G("regression", "Toplamlardan doğru", "The line from the sums", (r) => {
    const n = r.num(5, 8, 1), x = Array.from({ length: n }, (_, i) => i + r.num(1, 3, 1)), y = x.map((v) => 4 + 3 * v + r.num(-4, 4, 1)), f = fit(x, y), sx = S.total(x), sy = S.total(y), sxy = S.total(x.map((v, i) => v * y[i])), sxx = S.total(x.map((v) => v * v)), k = r.pick([0, 1]), top = n * sxy - sx * sy, bot = n * sxx - sx * sx;
    return value(t(`n = ${n}, Σx = ${sx}, Σy = ${sy}, Σxy = ${sxy}, Σx² = ${sxx}. En küçük kareler doğrusunun ${k ? "sabiti b₀" : "eğimi b₁"}?`, `n = ${n}, Σx = ${sx}, Σy = ${sy}, Σxy = ${sxy}, Σx² = ${sxx}. The ${k ? "intercept b₀" : "slope b₁"} of the least squares line?`), k ? sy / n - (top / bot) * (sx / n) : top / bot, [`b₁ = (${n}·${sxy} − ${sx}·${sy})/(${n}·${sxx} − ${sx}²) = ${top}/${bot} = ${n5(top / bot)}`], k ? `b₀ = ${n5(sy / n)} − ${sgn(top / bot)}·${n5(sx / n)}` : "b₁", () => (k ? f.b0 : f.b1));
  }),
  G("regression", "Öngörü", "Prediction", (r) => {
    const mx = r.num(5, 20, 1), my = r.num(30, 90, 1), b = r.pick([-3, -2.5, -1.5, 1.2, 2, 2.4, 3.5]), x = mx + r.pick([-3, -2, 2, 3, 4]);
    return value(t(`x̄ = ${mx}, ȳ = ${my}, b₁ = ${n4(b)}. x = ${x} için ŷ?`, `x̄ = ${mx}, ȳ = ${my}, b₁ = ${n4(b)}. ŷ at x = ${x}?`), my + b * (x - mx), [`b₀ = ${my} − ${sgn(b)}·${mx} = ${n4(my - b * mx)}`], `${n4(my - b * mx)} + ${sgn(b)}·${x}`, () => fit([mx - 1, mx + 1], [my - b, my + b]).at(x));
  }),
  G("regression", "Artık", "The residual", (r) => {
    const b0 = r.num(2, 20, 0.5), b1 = r.num(0.5, 4, 0.1), x = r.num(2, 12, 1), e = r.pick([-1, 1]) * r.num(0.4, 5, 0.1), y = Math.round((b0 + b1 * x + e) * 10) / 10;
    return value(t(`ŷ = ${n4(b0)} + ${n4(b1)}x. Gözlem (${x}; ${n5(y)}). Artık?`, `ŷ = ${n4(b0)} + ${n4(b1)}x. The observation (${x}; ${n5(y)}). The residual?`), y - (b0 + b1 * x), [`ŷ = ${n5(b0 + b1 * x)}`, "e = y − ŷ"], `${n5(y)} − ${n5(b0 + b1 * x)}`);
  }),
  G("regression", "Doğrunun özellikleri", "Properties of the line", claims([
    ["En küçük kareler doğrusu (x̄; ȳ) noktasından geçer.", "The least squares line passes through (x̄; ȳ).", true, "b₀ = ȳ − b₁x̄.", "b₀ = ȳ − b₁x̄."],
    ["Artıkların toplamı sıfırdır.", "The residuals add up to zero.", true, "Birinci normal denklem.", "The first normal equation."],
    ["Doğru, noktaların en az yarısından geçer.", "The line passes through at least half of the points.", false, "Hiçbirinden geçmeyebilir.", "It may miss them all."],
    ["x'in y üzerine regresyonu, aynı doğrunun ters yazılışıdır.", "The regression of x on y is the same line solved for x.", false, "Yatay uzaklıkları küçültür; r² = 1 değilse başka doğrudur.", "It minimises horizontal distances; unless r² = 1, it is another line."],
    ["y'nin birimi dakikadan saate çevrilirse eğim 60'ta birine iner.", "If y is changed from minutes to hours, the slope is divided by 60.", true, "b₁'in birimi y/x'tir.", "The unit of b₁ is y per x."],
    ["Doğru, verinin çok dışındaki x'ler için de güvenle kullanılır.", "The line can safely be used for x far outside the data.", false, "İlişkinin orada da doğrusal olduğunu bilmiyoruz.", "We do not know that the link is still linear there."],
  ])),
  // ---- 26 r-squared
  G("r-squared", "Kareler toplamlarından", "From the sums of squares", (r) => {
    const T0 = r.num(200, 900, 10), e = Math.round(T0 * r.num(0.05, 0.7, 0.01)), k = r.pick([0, 1, 2]);
    return value(t(`TKT = ${T0}, ${k === 1 ? `RKT = ${T0 - e}` : `AKT = ${e}`}. ${k === 2 ? "Eğim negatif. r" : "R²"}?`, `SST = ${T0}, ${k === 1 ? `SSR = ${T0 - e}` : `SSE = ${e}`}. ${k === 2 ? "The slope is negative. r" : "R²"}?`), k === 2 ? -sq(1 - e / T0) : 1 - e / T0, [k === 1 ? T("R² = RKT/TKT", "R² = SSR/SST") : T("R² = 1 − AKT/TKT", "R² = 1 − SSE/SST")], k === 1 ? `${T0 - e}/${T0}` : k === 2 ? `−√(1 − ${e}/${T0})` : `1 − ${e}/${T0}`, () => (k === 2 ? -sq((T0 - e) / T0) : (T0 - e) / T0));
  }),
  G("r-squared", "Küçük bir veri", "A small data set", (r) => {
    const x = [1, 2, 3, 4, 5], y = x.map((v) => 5 + r.pick([2, 3]) * v + r.num(-4, 4, 1)), f = fit(x, y); if (f.sst === 0) y[0]++;
    const g = fit(x, y);
    return value(t(`x: 1; 2; 3; 4; 5. y: ${list(y)}. R²?`, `x: 1; 2; 3; 4; 5. y: ${list(y)}. R²?`), g.sxy ** 2 / (g.sxx * g.syy), [`Σ(x − x̄)(y − ȳ) = ${n4(g.sxy)}, Σ(x − x̄)² = 10, Σ(y − ȳ)² = ${n4(g.syy)}`], `${sgn(g.sxy)}²/(10·${n4(g.syy)})`, () => 1 - S.total(y.map((v, i) => (v - g.at(x[i])) ** 2)) / S.squares(y));
  }),
  G("r-squared", "R² ne söyler?", "What does R² say?", claims([
    ["R² = 0,81 ise r = 0,9 ya da −0,9'dur.", "If R² = 0.81, r is 0.9 or −0.9.", true, "İşaret eğimin işaretidir.", "The sign is that of the slope."],
    ["R²'nin yüksek olması modelin doğru olduğunu kanıtlar.", "A high R² proves that the model is right.", false, "Eğri bir ilişkide de yüksek çıkabilir; artıklara bakın.", "It can be high for a curved link too; look at the residuals."],
    ["Bütün noktalar doğrunun üzerindeyse R² = 1'dir (y sabit değilse).", "If all points lie on the line, R² = 1 (unless y is constant).", true, "AKT = 0.", "SSE = 0."],
    ["R² = 0,6, x bir artınca y'nin 0,6 arttığını söyler.", "R² = 0.6 says that y rises by 0.6 when x rises by one.", false, "Bunu eğim söyler. R², açıklanan değişim payıdır.", "The slope says that. R² is the share of the variation explained."],
    ["x'in birimi değişirse R² değişmez.", "A change of the unit of x leaves R² alone.", true, "Pay ve payda aynı katsayıyla değişir.", "Numerator and denominator change by the same factor."],
    ["Modele değişken eklemek R²'yi düşürebilir.", "Adding a variable to the model can lower R².", false, "En kötü ihtimalle katsayısı 0 olur ve R² aynı kalır.", "At worst its coefficient is 0 and R² stays the same."],
  ])),
  // ---- 27 slope-inference
  G("slope-inference", "Artık varyansı", "The residual variance", (r) => {
    const n = r.num(6, 25, 1), e = r.num(10, 200, 5), k = r.pick([0, 1]);
    return value(t(`n = ${n} noktaya bir doğru oturtuldu, AKT = ${e}. ${k ? "s (artık standart sapması)" : "s²"}?`, `A line was fitted to n = ${n} points, SSE = ${e}. ${k ? "s (the residual standard deviation)" : "s²"}?`), k ? sq(e / (n - 2)) : e / (n - 2), [t(`İki katsayı tahmin edildi: ν = ${n - 2}`, `Two coefficients were estimated: ν = ${n - 2}`)], k ? `√(${e}/${n - 2})` : `${e}/${n - 2}`);
  }),
  G("slope-inference", "Eğim testi", "Testing the slope", (r) => {
    const n = r.num(8, 24, 1), s = r.num(1, 6, 0.5), sxx = r.pick([25, 36, 64, 100, 144]), se = s / sq(sxx), b = Math.round(r.pick([-1, 1]) * r.num(0.5, 4.5, 0.25) * se * 100) / 100, d = D.student(n - 2), c = up(d, 0.025), tt = b / se;
    return verdict(r, t(`n = ${n}, b₁ = ${n4(b)}, s = ${n4(s)}, Σ(x − x̄)² = ${sxx}. H₀: β₁ = 0, H₁: β₁ ≠ 0, α = ${n4(0.05)} (t₀.₀₂₅, ν = ${n - 2}: ${dec(c)}).`, `n = ${n}, b₁ = ${n4(b)}, s = ${n4(s)}, Σ(x − x̄)² = ${sxx}. H₀: β₁ = 0, H₁: β₁ ≠ 0, α = 0.05 (t₀.₀₂₅, ν = ${n - 2}: ${dec(c)}).`), "t", tt, b / s, Math.abs(tt) > c, [`se(b₁) = ${n4(s)}/√${sxx} = ${n4(se)}`, `t = ${n4(b)}/${n4(se)} = ${dec(tt)}`]);
  }),
  G("slope-inference", "Veriden t", "t from the data", (r) => {
    const x = [1, 2, 3, 4, 5, 6], y = x.map((v) => 6 + 2 * v + r.num(-3, 3, 1)); let f = fit(x, y); if (f.sse < 0.5) { y[2] += 2; f = fit(x, y); }
    return value(t(`x: 1; 2; 3; 4; 5; 6. y: ${list(y)}. Eğimin standart hatası? (AKT = ${n5(f.sse)}, Σ(x − x̄)² = ${n4(17.5)})`, `x: 1; 2; 3; 4; 5; 6. y: ${list(y)}. The standard error of the slope? (SSE = ${n5(f.sse)}, Σ(x − x̄)² = 17.5)`), sq(f.sse / 4 / 17.5), [`s² = ${n5(f.sse)}/4 = ${n5(f.s2)}`], `√(${n5(f.s2)}/${n4(17.5)})`, () => f.b1 / slopeTest(f).t);
  }),
  G("slope-inference", "İki bant", "The two bands", (r) => {
    const n = r.pick([10, 12, 15, 20]), s = r.num(1, 6, 0.5), one = r.pick([0, 1]), c = up(D.student(n - 2), 0.025);
    return value(t(`n = ${n}, s = ${n4(s)}. x* = x̄ noktasında ${one ? "tek bir yeni gözlem" : "ortalama y"} için %95 yarı genişlik (t = ${dec(c)})?`, `n = ${n}, s = ${n4(s)}. The 95% half-width at x* = x̄ for ${one ? "a single new observation" : "the mean of y"} (t = ${dec(c)})?`), c * s * sq((one ? 1 : 0) + 1 / n), [T("x* = x̄ olduğundan uzaklık terimi 0.", "At x* = x̄ the distance term is 0.")], `${dec(c)}·${n4(s)}·√(${one ? "1 + " : ""}1/${n})`, () => c * sq((one ? s * s : 0) + (s * s) / n));
  }),
  // ---- 28 nonlinear
  G("nonlinear", "Geri dönüş", "Turning back", (r) => {
    const a = r.num(0.5, 4, 0.1), b = r.pick([-1, 1]) * r.num(0.05, 0.6, 0.05), x = r.num(1, 6, 1), k = r.pick([0, 1, 2]);
    if (k === 2) { const p = r.num(0.5, 2.5, 0.25); return value(t(`ln x'e karşı ln y doğrusu: ln y = ${n4(a)} + ${n4(p)}·ln x. x = ${x + 1} için ŷ?`, `The line of ln y against ln x: ln y = ${n4(a)} + ${n4(p)}·ln x. ŷ at x = ${x + 1}?`), Math.exp(a) * (x + 1) ** p, [`ŷ = e^(${n4(a)})·x^(${n4(p)})`], `${n5(Math.exp(a))}·${x + 1}^(${n4(p)})`, () => Math.exp(a + p * Math.log(x + 1))); }
    return k ? value(t(`ln y = ${n4(a)} + ${sgn(b)}·x. ŷ = A·e^(bx) biçiminde A?`, `ln y = ${n4(a)} + ${sgn(b)}·x. In the form ŷ = A·e^(bx), A?`), Math.exp(a), ["A = e^(b₀)"], `e^(${n4(a)})`) : value(t(`ln y = ${n4(a)} + ${sgn(b)}·x. x = ${x} için ŷ?`, `ln y = ${n4(a)} + ${sgn(b)}·x. ŷ at x = ${x}?`), Math.exp(a + b * x), [`ln ŷ = ${n4(a + b * x)}`], `e^(${n4(a + b * x)})`, () => Math.exp(a) * Math.exp(b) ** x);
  }),
  G("nonlinear", "Yarılanma ve katlanma", "Halving and doubling", (r) => {
    const b = r.num(0.05, 0.8, 0.05), k = r.pick([0, 1, 2]);
    return k < 2 ? value(t(`ŷ = a·e^(${k ? "" : "−"}${n4(b)}x). ${k ? "Katlanma" : "Yarılanma"} süresi (x biriminde)?`, `ŷ = a·e^(${k ? "" : "−"}${n4(b)}x). The ${k ? "doubling" : "halving"} time (in units of x)?`), Math.LN2 / b, [k ? "e^(bx) = 2" : "e^(−bx) = 1/2"], `ln 2/${n4(b)}`, () => { let x = 0, lo = 0, hi = 100; for (let i = 0; i < 80; i++) { x = (lo + hi) / 2; if (Math.exp(b * x) < 2) lo = x; else hi = x; } return x; })
      : value(t(`ŷ = a·e^(−${n4(b)}x). x bir artınca y yüzde kaç azalır?`, `ŷ = a·e^(−${n4(b)}x). By what percentage does y fall when x rises by one?`), 100 * (1 - Math.exp(-b)), [`e^(−${n4(b)}) = ${n4(Math.exp(-b))}`], `100·(1 − ${n4(Math.exp(-b))})`, () => (100 * (Math.exp(0) - Math.exp(-b))) / 1, "%");
  }),
  G("nonlinear", "Üssü bulmak", "Finding the exponent", (r) => {
    const f = r.pick([2, 3, 10]), g = r.num(1.3, 6, 0.1);
    return value(t(`Kuvvet modeli y = a·x^b. x ${f} katına çıkınca y ${n4(g)} katına çıkıyor. b?`, `The power model y = a·x^b. When x becomes ${f} times as large, y becomes ${n4(g)} times as large. b?`), Math.log(g) / Math.log(f), [`${f}^b = ${n4(g)}`], `ln ${n4(g)}/ln ${f}`, () => fit([0, Math.log(f)], [0, Math.log(g)]).b1);
  }),
  G("nonlinear", "Hangi dönüşüm?", "Which transformation?", facts([
    ["Her gün, bir önceki günün yaklaşık 1,3 katı görüntülenme.", "Each day about 1.3 times the views of the day before.", ["x'e karşı ln y", "ln y against x"], [["ln x'e karşı y", "y against ln x"], ["ln x'e karşı ln y", "ln y against ln x"], ["1/x'e karşı y", "y against 1/x"]], "Eşit adımda eşit oran: üstel.", "Equal ratios at equal steps: exponential."],
    ["Fren mesafesi: hız iki katına çıkınca yaklaşık dört katı.", "Braking distance: about four times as long at twice the speed.", ["ln x'e karşı ln y", "ln y against ln x"], [["x'e karşı ln y", "ln y against x"], ["ln x'e karşı y", "y against ln x"], ["1/x'e karşı y", "y against 1/x"]], "x'in katı, y'nin katı: kuvvet.", "Ratios of x give ratios of y: a power."],
    ["Her iki katına çıkışta puan sabit bir miktar (6 puan) artıyor.", "Each doubling of x adds a constant amount (6 points) to y.", ["ln x'e karşı y", "y against ln x"], [["x'e karşı ln y", "ln y against x"], ["ln x'e karşı ln y", "ln y against ln x"], ["1/x'e karşı y", "y against 1/x"]], "x'in katı, y'nin farkı: logaritmik.", "Ratios of x give differences of y: logarithmic."],
    ["Birim maliyet: sabit gider üretim sayısına bölünüyor.", "Unit cost: a fixed cost divided by the number produced.", ["1/x'e karşı y", "y against 1/x"], [["x'e karşı ln y", "ln y against x"], ["ln x'e karşı y", "y against ln x"], ["ln x'e karşı ln y", "ln y against ln x"]], "y = a + b/x.", "y = a + b/x."],
    ["Bir ilacın her saat yüzde 20'si atılıyor.", "20% of a drug is lost every hour.", ["x'e karşı ln y", "ln y against x"], [["ln x'e karşı y", "y against ln x"], ["ln x'e karşı ln y", "ln y against ln x"], ["1/x'e karşı y", "y against 1/x"]], "Sabit yüzde: üstel azalma.", "A constant percentage: exponential decay."],
    ["Verim gübreyle önce artıyor, sonra azalıyor.", "The yield first rises with the fertiliser, then falls.", ["dönüşüm yok: x² terimi ekle", "none: add a term x²"], [["x'e karşı ln y", "ln y against x"], ["ln x'e karşı y", "y against ln x"], ["ln x'e karşı ln y", "ln y against ln x"]], "Tepe yapan eğri, bir dönüşümle doğru olmaz; ikinci derece model.", "A curve with a peak cannot be straightened; use a quadratic model."],
  ], "Hangi çizim doğru verir?", "Which plot gives a straight line?")),
  // ---- 29 correlation
  G("correlation", "r'yi hesaplayın", "Compute r", (r) => {
    const sxx = r.num(10, 90, 5), syy = r.num(50, 400, 10), rho = r.pick([-1, 1]) * r.num(0.2, 0.95, 0.05), sxy = Math.round(rho * sq(sxx * syy)), k = r.pick([0, 1]), v = sxy / sq(sxx * syy);
    return k ? value(t(`b₁ = ${n4(sxy / sxx)}, s_x = ${n4(sq(sxx / 9))}, s_y = ${n4(sq(syy / 9))}. r?`, `b₁ = ${n4(sxy / sxx)}, s_x = ${n4(sq(sxx / 9))}, s_y = ${n4(sq(syy / 9))}. r?`), v, ["r = b₁·s_x/s_y"], `${sgn(sxy / sxx)}·${n4(sq(sxx / 9))}/${n4(sq(syy / 9))}`, () => ((sxy / sxx) * sq(sxx)) / sq(syy))
      : value(t(`Σ(x − x̄)(y − ȳ) = ${n5(sxy)}, Σ(x − x̄)² = ${sxx}, Σ(y − ȳ)² = ${syy}. r?`, `Σ(x − x̄)(y − ȳ) = ${n5(sxy)}, Σ(x − x̄)² = ${sxx}, Σ(y − ȳ)² = ${syy}. r?`), v, [], `${n5(sxy)}/√(${sxx}·${syy})`, () => Math.sign(sxy) * sq((sxy ** 2 / sxx) / syy));
  }),
  G("correlation", "Anlamlı mı?", "Is it significant?", (r) => {
    const n = r.pick([10, 12, 18, 27, 38, 52]), v = r.pick([-1, 1]) * r.num(0.2, 0.75, 0.05), tt = (v * sq(n - 2)) / sq(1 - v * v), c = up(D.student(n - 2), 0.025);
    return verdict(r, t(`n = ${n}, r = ${n4(v)}. H₀: ρ = 0, H₁: ρ ≠ 0, α = ${n4(0.05)} (t₀.₀₂₅, ν = ${n - 2}: ${dec(c)}).`, `n = ${n}, r = ${n4(v)}. H₀: ρ = 0, H₁: ρ ≠ 0, α = 0.05 (t₀.₀₂₅, ν = ${n - 2}: ${dec(c)}).`), "t", tt, v * sq(n), Math.abs(tt) > c, [`t = ${sgn(v)}·√${n - 2}/√(1 − ${n4(v * v)}) = ${dec(tt)}`]);
  }),
  G("correlation", "Sıra korelasyonu", "Rank correlation", (r) => {
    const n = r.num(5, 7, 1), a = Array.from({ length: n }, (_, i) => i + 1), b = [...a]; for (let i = n - 1; i > 0; i--) { const j = r.num(Math.max(0, i - 3), i, 1); [b[i], b[j]] = [b[j], b[i]]; }
    const d2 = S.total(a.map((v, i) => (v - b[i]) ** 2));
    return value(t(`İki jürinin sıralaması: ${list(a)} ve ${list(b)}. Spearman r_s?`, `The rankings of two judges: ${list(a)} and ${list(b)}. Spearman's r_s?`), 1 - (6 * d2) / (n * (n * n - 1)), [`Σd² = ${d2}`], `1 − 6·${d2}/(${n}·${n * n - 1})`, () => spearman(a, b));
  }),
  G("correlation", "Korelasyon ne demek?", "What does correlation mean?", claims([
    ["r = 0 ise x ile y bağımsızdır.", "If r = 0, x and y are independent.", false, "Yalnız doğrusal ilişki yok; y = x² simetrik bir x'te r = 0 verir.", "Only no linear link; y = x² with symmetric x gives r = 0."],
    ["x ile y'nin yerini değiştirmek r'yi değiştirmez.", "Swapping x and y does not change r.", true, "Formül ikisinde simetriktir.", "The formula is symmetric."],
    ["r = 0,9, x'in y'ye neden olduğunu gösterir.", "r = 0.9 shows that x causes y.", false, "Ters yön, karıştırıcı ya da rastlantı da olabilir; deney gerekir.", "It may be the other way round, a confounder or chance; you need an experiment."],
    ["y'nin bütün değerleri −2 ile çarpılırsa r işaret değiştirir.", "If all values of y are multiplied by −2, r changes its sign.", true, "Büyüklüğü aynı kalır.", "Its size stays the same."],
    ["r = 0,8, r = 0,4'ün iki katı değişim açıklar.", "r = 0.8 explains twice as much variation as r = 0.4.", false, "r² karşılaştırılır: 0,64, 0,16'nın dört katı.", "Compare r²: 0.64 is four times 0.16."],
    ["Tek bir uç nokta r'yi büyük ölçüde değiştirebilir.", "A single extreme point can change r a great deal.", true, "Önce çizin.", "Draw first."],
    ["Eğri ama hep artan bir ilişkide Spearman katsayısı 1'dir.", "For a curved but always increasing link Spearman's coefficient is 1.", true, "Sıralar birebir aynıdır.", "The ranks agree exactly."],
  ])),
];
/** t₀.₀₅ is written t₀,₀₅ in Turkish. */
const comma = (o) => (typeof o === "string" ? t(o.replace(/₀\.(?=[₀-₉])/g, "₀,"), o) : o);
export const DRILLS = TYPES.map((d) => ({ page: d.page, get name() { return d.name; }, make: (r) => { const q = d.make(r); return { ...q, q: comma(q.q), steps: q.steps.map(comma), ...(q.options && { options: q.options.map(comma) }) }; } }));
