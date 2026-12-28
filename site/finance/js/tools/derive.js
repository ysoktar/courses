// Contracts on a price: a margin account, option positions, an exporter's choice, commodity curves.
import { h, t, tool, slider, choice, stats, chart, sample, show } from "../../../shared/js/ui.js";
import { breakEven, carry, margin, profit, total } from "../lib/markets.js";
import { walk } from "../lib/risk.js";
import { num, pct, table, tl } from "../lib/text.js";

const PATHS = { fall: [100, 98, 96, 97, 93, 90, 88, 91, 95, 99, 104], rise: [100, 101, 103, 102, 105, 107, 106, 109, 111, 110, 113], zigzag: [100, 94, 99, 92, 101, 95, 103, 97, 104, 100, 106] };
export function account(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }); let luck = null;
  const paint = () => {
    const prices = path.value === "luck" ? (luck ??= walk(Math.random, 11, 0, 0.035).map((v) => Math.round(v * 10) / 10)) : PATHS[path.value], rows = margin({ deposit: 10000, lever: lever.value, side: side.value, prices, topUp: top.value === 1 }), last = rows.at(-1), put = 10000 + rows.reduce((a, r) => a + r.paid, 0), NAME = { ok: "", call: t("teminat çağrısı", "margin call"), closed: t("kapatıldı", "closed") };
    show(out, chart({ x: { label: t("gün", "day"), min: 0, max: 10, format: (v) => num(v, 0) }, y: { label: t("hesaptaki teminat (TL)", "margin in the account (TL)"), min: Math.min(0, ...rows.map((r) => r.equity)) * 1.1, max: Math.max(12000, ...rows.map((r) => r.equity)) * 1.05, format: (v) => num(v, 0) }, series: [{ name: t("teminat", "margin"), color: "var(--s1)", points: rows.map((r, i) => [i, r.equity]) }], guides: [{ y: 7500, label: t("çağrı düzeyi", "call level") }, { y: 5000, label: t("kapatma düzeyi", "stop-out level") }], height: 260 }),
      table([t("Gün", "Day"), t("Fiyat", "Price"), t("Günlük kazanç", "Day's gain"), t("Teminat", "Margin"), t("Durum", "State")], rows.map((r, i) => ({ cells: [i, num(r.price, 1), num(r.gain, 0), num(r.equity, 0), NAME[r.state] + (r.paid ? ` (+${num(r.paid, 0)})` : "")], cls: r.state === "ok" ? null : r.state }))),
      stats([[t("Fiyatın değişimi", "Change of the price"), pct(prices.at(-1) / prices[0] - 1, 1)], [t("Yatırılana göre sonuç", "Result on the money put in"), pct(last.equity / put - 1, 1), t(`yatırılan ${tl(put, 0)}`, `put in ${tl(put, 0)}`), true], [t("Pozisyon", "Position"), tl(10000 * lever.value, 0)]]));
  };
  const lever = slider({ label: t("Kaldıraç", "Leverage"), min: 1, max: 20, step: 1, value: 5, format: (v) => t(`${v} kat`, `${v} times`), onInput: paint }), side = choice({ label: t("Yön", "Side"), options: [[1, t("uzun (alış)", "long (buy)")], [-1, t("kısa (satış)", "short (sell)")]], value: 1, onChange: paint }), path = choice({ label: t("Fiyat", "Price"), options: [["fall", t("önce düşen", "falls first")], ["rise", t("yükselen", "rising")], ["zigzag", t("zikzak", "zigzag")], ["luck", t("kura", "by lot")]], value: "fall", onChange: () => { luck = null; paint(); } }), top = choice({ label: t("Çağrı gelince", "When called"), options: [[0, t("bekle", "wait")], [1, t("teminatı tamamla", "pay in")]], value: 0, onChange: paint });
  tool(host, { title: t("Kaldıraçlı hesap, gün gün", "A leveraged account, day by day"), sub: t("Teminat 10 bin TL. “Önce düşen” fiyat sonunda başladığından yüksekte; hangi kaldıraçta buna rağmen kaybedersiniz?", "The margin is 10 thousand TL. The price that “falls first” ends above its start; at which leverage do you lose in spite of that?"), controls: [path.el, side.el, lever.el, top.el], body: [out] });
  paint();
}

/** Positions built from calls, puts and the share. data-start: key of SETS */
const SETS = {
  call: { name: ["alım opsiyonu al", "buy a call"], legs: [{ kind: "call", n: 1, k: 100, premium: 6 }] }, shortCall: { name: ["alım opsiyonu sat", "sell a call"], legs: [{ kind: "call", n: -1, k: 100, premium: 6 }] },
  put: { name: ["satım opsiyonu al", "buy a put"], legs: [{ kind: "put", n: 1, k: 100, premium: 5 }] }, shortPut: { name: ["satım opsiyonu sat", "sell a put"], legs: [{ kind: "put", n: -1, k: 100, premium: 5 }] },
  protect: { name: ["hisse + satım opsiyonu", "share + put"], legs: [{ kind: "asset", n: 1, k: 100, premium: 0 }, { kind: "put", n: 1, k: 95, premium: 3 }] }, straddle: { name: ["alım + satım (straddle)", "call + put (straddle)"], legs: [{ kind: "call", n: 1, k: 100, premium: 6 }, { kind: "put", n: 1, k: 100, premium: 5 }] },
};
export function payoff(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), SHORT = { call: t("alım", "call"), put: t("satım", "put"), asset: t("hisse", "share") };
  const paint = () => {
    const base = SETS[which.value].legs, shift = strike.value - 100, legs = base.map((l) => ({ ...l, k: l.kind === "asset" ? l.k : l.k + shift })), f = (s) => total(legs, s), end = price.value, pts = sample(f, 40, 160, 240), ys = pts.map((p) => p[1]), be = breakEven(legs, 400), lo = Math.min(...ys, -12), hi = Math.max(...ys, 12), slopeUp = f(1000) - f(999), worst = slopeUp < 0 ? t("sınırsız", "unlimited") : tl(-Math.min(...[0, ...legs.map((l) => l.k), 1000].map(f)), 0), best = slopeUp > 0 ? t("sınırsız", "unlimited") : tl(Math.max(...[0, ...legs.map((l) => l.k), 1000].map(f)), 0);
    show(out, chart({ x: { label: t("vadede hisse fiyatı (TL)", "share price at expiry (TL)"), min: 40, max: 160, format: (v) => num(v, 0) }, y: { label: t("kâr (TL)", "profit (TL)"), min: lo * 1.15, max: hi * 1.15, format: (v) => num(v, 0) }, series: [{ name: t("toplam", "total"), color: "var(--s1)", points: pts }, ...(legs.length > 1 ? legs.map((l, i) => ({ name: SHORT[l.kind], color: `var(--s${i + 2})`, dash: true, points: sample((s) => profit(l, s), 40, 160, 240) })) : [])], marks: [{ x: end, y: f(end), color: "var(--accent)" }], guides: [{ y: 0, label: "" }] }),
      stats([[t(`Fiyat ${num(end, 0)} olursa`, `If the price is ${num(end, 0)}`), tl(f(end), 0), f(end) > 0 ? t("kâr", "profit") : f(end) < 0 ? t("zarar", "loss") : t("başa baş", "break even"), true], [t("Başa baş", "Break even"), be.length ? be.map((b) => num(b, 0)).join(" · ") : "–"], [t("En çok zarar", "Largest loss"), worst], [t("En çok kâr", "Largest profit"), best]]));
  };
  const which = choice({ label: t("Pozisyon", "Position"), options: Object.entries(SETS).map(([k, x]) => [k, t(...x.name)]), value: host.dataset.start ?? "call", onChange: () => paint() }), strike = slider({ label: t("Kullanım fiyatı", "Strike price"), min: 80, max: 120, step: 5, value: 100, format: (v) => tl(v, 0), onInput: () => paint() }), price = slider({ label: t("Vadedeki fiyat", "Price at expiry"), min: 40, max: 160, step: 1, value: 115, format: (v) => tl(v, 0), onInput: () => paint() });
  tool(host, { title: t("Opsiyonun kâr grafiği", "The profit picture of an option"), sub: t("Çizimden önce sorun: fiyat düşerse ne olur, yükselirse ne olur? Primi unutmayın.", "Ask before looking: what happens if the price falls, if it rises? Do not forget the premium."), controls: [which.el, strike.el, price.el], body: [out], note: t("Prim örnek içindir ve kullanım fiyatıyla değişmez; gerçekte değişir. Bir opsiyon bir hisse içindir.", "The premium is an example and does not change with the strike; in reality it does. One option is for one share.") });
  paint();
}

export function exporter(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" }), Q = 100000, F = 42, K = 42, prem = 1.2;
  const paint = () => {
    const s = rate.value, W = [[t("Hiçbir şey yapma", "Do nothing"), s, "1"], [t("Forward sat", "Sell forward"), F, "2"], [t("Satım opsiyonu al", "Buy a put"), Math.max(s, K) - prem, "3"]], best = Math.max(...W.map((w) => w[1])), f = [(x) => x / 10, () => F / 10, (x) => (Math.max(x, K) - prem) / 10];
    show(out, chart({ x: { label: t("üç ay sonraki kur (TL/USD)", "rate in three months (TL/USD)"), min: 30, max: 54, format: (v) => num(v, 1) }, y: { label: t("ele geçen (milyon TL)", "received (million TL)"), min: 2.8, max: 5.6, format: (v) => num(v, 2) }, series: W.map((w, i) => ({ name: w[0], color: `var(--s${i + 1})`, points: sample(f[i], 30, 54, 120) })), marks: W.map((w, i) => ({ x: s, y: f[i](s), color: `var(--s${i + 1})` })) }),
      table([t("Yol", "Way"), t("Kur başına", "Per dollar"), t("Toplam", "Total")], W.map((w) => ({ cells: [w[0], num(w[1]), tl(w[1] * Q, 0)], cls: w[1] === best ? "on" : null }))));
  };
  const rate = slider({ label: t("Vadedeki kur", "Rate at the end"), min: 30, max: 54, step: 0.5, value: 38, format: (v) => num(v, 1), onInput: paint });
  tool(host, { title: t("İhracatçının üç yolu", "Three ways for an exporter"), sub: t("Üç ay sonra 100 bin dolar gelecek. Forward kuru 42; kullanım fiyatı 42 olan satım opsiyonunun primi dolar başına 1,2 TL.", "100 thousand dollars arrive in three months. The forward rate is 42; a put with strike 42 costs 1.2 TL per dollar."), controls: [rate.el], body: [out] });
  paint();
}

export function futurescurve(host) {
  const out = h("div", { class: "tool-body", "aria-live": "polite" });
  const paint = () => {
    const r = rate.value / 100, u = store.value / 100, y = use.value / 100, f = (m) => carry(80, r, u, y, m / 12), slope = r + u - y, end = f(24);
    show(out, chart({ x: { label: t("vade (ay)", "maturity (months)"), min: 0, max: 24, format: (v) => num(v, 0) }, y: { label: t("vadeli fiyat (USD)", "futures price (USD)"), min: 50, max: 125, format: (v) => num(v, 0) }, series: [{ name: t("vadeli fiyat", "futures price"), color: "var(--s1)", points: sample(f, 0, 24, 48) }], guides: [{ y: 80, label: t("spot 80", "spot 80") }], marks: [{ x: 0, y: 80, color: "var(--accent)" }, { x: 12, y: f(12), color: "var(--s1)", label: num(f(12), 1) }] }), h("p", { class: "say" }, h("b", {}, Math.abs(slope) < 0.002 ? t("Düz eğri. ", "A flat curve. ") : slope > 0 ? "Contango. " : "Backwardation. "), slope > 0.002 ? t(`Uzak vade pahalı: malı taşımanın maliyeti (faiz + depo) elde bulundurmanın yararından büyük. 24 ay sonrası ${num(end, 1)} USD.`, `Later delivery is dearer: the cost of carrying the good (interest + storage) exceeds the benefit of having it. In 24 months ${num(end, 1)} USD.`) : slope < -0.002 ? t(`Yakın vade pahalı: mal şimdi kıt, elinde olan için değerli. 24 ay sonrası ${num(end, 1)} USD.`, `Early delivery is dearer: the good is scarce now and valuable to whoever has it. In 24 months ${num(end, 1)} USD.`) : t("Taşıma maliyeti ile elde bulundurma yararı denk.", "The cost of carrying and the benefit of having balance.")));
  };
  const P = (v) => pct(v / 100), rate = slider({ label: t("Faiz (yıllık)", "Interest (a year)"), min: 0, max: 12, step: 1, value: 5, format: P, onInput: paint }), store = slider({ label: t("Depolama maliyeti", "Storage cost"), min: 0, max: 15, step: 1, value: 4, format: P, onInput: paint }), use = slider({ label: t("Elde bulundurma yararı", "Benefit of having it"), min: 0, max: 30, step: 1, value: 2, format: P, onInput: paint });
  tool(host, { title: t("Vadeli fiyat eğrisi", "The futures curve"), sub: t("Hangi sürgü eğriyi aşağı çevirir? Bir savaş ya da kuraklık hangi sürgüyü oynatır?", "Which slider turns the curve down? Which one does a war or a drought move?"), controls: [rate.el, store.el, use.el], body: [out] });
  paint();
}
