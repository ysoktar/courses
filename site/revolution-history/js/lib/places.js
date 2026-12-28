// What the two maps show. at: [east, north] in degrees; side −1: the name stands on the left, down: this many units lower.
const P = (id, tr, at, year, what, en, side = 1, down = 0) => ({ id, tr, at, year, what, en, side, down });
export const FACTORIES = [
  P("alpullu", "Alpullu", [27.14, 41.37], 1926, "Şeker; ülkenin ilk şeker fabrikalarından", "Sugar; one of the country's first sugar mills"),
  P("usak", "Uşak", [29.4, 38.68], 1926, "Şeker; köylü girişimiyle kuruldu", "Sugar; founded on the initiative of local farmers"),
  P("eskisehir", "Eskişehir", [30.52, 39.78], 1933, "Şeker", "Sugar"),
  P("turhal", "Turhal", [36.08, 40.39], 1934, "Şeker", "Sugar"),
  P("pasabahce", "Paşabahçe", [29.1, 41.12], 1935, "Şişe ve cam", "Bottles and glass", 1, -5),
  P("kayseri", "Kayseri", [35.49, 38.73], 1935, "Pamuklu dokuma; Sovyet kredisi ve makineleriyle", "Cotton cloth; with Soviet credit and machines"),
  P("izmit", "İzmit", [29.93, 40.77], 1936, "Kâğıt", "Paper", 1, 3),
  P("eregli", "Ereğli (Konya)", [34.05, 37.51], 1937, "Pamuklu dokuma", "Cotton cloth"),
  P("nazilli", "Nazilli", [28.32, 37.91], 1937, "Basma (desenli pamuklu)", "Printed cotton"),
  P("gemlik", "Gemlik", [29.16, 40.43], 1938, "Suni ipek", "Artificial silk", -1, -4),
  P("bursa", "Bursa", [29.06, 40.19], 1938, "Merinos yünlü dokuması", "Merino wool cloth", -1, 9),
  P("malatya", "Malatya", [38.31, 38.35], 1939, "Pamuklu dokuma", "Cotton cloth"),
  P("karabuk", "Karabük", [32.63, 41.2], 1939, "Demir-çelik; İngiliz kredisiyle, temeli 1937'de atıldı", "Iron and steel; with British credit, begun in 1937"),
];
const YUGO = ["Serbia", "Croatia", "Slovenia", "Bosnia and Herz.", "Montenegro", "Macedonia", "Kosovo"];
const M = (tr, en, at, shapes) => ({ tr, en, at, shapes });
const TR = M("Türkiye", "Turkey", [34.5, 39], ["Turkey"]);
export const PACTS = [
  { id: "balkan", year: 1934, tr: "Balkan Antantı", en: "Balkan Entente", place: ["Atina, 9 Şubat 1934", "Athens, 9 February 1934"], members: [TR, M("Yunanistan", "Greece", [22, 39.6], ["Greece"]), M("Yugoslavya", "Yugoslavia", [18.6, 44.3], YUGO), M("Romanya", "Romania", [25, 45.8], ["Romania"])], out: [M("Bulgaristan", "Bulgaria", [25.2, 42.7], ["Bulgaria"]), M("Arnavutluk", "Albania", [18.6, 41], ["Albania"])], why: ["Balkan sınırlarını birlikte güvenceye almak. Sınırların değişmesini isteyen Bulgaristan ile İtalya'nın etkisindeki Arnavutluk katılmadı.", "To guarantee the Balkan borders together. Bulgaria, which wanted its borders changed, and Albania, under Italian influence, stayed out."] },
  { id: "sadabad", year: 1937, tr: "Sadabad Paktı", en: "Saadabad Pact", place: ["Tahran, 8 Temmuz 1937", "Tehran, 8 July 1937"], members: [TR, M("Irak", "Iraq", [43.5, 33], ["Iraq"]), M("İran", "Iran", [54.5, 32.6], ["Iran"]), M("Afganistan", "Afghanistan", [66, 33.8], ["Afghanistan"])], out: [M("Suriye (Fransız mandası)", "Syria (French mandate)", [38.5, 35], ["Syria"])], why: ["Sınırlara saygı, saldırmazlık ve içişlerine karışmama. İtalya'nın Habeşistan'a saldırısı ve doğuya ilgisi bu yakınlaşmayı hızlandırdı.", "Respect for borders, no aggression, no interference. Italy's attack on Ethiopia and its interest in the east speeded it up."] },
  { id: "bagdat", year: 1955, tr: "Bağdat Paktı", en: "Baghdad Pact", place: ["Bağdat, 24 Şubat 1955", "Baghdad, 24 February 1955"], members: [TR, M("Irak", "Iraq", [43.5, 33], ["Iraq"]), M("İran", "Iran", [54.5, 32.6], ["Iran"]), M("Pakistan", "Pakistan", [67.5, 28.8], ["Pakistan"])], out: [M("Mısır", "Egypt", [29.5, 28.6], ["Egypt"]), M("Suriye", "Syria", [38.5, 35], ["Syria"])], why: ["Soğuk Savaş'ta Sovyetler'e karşı bir kuşak. İngiltere de üyeydi (haritanın dışında). Mısır karşı çıktı; Irak 1959'da ayrılınca adı CENTO oldu.", "A belt against the Soviets in the Cold War. Britain was a member too (off the map). Egypt opposed it; when Iraq left in 1959 it became CENTO."] },
];
export const HATAY = [36.2, 36.4];
export const project = ({ box: [w, s, e, n], W }, [x, y]) => { const m = (d) => (Math.log(Math.tan(Math.PI / 4 + (d * Math.PI) / 360)) * 180) / Math.PI, k = W / (e - w); return [(x - w) * k, (m(n) - m(y)) * k]; };
