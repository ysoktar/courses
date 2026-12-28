// Bills, bonds, shares and exchange rates.
import { h, t, tool, slider, choice, stats, chart, sample, show, field } from "../../../shared/js/ui.js";
import { billDiscount, billYield, bondPrice, duration, gordon } from "../lib/tvm.js";
import { num, pct, table, tl } from "../lib/text.js";

export function bill(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => { const p = price.value, d = days.value, F = 1000, a = billDiscount(p, F, d), b = billYield(p, F, d); show(out, table([t("Oran", "Rate"), t("Kazanç neye bölünür?", "Gain divided by"), t("Yıl", "Year"), t("Hesap", "Working"), t("Sonuç", "Result")], [[t("iskonto oranı", "discount rate"), t("nominal değer", "face value"), 360, `${num(F - p)}/${num(F, 0)} × 360/${d}`, pct(a, 3)], [t("yatırım getirisi", "investment yield"), t("ödenen fiyat", "price paid"), 365, `${num(F - p)}/${num(p)} × 365/${d}`, pct(b, 3)]]), h("p", { class: "say" }, t(`${tl(p)} ödeyen, ${d} gün sonra ${tl(F, 0)} alır; kazanç ${tl(F - p)}. İkinci oran her zaman daha büyüktür: payda küçük, yıl uzundur.`, `Who pays ${tl(p)} gets ${tl(F, 0)} after ${d} days, a gain of ${tl(F - p)}. The second rate is always the larger: a smaller base and a longer year.`))); };
  const price = slider({ label: t("Fiyat (nominal 1000 TL)", "Price (face value 1000 TL)"), min: 800, max: 999, step: 1, value: Number(host.dataset.price ?? 930), format: (v) => tl(v, 0), onInput: paint }), days = slider({ label: t("Vadeye kalan gün", "Days to maturity"), min: 7, max: 364, step: 7, value: Number(host.dataset.days ?? 91), format: String, onInput: paint });
  tool(host, { title: t("Bononun iki faizi", "Two rates of one bill"), sub: t("Bono kupon ödemez; kazanç, ucuza alınıp nominal değerden geri ödenmesindendir.", "A bill pays no coupon; the gain comes from buying below the face value."), controls: [price.el, days.el], body: [out] });
  paint();
}

export function bond(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), d = host.dataset;
  const paint = () => {
    const c = coupon.value / 100, n = years.value, y = ytm.value / 100, m = often.value, F = 1000, P = bondPrice(F, c, n, y, m), f = (x) => bondPrice(F, c, n, x / 100, m), short = (x) => bondPrice(F, c, 1, x / 100, m), top = Math.min(f(1), 3200) * 1.05, state = Math.abs(P - F) < 0.5 ? t("nominal değerinde", "at par") : P > F ? t("primli", "at a premium") : t("iskontolu", "at a discount");
    show(out, chart({ x: { label: t("piyasa faizi (vadeye kadar getiri, %)", "market rate (yield to maturity, %)"), min: 1, max: 50, format: (v) => num(v, 1) }, y: { label: t("fiyat (TL)", "price (TL)"), min: 0, max: top, format: (v) => num(v, 0) }, guides: [{ y: F, label: t("nominal değer", "face value") }], series: [{ name: t(`${n} yıllık tahvil`, `bond of ${n} years`), color: "var(--s1)", points: sample(f, 1, 50) }, ...(n > 1 ? [{ name: t("1 yıllık tahvil", "bond of 1 year"), color: "var(--s2)", dash: true, points: sample(short, 1, 50) }] : [])], marks: [{ x: ytm.value, y: P, color: "var(--accent)" }] }),
      stats([[t("Fiyat", "Price"), tl(P), state, true], [t("Cari getiri", "Current yield"), pct((c * F) / P), t(`${num(c * F, 0)} TL kupon ÷ fiyat`, `coupon ${num(c * F, 0)} TL ÷ price`)], [t("Faiz 1 puan artarsa", "If the rate rises 1 point"), pct(f(ytm.value + 1) / P - 1)], [t("Ortalama vade (süre)", "Duration"), t(`${num(duration(F, c, n, y, m), 2)} yıl`, `${num(duration(F, c, n, y, m), 2)} years`)]]));
  };
  const coupon = slider({ label: t("Yıllık kupon", "Coupon a year"), min: 0, max: 40, step: 1, value: Number(d.coupon ?? 12), format: (v) => pct(v / 100), onInput: paint }), years = slider({ label: t("Vade", "Maturity"), min: 1, max: 30, step: 1, value: Number(d.years ?? 5), format: (v) => t(`${v} yıl`, `${v} years`), onInput: paint }), ytm = slider({ label: t("Piyasa faizi", "Market rate"), min: 1, max: 49, step: 0.5, value: Number(d.ytm ?? 16), format: (v) => pct(v / 100), onInput: paint }), often = choice({ label: t("Kupon", "Coupons"), options: [[1, t("yılda 1", "1 a year")], [2, t("yılda 2", "2 a year")]], value: Number(d.often ?? 2), onChange: paint });
  tool(host, { title: t("Tahvilin fiyatı ile faiz", "A bond's price and the interest rate"), sub: t("Piyasa faizini kupon oranının altına ve üstüne götürün. Sonra vadeyi uzatıp aynı değişikliği yineleyin.", "Take the market rate below and above the coupon. Then lengthen the maturity and repeat."), controls: [ytm.el, coupon.el, years.el, often.el], body: [out] });
  paint();
}

export function share(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const d1 = div.value, k = need.value / 100, g = grow.value / 100, P = gordon(d1, k, g), G = [-2, -1, 0, 1, 2].map((q) => g + q / 100), K = [-2, -1, 0, 1, 2].map((q) => k + q / 100);
    show(out, stats([[t("Hissenin değeri", "Value of the share"), Number.isFinite(P) ? tl(P) : t("tanımsız", "undefined"), "D₁ ÷ (k − g)", true], [t("Temettü verimi", "Dividend yield"), Number.isFinite(P) ? pct(d1 / P) : "–"], [t("Büyümeden gelen getiri", "Return from growth"), pct(g)], [t("Toplam beklenen getiri", "Total expected return"), Number.isFinite(P) ? pct(d1 / P + g) : "–"]]),
      h("p", { class: "small muted" }, t("Satırlar k, sütunlar g: girdileri birer puan oynatınca değer ne oluyor?", "Rows k, columns g: what happens to the value when the inputs move by a point?")), table(["k \\ g", ...G.map((x) => pct(x))], K.map((a) => [pct(a), ...G.map((b) => { const v = gordon(d1, a, b); return h("span", { class: a === k && b === g ? "here" : null }, a > b + 1e-9 && a > 0 ? num(v) : "–"); })]), "grid5"));
    if (k <= g) out.append(h("p", { class: "say no" }, t("g, k'den küçük olmalı: hiçbir şirket sonsuza kadar beklenen getiriden hızlı büyüyemez.", "g must be smaller than k: no company can grow faster than the required return for ever.")));
  };
  const div = slider({ label: t("Gelecek yılın temettüsü (D₁)", "Next year's dividend (D₁)"), min: 0.5, max: 20, step: 0.5, value: 4, format: (v) => tl(v), onInput: paint }), need = slider({ label: t("Beklenen getiri (k)", "Required return (k)"), min: 5, max: 40, step: 1, value: 18, format: (v) => pct(v / 100), onInput: paint }), grow = slider({ label: t("Büyüme (g)", "Growth (g)"), min: 0, max: 30, step: 1, value: 8, format: (v) => pct(v / 100), onInput: paint });
  tool(host, { title: t("Gordon modeli", "The Gordon model"), sub: t("Büyümeyi k'ye yaklaştırın: değer nasıl patlıyor?", "Bring growth close to k: how does the value explode?"), controls: [div.el, need.el, grow.el], body: [out] });
  paint();
}

export function exchange(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const [b, a, x] = [bid.value, ask.value, sum.value]; if (![b, a, x].every((v) => v > 0)) { show(out, h("p", { class: "say no" }, t("Üç kutuya da artı bir sayı yazın.", "Type a positive number in all three boxes."))); return; }
    if (a < b) { show(out, h("p", { class: "say no" }, t("Satış kuru alış kurundan küçük olamaz: banka her işlemde kaybederdi.", "The ask cannot be below the bid: the bank would lose on every deal."))); return; }
    const usd = x / a, back = usd * b;
    show(out, h("ol", { class: "steps-out" }, h("li", {}, t(`${tl(x)} ile dolar alırsınız; banka satış kurunu uygular: ${num(x)} ÷ ${num(a, 4)} = ${num(usd)} USD`, `You buy dollars with ${tl(x)}; the bank uses its ask: ${num(x)} ÷ ${num(a, 4)} = ${num(usd)} USD`)), h("li", {}, t(`Hemen geri bozdurursanız banka alış kurunu uygular: ${num(usd)} × ${num(b, 4)} = ${tl(back)}`, `If you change it back at once the bank uses its bid: ${num(usd)} × ${num(b, 4)} = ${tl(back)}`))),
      stats([[t("Gidiş–dönüş kaybı", "Loss of a round trip"), tl(x - back), pct((x - back) / x), true], [t("Makas", "Spread"), num(a - b, 4), pct((a - b) / a)], [t("Başa baş için alış kuru", "Bid needed to break even"), num(a, 4), t(`bugünkünden ${pct(a / b - 1)} yüksek`, `${pct(a / b - 1)} above today's`)]]));
  };
  const bid = field({ label: t("Alış (1 USD kaç TL)", "Bid (TL for 1 USD)"), value: 40, number: true, width: 8, onInput: paint }), ask = field({ label: t("Satış", "Ask"), value: 40.8, number: true, width: 8, onInput: paint }), sum = field({ label: t("Paranız (TL)", "Your money (TL)"), value: 20000, number: true, width: 9, onInput: paint });
  tool(host, { title: t("Dolar al, geri boz", "Buy dollars, change them back"), sub: t("Kurlar uydurmadır; kendi gördüğünüz kurları yazabilirsiniz.", "The rates are invented; you can type the ones you see."), controls: [bid.el, ask.el, sum.el], body: [out] });
  paint();
}
