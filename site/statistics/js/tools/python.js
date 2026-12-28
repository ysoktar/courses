// A small pandas session on an invented table: the command, what it prints or draws, and what to look at.
import { h, t, fix, tool, choice, select, show } from "../../../shared/js/ui.js";
import * as F from "../lib/frame.js";
import * as S from "../lib/describe.js";
import { fit } from "../lib/regress.js";
import { highlight } from "../lib/python.js";
import { boxChart, histo, scatter } from "./pictures.js";

const code = (src) => h("pre", { class: "jcode", tabindex: 0 }, h("code", {}, highlight(src).map((l) => h("span", { class: "jl" }, l.length ? l.map(([c, x]) => (c ? h("i", { class: `j-${c}` }, x) : x)) : "\u200b"))));
const boxed = (by, c) => boxChart(F.groups(by, c).map(([name, values]) => ({ name, values, box: S.box(values) })), { x: c });
/** command → { src, out, read }: read is what the output says */
const OPS = {
  head: { src: 'df = pd.read_csv("teslimat.csv")\ndf.head(6)', read: ["Her satır bir teslimat. Önce sütunların ne ölçtüğüne bakın: ikisi nitel (sube, hava), üçü nicel.", "Each row is one delivery. First see what the columns measure: two are categorical (sube = branch, hava = weather), three are numbers (mesafe = distance in km, paket = parcels, sure = time in min)."] },
  info: { src: "df.info()", read: ["60 kayıt, boş hücre yok. object: metin; int64 ve float64: sayı. Sayı beklerken object görürseniz veri kirlidir.", "60 records, no empty cells. object: text; int64 and float64: numbers. If you expected numbers and see object, the data need cleaning."] },
  describe: { src: "df.describe()", read: ["std, n − 1 ile bölen örneklem standart sapmasıdır. 50% medyandır; mean ile karşılaştırınca çarpıklığın ilk izi görülür.", "std is the sample standard deviation, dividing by n − 1. 50% is the median; comparing it with the mean gives a first hint of skew."] },
  value_counts: { src: 'df["sube"].value_counts()', read: ["Nitel sütunun frekans tablosu, büyükten küçüğe.", "The frequency table of a categorical column, largest first."] },
  histplot: { src: 'sns.histplot(data=df, x="sure", bins=8)\nplt.show()', draw: () => histo(S.classes(F.col("sure"), { m: 8 }).rows, { x: "sure" }), read: ["bins sınıf sayısıdır. 5 ve 20 ile de çizdirin: biçim yalnız bir seçimde görünüyorsa ona güvenmeyin.", "bins is the number of classes. Draw it with 5 and 20 as well: a shape that shows for one choice only is not to be trusted."] },
  boxplot: { src: 'sns.boxplot(data=df, x="sure", y="hava")\nplt.show()', draw: () => boxed("hava", "sure"), read: ["Yağmurlu günlerin kutusu sağda: medyan daha yüksek. seaborn'un çeyrekleri aradeğerlemeyle hesaplanır, elle hesaptan az farklı olabilir.", "The box of the rainy days lies further right: a higher median. seaborn interpolates the quartiles, so they can differ a little from those worked out by hand."] },
  groupby: { src: 'df.groupby("hava")["sure"].describe()', read: ["Kutu grafiğinin sayısal hâli: her grubun kendi özeti.", "The box plot in numbers: a summary for each group."] },
  scatter: { src: 'sns.regplot(data=df, x="mesafe", y="sure")\nplt.show()', draw: () => { const x = F.col("mesafe"), y = F.col("sure"), f = fit(x, y); return scatter({ points: x.map((v, i) => [v, y[i]]), curves: [{ f: f.at, color: "var(--s2)" }], x: "mesafe", y: "sure" }); }, read: ["regplot, noktalara en küçük kareler doğrusunu ekler (25. konu).", "regplot adds the least squares line to the points (topic 25)."] },
  corr: { src: 'df[["mesafe", "paket", "sure"]].corr()', read: ["Korelasyon matrisi: köşegen 1, tablo simetrik. En güçlü ilişki mesafe ile süre arasında.", "The correlation matrix: ones on the diagonal, and symmetric. The strongest link is between distance and time."] },
};
/** data-op: the command shown first */
export function pandas(host) {
  const out = h("div", { class: "tool-body" }), paint = () => { const o = OPS[op.value]; show(out, code(o.src), o.draw ? o.draw() : h("pre", { class: "printed", tabindex: 0 }, F.PRINT[op.value]()), h("p", { class: "say" }, t(...o.read))); };
  const op = select({ label: t("Komut", "Command"), options: Object.keys(OPS).map((k) => [k, k]), value: host.dataset.op ?? "head", onChange: paint });
  tool(host, { title: t("60 teslimatlık bir tablo", "A table of 60 deliveries"), sub: t("Uydurma veri. Komutu seçin: kodu, çıktısını ve ne anlattığını görün.", "Invented data. Choose a command: see the code, its output and what it tells you."), controls: [op.el], body: [out] }); paint();
}
/** Two conventions for quartiles side by side. */
export function quartiles(host) {
  const x = S.parseList(host.dataset.data ?? "4 7 8 11 15 18 22 30"), out = h("div", { class: "tool-body" });
  const paint = () => { const hand = how.value === "hand", [a, m, b] = hand ? S.quartiles(x) : [0.25, 0.5, 0.75].map((q) => F.quantile(x, q)); show(out, boxChart([{ name: "", values: x, box: { ...S.box(x), q1: a, q2: m, q3: b } }]), h("p", { class: "say" }, `Q₁ = ${fix(a, 2)}, M = ${fix(m, 2)}, Q₃ = ${fix(b, 2)}. `, hand ? t("Yarıların medyanları.", "The medians of the two halves.") : t("Konum q·(n − 1); iki değer arasında aradeğerleme.", "Position q·(n − 1); interpolation between two values."))); };
  const how = choice({ label: t("Yöntem", "Method"), options: [["hand", t("elle (yarıların medyanı)", "by hand (medians of halves)")], ["pandas", "pandas"]], value: "hand", onChange: paint });
  tool(host, { title: t("Çeyrek için iki gelenek", "Two conventions for quartiles"), sub: `${x.join("; ")}`, controls: [how.el], body: [out] }); paint();
}
