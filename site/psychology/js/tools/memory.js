// Memory experiments on the reader: Sperling's flash, digit span, a word list, levels of processing; the forgetting curve, sleep, term cards.
import { h, t, tool, slider, choice, button, field, show, chart, stats } from "../../../shared/js/ui.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { shuffle } from "../../../shared/js/questions.js";
import { store } from "../../../shared/js/store.js";
import { TERMS } from "../glossary-data.js";
import { mark, plan, SAVINGS } from "../lib/memory.js";
import { mean } from "../lib/method.js";
import { fmt, live, wait } from "../lib/draw.js";

const r = randomFrom(), LETTERS = [..."BCDFGHJKLMNPRSTVZ"], en = document.documentElement.lang === "en";
const pct = (x) => t(`%${Math.round(100 * x)}`, `${Math.round(100 * x)}%`);
const onEnter = (f, go) => { f.input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }); return f; };

/** Sperling: the whole picture, or only the row an arrow points to after it has gone. */
export function flash(host) {
  const out = h("div", { class: "tool-body" }), got = { whole: [], 0: [], 1000: [] }, tally = h("div"); let mode = "whole", round = 0;
  const paint = () => show(tally, stats([[t("Tüm tablo", "Whole report"), got.whole.length ? fmt(mean(got.whole), 2) : "–", t("12 harften", "of 12 letters")], [t("Ok hemen", "Arrow at once"), got[0].length ? fmt(3 * mean(got[0]), 2) : "–", t("tahmin: 3 × satır", "estimate: 3 × row")], [t("Ok 1 s sonra", "Arrow after 1 s"), got[1000].length ? fmt(3 * mean(got[1000]), 2) : "–", t("tahmin: 3 × satır", "estimate: 3 × row")]]));
  const run = async () => {
    const my = ++round, grid = shuffle(r, LETTERS).slice(0, 12), row = r.num(0, 2, 1), draw = (on, arrow) => h("div", { class: "flash", "aria-hidden": "true" }, [0, 1, 2].map((i) => h("p", {}, h("b", {}, arrow === i ? "▶" : "\u00a0"), h("span", {}, on ? grid.slice(4 * i, 4 * i + 4).join(" ") : "\u00a0")))), alive = () => my === round && host.isConnected;
    show(out, h("div", { class: "flash" }, h("p", {}, "+"), h("p", {}, "\u00a0"), h("p", {}, "\u00a0"))); await wait(700); if (!alive()) return; show(out, draw(true)); await wait(90); if (!alive()) return; show(out, draw(false)); if (mode !== "whole") { await wait(Number(mode)); if (!alive()) return; show(out, draw(false, row)); }
    const check = () => { const typed = [...new Set(f.value.toUpperCase().replace(/[^A-Z]/g, ""))], goal = mode === "whole" ? grid : grid.slice(4 * row, 4 * row + 4), n = typed.slice(0, goal.length).filter((x) => goal.includes(x)).length; got[mode].push(n); paint(); show(out, h("div", { class: "flash" }, [0, 1, 2].map((i) => h("p", {}, h("b", {}, mode !== "whole" && i === row ? "▶" : "\u00a0"), h("span", {}, grid.slice(4 * i, 4 * i + 4).join(" "))))), h("p", { class: "say" }, t(`${goal.length} harften ${n} tanesi.`, `${n} of ${goal.length} letters.`)), button(t("Bir daha", "Once more"), run, "primary")); out.querySelector("button").focus({ preventScroll: true }); };
    const f = onEnter(field({ label: mode === "whole" ? t("Hatırladığınız bütün harfler", "All the letters you remember") : t("Okun gösterdiği satırın harfleri", "The letters of the row with the arrow"), width: 12 }), check); out.append(h("div", { class: "acts" }, f.el, button(t("Denetle", "Check"), check, "primary"))); f.input.focus({ preventScroll: true });
  };
  const idle = () => { round++; show(out, button(t("Göster", "Flash it"), run, "primary")); };
  tool(host, { title: t("Bir anlık bakış", "A single glance"), sub: t("12 harf saniyenin onda birinden kısa görünür. Her koşulu üçer kez deneyin.", "12 letters appear for less than a tenth of a second. Try each condition three times."), controls: [choice({ label: t("Ne sorulsun?", "What is asked?"), options: [["whole", t("hepsi", "everything")], ["0", t("ok, hemen", "arrow, at once")], ["1000", t("ok, 1 s sonra", "arrow, after 1 s")]], value: mode, onChange: (v) => { mode = v; idle(); } }).el], body: [out, tally] });
  idle(); paint();
}

export function span(host) {
  const out = h("div", { class: "tool-body" }), best = {}, tally = h("p", { class: "small muted" }); let mode = "digits", n, miss, round = 0;
  const CHUNKS = t(["1923", "1453", "2024", "1881", "1938", "365", "112", "90"], ["1066", "1969", "2024", "1945", "1984", "365", "911", "24"]);
  const make = () => { if (mode === "digits") return Array.from({ length: n }, () => String(r.num(0, 9, 1))); const list = shuffle(r, CHUNKS); let q = []; for (const c of list) if (q.join("").length < n) q.push(c); return q; };
  const run = async () => {
    const my = ++round, items = make(), goal = items.join(""), alive = () => my === round && host.isConnected;
    show(out, h("p", { class: "bigdigit" }, "+")); await wait(700);
    for (const x of items) { if (!alive()) return; show(out, h("p", { class: "bigdigit" }, x)); await wait(700 * Math.max(1, x.length * 0.6)); if (!alive()) return; show(out, h("p", { class: "bigdigit" }, "\u00a0")); await wait(180); } if (!alive()) return;
    const check = () => { const ok = f.value.replace(/\D/g, "") === goal; if (ok) { best[mode] = Math.max(best[mode] ?? 0, goal.length); miss = 0; n = goal.length + 1; } else miss++; tally.textContent = [["digits", t("tek tek rakamlar", "single digits")], ["chunks", t("bildik sayılar", "familiar numbers")]].filter(([k]) => best[k]).map(([k, name]) => `${name}: ${best[k]}`).join(" · "); const over = miss === 2; show(out, h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? t(`✓ ${goal.length} rakam. Sıradaki daha uzun.`, `✓ ${goal.length} digits. The next one is longer.`) : t(`✗ Doğrusu ${items.join(" ")}.`, `✗ It was ${items.join(" ")}.`)), over && h("p", {}, t(`Genişliğiniz: ${best[mode] ?? n - 1} rakam. `, `Your span: ${best[mode] ?? n - 1} digits. `), mode === "digits" ? t("Şimdi “bildik sayılar”ı deneyin.", "Now try “familiar numbers”.") : t("Rakam sayısı arttı, ama tuttuğunuz parça sayısı yine birkaç tane: gruplama (chunking) budur.", "More digits, yet you still held only a few pieces: that is chunking.")), button(over ? t("Baştan", "Start over") : t("Sıradaki", "Next"), over ? begin : run, "primary")); out.querySelector("button").focus({ preventScroll: true }); };
    const f = onEnter(field({ label: t("Sırayla yazın", "Type them in order"), width: 14 }), check); f.input.inputMode = "numeric"; show(out, h("div", { class: "acts" }, f.el, button(t("Denetle", "Check"), check, "primary"))); f.input.focus({ preventScroll: true });
  };
  const begin = () => { n = mode === "digits" ? 4 : 7; miss = 0; run(); }, idle = () => { round++; show(out, button(t("Başla", "Start"), begin, "primary")); };
  tool(host, { title: t("Kaç rakam tutabilirsiniz?", "How many digits can you hold?"), sub: t("Rakamlar tek tek gelir; bitince sırayla yazın. Arka arkaya iki yanlışta biter.", "The digits come one at a time; type them in order. Two misses in a row end the run."), controls: [choice({ label: t("Diziler", "Lists"), options: [["digits", t("rastgele rakamlar", "random digits")], ["chunks", t("bildik sayılar", "familiar numbers")]], value: mode, onChange: (v) => { mode = v; idle(); } }).el], body: [out, tally] });
  idle();
}

const NOUNS = t(["masa", "bulut", "limon", "tren", "ayna", "kuzu", "çekiç", "orman", "tabak", "deniz", "fener", "peynir", "halı", "kule", "balık", "defter", "yıldız", "sepet", "köprü", "biber", "davul", "pencere", "çorap", "armut", "bahçe", "kürek", "kedi", "saat", "mum", "tekne", "yorgan", "zeytin", "merdiven", "horoz", "kum", "şapka", "ceviz", "lamba", "fırça", "nehir"],
  ["table", "cloud", "lemon", "train", "mirror", "lamb", "hammer", "forest", "plate", "ocean", "lantern", "cheese", "carpet", "tower", "fish", "notebook", "star", "basket", "bridge", "pepper", "drum", "window", "sock", "pear", "garden", "shovel", "cat", "clock", "candle", "boat", "blanket", "olive", "ladder", "rooster", "sand", "hat", "walnut", "lamp", "brush", "river"]);
export function recall(host) {
  const N = 15, KEY = "psy-recall", saved = store.get(KEY, {}), out = h("div", { class: "tool-body" }), chartBox = h("div"); let later = "now", round = 0;
  const paint = () => { const lines = [["now", t("hemen yazınca", "typed at once"), "var(--s1)"], ["wait", t("20 saniye oyalanınca", "after 20 s of distraction"), "var(--s2)"]].filter(([k]) => saved[k]).map(([k, name, color]) => { const { n, hits } = saved[k]; return { name: `${name} (${n})`, color, points: Array.from({ length: 5 }, (_, i) => [3 * i + 2, (100 * (hits[3 * i] + hits[3 * i + 1] + hits[3 * i + 2])) / (3 * n)]) }; }); show(chartBox, lines.length ? [chart({ x: { label: t("sözcüğün sırası", "position in the list"), min: 1, max: N }, y: { label: t("hatırlanan (%)", "recalled (%)"), min: 0, max: 100 }, series: lines, height: 230 }), h("div", { class: "acts" }, button(t("Sonuçları sil", "Clear the results"), () => { delete saved.now; delete saved.wait; store.set(KEY, saved); paint(); }, "small"))] : ""); };
  const run = async () => {
    const my = ++round, list = shuffle(r, NOUNS).slice(0, N), alive = () => my === round && host.isConnected;
    for (const w of ["+", ...list]) { if (!alive()) return; show(out, h("p", { class: "bigdigit" }, w)); await wait(w === "+" ? 800 : 1300); } if (!alive()) return;
    if (later === "wait") { let k = r.num(200, 900, 1); for (let left = 20; left > 0; left--) { if (!alive()) return; if (left % 4 === 0) k = r.num(200, 900, 1); show(out, h("p", {}, t(`İçinizden üçer üçer geri sayın: ${k}, ${k - 3}, ${k - 6}…`, `Count backwards by threes in your head: ${k}, ${k - 3}, ${k - 6}…`)), h("p", { class: "bigdigit" }, left)); await wait(1000); } } if (!alive()) return;
    const area = h("textarea", { rows: 3, "aria-label": t("Hatırladığınız sözcükler", "The words you remember"), autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    show(out, h("p", {}, t("Aklınızda kalanları istediğiniz sırayla, boşluk bırakarak yazın.", "Type what you remember in any order, with spaces.")), area, button(t("Bitti", "Done"), () => { const q = mark(list, area.value), old = saved[later] ?? { n: 0, hits: Array(N).fill(0) }; saved[later] = { n: old.n + 1, hits: old.hits.map((x, i) => x + (q.got[i] ? 1 : 0)) }; store.set(KEY, saved); show(out, h("ol", { class: "words" }, list.map((w, i) => h("li", { class: q.got[i] ? "ok" : "no" }, w))), h("p", { class: "say" }, t(`${N} sözcükten ${q.got.filter(Boolean).length} tanesi${q.extra ? `; ${q.extra} sözcük listede yoktu` : ""}.`, `${q.got.filter(Boolean).length} of ${N} words${q.extra ? `; ${q.extra} were not on the list` : ""}.`)), button(t("Yeni liste", "New list"), run, "primary")); paint(); }, "primary")); area.focus({ preventScroll: true });
  };
  const idle = () => { round++; show(out, button(t("Listeyi göster", "Show the list"), run, "primary")); };
  tool(host, { title: t("Listenin başı, ortası, sonu", "Start, middle and end of a list"), sub: t("15 sözcük, 20 saniye. Üç dört liste sonra eğriniz biçimlenir; aynı grafiğe “oyalanınca”yı da ekleyin.", "15 words in 20 seconds. After three or four lists your curve takes shape; add “distraction” to the same graph."), controls: [choice({ label: t("Ne zaman yazılsın?", "When to type?"), options: [["now", t("hemen", "at once")], ["wait", t("20 s oyalan", "20 s distraction")]], value: later, onChange: (v) => { later = v; idle(); } }).el], body: [out, chartBox] });
  idle(); paint();
}

/** Letters, sound or meaning? Then a test nobody announced. */
export function levels(host) {
  const out = h("div", { class: "tool-body" }), KINDS = { look: t("biçim", "form"), sound: t("ses", "sound"), sense: t("anlam", "meaning") };
  const start = () => {
    const words = shuffle(r, NOUNS), old = words.slice(0, 18).map((w, i) => ({ w, kind: ["look", "sound", "sense"][i % 3] })), fresh = words.slice(18, 36), queue = shuffle(r, old); let i = 0;
    const ask = () => { if (i === queue.length) { test(); return; } const q = queue[i], text = { look: t("İçinde “a” harfi var mı?", "Is there an “e” in it?"), sound: t("Son sesi ünlü mü?", "Does it have one syllable?"), sense: t("Bir arabanın bagajına sığar mı?", "Would it fit in the boot of a car?") }[q.kind]; show(out, h("p", { class: "small muted" }, `${i + 1} / ${queue.length}`), h("p", {}, text), h("p", { class: "bigdigit" }, q.w), h("div", { class: "acts" }, [t("evet", "yes"), t("hayır", "no")].map((x) => button(x, () => { i++; ask(); })))); };
    const test = () => { const all = shuffle(r, [...old.map((q) => q.w), ...fresh]), on = new Set(); show(out, h("p", {}, h("b", {}, t("Haber verilmeyen sınav: ", "The surprise test: ")), t("az önce gördüğünüz sözcükleri işaretleyin.", "mark the words you saw just now.")), h("div", { class: "pickwords" }, all.map((w) => { const b = h("button", { type: "button", class: "btn small", "aria-pressed": "false", onclick: () => { if (on.has(w)) on.delete(w); else on.add(w); b.setAttribute("aria-pressed", String(on.has(w))); } }, w); return b; })), button(t("Bitti", "Done"), () => { const rate = (k) => { const l = old.filter((q) => q.kind === k); return l.filter((q) => on.has(q.w)).length / l.length; }; show(out, stats([...Object.entries(KINDS).map(([k, name]) => [name, pct(rate(k)), t("tanınan", "recognised"), k === "sense"]), [t("yanlış tanıma", "false recognition"), pct(fresh.filter((w) => on.has(w)).length / fresh.length)]]), h("p", { class: "say" }, t("İşleme düzeyi kuramı anlam sorusundan geçen sözcüklerin en iyi tanınmasını bekler. Her türden 6 sözcük azdır; bir iki kez daha deneyin.", "Levels-of-processing theory expects the words that went through the question on meaning to be recognised best. Six words of each kind are few; try once or twice more.")), button(t("Yeniden", "Again"), start)); }, "primary")); };
    ask();
  };
  tool(host, { title: t("Harfe mi, sese mi, anlama mı baktınız?", "Letters, sound or meaning?"), sub: t("18 kısa soru. Her sözcük için evet ya da hayır deyin.", "18 short questions. Say yes or no for every word."), body: [out] });
  show(out, button(t("Başla", "Start"), start, "primary"));
}

export function forgetting(host) {
  const PLANS = { none: [t("tekrar yok", "no review"), []], cram: [t("üç tekrar aynı gün", "three reviews on one day"), [0.25, 0.5, 0.75]], space: [t("1, 5 ve 15. gün", "days 1, 5 and 15"), [1, 5, 15]] }, out = live(); let key = "none";
  const paint = () => { const p = plan(PLANS[key][1], key === "cram" ? { gain: 1.25 } : {}), end = p.at(-1)[1]; show(out, chart({ x: { label: t("gün", "days"), min: 0, max: 60 }, y: { label: t("akılda kalan (%)", "retained (%)"), min: 0, max: 100 }, series: [{ name: PLANS[key][0], color: "var(--accent)", points: p }], marks: [{ x: 60, y: end, label: pct(end / 100), color: "var(--accent)" }], height: 250 })); };
  tool(host, { title: t("Tekrarı ne zaman yapmalı?", "When should you review?"), sub: t("Üç tekrarın toplam süresi aynıdır; değişen yalnız günleridir.", "Three reviews take the same time; only the days differ."), controls: [choice({ label: t("Plan", "Plan"), options: Object.entries(PLANS).map(([k, v]) => [k, v[0]]), value: key, onChange: (v) => { key = v; paint(); } }).el], body: [out], note: t("Öğretmek için kurulmuş bir modeldir; sayıların kendisi değil, aralıklı tekrarın üstünlüğü deneylerden gelir.", "A model made for teaching; the advantage of spacing comes from experiments, the exact numbers do not.") });
  paint();
}
export function ebbinghaus(host) {
  let zoom = "day"; const out = live();
  const paint = () => { const max = zoom === "day" ? 24 : 744, p = SAVINGS.filter(([x]) => x <= max); show(out, chart({ x: { label: t("öğrendikten sonra geçen süre (saat)", "hours after learning"), min: 0, max }, y: { label: t("tasarruf (%)", "savings (%)"), min: 0, max: 100 }, series: [{ name: "x", color: "var(--accent)", points: [[0, 100], ...p] }], marks: p.map(([x, y]) => ({ x, y, color: "var(--accent)" })), height: 250 })); };
  tool(host, { title: t("Ebbinghaus'un kendi ölçümleri", "Ebbinghaus's own measurements"), sub: t("Anlamsız heceler; tek denek: kendisi (1885).", "Nonsense syllables; one subject: himself (1885)."), controls: [choice({ label: t("Süre", "Range"), options: [["day", t("ilk gün", "first day")], ["month", t("31 gün", "31 days")]], value: zoom, onChange: (v) => { zoom = v; paint(); } }).el], body: [out] });
  paint();
}

/** The savings score: how much less work the second time. */
export function savings(host) {
  const out = live(), paint = () => { const a = first.value, b = Math.min(again.value, a); show(out, stats([[t("Tasarruf", "Savings"), pct((a - b) / a), `(${a} − ${b}) / ${a}`, true]])); };
  const first = slider({ label: t("ilk öğrenmede tekrar", "trials at first learning"), min: 5, max: 40, step: 1, value: 20, format: String, onInput: paint }), again = slider({ label: t("yeniden öğrenmede tekrar", "trials at relearning"), min: 0, max: 40, step: 1, value: 11, format: String, onInput: paint });
  tool(host, { title: t("Tasarruf puanı", "The savings score"), controls: [first.el, again.el], body: [out] });
  paint();
}

/** A night of sleep; press a stage. */
export function sleep(host) {
  const NIGHT = [["w", 8], ["1", 7], ["2", 18], ["3", 42], ["2", 8], ["r", 8], ["2", 25], ["3", 32], ["2", 12], ["r", 18], ["2", 45], ["3", 10], ["2", 10], ["r", 26], ["2", 50], ["w", 3], ["r", 34], ["2", 38], ["r", 40], ["w", 6]], ROW = { w: 0, r: 1, 1: 2, 2: 3, 3: 4 };
  const INFO = { w: [t("Uyanık", "Awake"), t("Alfa ve beta dalgaları; gece birkaç kısa uyanma olağandır.", "Alpha and beta waves; a few short awakenings a night are normal.")], r: ["REM", t("Hızlı göz hareketleri, uyanıklığa benzeyen EEG, neredeyse felçli kaslar; en canlı rüyalar burada. Sabaha doğru uzar.", "Rapid eye movements, an EEG like waking, muscles almost paralysed; the most vivid dreams. It gets longer towards morning.")], 1: [t("1. evre (NREM)", "Stage 1 (NREM)"), t("Dalma: teta dalgaları, birkaç dakika.", "Falling asleep: theta waves, a few minutes.")], 2: [t("2. evre (NREM)", "Stage 2 (NREM)"), t("Uyku iğcikleri ve K-kompleksleri; gecenin en büyük bölümü.", "Sleep spindles and K-complexes; the largest part of the night.")], 3: [t("3. evre (derin uyku)", "Stage 3 (deep sleep)"), t("Yavaş delta dalgaları; uyandırmak güçtür. Gecenin ilk yarısında toplanır.", "Slow delta waves; hard to wake from. It gathers in the first half of the night.")] };
  let on = "r"; const out = live(), all = NIGHT.reduce((a, [, m]) => a + m, 0);
  const paint = () => { let at = 0, d = ""; const X = (m) => 96 + (m / all) * 390, Y = (k) => 26 + ROW[k] * 34, bars = NIGHT.map(([k, m]) => { const x = X(at); d += `${at ? "V" : `M${x} `}${Y(k)}H${X(at + m)}`; at += m; return k === on && h("svg:rect", { x, y: Y(k) - 9, width: X(at) - x, height: 18, class: "hotspot" }); }); const sum = NIGHT.filter(([k]) => k === on).reduce((a, [, m]) => a + m, 0); show(out, h("svg:svg", { viewBox: "0 0 500 215", class: "tool-svg", role: "img", "aria-label": t("Bir gecelik uyku", "A night of sleep") }, Object.keys(ROW).map((k) => h("svg:text", { x: 88, y: Y(k) + 4, "text-anchor": "end", class: "ch-note" }, INFO[k][0].replace(/ \(.*/, ""))), bars, h("svg:path", { d, class: "wave" }), Array.from({ length: Math.floor(all / 60) + 1 }, (_, i) => h("svg:text", { x: X(60 * i), y: 208, class: "ch-tick", "text-anchor": "middle" }, t(`${i} sa`, `${i} h`)))), h("p", { class: "say" }, h("b", {}, INFO[on][0]), `: ${INFO[on][1]} `, h("span", { class: "muted" }, t(`Bu gecede ${pct(sum / all)}.`, `${pct(sum / all)} of this night.`)))); };
  tool(host, { title: t("Bir gecenin haritası", "The map of a night"), sub: t("Bir evre seçin; gecenin hangi yarısında toplandığına bakın.", "Choose a stage and see in which half of the night it gathers."), controls: [choice({ label: t("Evre", "Stage"), options: Object.keys(ROW).map((k) => [k, INFO[k][0].replace(/ \(.*/, "")]), value: on, onChange: (v) => { on = v; paint(); } }).el], body: [out], note: t("Genç bir yetişkinin olağan gecesine göre çizilmiştir.", "Drawn after an ordinary night of a young adult.") });
  paint();
}

/** The key terms as cards that come back later the better they are known. */
export function cards(host) {
  const KEY = "psy-cards", WAIT = [0, 1, 3, 7, 21], DAY = 864e5, boxes = store.get(KEY, {}), out = h("div", { class: "tool-body" }), bar = h("p", { class: "small muted", role: "status" }), topic = host.dataset.topic; let last, side = "term";
  const all = TERMS.filter((x) => !topic || x.page === topic), box = (x) => boxes[x.id]?.[0] ?? 0, href = (x) => `${x.page}${en ? ".en" : ""}.html`;
  const paint = () => {
    const due = all.filter((x) => !boxes[x.id] || boxes[x.id][1] <= Date.now()); bar.textContent = t(`Bugün bekleyen: ${due.length} · iyi bilinen: ${all.filter((x) => box(x) >= 3).length} / ${all.length}`, `Waiting today: ${due.length} · well known: ${all.filter((x) => box(x) >= 3).length} of ${all.length}`);
    if (!due.length) { show(out, h("p", {}, t("Bugünlük bitti. Kartlar kendi günlerinde yeniden gelecek.", "Done for today. The cards will come back on their own days."))); return; }
    const low = Math.min(...due.map(box)), pool = due.filter((x) => box(x) === low && (x.id !== last || due.length === 1)), x = r.pick(pool.length ? pool : due), back = h("div"), def = t(x.d, x.e); last = x.id;
    const rate = (ok) => { const b = ok ? Math.min(4, box(x) + 1) : 0; boxes[x.id] = [b, ok ? Date.now() + WAIT[b] * DAY - 36e5 : Date.now()]; store.set(KEY, boxes); paint(); };
    const open = button(t("Çevir", "Turn over"), () => { open.remove(); show(back, side === "term" ? [h("p", {}, !en && h("b", {}, `${x.tr}. `), def)] : h("p", { class: "card-front" }, x.en, !en && h("span", { class: "muted" }, ` · ${x.tr}`)), h("p", { class: "small" }, h("a", { href: href(x) }, t("Konuya git", "Go to the topic"))), h("div", { class: "acts" }, button(t("Bildim", "I knew it"), () => rate(true), "primary"), button(t("Bilemedim", "I did not"), () => rate(false)))); back.querySelector("button").focus({ preventScroll: true }); }, "primary");
    show(out, h("div", { class: "card" }, h("p", { class: "small muted" }, t(`${box(x) + 1}. kutu`, `box ${box(x) + 1}`)), side === "term" ? h("p", { class: "card-front", lang: "en" }, x.en) : h("p", {}, def), open, back));
  };
  tool(host, { title: t("Terim kartları", "Term cards"), sub: t("Sınavda terimler İngilizcedir. Bildiğiniz kart 1, 3, 7, 21 gün sonra döner, bilemediğiniz hemen.", "A card you know comes back after 1, 3, 7, 21 days; one you do not know, at once."), controls: [choice({ label: t("Ön yüz", "Front"), options: [["term", t("terim", "term")], ["def", t("tanım", "definition")]], value: side, onChange: (v) => { side = v; paint(); } }).el], body: [out, bar] });
  paint();
}
