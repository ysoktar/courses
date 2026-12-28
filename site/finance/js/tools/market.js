// Prices in time, the signals of technical analysis on them, ratios, and choices under risk.
import { h, t, tool, choice, button, stats, chart, show } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { average, bands, crossings, rsi, rule, walk } from "../lib/risk.js";
import { num, pct, table } from "../lib/text.js";
import { CHOICES } from "../sets.js";

export function signals(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), N = 320; let x, seen = [];
  const deal = () => { x = walk(Math.random, N); const r = rule(x, average(x, 20), average(x, 60)); seen.push(r); paint(); };
  const paint = () => {
    const view = kind.value, a = average(x, 20), b = average(x, 60), pts = (y) => y.flatMap((v, i) => (v == null ? [] : [[i, v]])), lo = Math.min(...x) * 0.96, hi = Math.max(...x) * 1.04, C = crossings(a, b), bd = bands(x), R = rsi(x), last = rule(x, a, b), wins = seen.filter((q) => q.rule > q.hold).length;
    const extra = view === "ma" ? [{ name: t("20 günlük ort.", "20-day average"), color: "var(--s2)", points: pts(a) }, { name: t("60 günlük ort.", "60-day average"), color: "var(--s3)", points: pts(b) }] : view === "bands" ? [{ name: t("bantlar", "bands"), color: "var(--s2)", dash: true, points: pts(bd.map((q) => q && q[2])) }, { name: t("alt bant", "lower band"), color: "var(--s2)", dash: true, points: pts(bd.map((q) => q && q[0])) }] : [];
    show(out, chart({ x: { label: t("gün", "day"), min: 0, max: N - 1, format: (v) => num(v, 0) }, y: { label: t("fiyat", "price"), min: lo, max: hi, format: (v) => num(v, 0) }, series: [{ name: t("fiyat", "price"), color: "var(--s1)", points: pts(x) }, ...extra], marks: view === "ma" ? C.map((c) => ({ x: c.i, y: a[c.i], label: c.up ? "▲" : "▼", color: c.up ? "var(--good)" : "var(--critical)" })) : [] }),
      view === "rsi" && chart({ x: { label: t("gün", "day"), min: 0, max: N - 1, format: (v) => num(v, 0) }, y: { label: "RSI", min: 0, max: 100, format: (v) => num(v, 0) }, guides: [{ y: 70, label: t("aşırı alım", "overbought") }, { y: 30, label: t("aşırı satım", "oversold") }], series: [{ name: "RSI", color: "var(--s2)", points: pts(R) }], height: 180 }),
      view === "ma" && stats([[t("“▲'da al, ▼'da sat”", "“Buy at ▲, sell at ▼”"), pct(last.rule - 1, 1)], [t("Al ve tut", "Buy and hold"), pct(last.hold - 1, 1)], [t("Kuralın önde bittiği grafik", "Charts where the rule won"), `${wins} / ${seen.length}`, "", true]]),
      h("p", { class: "say" }, t("Bu fiyat bir kurayla üretildi: yarınki hareket dünkünden bağımsız. Yine de trendler, dipler ve sinyaller görüyorsunuz.", "This price was made by drawing lots: tomorrow's move does not depend on yesterday's. Still you see trends, bottoms and signals.")));
  };
  const kind = choice({ label: t("Gösterge", "Indicator"), options: [["ma", t("ortalamalar", "averages")], ["bands", "Bollinger"], ["rsi", "RSI"], ["none", t("yalnız fiyat", "price only")]], value: "ma", onChange: () => paint() });
  tool(host, { title: t("Rastgele bir grafikte sinyal aramak", "Looking for signals in a random chart"), sub: t("Yirmi yeni grafik üretin ve kuralın kaç kez kazandığını sayın.", "Make twenty new charts and count how often the rule wins."), controls: [kind.el], body: [out, h("div", { class: "acts" }, button(t("Yeni grafik", "New chart"), deal, "primary"), button(t("Sayacı sıfırla", "Reset the count"), () => { seen = []; deal(); }))], note: t("İşlem maliyeti yoktur; gerçekte her al–sat kuralı biraz daha geriye iter.", "There are no trading costs; in reality every trade would push the rule further back.") });
  deal();
}

/** A series of choices; the answers are compared with the usual pattern. */
export function bets(host) {
  const out = h("div", { class: "tool-body" }), KEY = "fin-bets"; let answers = [];
  const paint = () => {
    const i = answers.length, q = CHOICES[i];
    if (q) { show(out, h("p", { class: "small muted" }, `${i + 1} / ${CHOICES.length}`), h("p", { class: "dr-q" }, t(...q.q)), h("div", { class: "dr-options" }, q.options.map((o, k) => button(t(...o), () => { answers.push(k); if (answers.length === CHOICES.length) store.set(KEY, answers); paint(); }))), h("p", { class: "small muted" }, t("Doğru yanıt yok; ilk hissettiğinizi seçin.", "There is no right answer; choose what you feel first."))); return; }
    show(out, table([t("Soru", "Question"), t("Seçtiğiniz", "Your choice"), t("Beklenen değer", "Expected value"), t("Çoğunluk", "Most people")], CHOICES.map((c, k) => [k + 1, t(...c.short[answers[k]]), t(...c.ev), t(...c.short[c.usual])])), CHOICES.map((c, k) => h("p", {}, h("b", {}, `${k + 1}. `), t(...c.why))), h("div", { class: "acts" }, button(t("Baştan", "Again"), () => { answers = []; paint(); })));
  };
  const old = store.get(KEY, null); if (Array.isArray(old) && old.length === CHOICES.length) answers = old;
  tool(host, { title: t("Siz ne seçerdiniz?", "What would you choose?"), sub: t("Beş kısa seçim. Sonunda seçimlerinizi araştırmalardaki örüntüyle karşılaştırın.", "Five short choices. At the end compare them with the pattern found in studies."), body: [out] });
  paint();
}

/** The value function of prospect theory beside a straight line */
export function prospect(host) {
  const v = (x) => (x >= 0 ? x ** 0.88 : -2.25 * (-x) ** 0.88), pts = Array.from({ length: 121 }, (_, i) => -300 + i * 5);
  tool(host, { title: t("Kayıp neden daha çok acıtır?", "Why does a loss hurt more?"), sub: t("Kahneman ve Tversky'nin değer işlevi: x bir kazanç ya da kayıp, eğri hissedilen değeri.", "The value function of Kahneman and Tversky: x is a gain or loss, the curve its felt value."), body: [chart({ x: { label: t("kazanç / kayıp (TL)", "gain / loss (TL)"), min: -300, max: 300, format: (q) => num(q, 0) }, y: { label: t("hissedilen değer", "felt value"), min: -350, max: 200, format: (q) => num(q, 0) }, series: [{ name: t("insan", "a person"), color: "var(--s1)", points: pts.map((x) => [x, v(x)]) }, { name: t("yalnız paraya bakan", "looking at money only"), color: "var(--s2)", dash: true, points: [[-300, -300], [200, 200]] }], guides: [{ x: 0, label: t("başvuru noktası", "reference point") }], marks: [{ x: 100, y: v(100), color: "var(--s1)", label: "+100" }, { x: -100, y: v(-100), color: "var(--s1)", label: "−100" }] }), h("p", { class: "say" }, t(`+100 TL'nin değeri ${num(v(100), 0)}, −100 TL'nin ${num(v(-100), 0)}: aynı büyüklükte kayıp iki kattan fazla ağır.`, `+100 TL feels like ${num(v(100), 0)}, −100 TL like ${num(v(-100), 0)}: a loss of the same size weighs more than twice as much.`))] });
}
