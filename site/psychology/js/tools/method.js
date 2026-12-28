// Research methods to try out: a study with and without random assignment, correlations, a third variable, a dartboard, twins.
import { h, t, tool, slider, choice, button, show, stats } from "../../../shared/js/ui.js";
import { source } from "../../../shared/js/stats/dist.js";
import { cloud, days, falconer, mean, pearson, study } from "../lib/method.js";
import { fmt, live, s, svg } from "../lib/draw.js";

const pts = (x) => t(`${fmt(x, 2)} puan`, `${fmt(x, 2)} points`);

/** Who studies the new way: those who want to, or those a coin picks? */
export function assign(host) {
  const out = live(); let seed = 11, random = false;
  const paint = () => {
    const effect = real.value, q = study({ effect, random, seed }), Y = (v) => 236 - ((Math.max(30, Math.min(95, v)) - 30) / 65) * 206, groups = [[true, 170, t("yeni yöntem", "new method")], [false, 430, t("eski yöntem", "old method")]];
    show(out, svg(600, 280, t("İki grubun puanları", "The scores of the two groups"), [40, 60, 80].map((v) => [s("line", { x1: 48, x2: 580, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: 38, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, v)]),
      groups.map(([g, x, name]) => { const list = q.people.filter((p) => p.treated === g), m = mean(list.map((p) => p.score)); return [list.map((p, i) => s("circle", { cx: x - 70 + ((i * 53) % 140), cy: Y(p.score), r: 6, class: p.drive > 0 ? "p-hi" : "p-lo" })), s("line", { x1: x - 90, x2: x + 90, y1: Y(m), y2: Y(m), class: "p-mean" }), s("text", { x: x + 96, y: Y(m) + 4, class: "ch-note strong" }, fmt(m, 3)), s("text", { x, y: 266, class: "ch-label", "text-anchor": "middle" }, name)]; })),
      h("p", { class: "small" }, h("i", { class: "key p-hi" }), t(" isteği ortalamanın üstünde ", " more motivated than average "), h("i", { class: "key p-lo" }), t(" altında", " less")),
      stats([[t("Ölçülen fark", "Measured difference"), pts(q.gap), "", true], [t("Yöntemin gerçek etkisi", "Real effect of the method"), pts(effect)], [t("Grupların istek farkı", "Difference in motivation"), `${fmt(q.driveGap, 2)} SS`.replace("SS", t("SS", "SD"))]]),
      h("p", { class: "say" }, random ? t("Yazı-tura isteği iki gruba da dağıttı; kalan sapma şanstır ve çalışma tekrarlandıkça sıfırın çevresinde oynar.", "The coin spread motivation over both groups; what is left is chance, and it moves around zero as the study is repeated.") : t("İstekliler yeni yöntemi seçti. Fark yöntemden mi, istekten mi? Bu veriden bilinemez: istek bir karıştırıcı değişkendir.", "The motivated chose the new method. Does the difference come from the method or the motivation? These data cannot tell: motivation is a confounding variable.")));
  };
  const real = slider({ label: t("Yöntemin gerçek etkisi", "Real effect of the method"), min: 0, max: 12, step: 1, value: 0, format: pts, onInput: paint });
  tool(host, { title: t("Yeni yöntem işe yarıyor mu?", "Does the new method work?"), sub: t("60 uydurma öğrenci. Etkiyi sıfırda bırakıp iki atamayı karşılaştırın.", "60 invented students. Leave the effect at zero and compare the two ways of forming groups."), controls: [choice({ label: t("Gruplar", "Groups"), options: [[false, t("öğrenci seçer", "students choose")], [true, t("rastgele atama", "random assignment")]], value: random, onChange: (v) => { random = v; paint(); } }).el, real.el, button(t("Çalışmayı tekrarla", "Repeat the study"), () => { seed++; paint(); })], body: [out] });
  paint();
}

const plot = (points, x, y, line, label, cls = () => "p-dot") => {
  const X = (v) => 56 + ((v - x[1]) / (x[2] - x[1])) * 420, Y = (v) => 296 - ((v - y[1]) / (y[2] - y[1])) * 276;
  return svg(500, 340, label, s("line", { x1: 56, x2: 476, y1: 296, y2: 296, class: "ch-axis" }), s("line", { x1: 56, x2: 56, y1: 20, y2: 296, class: "ch-axis" }), points.map((p) => s("circle", { cx: X(p.x), cy: Y(p.y), r: 4.5, class: cls(p) })), line && s("line", { x1: X(line[0][0]), y1: Y(line[0][1]), x2: X(line[1][0]), y2: Y(line[1][1]), class: "p-mean" }), s("text", { x: 266, y: 328, class: "ch-label", "text-anchor": "middle" }, x[0]), s("text", { x: 24, y: 158, class: "ch-label", "text-anchor": "middle", transform: "rotate(-90 24 158)" }, y[0]));
};
export function scatter(host) {
  const out = live(); let seed = 5;
  const paint = () => {
    const r = slide.value, size = Math.abs(r), word = size < 0.1 ? t("ilişki yok", "no relationship") : `${size < 0.3 ? t("zayıf", "weak") : size < 0.6 ? t("orta", "moderate") : t("güçlü", "strong")} ${r > 0 ? t("pozitif", "positive") : t("negatif", "negative")}`;
    show(out, plot(cloud(90, r, seed), [t("birinci değişken", "first variable"), -3.4, 3.4], [t("ikinci değişken", "second variable"), -3.4, 3.4], [[-3, -3 * r], [3, 3 * r]], t(`Saçılım grafiği, r = ${fmt(r, 2)}`, `Scatter plot, r = ${fmt(r, 2)}`)), stats([["r", fmt(r, 2), word, true], ["r²", fmt(r * r, 2), t("ortak değişkenlik", "shared variance")]]));
  };
  const slide = slider({ label: t("Korelasyon katsayısı r", "Correlation coefficient r"), min: -1, max: 1, step: 0.05, value: 0.45, format: (v) => fmt(v, 2), onInput: paint });
  tool(host, { title: t("r nasıl görünür?", "What does r look like?"), sub: t("Önce buluta bakıp tahmin edin, sonra sayıyı okuyun.", "Guess from the cloud first, then read the number."), controls: [slide.el, button(t("Başka 90 kişi", "Another 90 people"), () => { seed++; paint(); })], body: [out] });
  paint();
}
/** Ice cream and rescues, with the heat behind both. */
export function third(host) {
  const all = days(260, 21), out = live(); let hold = "all";
  const paint = () => {
    const list = hold === "all" ? all : all.filter((d) => Math.abs(d.heat - hold) < 1.3), r = pearson(list);
    show(out, plot(all, [t("satılan dondurma", "ice creams sold"), -20, 330], [t("denizden kurtarılan kişi", "people rescued from the sea"), -1, 16], null, t("Günler: dondurma ve kurtarma", "Days: ice cream and rescues"), (d) => (list.includes(d) ? "p-hi" : "p-off")), stats([[t("Gösterilen gün", "Days shown"), list.length], ["r", fmt(r, 2), "", true]]),
      h("p", { class: "say" }, hold === "all" ? t("Dondurma çok satılınca daha çok kişi kurtarılıyor. Dondurmayı yasaklayalım mı?", "On days with much ice cream more people are rescued. Shall we ban ice cream?") : t("Hava aynı tutulunca ilişki neredeyse kayboldu. İkisini de oynatan üçüncü değişken sıcaklıktı.", "With the heat held constant the relationship nearly vanishes. The third variable behind both was the heat.")));
  };
  tool(host, { title: t("Üçüncü değişkeni sabit tutun", "Hold the third variable constant"), sub: t("Uydurma bir plajın 260 günü. Her nokta bir gün.", "260 days of an invented beach. Every dot is a day."), controls: [choice({ label: t("Hangi günler?", "Which days?"), options: [["all", t("hepsi", "all")], [18, "≈ 18°"], [24, "≈ 24°"], [30, "≈ 30°"]], value: hold, onChange: (v) => { hold = v; paint(); } }).el], body: [out] });
  paint();
}

/** Reliability and validity: how close together, how close to the middle. */
export function darts(host) {
  const out = live(), g = source(42), shots = Array.from({ length: 14 }, () => { const a = 2 * Math.PI * g(), q = Math.sqrt(g()); return [q * Math.cos(a), q * Math.sin(a)]; });
  const paint = () => {
    const w = spread.value, b = bias.value, tight = w <= 35, near = b <= 25;
    show(out, svg(320, 260, t("Dart tahtası", "Dartboard"), [118, 88, 58, 28].map((r, i) => s("circle", { cx: 160, cy: 130, r, class: `ring${i % 2 ? " b" : ""}` })), s("circle", { cx: 160, cy: 130, r: 7, class: "bull" }), shots.map(([x, y]) => s("circle", { cx: 160 + b * 0.75 + x * w, cy: 130 - b * 0.55 + y * w, r: 5, class: "dart" }))),
      stats([[t("Güvenirlik", "Reliability"), tight ? t("yüksek", "high") : t("düşük", "low"), t("atışlar birbirine yakın mı?", "are the shots close to each other?")], [t("Geçerlik", "Validity"), tight && near ? t("yüksek", "high") : t("düşük", "low"), t("hedefi mi ölçüyor?", "does it measure the target?")]]),
      h("p", { class: "say" }, tight && near ? t("Hem tutarlı hem hedefte: iyi bir ölçek.", "Consistent and on target: a good measure.") : tight ? t("Her gün aynı yanlış sonuç: beş kilo eksik gösteren tartı gibi. Güvenilir, ama geçerli değil.", "The same wrong answer every day, like scales that read five kilos too little. Reliable, but not valid.") : near ? t("Ortalaması hedefte ama tek bir ölçüme güvenilmez. Tutarsız bir ölçek geçerli de sayılmaz.", "The average is on target, but no single measurement can be trusted. An inconsistent measure does not count as valid either.") : t("Ne tutarlı ne hedefte.", "Neither consistent nor on target.")));
  };
  const spread = slider({ label: t("dağınıklık", "scatter"), min: 6, max: 90, step: 1, value: 14, format: (v) => String(v), onInput: paint }), bias = slider({ label: t("hedeften kayma", "shift from the target"), min: 0, max: 100, step: 1, value: 80, format: (v) => String(v), onInput: paint });
  tool(host, { title: t("Güvenilir mi, geçerli mi?", "Reliable or valid?"), sub: t("Hedef, ölçmek istediğiniz şeydir. Dört durumu da kurun.", "The target is what you want to measure. Build all four cases."), controls: [spread.el, bias.el], body: [out] });
  paint();
}

export function twins(host) {
  const out = live(), pct = (x) => t(`%${Math.round(100 * x)}`, `${Math.round(100 * x)}%`);
  const paint = () => {
    const q = falconer(mz.value, dz.value), bad = q.h > 1 || q.h < 0 || q.c < 0, parts = [[t("genler", "genes"), q.h, "g-a"], [t("ortak çevre", "shared environment"), q.c, "g-b"], [t("kişiye özgü çevre ve hata", "own environment and error"), q.e, "g-c"]];
    show(out, bad ? h("p", { class: "say no" }, t("Bu iki sayı basit modele uymuyor (bir pay sıfırın altına ya da birin üstüne çıkıyor). Gerçek veride de olur; o zaman model gözden geçirilir.", "These two numbers do not fit the simple model (a share falls below zero or above one). It happens with real data too; then the model is revised.")) : [h("div", { class: "share", role: "img", "aria-label": parts.map(([n, v]) => `${n} ${pct(v)}`).join(", ") }, parts.map(([, v, c]) => v > 0 && h("span", { class: c, style: { flexGrow: v } }, v > 0.1 ? pct(v) : ""))), h("p", { class: "small" }, parts.map(([n, , c]) => [h("i", { class: `key ${c}` }), ` ${n}  `]))],
      stats([[t("Kalıtım oranı", "Heritability"), bad ? "–" : fmt(q.h, 2), `2 × (${fmt(mz.value, 2)} − ${fmt(dz.value, 2)})`, true]]));
  };
  const mz = slider({ label: t("Tek yumurta (MZ) ikizlerinin benzerliği", "Similarity of identical (MZ) twins"), min: 0, max: 1, step: 0.05, value: 0.75, format: (v) => fmt(v, 2), onInput: paint }), dz = slider({ label: t("Çift yumurta (DZ) ikizlerinin benzerliği", "Similarity of fraternal (DZ) twins"), min: 0, max: 1, step: 0.05, value: 0.5, format: (v) => fmt(v, 2), onInput: paint });
  tool(host, { title: t("İkizlerden kalıtım oranına", "From twins to heritability"), sub: t("Benzerlik, ikizlerin puanları arasındaki korelasyondur.", "Similarity is the correlation between the scores of the twins."), controls: [mz.el, dz.el], body: [out], note: t("Kaba bir hesaptır (Falconer): MZ ikizler genlerin tamamını, DZ ikizler yaklaşık yarısını paylaşır; iki türün çevresi eşit benzer sayılır.", "A rough estimate (Falconer): MZ twins share all their genes, DZ twins about half; the surroundings are taken to be equally alike for both kinds.") });
  paint();
}
