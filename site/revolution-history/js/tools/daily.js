// Living with the old calendar, clock and measures; and the prices of the war years.
import { h, t, tool, select, slider, field, button, show, stats } from "../../../shared/js/ui.js";
import { fmt } from "../../../shared/js/stats/plot.js";
import { allaTurca, clockText, dayToGregorian, dayToHijri, dayToRumi, gregorianToDay, isDate, UNITS } from "../lib/calendars.js";

const G = [t("Ocak", "January"), t("Şubat", "February"), t("Mart", "March"), t("Nisan", "April"), t("Mayıs", "May"), t("Haziran", "June"), t("Temmuz", "July"), t("Ağustos", "August"), t("Eylül", "September"), t("Ekim", "October"), t("Kasım", "November"), t("Aralık", "December")];
const RUMI = ["Kânunusani", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Teşrinievvel", "Teşrinisani", "Kânunuevvel"];
const HIJRI = ["Muharrem", "Safer", "Rebiülevvel", "Rebiülahir", "Cemaziyelevvel", "Cemaziyelahir", "Recep", "Şaban", "Ramazan", "Şevval", "Zilkade", "Zilhicce"];
const DAYS = [t("Pazartesi", "Monday"), t("Salı", "Tuesday"), t("Çarşamba", "Wednesday"), t("Perşembe", "Thursday"), t("Cuma", "Friday"), t("Cumartesi", "Saturday"), t("Pazar", "Sunday")];
const FAMOUS = [["1909-04-13", t("31 Mart Olayı", "the “31 March” incident")], ["1917-03-01", t("Rumi takvimin gün farkı kalktı", "the day gap of the Rumi calendar ended")], ["1922-11-01", t("saltanatın kaldırılması", "the end of the sultanate")], ["1923-10-29", t("Cumhuriyet'in ilanı", "the Republic proclaimed")], ["1925-12-31", t("eski takvimin son günü", "last day of the old calendar")]];

/** One day in three calendars. */
export function calendar(host) {
  const out = h("div", { "aria-live": "polite" }); let day = gregorianToDay(1923, 10, 29);
  const iso = h("input", { type: "date", min: "1876-01-01", max: "1960-12-31", value: "1923-10-29", oninput: () => { const [y, m, d] = iso.value.split("-").map(Number); if (y >= 1840 && y <= 1999 && isDate(y, m, d)) { day = gregorianToDay(y, m, d); paint(); } } });
  const set = (n) => { day = n; const g = dayToGregorian(n); iso.value = `${g.y}-${String(g.m).padStart(2, "0")}-${String(g.d).padStart(2, "0")}`; paint(); };
  const paint = () => {
    const g = dayToGregorian(day), r = dayToRumi(day), i = dayToHijri(day);
    show(out, stats([[t("Miladi", "Gregorian"), `${g.d} ${G[g.m - 1]} ${g.y}`, DAYS[day % 7], true], [t("Rumi (devlet işleri)", "Rumi (state affairs)"), `${r.d} ${RUMI[r.m - 1]} ${r.y}`, r.d === g.d ? t("ay ve gün aynı, yıl 584 geride", "same month and day, the year 584 behind") : t("gün de farklı", "the day differs too")], [t("Hicri (din işleri)", "Hijri (religious affairs)"), `${i.d} ${HIJRI[i.m - 1]} ${i.y}`, t("ay takvimi; bir gün oynayabilir", "lunar; may differ by a day")]]));
  };
  tool(host, { title: t("Üç takvimde bir gün", "One day in three calendars"), sub: t("Bir gün seçin ya da bilinen günlerden birine basın.", "Choose a day or press one of the known days."), controls: [h("label", { class: "ctl" }, h("span", { class: "ctl-label" }, t("Miladi gün", "Gregorian day")), iso), button(t("← bir gün", "← a day"), () => set(day - 1)), button(t("bir gün →", "a day →"), () => set(day + 1))], body: [out, h("div", { class: "acts" }, FAMOUS.map(([d, name]) => button(name, () => set(gregorianToDay(...d.split("-").map(Number))), "small")))], note: t("Hicri tarih otuz yıllık hesap kuralıyla bulunur; o günkü ilan bir gün önce ya da sonra olabilirdi.", "The Hijri date follows the thirty-year rule of calculation; the announcement of the time could be a day earlier or later.") });
  paint();
}

const dial = (min, label, full) => { const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), a = (min / 720) * 2 * Math.PI, b = ((min % 60) / 60) * 2 * Math.PI, hand = (x, l, w) => s("line", { x1: 60, y1: 60, x2: 60 + l * Math.sin(x), y2: 60 - l * Math.cos(x), "stroke-width": w, class: "hand" }); return h("figure", { class: "dial" }, s("svg", { viewBox: "0 0 120 120", role: "img", "aria-label": `${label}: ${full}` }, s("circle", { cx: 60, cy: 60, r: 55, class: "face" }), Array.from({ length: 12 }, (_, i) => s("text", { x: 60 + 44 * Math.sin(((i + 1) * Math.PI) / 6), y: 64 - 44 * Math.cos(((i + 1) * Math.PI) / 6), "text-anchor": "middle" }, i + 1)), hand(a, 26, 4), hand(b, 38, 2.4)), h("figcaption", {}, h("b", {}, full), h("br"), label)); };
/** Alla turca time: twelve o'clock is sunset, so the clock has to be set anew every day. */
export function clock(host) {
  const out = h("div", { class: "dials", "aria-live": "polite" }), hm = (m) => clockText(m).padStart(5, "0");
  const paint = () => { const old = allaTurca(now.value, sun.value), dialText = clockText(old < 60 ? old + 720 : old); show(out, dial(now.value % 720, t("bugünkü saat", "today's clock"), hm(now.value)), dial(old, t("alaturka saat", "alla turca clock"), dialText)); };
  const now = slider({ label: t("Şu an", "Now"), min: 0, max: 1435, step: 5, value: 1080, format: hm, onInput: () => paint() }), sun = slider({ label: t("O gün güneşin batışı", "Sunset that day"), min: 960, max: 1260, step: 5, value: 1050, format: hm, onInput: () => paint() });
  tool(host, { title: t("Alaturka saat", "The alla turca clock"), sub: t("Güneş batınca saat 12'dir. Batış saatini kaydırın: aynı an, başka bir saat olur.", "At sunset it is 12 o'clock. Move the sunset: the same moment gets another hour."), controls: [now.el, sun.el], body: [out] });
  paint();
}

/** Old units and new ones. */
export function units(host) {
  const NAMES = { arsin: t("arşın (çarşı arşını)", "arşın (market)"), okka: "okka", kile: t("kile (İstanbul)", "kile (Istanbul)") }, out = h("p", { class: "big-line", "aria-live": "polite" });
  const paint = () => { const u = UNITS[unit.value], x = n.value; out.textContent = Number.isNaN(x) || x < 0 ? t("Bir sayı yazın.", "Type a number.") : `${fmt(x, 4)} ${unit.value === "arsin" ? "arşın" : unit.value} ≈ ${fmt(x * u.size, 3)} ${u.unit} · ${fmt(x, 4)} ${u.unit} ≈ ${fmt(x / u.size, 3)} ${unit.value === "arsin" ? "arşın" : unit.value}`; };
  const n = field({ label: t("Miktar", "Amount"), value: 3, number: true, width: 6, onInput: () => paint() }), unit = select({ label: t("Eski ölçü", "Old unit"), options: Object.entries(NAMES), value: "arsin", onChange: () => paint() });
  tool(host, { title: t("Arşın, okka, kile", "Arşın, okka, kile"), sub: t("Aynı ad başka şehirde, başka malda farklı büyüklük demekti; burada yaygın değerler var.", "The same name meant another size in another town or for other goods; these are the usual values."), controls: [n.el, unit.el], body: [out] });
  paint();
}

/** What a price rise means for a wage. */
export function prices(host) {
  const GOODS = [[t("Buğday", "Wheat"), 13.5, 100], [t("Zeytinyağı", "Olive oil"), 85, 350]], out = h("div", { "aria-live": "polite" });
  const wage = slider({ label: t("Ücret kaç katına çıktı?", "By what factor did the wage rise?"), min: 1, max: 8, step: 0.1, value: 1.5, format: (v) => `${fmt(v, 2)}×`, onInput: () => paint() });
  const paint = () => show(out, h("div", { class: "pr-list" }, GOODS.map(([n, a, b]) => h("div", {}, h("p", {}, h("b", {}, n), t(`: kilosu ${fmt(a)} kuruştan ${b} kuruşa, ${fmt(b / a, 2)} katı`, `: from ${fmt(a)} to ${b} kuruş a kilo, ${fmt(b / a, 2)} times`)), h("div", { class: "pr-bar" }, h("span", { style: { width: `${Math.min(100, ((wage.value * a) / b) * 100)}%` } })), h("p", { class: "small" }, t(`Savaştan önce 10 kilo alan ücret şimdi ${fmt((10 * wage.value * a) / b, 2)} kilo alıyor.`, `A wage that bought 10 kilos before the war now buys ${fmt((10 * wage.value * a) / b, 2)}.`))))));
  tool(host, { title: t("Fiyat artışı sofrada ne demek?", "What does a price rise mean at the table?"), sub: t("Savaş yıllarının iki fiyatı ve sizin seçtiğiniz ücret artışı.", "Two prices of the war years and a rise in wages of your choice."), controls: [wage.el], body: [out] });
  paint();
}
