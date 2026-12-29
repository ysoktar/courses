// Concepts from examples, preparing data, splitting it and measuring a classifier.
import { button, chart, choice, field, h, show, slider, stats, t, tool } from "../../../shared/js/ui.js";
import { s, say, table } from "../../../shared/js/drawing.js";
import { stepper } from "../../../shared/js/stepper.js";
import { metrics, minmax, pca2, roc, zscore } from "../lib/ml.js";
import { covers, versionSpace } from "../lib/steps.js";
import { num, numbers, pct, plane } from "./plane.js";

// ---------- the version space ----------
const DAY = { names: [t("Hava", "Sky"), t("Sıcaklık", "Warmth"), t("Rüzgâr", "Wind"), t("Yol", "Road")], values: [[t("açık", "clear"), t("bulutlu", "cloudy"), t("yağmurlu", "rainy")], [t("ılık", "mild"), t("soğuk", "cold")], [t("zayıf", "weak"), t("güçlü", "strong")], [t("kuru", "dry"), t("ıslak", "wet")]] };
const DAYS = [[0, 0, 0, 0, true], [0, 0, 1, 0, true], [2, 1, 1, 1, false], [0, 0, 1, 1, true]], YES = t("evet", "yes"), NO = t("hayır", "no");
export function versionspace(host) {
  const box = h("div"), out = h("div"), examples = DAYS.map((d) => ({ x: d.slice(0, 4).map((v, i) => DAY.values[i][v]), y: d[4] })), ask = DAY.values.map((v) => v[0]); ask[1] = DAY.values[1][1];
  const text = (q) => (q ? `⟨${q.join(", ")}⟩` : `⟨${DAY.names.map(() => "∅").join(", ")}⟩`), set = (list) => (list.length ? `{${list.map(text).join(", ")}}` : "{ }"); let V;
  const question = () => { const yes = V.all.filter((q) => covers(q, ask)).length, n = V.all.length; show(out, n ? say(t(`Kalan ${n} hipotezin ${yes} tanesi bu güne evet diyor. `, `${yes} of the ${n} remaining hypotheses say yes to this day. `) + (yes === n ? t("Cevap kesin: evet.", "The answer is certain: yes.") : yes === 0 ? t("Cevap kesin: hayır.", "The answer is certain: no.") : t("Veri bu soruya henüz cevap vermiyor.", "The data does not answer this question yet.")), yes === n || yes === 0) : null); };
  const st = stepper((k) => {
    V = versionSpace(DAY.values, examples.slice(0, k));
    show(box, table(["", ...DAY.names, t("Bindi mi?", "Cycled?")], examples.map((e, i) => [[String(i + 1), i < k ? "" : "dim"], ...e.x.map((v) => [v, i < k ? "" : "dim"]), button(e.y ? YES : NO, () => { e.y = !e.y; st.load(5, k); }, "small")])),
      h("p", {}, h("b", {}, "G = "), set(V.G)), h("p", {}, h("b", {}, "S = "), set(V.S)),
      stats([[t("Kalan hipotez", "Hypotheses left"), String(V.all.length), t("109 taneden", "out of 109"), true]]),
      V.all.length ? h("details", { class: "small" }, h("summary", {}, t("Kalanların listesi", "List of those left")), h("p", {}, V.all.map(text).join("  "))) : say(t("Hiçbir “ve” kuralı bu etiketlerle uyuşmuyor: sürüm uzayı boş.", "No rule built with “and” agrees with these labels: the version space is empty."), false));
    question();
  });
  tool(host, { title: t("Sürüm uzayı adım adım", "The version space step by step"), sub: t("Günleri tek tek ekleyin. Bir etiketi değiştirmek için üzerine dokunun.", "Add the days one at a time. Tap a label to change it."), body: [st.el, box, h("p", { class: "small muted" }, t("Yeni bir gün sorun:", "Ask about a new day:")), h("div", { class: "props" }, DAY.names.map((n, i) => choice({ label: n, options: DAY.values[i].map((v) => [v, v]), value: ask[i], onChange: (v) => { ask[i] = v; question(); } }).el)), out] });
  st.load(5, 2);
}

// ---------- scaling ----------
/** Values as dots on a line from lo to hi */
const beads = (list, extra, lo, hi, text) => { const W = 520, X = (v) => 20 + ((v - lo) / (hi - lo || 1)) * (W - 40); return s("svg", { viewBox: `0 0 ${W} 58`, class: "beads", role: "img", "aria-label": text }, s("line", { x1: 12, x2: W - 12, y1: 26, y2: 26 }), list.map((v) => s("circle", { cx: X(v), cy: 26, r: 6, class: "pa" })), extra !== undefined && s("path", { d: `M${X(extra)} 17l8 9-8 9-8-9z`, class: "new-v" }), s("text", { x: 20, y: 52 }, num(lo, 2)), s("text", { x: W - 20, y: 52, "text-anchor": "end" }, num(hi, 2))); };
export function scaler(host) {
  let list = [60, 80, 100, 120, 140], fresh = 150; const box = h("div");
  const draw = () => {
    if (list.length < 2 || list.some((v) => !Number.isFinite(v))) { show(box, say(t("Araya virgül koyarak en az iki sayı yazın.", "Type at least two numbers with commas between them."), false)); return; }
    const m = how.value, mm = minmax(list), z = zscore(list), f = { minmax: (v) => (mm.max === mm.min ? 0 : (v - mm.min) / (mm.max - mm.min)), z: (v) => (z.sd ? (v - z.mean) / z.sd : 0), log: (v) => Math.log10(v) }[m];
    if (m === "log" && [...list, fresh].some((v) => v <= 0)) { show(box, say(t("Logaritma yalnız artı sayılar için tanımlıdır.", "The logarithm is defined for positive numbers only."), false)); return; }
    const after = list.map(f), nf = Number.isFinite(fresh) ? f(fresh) : undefined, span = (a, e) => [Math.min(...a, e ?? a[0]), Math.max(...a, e ?? a[0])];
    show(box, h("p", { class: "small muted" }, t("Önce", "Before")), beads(list, Number.isFinite(fresh) ? fresh : undefined, ...span(list, fresh || undefined), t("Asıl değerler", "Original values")), h("p", { class: "small muted" }, t("Sonra", "After")), beads(after, nf, ...span(after, nf), t("Ölçeklenmiş değerler", "Scaled values")),
      table([[t("asıl", "original"), "l"], ...list.map((v) => num(v)), [t("yeni", "new"), "hot"]], [[[t("ölçekli", "scaled"), "l"], ...after.map((v) => num(v)), [nf === undefined ? "–" : num(nf), "hot"]]]),
      say(m === "minmax" ? t(`Eğitimden: en küçük ${num(mm.min)}, en büyük ${num(mm.max)}. Yeni değere de aynı iki sayı uygulanır.`, `From training: minimum ${num(mm.min)}, maximum ${num(mm.max)}. The new value is scaled with the same two numbers.`) : m === "z" ? t(`Eğitimden: ortalama ${num(z.mean)}, standart sapma ${num(z.sd, 2)}. Yeni değere de aynı iki sayı uygulanır.`, `From training: mean ${num(z.mean)}, standard deviation ${num(z.sd, 2)}. The new value is scaled with the same two numbers.`) : t("Logaritma eğitim verisinden bir şey öğrenmez; her sayıya tek başına uygulanır.", "The logarithm learns nothing from the training data; it is applied to every number on its own.")));
  };
  const how = choice({ label: t("Yöntem", "Method"), options: [["minmax", "min–max"], ["z", "z"], ["log", "log₁₀"]], value: "minmax", onChange: draw });
  tool(host, { title: t("Kendi sayılarınızı ölçekleyin", "Scale your own numbers"), sub: t("● eğitim değerleri, ◆ sonradan gelen yeni değer.", "● training values, ◆ a new value that arrives later."), controls: [field({ label: t("Eğitim değerleri", "Training values"), value: "60, 80, 100, 120, 140", width: 16, onInput: (v) => { list = numbers(v); draw(); } }).el, field({ label: t("Yeni değer", "New value"), value: 150, number: true, width: 6, onInput: (v) => { fresh = v; draw(); } }).el, how.el], body: [box] }); draw();
}

// ---------- the first principal component ----------
const CLOUD = [[1, 1], [2, 3], [4, 3], [5, 5]], total = (list) => list.reduce((a, b) => a + b, 0);
export function pca(host) {
  const R = pca2(CLOUD), best = (Math.atan2(R.pc1[1], R.pc1[0]) * 180) / Math.PI, box = h("div");
  const draw = () => {
    const a = (turn.value * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], along = R.centered.map((p) => p[0] * d[0] + p[1] * d[1]), feet = along.map((v) => [R.mean[0] + v * d[0], R.mean[1] + v * d[1]]), kept = total(along.map((v) => v * v)) / (CLOUD.length - 1), lost = R.trace - kept;
    show(box, h("div", { class: "two" }, plane({ x: [-1, 7], y: [-1, 7], pts: CLOUD.map(([x, y]) => ({ x, y, plus: true })), under: [(P, Q) => s("line", { x1: P(R.mean[0] - 9 * d[0]), y1: Q(R.mean[1] - 9 * d[1]), x2: P(R.mean[0] + 9 * d[0]), y2: Q(R.mean[1] + 9 * d[1]), class: "new" }), (P, Q) => feet.map((f, i) => s("line", { x1: P(CLOUD[i][0]), y1: Q(CLOUD[i][1]), x2: P(f[0]), y2: Q(f[1]), class: "old" }))], over: [(P, Q) => feet.map((f) => s("circle", { cx: P(f[0]), cy: Q(f[1]), r: 4, class: "q" }))] }),
      h("div", {}, stats([[t("Çizgi boyunca varyans", "Variance along the line"), num(kept, 2), t("izdüşümlerin varyansı", "of the projections"), true], [t("Çizgiye dik kalan", "Left across the line"), num(lost, 2)], [t("Toplam", "Total"), num(R.trace, 2), t("açıya bağlı değil", "the same at every angle")], [t("Korunan pay", "Share kept"), pct((100 * kept) / R.trace, 1)]]), say(Math.abs(turn.value - best) < 1.01 ? t("En iyi yön bu: 1. temel bileşen.", "This is the best direction: the first principal component.") : t("Kesik çizgiler, noktayı izdüşümüyle değiştirince kaybettiğimiz şeydir.", "The dashed lines are what we lose by replacing a point with its projection."), Math.abs(turn.value - best) < 1.01 ? true : undefined))));
  };
  const turn = slider({ label: t("Çizginin açısı", "Angle of the line"), min: 0, max: 180, step: 1, value: 100, format: (v) => `${v}°`, onInput: draw });
  tool(host, { title: t("Çizgiyi döndürün", "Turn the line"), sub: t("Dört nokta tek bir sayıya inecek. Hangi açı en çok bilgi bırakır?", "Four points are to become one number each. Which angle leaves the most information?"), controls: [turn.el, button(t("En iyi açı", "Best angle"), () => { turn.value = Math.round(best); draw(); })], body: [box] }); draw();
}

// ---------- folds ----------
export function folds(host) {
  const N = 20, box = h("div"), draw = () => {
    const K = k.value, of = (i) => Math.floor((i * K) / N);
    show(box, h("div", { class: "folds", role: "img", "aria-label": t(`${K} turda hangi örnek ölçmede kullanılıyor`, `Which example is used for measuring in each of ${K} rounds`) }, Array.from({ length: K }, (_, r) => h("div", {}, h("span", {}, String(r + 1)), Array.from({ length: N }, (_q, i) => h("i", { class: of(i) === r ? "in" : "" }))))),
      stats([[t("Eğitilen model", "Models trained"), String(K)], [t("Her turda eğitim", "Training in each round"), N % K ? `${N - Math.ceil(N / K)}–${N - Math.floor(N / K)}` : String(N - N / K), t(`${N} örnekten`, `of ${N} examples`)], [t("Her turda ölçme", "Measuring in each round"), N % K ? `${Math.floor(N / K)}–${Math.ceil(N / K)}` : String(N / K)]]),
      say(K === N ? t("K = N: birini dışarıda bırak (leave-one-out). Eğitim verisi en bol, ama en pahalı seçim.", "K = N: leave-one-out. The most training data, but the most expensive choice.") : K === 2 ? t("Her model verinin yalnız yarısını görüyor; tahmin gerçekte olacağından kötümser çıkar.", "Every model sees only half of the data, so the estimate is more pessimistic than it should be.") : t("Her sütunda tam bir renkli kare var: her örnek bir kez ölçmede, öteki turlarda eğitimde kullanılır.", "Every column has exactly one coloured square: each example measures once and trains in the other rounds.")));
  }, k = slider({ label: "K", min: 2, max: 20, step: 1, value: 5, format: String, onInput: draw });
  tool(host, { title: t("20 örnek, K kat", "20 examples, K folds"), sub: t("Her satır bir tur. Renkli kareler o turda ölçmeye ayrılan örneklerdir.", "Each row is a round. The coloured squares are the examples kept for measuring in that round."), controls: [k.el], body: [box] }); draw();
}

// ---------- thresholds ----------
const MAIL = [[0.97, 1], [0.94, 1], [0.91, 1], [0.86, 1], [0.83, 0], [0.79, 1], [0.74, 1], [0.7, 0], [0.66, 1], [0.61, 1], [0.55, 0], [0.52, 1], [0.46, 0], [0.42, 0], [0.38, 1], [0.33, 0], [0.27, 0], [0.22, 0], [0.18, 0], [0.13, 0], [0.09, 0], [0.05, 0]];
export function threshold(host) {
  const both = host.dataset.view === "both", box = h("div"), P = MAIL.filter((m) => m[1]).length, curve = roc(MAIL.map((m) => m[1] === 1));
  const draw = () => {
    const T = cut.value, hit = MAIL.filter((m) => m[0] >= T), TP = hit.filter((m) => m[1]).length, FP = hit.length - TP, c = { TP, FP, FN: P - TP, TN: MAIL.length - P - FP }, m = metrics(c), pc = (v) => (Number.isNaN(v) ? "–" : num(v, 2)), W = 560, X = (v) => 20 + v * (W - 40);
    const strip = s("svg", { viewBox: `0 0 ${W} 84`, class: "beads wide", role: "img", "aria-label": t("E-postaların puanları", "Scores of the e-mails") }, s("rect", { x: X(T), y: 8, width: X(1) - X(T), height: 44, class: "za" }), s("line", { x1: X(0), x2: X(1), y1: 30, y2: 30 }), MAIL.map(([v, y]) => (y ? s("circle", { cx: X(v), cy: 30, r: 6.5, class: "pa" }) : s("rect", { x: X(v) - 6, y: 24, width: 12, height: 12, class: "pb" }))), s("line", { x1: X(T), x2: X(T), y1: 6, y2: 54, class: "cut" }), [0, 0.5, 1].map((v) => s("text", { x: X(v), y: 70, "text-anchor": "middle" }, num(v))), s("text", { x: X(1), y: 82, "text-anchor": "end" }, t("puan →", "score →")));
    const matrix = table(["", t("spam dedi", "said spam"), t("temiz dedi", "said clean")], [[[t("gerçekte spam ●", "really spam ●"), "l"], [`TP ${c.TP}`, "good"], [`FN ${c.FN}`, "bad"]], [[t("gerçekte temiz ■", "really clean ■"), "l"], [`FP ${c.FP}`, "bad"], [`TN ${c.TN}`, "good"]]]);
    const tiles = stats([[t("Hassasiyet", "Precision"), pc(m.precision), "TP / (TP + FP)"], [t("Geri çağırma", "Recall"), pc(m.recall), "TP / (TP + FN)"], ["F1", pc(m.f1)], both ? ["FPR", pc(m.fpr), "FP / (FP + TN)"] : [t("Doğruluk", "Accuracy"), pc(m.accuracy)]]);
    show(box, strip, both ? h("div", { class: "two" }, h("div", {}, matrix, tiles), h("div", {}, chart({ narrow: true, height: 290, x: { label: "FPR", min: 0, max: 1 }, y: { label: "TPR", min: 0, max: 1.02 }, series: [{ name: "ROC", color: "var(--accent)", points: curve.table.map((r) => [r.FPR, r.TPR]) }, { name: t("rastgele", "random"), color: "var(--text-2)", dash: true, points: [[0, 0], [1, 1]] }], marks: [{ x: m.fpr, y: m.recall, label: t("bu eşik", "this threshold") }] }), h("p", { class: "small muted" }, `AUC = ${num(curve.auc, 3)}`))) : [matrix, tiles]);
  };
  const cut = slider({ label: t("Eşik", "Threshold"), min: 0, max: 1, step: 0.01, value: 0.5, format: (v) => num(v, 2), onInput: draw });
  tool(host, { title: t("Eşiği siz seçin", "Choose the threshold yourself"), sub: t(`${MAIL.length} e-posta: ● spam, ■ temiz. Çizginin sağındakilere “spam” denir.`, `${MAIL.length} e-mails: ● spam, ■ clean. Those to the right of the line are called spam.`), controls: [cut.el], body: [box] }); draw();
}

// ---------- lift ----------
const BUYERS = [150, 90, 56, 36, 24, 16, 12, 8, 5, 3], SLICE = 800;
export function lift(host) {
  const box = h("div"), all = total(BUYERS), profit = (n) => total(BUYERS.slice(0, n)) * gain.value - n * SLICE * cost.value;
  const draw = () => {
    const n = top.value, hit = total(BUYERS.slice(0, n)), list = Array.from({ length: 11 }, (_, i) => profit(i)), best = list.indexOf(Math.max(...list)), money = (v) => `${num(v, 0)} ${t("TL", "TL")}`;
    show(box, stats([[t("Gönderilen", "Sent to"), pct(n * 10), t(`${n * SLICE} kişi`, `${n * SLICE} people`)], [t("Yakalanan alıcı", "Buyers reached"), pct((100 * hit) / all, 1), `${hit} / ${all}`], ["Lift", n ? num(hit / all / (n / 10), 2) : "–"], [t("Kazanç", "Profit"), money(profit(n)), n === best ? t("en iyisi bu", "the best") : t(`en iyisi %${best * 10}: ${money(list[best])}`, `best is ${best * 10}%: ${money(list[best])}`), true]]),
      h("div", { class: "two" }, chart({ narrow: true, height: 250, x: { label: t("gönderilen %", "% sent to"), min: 0, max: 100 }, y: { label: t("alıcıların %'si", "% of buyers"), min: 0, max: 100 }, series: [{ name: t("model", "model"), color: "var(--accent)", points: Array.from({ length: 11 }, (_, i) => [i * 10, (100 * total(BUYERS.slice(0, i))) / all]) }, { name: t("rastgele", "random"), color: "var(--text-2)", dash: true, points: [[0, 0], [100, 100]] }], guides: [{ x: n * 10, label: "" }] }),
        chart({ narrow: true, height: 250, x: { label: t("gönderilen %", "% sent to"), min: 0, max: 100 }, y: { label: t("kazanç (TL)", "profit (TL)"), min: Math.min(...list, 0) - 500, max: Math.max(...list, 0) + 500 }, series: [{ name: t("kazanç", "profit"), color: "var(--accent)", points: list.map((v, i) => [i * 10, v]) }], marks: [{ x: n * 10, y: list[n] }] })));
  };
  const top = slider({ label: t("İlk kaç dilim?", "How many slices?"), min: 0, max: 10, step: 1, value: 5, format: String, onInput: draw }), cost = slider({ label: t("Kupon maliyeti", "Cost of a coupon"), min: 0.5, max: 6, step: 0.5, value: 2, format: (v) => `${num(v, 1)} TL`, onInput: draw }), gain = slider({ label: t("Bir satıştan kazanç", "Profit from one sale"), min: 5, max: 80, step: 5, value: 30, format: (v) => `${v} TL`, onInput: draw });
  tool(host, { title: t("Nerede durmalı?", "Where to stop?"), sub: t("Müşteriler puana göre sıralı, her dilimde 800 kişi var.", "The customers are sorted by score, with 800 in each slice."), controls: [top.el, cost.el, gain.el], body: [box] }); draw();
}
