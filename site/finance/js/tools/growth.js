// Interest over time: simple and compound growth, nominal and effective rates, a discounted flow.
import { h, t, tool, slider, choice, select, field, button, stats, chart, sample, show } from "../../../shared/js/ui.js";
import { annuity, effect, npv } from "../lib/tvm.js";
import { num, pct, table, tl } from "../lib/text.js";

/** data-sum, data-rate, data-years */
export function grow(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), d = host.dataset;
  const paint = () => {
    const [p, r, n] = [money.value, rate.value / 100, years.value], simple = (k) => p * (1 + r * k), comp = (k) => p * (1 + r) ** k;
    show(out, chart({ x: { label: t("yıl", "year"), min: 0, max: n, format: (v) => num(v, v % 1 ? 1 : 0) }, y: { label: "TL", min: 0, max: comp(n) * 1.08, format: (v) => num(v, 0) }, series: [{ name: t("bileşik", "compound"), color: "var(--s1)", points: sample(comp, 0, n) }, { name: t("basit", "simple"), color: "var(--s2)", points: sample(simple, 0, n) }], marks: [{ x: n, y: comp(n), color: "var(--s1)" }, { x: n, y: simple(n), color: "var(--s2)" }] }),
      stats([[t("Bileşik faizle", "With compound interest"), tl(comp(n)), "", true], [t("Basit faizle", "With simple interest"), tl(simple(n))], [t("Faizin faizi", "Interest on interest"), tl(comp(n) - simple(n))], [t("Kaç katı", "Times the start"), num(comp(n) / p, 2)]]),
      table([t("Yıl", "Year"), t("Başta", "Start"), t("Yılın faizi", "Interest"), t("Sonda", "End")], Array.from({ length: Math.min(n, 6) }, (_, i) => [i + 1, num(comp(i)), num(comp(i) * r), num(comp(i + 1))])));
  };
  const money = slider({ label: t("Yatırılan", "Invested"), min: 1000, max: 50000, step: 1000, value: Number(d.sum ?? 10000), format: (v) => tl(v, 0), onInput: paint }), rate = slider({ label: t("Yıllık faiz", "Interest a year"), min: 1, max: 60, step: 1, value: Number(d.rate ?? 10), format: (v) => pct(v / 100), onInput: paint }), years = slider({ label: t("Süre", "Time"), min: 1, max: 40, step: 1, value: Number(d.years ?? 10), format: (v) => t(`${v} yıl`, `${v} years`), onInput: paint });
  tool(host, { title: t("Para büyürken", "While money grows"), sub: t("Önce süreyi, sonra oranı iki katına çıkarın: hangisi sonucu daha çok değiştiriyor?", "Double the time, then the rate: which one changes the result more?"), controls: [money.el, rate.el, years.el], body: [out] });
  paint();
}

/** Cash flows on a time line; every flow is carried to a chosen year. data-flows="−1000 300 …", data-rate, data-at */
export function flows(host) {
  const list = (host.dataset.flows ?? "0 1000 1500 2000").replace(/−/g, "-").split(" ").map(Number), out = h("div", { class: "tool-body", "aria-live": "polite" }), row = h("div", { class: "fl-row" }); let at = Number(host.dataset.at ?? 0);
  const paint = () => {
    const r = rate.value / 100, moved = list.map((c, i) => c * (1 + r) ** (at - i)), all = moved.reduce((a, b) => a + b, 0), big = Math.max(...list.map(Math.abs), ...moved.map(Math.abs), 1), bar = (v, cls) => h("i", { class: `${cls} ${v < 0 ? "neg" : ""}`, style: { height: `${(Math.abs(v) / big) * 56}px` } });
    show(out, h("div", { class: "scroll-x", tabindex: 0 }, h("div", { class: "fl", style: { "--n": list.length }, role: "img", "aria-label": t("Nakit akışlarının zaman çizelgesi", "Time line of the cash flows") }, list.map((c, i) => h("div", { class: `fl-c${i === at ? " on" : ""}` }, h("div", { class: "fl-up" }, c > 0 && bar(c, "raw"), moved[i] > 0 && bar(moved[i], "mov")), h("div", { class: "fl-t" }, i), h("div", { class: "fl-down" }, c < 0 && bar(c, "raw"), moved[i] < 0 && bar(moved[i], "mov")))))),
      h("p", { class: "small muted" }, h("i", { class: "sw raw" }), t("akışın kendisi ", "the flow itself "), h("i", { class: "sw mov" }), t(`${at}. yıldaki değeri`, `its value in year ${at}`)),
      table([t("Yıl", "Year"), t("Akış", "Flow"), t("Çarpan", "Factor"), t(`${at}. yıldaki değer`, `Value in year ${at}`)], [...list.map((c, i) => [i, num(c, 0), num((1 + r) ** (at - i), 4), num(moved[i])]), { cells: [t("Toplam", "Total"), num(list.reduce((a, b) => a + b, 0), 0), "", num(all)], cls: "sum" }]),
      h("p", { class: "say" }, at === 0 ? t(`Bugünkü değerlerin toplamı ${tl(all)}.`, `The present values add up to ${tl(all)}.`) : t(`${at}. yılda toplam ${tl(all)}; bugüne indirgenmişi ${tl(npv(r, list))}.`, `In year ${at} the total is ${tl(all)}; brought back to today it is ${tl(npv(r, list))}.`)));
  };
  const fill = () => { show(row, list.map((c, i) => field({ label: t(`${i}. yıl`, `Year ${i}`), value: c, number: true, width: 7, onInput: (v) => { if (Number.isFinite(v)) { list[i] = v; paint(); } } }).el), h("div", { class: "acts" }, button(t("+ yıl", "+ year"), () => { if (list.length < 9) { list.push(1000); fill(); } }, "small"), button(t("− yıl", "− year"), () => { if (list.length > 2) { list.pop(); at = Math.min(at, list.length - 1); fill(); } }, "small"))); sel(); };
  const date = h("div", {}), sel = () => { show(date, choice({ label: t("Hangi yıla taşınsın?", "Carry them to which year?"), options: list.map((_, i) => [i, String(i)]), value: at, onChange: (v) => { at = v; paint(); } }).el); paint(); };
  const rate = slider({ label: t("İskonto oranı", "Discount rate"), min: 0, max: 50, step: 0.5, value: Number(host.dataset.rate ?? 10), format: (v) => pct(v / 100), onInput: paint });
  tool(host, { title: t("Zaman çizelgesi", "The time line"), sub: t("Akışları değiştirin, sonra hepsini tek bir yıla taşıyın. Farklı yılların paraları ancak aynı yıla taşınınca toplanır.", "Change the flows, then carry them all to one year. Money of different years can be added only after that."), controls: [rate.el, date], body: [row, out] });
  fill();
}

/** Equal payments: ordinary, due, deferred, for ever */
export function stream(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const c = pay.value, r = rate.value / 100, n = years.value, k = kind.value, first = k === "due" ? 0 : k === "late" ? wait.value : 1, value = k === "ever" ? c / r : annuity(r, n, c, first); wait.el.hidden = k !== "late"; years.el.hidden = k === "ever";
    const shown = k === "ever" ? 40 : n, parts = Array.from({ length: shown }, (_, i) => ({ t: first + i, v: c / (1 + r) ** (first + i) })), end = Math.max(12, first + shown);
    show(out, chart({ x: { label: t("yıl", "year"), min: -0.6, max: end, format: (v) => num(v, 0) }, y: { label: t("bugünkü değer (TL)", "present value (TL)"), min: 0, max: c * 1.12, format: (v) => num(v, 0) }, guides: [{ y: c, label: t("ödemenin kendisi", "the payment itself") }], series: [{ name: t("bugünkü değer", "present value"), color: "var(--s1)", area: true, points: parts.flatMap(({ t: x, v }) => [[x - 0.32, 0], [x - 0.319, v], [x + 0.319, v], [x + 0.32, 0]]) }], height: 260 }),
      stats([[t("Bugünkü değer", "Present value"), tl(value), "", true], k !== "ever" && [t("Ödemelerin toplamı", "Sum of the payments"), tl(c * n, 0)], k !== "ever" && [t("Son ödeme anındaki değer", "Value at the last payment"), tl(value * (1 + r) ** (first + n - 1))], k === "ever" && [t("İlk 40 yılın payı", "Share of the first 40 years"), pct(annuity(r, 40, c) / value, 1)]]));
  };
  const pay = slider({ label: t("Ödeme", "Payment"), min: 500, max: 20000, step: 500, value: 5000, format: (v) => tl(v, 0), onInput: paint }), rate = slider({ label: t("Dönem faizi", "Interest per period"), min: 1, max: 30, step: 0.5, value: Number(host.dataset.rate ?? 10), format: (v) => pct(v / 100), onInput: paint }), years = slider({ label: t("Ödeme sayısı", "Number of payments"), min: 2, max: 30, step: 1, value: 10, format: String, onInput: paint }), wait = slider({ label: t("İlk ödeme kaçıncı yılda?", "Year of the first payment"), min: 2, max: 12, step: 1, value: 4, format: String, onInput: paint });
  const kind = choice({ label: t("Tür", "Kind"), options: [["end", t("dönem sonu", "ordinary")], ["due", t("dönem başı", "due")], ["late", t("ertelenmiş", "deferred")], ["ever", t("sonsuz", "for ever")]], value: host.dataset.kind ?? "end", onChange: paint });
  tool(host, { title: t("Eşit ödemelerin bugünkü değeri", "The present value of equal payments"), sub: t("Her sütun bir ödemenin bugünkü değeridir; boyları neden kısalıyor?", "Each bar is the present value of one payment; why do they get shorter?"), controls: [kind.el, pay.el, rate.el, years.el, wait.el], body: [out] });
  paint();
}

export function rates(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), M = [[1, t("yılda bir", "yearly")], [2, t("altı ayda bir", "half-yearly")], [4, t("üç ayda bir", "quarterly")], [12, t("aylık", "monthly")], [52, t("haftalık", "weekly")], [365, t("günlük", "daily")]];
  const paint = () => { const r = apr.value / 100, m = Number(often.value), e = effect(r, m); show(out, stats([[t("Dönem faizi", "Rate per period"), pct(r / m, 4), `${pct(r)} ÷ ${m}`], [t("Efektif yıllık (EAR)", "Effective annual (EAR)"), pct(e, 3), "", true], [t("Fark", "Difference"), t(`${num((e - r) * 100, 2)} puan`, `${num((e - r) * 100, 2)} points`)], [t("1000 TL bir yıl sonra", "1000 TL after a year"), tl(1000 * (1 + e))]]), table([t("Bileşikleme", "Compounding"), "m", t("Dönem faizi", "Rate per period"), "EAR"], [...M.map(([k, name]) => ({ cells: [name, k, pct(r / k, 4), pct(effect(r, k), 3)], cls: k === m ? "on" : null })), [t("sürekli", "continuous"), "∞", "–", pct(Math.exp(r) - 1, 3)]])); };
  const apr = slider({ label: t("Nominal yıllık oran (APR)", "Nominal annual rate (APR)"), min: 1, max: 80, step: 1, value: Number(host.dataset.rate ?? 24), format: (v) => pct(v / 100), onInput: paint }), often = select({ label: t("Bileşikleme", "Compounding"), options: M.map(([k, n]) => [String(k), n]), value: "12", onChange: paint });
  tool(host, { title: t("Nominalden efektife", "From nominal to effective"), sub: t("Aynı nominal oran, faiz ne kadar sık eklenirse o kadar pahalı ya da kazançlıdır.", "The more often interest is added, the more the same nominal rate costs or earns."), controls: [apr.el, often.el], body: [out] });
  paint();
}

/** The three sources of a price: cash, time, risk */
export function drivers(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const c = cash.value, n = when.value, rf = safe.value / 100, prem = risk.value / 100, p0 = c / (1 + rf) ** n, p = c / (1 + rf + prem) ** n;
    show(out, h("div", { class: "drv" }, [[t("Vaat edilen nakit", "Promised cash"), c, "a"], [t("− beklemenin bedeli", "− price of waiting"), p0, "b"], [t("− riskin bedeli", "− price of risk"), p, "c"]].map(([name, v, k]) => h("div", { class: "drv-row" }, h("span", {}, name), h("div", { class: "drv-bar" }, h("i", { class: `d-${k}`, style: { width: `${(v / 2000) * 100}%` } })), h("b", {}, tl(v))))),
      h("p", { class: "say" }, t(`Bugün en çok ${tl(p)} ödenir. Bu fiyattan alan, her şey yolunda giderse yılda ${pct(rf + prem)} kazanır.`, `At most ${tl(p)} is paid today. Who buys at this price earns ${pct(rf + prem)} a year if all goes well.`)));
  };
  const cash = slider({ label: t("Nakit", "Cash"), min: 500, max: 2000, step: 50, value: 1200, format: (v) => tl(v, 0), onInput: paint }), when = slider({ label: t("Kaç yıl sonra?", "In how many years?"), min: 0, max: 10, step: 1, value: 2, format: String, onInput: paint }), safe = slider({ label: t("Risksiz oran", "Risk-free rate"), min: 0, max: 40, step: 1, value: 10, format: (v) => pct(v / 100), onInput: paint }), risk = slider({ label: t("Risk primi", "Risk premium"), min: 0, max: 30, step: 1, value: 5, format: (v) => pct(v / 100), onInput: paint });
  tool(host, { title: t("Bir vaadin fiyatı", "The price of a promise"), sub: t("Dört sürgüden hangisi fiyatı yükseltir, hangisi düşürür? Önce tahmin edin.", "Which of the four sliders raise the price and which lower it? Guess first."), controls: [cash.el, when.el, safe.el, risk.el], body: [out] });
  paint();
}
