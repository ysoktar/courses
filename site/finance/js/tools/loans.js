// A loan paid back in four ways, and a small spreadsheet cell with exercises.
import { h, t, tool, slider, choice, field, button, stats, show, EN } from "../../../shared/js/ui.js";
import { schedule } from "../lib/tvm.js";
import { CellError, evaluate } from "../lib/sheet.js";
import { num, pct, table, tl } from "../lib/text.js";
import { CELLS } from "../sets.js";

export function loan(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }); let all = false;
  const paint = () => {
    const r = rate.value / 100, rows = schedule(sum.value, r, months.value, kind.value), paid = rows.reduce((a, x) => a + x.pay, 0), top = Math.max(...rows.map((x) => x.pay)), shown = all ? rows : rows.filter((x) => x.k <= 3 || x.k > rows.length - 2);
    const bars = rows.length <= 36 ? rows : rows.filter((x) => x.k % 2);
    show(out, h("div", { class: "ln-bars", role: "img", "aria-label": t("Taksitlerin faiz ve anapara payları", "Interest and principal in the payments") }, bars.map((x) => h("div", { title: `${x.k}: ${num(x.pay)}` }, h("i", { class: "int", style: { height: `${(Math.min(x.interest, x.pay) / top) * 130}px` } }), h("i", { class: "pri", style: { height: `${(Math.max(0, x.principal) / top) * 130}px` } })))),
      h("p", { class: "small muted" }, h("i", { class: "sw int" }), t("faiz ", "interest "), h("i", { class: "sw pri" }), t("anapara", "principal")),
      stats([[t("İlk ödeme", "First payment"), tl(rows[0].pay)], [t("Son ödeme", "Last payment"), tl(rows.at(-1).pay)], [t("Toplam ödenen", "Paid in all"), tl(paid)], [t("Toplam faiz", "Interest in all"), tl(paid - sum.value), "", true]]),
      table([t("Ay", "Month"), t("Başta borç", "Debt at start"), t("Ödeme", "Payment"), t("Faiz", "Interest"), t("Anapara", "Principal"), t("Sonda borç", "Debt at end")], shown.flatMap((x, i) => [i && x.k !== shown[i - 1].k + 1 ? ["…", "", "", "", "", ""] : null, [x.k, num(x.start), num(x.pay), num(x.interest), num(x.principal), num(x.end)]])),
      rows.length > 5 && h("div", { class: "acts" }, button(all ? t("Kısa tablo", "Short table") : t("Bütün aylar", "All months"), () => { all = !all; paint(); }, "small")));
  };
  const sum = slider({ label: t("Kredi", "Loan"), min: 10000, max: 500000, step: 10000, value: Number(host.dataset.sum ?? 120000), format: (v) => tl(v, 0), onInput: paint }), rate = slider({ label: t("Aylık faiz", "Interest a month"), min: 0.5, max: 6, step: 0.1, value: Number(host.dataset.rate ?? 2), format: (v) => pct(v / 100), onInput: paint }), months = slider({ label: t("Süre", "Time"), min: 2, max: 60, step: 1, value: Number(host.dataset.months ?? 12), format: (v) => t(`${v} ay`, `${v} months`), onInput: paint });
  const kind = choice({ label: t("Ödeme biçimi", "Way of paying"), options: [["level", t("eşit taksit", "equal payments")], ["even", t("eşit anapara", "equal principal")], ["interest", t("yalnız faiz", "interest only")], ["discount", t("sonda tek ödeme", "one payment at the end")]], value: host.dataset.kind ?? "level", onChange: paint });
  tool(host, { title: t("Kredi ödeme planı", "Loan payment plan"), sub: t("Aynı krediyi dört biçimde ödeyin ve toplam faizi karşılaştırın.", "Pay the same loan back in four ways and compare the total interest."), controls: [kind.el, sum.el, rate.el, months.el], body: [out] });
  paint();
}

const SAY = { empty: () => t("Bir formül yazın.", "Type a formula."), bracket: () => t("Bir ayraç eksik ya da fazla.", "A bracket is missing or extra."), sign: () => t("Burada beklenmeyen bir işaret var.", "There is an unexpected sign here."), end: () => t("Formül yarıda kalmış.", "The formula ends too early."), separator: () => t("Bağımsız değişkenleri noktalı virgülle ayırın; ondalık için virgül kullanın.", "Separate the arguments with commas and use a point for decimals."), name: (e) => t(`“${e.at}” diye bir işlev yok.`, `There is no function called “${e.at}”.`), count: (e) => t(`${e.at} bu sayıda değerle çalışmaz.`, `${e.at} does not take this many arguments.`), value: () => t("Sonuç bir sayı değil. İşaretlere bakın: BD ile GD ters işaretli olmalıdır.", "The result is not a number. Check the signs: PV and FV must have opposite signs.") };
/** A value computed from a typed formula, or the reason why not */
const work = (text) => { try { return { v: evaluate(text, !EN) }; } catch (e) { if (!(e instanceof CellError)) throw e; return { why: SAY[e.code](e) }; } };
const cell = (value, onRun, label = t("Hücre", "Cell")) => { const f = field({ label, value, width: 30, onInput: () => {} }); f.input.classList.add("cell"); f.input.addEventListener("keydown", (e) => { if (e.key === "Enter") onRun(); }); return f; };
const small = (v) => (Math.abs(v) < 5 ? `${num(v, 6)} (= ${pct(v, 4)})` : num(v));

export function sheet(host) {
  const say = h("p", { class: "big-line", "aria-live": "polite" }), run = () => { const { v, why } = work(f.value); say.textContent = why ? `✗ ${why}` : `= ${small(v)}`; };
  const f = cell(host.dataset.start ? (EN ? host.dataset.start : host.dataset.start.replace(/,/g, ";").replace(/\./g, ",")) : t("=PV(0,01;60;-450)", "=PV(0.01,60,-450)"), run), tries = [["=FV(0.12,5,0,-10000)", t("tek paranın gelecek değeri", "future value of one sum")], ["=PV(0.01,60,-450)", t("60 aylık ödemenin bugünkü değeri", "present value of 60 payments")], ["=PMT(0.02,24,-100000)", t("kredi taksiti", "loan payment")], ["=NPER(0.02,0,-5000,10000)", t("ikiye katlanma süresi", "time to double")], ["=RATE(3,0,-8000,10000)", t("üç yılda kazanılan oran", "rate earned in three years")], ["=EFFECT(0.24,12)", t("efektif yıllık oran", "effective annual rate")], ["=NPV(0.1,500,500,500)-1200", t("projenin net bugünkü değeri", "net present value of a project")]];
  tool(host, { title: t("Hesap tablosu hücresi", "A spreadsheet cell"), sub: t("FV, PV, PMT, NPER, RATE, EFFECT, NOMINAL, NPV, IRR ve Türkçe adları (GD, BD, DEVRESEL_ÖDEME…) çalışır. Sıra: oran; dönem; ödeme; BD ya da GD; tür.", "FV, PV, PMT, NPER, RATE, EFFECT, NOMINAL, NPV and IRR work here. The order: rate, periods, payment, PV or FV, type."),
    body: [h("div", { class: "cell-row" }, f.el, button(t("Hesapla", "Compute"), run, "primary")), say, h("div", { class: "acts" }, tries.map(([x, name]) => button(name, () => { f.value = EN ? x : x.replace(/,/g, ";").replace(/\./g, ","); run(); }, "small")))] });
  run();
}

/** Write the function for a story; checked by its value. data-set: a key of CELLS */
export function cells(host) {
  const list = CELLS[host.dataset.set ?? "all"], out = h("div", { class: "tool-body" }); let i = 0; const good = new Set();
  const paint = () => {
    const q = list[i], say = h("p", { class: "say", "aria-live": "polite" }), want = evaluate(q.f), sol = EN ? q.f : q.f.replace(/,/g, ";").replace(/\./g, ",");
    const check = () => { const { v, why } = work(f.value); if (why) { say.className = "say no"; say.textContent = `✗ ${why}`; return; } const ok = Math.abs(v - want) <= Math.max(1e-6, Math.abs(want) * 1e-4), flip = Math.abs(v + want) <= Math.abs(want) * 1e-4; if (ok || flip) good.add(i); say.className = `say ${ok || flip ? "ok" : "no"}`; say.textContent = ok ? `✓ ${small(v)}` : flip ? t(`✓ Büyüklüğü doğru: ${small(v)}. İşaret yalnızca paranın yönünü gösterir.`, `✓ The size is right: ${small(v)}. The sign only tells the direction of the money.`) : t(`✗ Bu formül ${small(v)} veriyor. Dönem ile oran aynı birimde mi?`, `✗ This formula gives ${small(v)}. Are rate and periods in the same unit?`); };
    const f = cell("=", check, t("Formülünüz", "Your formula"));
    show(out, h("p", { class: "small muted" }, t(`Soru ${i + 1} / ${list.length} · yapılan ${good.size}`, `Question ${i + 1} of ${list.length} · done ${good.size}`)), h("p", { class: "dr-q" }, t(...q.q)), h("div", { class: "cell-row" }, f.el, button(t("Denetle", "Check"), check, "primary")), say, h("div", { class: "acts" }, button(t("Formülü göster", "Show the formula"), () => { say.className = "say"; say.textContent = `${sol} → ${small(want)}`; }), button(t("Sıradaki →", "Next →"), () => { i = (i + 1) % list.length; paint(); })));
  };
  tool(host, { title: t("Formülü siz yazın", "Write the formula yourself"), sub: t("Sınavda istenen de budur: sayıyı değil, doğru işlevi doğru sırayla yazmak.", "This is what the exam asks for: not the number but the right function in the right order."), body: [out] });
  paint();
}
