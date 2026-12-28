// Topics 6–13: sequences, and which series converge
import { C, F, G, M, choose, fr, gcd, t, val } from "../../../shared/js/calc/ask.js";

const lim = (s) => `\\lim_{n\\to\\infty} ${s}`, sum = (s, from = 1) => `\\sum_{n=${from}}^{\\infty} ${s}`, k1 = (a) => (a === 1 ? "" : a);
const yes = () => t("yakınsar", "converges"), no = () => t("ıraksar", "diverges"), ask = () => t("Yakınsar mı, neden?", "Does it converge, and why?");
/** a verdict with its reason: “converges: ratio → 1/3” */
const verdict = (ok, why) => `${ok ? yes() : no()}: ${why}`;
const pow = (b, e) => (e === 1 ? b : e === 0 ? "1" : `${b}^{${e}}`), root = (p, q) => (q === 1 ? pow("n", p) : `n^{${p}/${q}}`);

export const SERIES = [
  G("sequences", "Limit", "Limits", (r) => {
    const a = r.num(2, 9, 1), c = r.num(2, 7, 1), d = r.num(1, 9, 1);
    const [s, y, how] = r.pick([
      [`\\frac{${a}n^2-${d}n}{${c}n^2+${d + 1}}`, fr(a, c), t("Pay ile paydayı n² ile bölün.", "Divide top and bottom by n².")],
      [`\\left(1+\\frac{${a}}{n}\\right)^{${c}n}`, `e^${a * c}`, M(`\\left[\\left(1+\\tfrac{${a}}{n}\\right)^n\\right]^{${c}} \\to \\left(e^{${a}}\\right)^{${c}}`)],
      [`\\left(\\sqrt{n^2+${2 * a}n}-n\\right)`, a, t(`Eşlenikle çarpın: ${M(`\\frac{${2 * a}n}{\\sqrt{n^2+${2 * a}n}+n}`)}.`, `Multiply by the conjugate: ${M(`\\frac{${2 * a}n}{\\sqrt{n^2+${2 * a}n}+n}`)}.`)],
      [`\\,n\\sin\\left(\\frac{${a}}{${c}n}\\right)`, fr(a, c), t("u = küçük açı: sin u / u → 1.", "u is a small angle: sin u / u → 1.")],
      [`\\left(\\frac{n+${a + d}}{n+${d}}\\right)^n`, `e^${a}`, M(`\\left(1+\\frac{${a}}{n+${d}}\\right)^n`)],
      [`\\left[\\ln(${a * c}n+${d})-\\ln(${c}n+1)\\right]`, `ln(${a})`, M(`\\ln\\frac{${a * c}n+${d}}{${c}n+1}`)],
      [`\\frac{${a}\\arctan(n^2)}{${c}}`, `${a}pi/${2 * c}`, M("\\arctan(n^2) \\to \\frac{\\pi}{2}")],
      [`\\sqrt[n]{${a}n}`, 1, M(`\\sqrt[n]{${a}} \\to 1, \\quad \\sqrt[n]{n} \\to 1`)],
      [`\\sqrt[n]{${c}^n+${a + 7}^n}`, a + 7, t(`${a + 7} parantezine alın: ${M(`${a + 7}\\sqrt[n]{1+(${c}/${a + 7})^n}`)}.`, `Take out ${a + 7}: ${M(`${a + 7}\\sqrt[n]{1+(${c}/${a + 7})^n}`)}.`)],
      [`\\frac{${a * 10}^n}{n!}`, 0, t("Faktöriyel her üstelden hızlı büyür.", "A factorial outgrows every exponential.")],
      [`\\frac{\\cos(${a}n)}{\\sqrt{n+${d}}}`, 0, t("Sıkıştırma: pay −1 ile 1 arasında.", "Squeeze: the top stays between −1 and 1.")],
    ]);
    return val(`${t("Limiti bulun:", "Find the limit:")} ${M(lim(s))}`, y, [how], lim(s));
  }),
  G("sequences", "Limiti var mı?", "Is there a limit?", (r) => {
    const a = r.num(2, 9, 1), c = r.num(2, 9, 1), osc = t("yakınsamaz: iki değer arasında salınır", "it does not converge: it swings between values"), inf = t("yakınsamaz: ∞'a gider", "it does not converge: it goes to ∞"), L = (x) => t(`yakınsar, limiti ${x}`, `it converges to ${x}`);
    const [s, right, wrong, why] = r.pick([
      [`(-1)^n\\frac{${a}n}{n+${c}}`, osc, [L(a), L(0), inf], t(`Çift n için limit ${a}, tek n için −${a}.`, `Even n go to ${a}, odd n to −${a}.`)],
      [`\\frac{(-1)^n ${a}}{n+${c}}`, L(0), [osc, L(a), inf], t("Büyüklüğü sıfıra gider; işaret artık önemsiz.", "Its size goes to zero, so the sign no longer matters.")],
      [`\\frac{n^3}{${a}n^2+${c}}`, inf, [L(fr(1, a)), L(0), osc], t("Payın derecesi daha büyük.", "The top has the higher degree.")],
      [`${a}+\\frac{\\sin n}{n^${c}}`, L(a), [osc, L(0), inf], t("Kesir sıkışarak 0'a gider.", "The fraction is squeezed to 0.")],
      [`\\frac{n!}{${a}^n}`, inf, [L(0), osc, L(fr(1, a))], t("Faktöriyel üstelden hızlı büyür.", "A factorial outgrows an exponential.")],
      [`\\cos(\\pi n)+${a}`, osc, [L(a), L(a + 1), inf], "cos(πn) = (−1)ⁿ."],
    ]);
    return choose(r, `${M(`a_n = ${s}`)}`, undefined, right, wrong, [why]);
  }),
  F("sequences", [
    ["Bir dizinin yakınsadığını söylemek için hangisi gerekir?", "What does it take for a sequence to converge?", ["her ε bandının dışında sonlu sayıda terim kalması", "only finitely many terms outside every ε band"], [["bandın içinde sonsuz terim olması", "infinitely many terms inside the band"], ["terimlerin hep artması", "terms that always increase"], ["terimlerin limite eşit olması", "terms that equal the limit"]], "(−1)ⁿ'in de 1 çevresinde sonsuz terimi vardır ama yakınsamaz.", "(−1)ⁿ has infinitely many terms near 1 too, yet it does not converge."],
    ["En hızlı büyüyen hangisi?", "Which grows fastest?", "\\(n!\\)", ["\\(n^{100}\\)", "\\(100^n\\)", "\\(e^{2n}\\)"], "ln n ≪ nᵖ ≪ aⁿ ≪ n! ≪ nⁿ.", "ln n ≪ nᵖ ≪ aⁿ ≪ n! ≪ nⁿ."],
    ["\\(r^n\\) hangi r değerlerinde yakınsar?", "For which r does \\(r^n\\) converge?", "\\(-1<r\\le1\\)", ["\\(-1<r<1\\)", "\\(-1\\le r\\le1\\)", "\\(r\\le1\\)"], "r = 1'de sabit 1; r = −1'de salınır.", "At r = 1 it is constantly 1; at r = −1 it swings."],
    ["Dizide L'Hôpital kullanmadan önce ne yapılır?", "What comes before L'Hôpital with a sequence?", ["n yerine sürekli x'e geçilir", "n is replaced by a continuous x"], [["n'ye göre türev alınır", "one differentiates in n"], ["dizi iki alt diziye ayrılır", "the sequence is split into two"], ["terimler toplanır", "the terms are added"]], "Dizinin türevi yoktur; f(x)'in vardır.", "A sequence has no derivative; f(x) has one."],
    ["\\(\\frac{(\\ln n)^5}{n}\\) limiti?", "The limit of \\(\\frac{(\\ln n)^5}{n}\\)?", "0", ["∞", "1", "5"], "ln'in her kuvveti n'den yavaştır.", "Every power of ln is slower than n."],
    ["Çift terimleri 2'ye, tek terimleri 2'ye giden dizi", "A sequence whose even terms and whose odd terms both go to 2", ["2'ye yakınsar", "converges to 2"], [["ıraksar", "diverges"], ["4'e yakınsar", "converges to 4"], ["hakkında bir şey söylenemez", "allows no conclusion"]], "Bütün terimler ya çift ya tek sıralıdır.", "Every term is in one group or the other."],
  ]),

  G("monotone", "Yinelemeli dizinin limiti", "Limit of a recursion", (r) => {
    const k = r.num(2, 9, 1), q = r.num(2, 5, 1), c = r.num(1, 9, 1), m = r.pick([0, 1, 2]);
    if (m === 0) return val(t(`${M(`a_1=1,\\; a_{n+1}=\\sqrt{${k * (k - 1)}+a_n}`)} dizisi yakınsıyor. Limiti?`, `${M(`a_1=1,\\; a_{n+1}=\\sqrt{${k * (k - 1)}+a_n}`)} converges. Its limit?`), k, [M(`L^2 = ${k * (k - 1)} + L \\;\\Rightarrow\\; (L-${k})(L+${k - 1}) = 0`), t("Terimler pozitif.", "The terms are positive.")], "L");
    if (m === 1) return val(t(`${M(`a_1=0,\\; a_{n+1}=\\frac{a_n}{${q}}+${c}`)} dizisi yakınsıyor. Limiti?`, `${M(`a_1=0,\\; a_{n+1}=\\frac{a_n}{${q}}+${c}`)} converges. Its limit?`), fr(c * q, q - 1), [M(`L = \\frac{L}{${q}}+${c} \\;\\Rightarrow\\; \\frac{${k1(q - 1)}L}{${q}} = ${c}`)], "L");
    return val(t(`${M(`a_1=1,\\; a_{n+1}=\\frac12\\left(a_n+\\frac{${k}}{a_n}\\right)`)} dizisi yakınsıyor. Limiti?`, `${M(`a_1=1,\\; a_{n+1}=\\frac12\\left(a_n+\\frac{${k}}{a_n}\\right)`)} converges. Its limit?`), `sqrt(${k})`, [M(`2L = L+\\frac{${k}}{L} \\;\\Rightarrow\\; L^2 = ${k}`)], "L");
  }),
  G("monotone", "Artan mı, azalan mı?", "Rising or falling?", (r) => {
    const a = r.num(3, 9, 1), c = r.num(1, 6, 1), up = t("baştan beri artan", "increasing from the start"), down = t("baştan beri azalan", "decreasing from the start"), hill = t("önce artar, sonra azalır", "it rises first, then falls"), none = t("hiçbir yerden sonra monoton değil", "not monotone from any place on");
    const [s, right, why] = r.pick([[`\\frac{${a}n}{n+${c}}`, up, M(`f'(x) = \\frac{${a * c}}{(x+${c})^2} \\gt 0`)], [`${a}-\\frac{${c}}{n}`, up, t("Çıkarılan sayı küçülüyor.", "What is taken away gets smaller.")], [`\\frac{${a}}{n^2+${c}}`, down, t("Payda büyüyor.", "The denominator grows.")], [`\\frac{${a}^n}{n!}`, hill, t(`Oran ${M(`\\frac{${a}}{n+1}`)}: n > ${a - 1} için 1'in altında.`, `The ratio is ${M(`\\frac{${a}}{n+1}`)}: below 1 after n = ${a - 1}.`)], [`\\frac{(-1)^n}{n+${c}}`, none, t("Her adımda işaret değişir.", "The sign changes at every step.")], [`n^{${a}}e^{-n}`, hill, M(`f'(x) = x^{${a - 1}}(${a}-x)e^{-x}`)], [`\\left(\\frac{${c}}{${c + 2}}\\right)^n`, down, t("Her terim, öncekinin 1'den küçük bir katı.", "Each term is the one before times a number below 1.")]]);
    return choose(r, M(`a_n = ${s}, \\quad n \\ge 1`), undefined, right, [up, down, hill, none].filter((x) => x !== right), [why]);
  }),
  C("monotone", [
    ["Artan ve üstten sınırlı her dizi yakınsar.", "Every increasing sequence that is bounded above converges.", true, "Monoton yakınsaklık teoremi.", "The monotone convergence theorem."],
    ["Azalan ve üstten sınırlı her dizi yakınsar.", "Every decreasing sequence that is bounded above converges.", false, "−n azalır ve üstten sınırlıdır, ama −∞'a gider.", "−n decreases and is bounded above, yet it goes to −∞."],
    ["Yakınsayan her dizi sınırlıdır.", "Every convergent sequence is bounded.", true, "Bandın dışında sonlu sayıda terim kalır.", "Only finitely many terms are outside the band."],
    ["Yakınsayan her dizi monotondur.", "Every convergent sequence is monotone.", false, "(−1)ⁿ/n yakınsar ama salınır.", "(−1)ⁿ/n converges but swings."],
    ["\\(L=2L-3\\) denklemi \\(L=3\\) verdiği için \\(a_{n+1}=2a_n-3\\) her başlangıçta 3'e gider.", "Since \\(L=2L-3\\) gives \\(L=3\\), \\(a_{n+1}=2a_n-3\\) goes to 3 from every start.", false, "a₁ = 4: 4, 5, 7, 11, … Denklem yalnız limit varsa geçerli.", "a₁ = 4: 4, 5, 7, 11, … The equation holds only if there is a limit."],
    ["Pozitif terimli, oranı hep 0.9'dan küçük olan dizi 0'a gider.", "A sequence of positive terms with ratio always below 0.9 goes to 0.", true, "aₙ ≤ a₁·0.9ⁿ⁻¹.", "aₙ ≤ a₁·0.9ⁿ⁻¹."],
    ["100'üncü terimden sonra artan ve sınırlı olmak yakınsaklık için yeter.", "Being increasing and bounded after the 100th term is enough to converge.", true, "İlk terimler limiti etkilemez.", "The first terms do not affect the limit."],
  ]),

  G("series", "Geometrik seri", "Geometric series", (r) => {
    const q = r.num(3, 9, 1), p = r.num(1, q - 1, 1), a = r.num(1, 9, 1), from = r.pick([0, 1, 2]), g = gcd(p, q), P = p / g, Q = q / g, first = fr(a * P ** from, Q ** from);
    if (r.pick([true, true, false])) return val(`${t("Toplam:", "The sum:")} ${M(sum(`${k1(a)}\\left(\\frac{${P}}{${Q}}\\right)^n`, from))}`, `(${first})/(1-${P}/${Q})`, [t(`İlk terim ${first}, oran ${P}/${Q}.`, `First term ${first}, ratio ${P}/${Q}.`)], `\\frac{${first.replace(/(\d+)\/(\d+)/, "$1/$2")}}{1-${P}/${Q}}`);
    const N = r.num(1, 98, 1), s = String(N).padStart(2, "0");
    return val(t(`${M(`0{,}${s}${s}${s}\\ldots`)} devirli ondalığını kesir olarak yazın.`, `Write the repeating decimal ${M(`0.${s}${s}${s}\\ldots`)} as a fraction.`), fr(N, 99), [t("İlk terim iki basamak, oran 1/100.", "The first term is two digits, the ratio 1/100.")], `\\frac{${N}/100}{1-1/100}`);
  }),
  G("series", "Teleskop", "Telescoping", (r) => {
    const k = r.pick([1, 2, 3]), a = r.num(1, 9, 1), m = r.num(0, 3, 1), H = Array.from({ length: k }, (_, i) => (m + i ? `1/${m + 1 + i}` : "1")), fac = m === 0 ? `n(n+${k})` : `(n+${m})(n+${m + k})`;
    return val(`${t("Toplam:", "The sum:")} ${M(sum(`\\frac{${a}}{${fac}}`))}`, `${a}/${k}*(${H.join("+")})`, [M(`\\frac{${a}}{${fac}} = ${a === k ? "" : k === 1 ? a : `\\frac{${a}}{${k}}`}\\left(\\frac{1}{${m ? `n+${m}` : "n"}}-\\frac{1}{n+${m + k}}\\right)`), t(`Baştan ${k} terim kalır.`, `${k} term${k > 1 ? "s are" : " is"} left at the start.`)], `${a === k ? "" : k === 1 ? a : `\\frac{${a}}{${k}}`}\\left(${H.join("+")}\\right)`);
  }),
  G("series", "Yakınsar mı?", "Does it converge?", (r) => {
    const a = r.num(2, 7, 1), c = a + r.num(1, 4, 1), W = { term: t("terimler 0'a gitmiyor", "the terms do not go to 0"), small: t("terimler 0'a gidiyor", "the terms go to 0"), geoY: t("geometrik, |r| < 1", "geometric, |r| < 1"), geoN: t("geometrik, |r| ≥ 1", "geometric, |r| ≥ 1") };
    const [s, right, wrong] = r.pick([[`\\frac{${a}n+1}{${c}n+3}`, [false, W.term], [[true, W.small], [true, W.geoY], [false, W.geoN]]], [`\\frac{${a}^n}{${c}^n}`, [true, W.geoY], [[false, W.geoN], [false, W.term], [true, W.small]]], [`\\frac{${c}^n}{${a}^{n+1}}`, [false, W.geoN], [[true, W.geoY], [true, W.small], [false, W.small]]], [`\\cos\\frac{${a}}{n}`, [false, W.term], [[true, W.small], [true, W.geoY], [false, W.geoN]]], [`(-1)^n\\frac{${a}^{n}}{${c}^{n-1}}`, [true, W.geoY], [[false, W.term], [false, W.geoN], [true, W.small]]], [`\\left(1+\\frac{${a}}{n}\\right)^n`, [false, W.term], [[true, W.small], [false, W.geoN], [true, W.geoY]]]]);
    return choose(r, `${M(sum(s))} ${ask()}`, undefined, verdict(...right), wrong.map((x) => verdict(...x)), [t("Önce terimin limitine, sonra biçimine bakın.", "First the limit of the term, then its form.")]);
  }),
  F("series", [
    ["\\(a_n\\to0\\) ise \\(\\sum a_n\\)", "If \\(a_n\\to0\\), then \\(\\sum a_n\\)", ["yakınsayabilir de ıraksayabilir de", "may converge or diverge"], [["yakınsar", "converges"], ["ıraksar", "diverges"], ["toplamı 0'dır", "has sum 0"]], "1/n² ve 1/n.", "1/n² and 1/n."],
    ["\\(S_n=2-\\frac5n\\) ise \\(\\sum a_n\\)", "If \\(S_n=2-\\frac5n\\), then \\(\\sum a_n\\)", ["2'ye yakınsar", "converges to 2"], [["ıraksar, çünkü 2 ≠ 0", "diverges, because 2 ≠ 0"], ["−3'e yakınsar", "converges to −3"], ["0'a yakınsar", "converges to 0"]], "Toplam, kısmi toplamların limiti.", "The sum is the limit of the partial sums."],
    ["\\(\\sum a_n=5\\) ve \\(\\sum b_n=2\\) ise \\(\\sum(3a_n-b_n)\\)?", "If \\(\\sum a_n=5\\) and \\(\\sum b_n=2\\), then \\(\\sum(3a_n-b_n)\\) is", "13", ["9", "17", "30"], "3·5 − 2.", "3·5 − 2."],
    ["Yakınsak bir serinin ilk 50 terimi silinirse", "If the first 50 terms of a convergent series are deleted, it", ["yine yakınsar, toplamı değişebilir", "still converges, perhaps to another sum"], [["ıraksayabilir", "may diverge"], ["toplamı aynı kalır", "keeps its sum"], ["toplamı 0 olur", "gets the sum 0"]], "Sonlu sayıda terim yakınsaklığı değiştirmez.", "Finitely many terms never change convergence."],
    ["\\(\\sum_{n=0}^{\\infty}x^{2n}\\), \\(|x|<1\\)", "\\(\\sum_{n=0}^{\\infty}x^{2n}\\) for \\(|x|<1\\)", "\\(\\frac{1}{1-x^2}\\)", ["\\(\\frac{1}{1-x}\\)", "\\(\\frac{1}{1+x^2}\\)", "\\(\\frac{x^2}{1-x^2}\\)"], "İlk terim 1, oran x².", "First term 1, ratio x²."],
    ["Harmonik seri \\(\\sum\\frac1n\\)", "The harmonic series \\(\\sum\\frac1n\\)", ["ıraksar, terimleri 0'a gittiği halde", "diverges although its terms go to 0"], [["yakınsar, çünkü terimleri 0'a gider", "converges because its terms go to 0"], ["yakınsar, toplamı 10'dan küçük", "converges to less than 10"], ["geometriktir", "is geometric"]], "Gruplar hep en az ½ ekler.", "The groups keep adding at least ½."],
  ]),

  G("integral-test", "Hangi p-serisi?", "Which p-series?", (r) => {
    const a = r.num(1, 5, 1), q = r.pick([2, 3, 4]), k = r.pick([1, 2, 3]), p = Math.min(r.num(1, 3 * q, 1), (k + 1) * q - 1);
    const top = p % q ? p : p - 1, P = (x, y) => { const g = gcd(x, y) || 1; return y / g === 1 ? `${x / g}` : `${x / g}/${y / g}`; };
    const s = `\\frac{${a}\\,\\sqrt[${q}]{${pow("n", top)}}}{${pow("n", k + 1)}}`.replace("\\sqrt[2]", "\\sqrt").replace(/\\frac\{1\\,/, "\\frac{"), num = (k + 1) * q - top, ok = num > q, w = (yn, x) => verdict(yn, `p = ${x}`);
    return choose(r, `${M(sum(s))} ${ask()}`, undefined, w(ok, P(num, q)), [w(!ok, P(num, q)), w(true, P((k + 1) * q + top, q)), w(P(top, q) !== P(num, q) ? top > q : !ok, P(top, q) !== P(num, q) ? P(top, q) : P(top + 1, q))], [M(`p = ${k + 1} - \\frac{${top}}{${q}}`)]);
  }),
  G("integral-test", "Kaç terim yeter?", "How many terms?", (r) => {
    const p = r.pick([2, 3, 4]), T = r.pick([100, 200, 500, 1000, 5000]); let N = 1; while ((p - 1) * N ** (p - 1) <= T) N++;
    return val(t(`${M(sum(`\\frac{1}{n^${p}}`))} toplamında kalanı integralle sınırlayın: ${M(`R_N \\lt \\frac{1}{${T}}`)} olmasını garanti eden en küçük N?`, `Bound the remainder of ${M(sum(`\\frac{1}{n^${p}}`))} with the integral: the smallest N that guarantees an error below ${M(`\\frac{1}{${T}}`)}?`), N, [M(`R_N \\le \\int_N^\\infty \\frac{dx}{x^${p}} = \\frac{1}{${k1(p - 1)}${pow("N", p - 1)}}`), M(`${k1(p - 1)}${pow("N", p - 1)} \\gt ${T}`)], "N");
  }),
  G("integral-test", "Genelleştirilmiş integral", "The improper integral", (r) => { const a = r.num(2, 9, 1), c = r.num(1, 5, 1), [s, y, how] = r.pick([[`\\int_${a}^\\infty \\frac{dx}{x(\\ln x)^2}`, `1/ln(${a})`, M("u = \\ln x")], [`\\int_0^\\infty \\frac{${a}\\,dx}{1+x^2}`, `${a}pi/2`, M("\\arctan x")], [`\\int_1^\\infty \\frac{${c}\\,dx}{x^${a}}`, fr(c, a - 1), M(`\\frac{x^{-${a - 1}}}{-${a - 1}}`)], [`\\int_0^\\infty x e^{-${a}x^2}\\,dx`, `1/${2 * a}`, M(`u = ${a}x^2`)], [`\\int_0^\\infty e^{-x/${a}}\\,dx`, a, M(`-${a}e^{-x/${a}}`)]]); return val(t(`İntegral testi için hesaplayın: ${M(s)}`, `Compute it for the integral test: ${M(s)}`), y, [how], s); }),
  F("integral-test", [
    ["İntegral testinde f için gereken", "In the integral test f must be", ["sürekli, pozitif, azalan", "continuous, positive, decreasing"], [["sürekli, pozitif, artan", "continuous, positive, increasing"], ["yalnız pozitif", "just positive"], ["türevi pozitif", "a function with a positive derivative"]], "Dikdörtgenler ancak o zaman eğrinin hep bir yanında kalır.", "Only then do the rectangles stay on one side of the curve."],
    ["\\(\\int_1^\\infty f\\,dx=4\\) ise \\(\\sum_{n=1}^{\\infty} f(n)\\)", "If \\(\\int_1^\\infty f\\,dx=4\\), then \\(\\sum_{n=1}^{\\infty} f(n)\\)", ["yakınsar, toplamı 4'ten büyüktür", "converges to more than 4"], [["toplamı 4'tür", "has the sum 4"], ["ıraksar", "diverges"], ["yakınsar, toplamı 4'ten küçüktür", "converges to less than 4"]], "Üstten dikdörtgenler integralden büyük; toplam ≤ f(1) + 4.", "The upper rectangles exceed the integral; the sum is ≤ f(1) + 4."],
    ["\\(\\sum\\frac{1}{n(\\ln n)^p}\\) hangi p'de yakınsar?", "For which p does \\(\\sum\\frac{1}{n(\\ln n)^p}\\) converge?", "\\(p>1\\)", ["\\(p\\ge1\\)", "\\(p>0\\)", ["hiçbirinde", "for none"]], "u = ln x ile ∫ du/uᵖ.", "With u = ln x it is ∫ du/uᵖ."],
    ["\\(\\sum\\frac{1}{n^p}\\) hangi p'de ıraksar?", "For which p does \\(\\sum\\frac{1}{n^p}\\) diverge?", "\\(p\\le1\\)", ["\\(p<1\\)", "\\(p\\le0\\)", "\\(p\\le2\\)"], "p = 1 harmonik seridir ve ıraksar.", "p = 1 is the harmonic series, which diverges."],
    ["\\(\\sum\\frac{n}{n^2+1}\\) için integral testi", "The integral test for \\(\\sum\\frac{n}{n^2+1}\\) gives", ["½ ln(x²+1) → ∞: ıraksar", "½ ln(x²+1) → ∞: divergence"], [["arctan x → π/2: yakınsar", "arctan x → π/2: convergence"], ["−1/x → 0: yakınsar", "−1/x → 0: convergence"], ["uygulanamaz", "nothing: it cannot be used"]], "u = x² + 1.", "u = x² + 1."],
    ["\\(R_{10}\\) neyi gösterir?", "What does \\(R_{10}\\) stand for?", ["ilk 10 terimden sonra kalan toplamı", "the sum of what is left after 10 terms"], [["10'uncu terimi", "the 10th term"], ["ilk 10 terimin toplamını", "the sum of the first 10 terms"], ["10'uncu testi", "the 10th test"]], "S = S₁₀ + R₁₀.", "S = S₁₀ + R₁₀."],
  ]),

  G("comparison", "Neye benziyor?", "What does it look like?", (r) => {
    const a = r.num(2, 9, 1), c = r.num(1, 9, 1), d = r.num(1, 9, 1), [p, q, half] = r.pick([[1, 2, 0], [1, 3, 0], [2, 3, 0], [0, 2, 0], [2, 4, 0], [1, 4, 1], [1, 3, 1], [2, 6, 1], [0, 3, 1], [2, 7, 1]]);
    const top = p === 0 ? String(a) : `${a}${pow("n", p)}+${c}`, bot = half ? `\\sqrt{${pow("n", q)}+${d}n+1}` : `${pow("n", q)}+${d}${p === 0 ? "n" : ""}`, num = half ? q - 2 * p : q - p, den = half ? 2 : 1, g = gcd(num, den), P = num / g, Q = den / g, ok = P > Q, B = (x, y) => M(`b_n = \\frac{1}{${root(x, y)}}`), V = (yn, x, y) => `${yn ? yes() : no()}, ${B(x, y)}`;
    return choose(r, `${M(sum(`\\frac{${top}}{${bot}}`))} ${ask()}`, undefined, V(ok, P, Q), [V(!ok, P, Q), V(true, P + Q, Q), ...(Q === 1 ? [V(false, 1, 2)] : [V(true, P + 2 * Q, Q)])], [t("Üstte ve altta en büyük terimi bırakın; oranın limiti sıfırdan farklı, sonlu.", "Keep the largest term on top and below; the ratio has a finite limit other than zero.")]);
  }),
  G("comparison", "Limitin değeri c", "The limit c", (r) => { const a = r.num(1, 9, 1), c = r.num(1, 7, 1), d = r.num(1, 9, 1); const [s, b, y] = r.pick([[`\\frac{${k1(a)}n+${d}}{${k1(c)}n^3+1}`, "\\frac{1}{n^2}", fr(a, c)], [`\\sin\\frac{${a}}{${k1(c)}n}`, "\\frac1n", fr(a, c)], [`\\frac{${a === 1 ? "" : `${a}\\cdot`}2^n+n}{${c === 1 ? "" : `${c}\\cdot`}3^n-1}`, "\\left(\\frac23\\right)^n", fr(a, c)], [`\\frac{${a}}{\\sqrt{${k1(c * c)}n^2+${d}}}`, "\\frac1n", fr(a, c)], [`\\ln\\left(1+\\frac{${a}}{n^2}\\right)`, "\\frac{1}{n^2}", a], [`1-\\cos\\frac{${a}}{n}`, "\\frac{1}{n^2}", fr(a * a, 2)]]); return val(t(`Limit karşılaştırma: ${M(`a_n = ${s}, \\; b_n = ${b}`)} için ${M("c = \\lim \\frac{a_n}{b_n}")}?`, `Limit comparison: ${M("c = \\lim \\frac{a_n}{b_n}")} for ${M(`a_n = ${s}, \\; b_n = ${b}`)}?`), y, [t("n büyükken aₙ yerine yaklaşığını yazın.", "For large n write what aₙ is close to.")], "c"); }),
  C("comparison", [
    ["\\(0\\le a_n\\le\\frac1n\\) ise \\(\\sum a_n\\) ıraksar.", "If \\(0\\le a_n\\le\\frac1n\\), then \\(\\sum a_n\\) diverges.", false, "aₙ = 1/n² de bu koşulu sağlar.", "aₙ = 1/n² satisfies this too."],
    ["\\(a_n\\ge\\frac{1}{\\sqrt n}\\) ise \\(\\sum a_n\\) ıraksar.", "If \\(a_n\\ge\\frac{1}{\\sqrt n}\\), then \\(\\sum a_n\\) diverges.", true, "Iraksak bir seriden büyük.", "It is larger than a divergent series."],
    ["\\(\\lim\\frac{a_n}{b_n}=5\\) ve \\(\\sum b_n=2\\) ise \\(\\sum a_n=10\\).", "If \\(\\lim\\frac{a_n}{b_n}=5\\) and \\(\\sum b_n=2\\), then \\(\\sum a_n=10\\).", false, "Yalnız yakınsadığı bilinir, toplamı değil.", "All we know is that it converges, not its sum."],
    ["\\(\\lim\\frac{a_n}{b_n}=0\\) ve \\(\\sum b_n\\) yakınsaksa \\(\\sum a_n\\) yakınsar (pozitif terimler).", "If \\(\\lim\\frac{a_n}{b_n}=0\\) and \\(\\sum b_n\\) converges, so does \\(\\sum a_n\\) (positive terms).", true, "Bir yerden sonra aₙ < bₙ.", "From some place on aₙ < bₙ."],
    ["\\(\\sum\\frac{\\sin^2 n}{n^2}\\) yakınsar.", "\\(\\sum\\frac{\\sin^2 n}{n^2}\\) converges.", true, "≤ 1/n².", "≤ 1/n²."],
    ["\\(\\frac1{n^2-3}\\gt\\frac1{n^2}\\) olduğundan \\(\\sum\\frac{1}{n^2-3}\\) ıraksar.", "Since \\(\\frac1{n^2-3}\\gt\\frac1{n^2}\\), \\(\\sum\\frac{1}{n^2-3}\\) diverges.", false, "Eşitsizlik bir şey söylemez; limit karşılaştırmayla c = 1: yakınsar.", "The inequality says nothing; limit comparison gives c = 1: it converges."],
    ["\\(\\sum\\frac{\\ln n}{n^2}\\) yakınsar.", "\\(\\sum\\frac{\\ln n}{n^2}\\) converges.", true, "ln n < √n olduğundan terim < 1/n^(3/2).", "Since ln n < √n the term is below 1/n^(3/2)."],
  ]),

  G("ratio-root", "ρ = ?", "ρ = ?", (r) => {
    const a = r.num(2, 9, 1), c = r.num(2, 9, 1), k = r.num(1, 5, 1);
    const [s, y, how] = r.pick([
      [`\\frac{${a}^n}{n!}`, 0, M(`\\frac{${a}}{n+1}`)], [`\\frac{${pow("n", k)}}{${a}^n}`, fr(1, a), M(`\\left(\\frac{n+1}{n}\\right)^{${k}}\\cdot\\frac{1}{${a}}`)],
      [`\\frac{(n!)^2\\,${a}^n}{(2n)!}`, fr(a, 4), M(`\\frac{${a}(n+1)^2}{(2n+2)(2n+1)}`)], [`\\frac{n!}{(${a}n)^n}`, `1/(${a}e)`, M(`\\frac{1}{${a}}\\left(\\frac{n}{n+1}\\right)^n`)],
      [`\\left(\\frac{${a}n+${k}}{${c}n+1}\\right)^n`, fr(a, c), t("n'inci kök üssü siler.", "The n-th root removes the exponent.")], [`\\left(1-\\frac{${a}}{n}\\right)^{n^2}`, `e^(-${a})`, M(`\\left(1-\\frac{${a}}{n}\\right)^n`)],
      [`\\frac{(3n)!}{${a}^n(n!)^3}`, fr(27, a), M(`\\frac{(3n+3)(3n+2)(3n+1)}{${a}(n+1)^3}`)], [`\\frac{${a}^{n+1}}{${c}^{2n}}`, fr(a, c * c), M(`\\frac{${a}}{${c * c}}`)],
    ]);
    return val(t(`${M(`\\sum ${s}`)} için oran ya da kök testindeki ρ sınırı?`, `The limit ρ of the ratio or root test for ${M(`\\sum ${s}`)}?`), y, [how], "\\rho");
  }),
  G("ratio-root", "Karar", "The verdict", (r) => {
    const a = r.num(2, 9, 1), k = r.num(1, 4, 1), W = (yn, x) => verdict(yn, `ρ = ${x}`), none = t("karar yok: ρ = 1", "no verdict: ρ = 1");
    const [s, right, wrong] = r.pick([[`\\frac{${pow("n", k)}\\,${a}^n}{n!}`, W(true, 0), [W(true, `1/${a}`), W(false, a), none]], [`\\frac{n!}{${a}^n}`, W(false, "∞"), [W(true, `1/${a}`), W(true, 0), none]], [`\\frac{${a}n+1}{n^${k + 1}+4}`, none, [W(false, a), W(true, 0), W(true, `1/${a}`)]], [`\\frac{${a + 1}^n}{${pow("n", k)}\\,${a}^n}`, W(false, `${a + 1}/${a}`), [W(true, `${a}/${a + 1}`), none, W(true, 0)]], [`\\left(\\frac{n}{${a}n+${k}}\\right)^n`, W(true, `1/${a}`), [W(false, a), none, W(true, 0)]], [`\\frac{\\sqrt n}{n^{${k}}+${a}}`, none, [W(true, 0), W(false, "∞"), W(true, `1/${a}`)]]]);
    return choose(r, t(`Oran ya da kök testi ${M(`\\sum ${s}`)} için ne der?`, `What does the ratio or root test say about ${M(`\\sum ${s}`)}?`), undefined, right, wrong, [t("ρ < 1 yakınsar, ρ > 1 ıraksar, ρ = 1 bir şey söylemez.", "ρ < 1 converges, ρ > 1 diverges, ρ = 1 says nothing.")]);
  }),
  F("ratio-root", [
    ["\\(\\frac{(n+1)!}{n!}\\)", "\\(\\frac{(n+1)!}{n!}\\)", "\\(n+1\\)", ["\\(n\\)", "\\(\\frac{n+1}{n}\\)", "\\(n!\\)"], "(n + 1)! = (n + 1)·n!", "(n + 1)! = (n + 1)·n!"],
    ["\\(\\frac{(2n)!}{(2n+2)!}\\)", "\\(\\frac{(2n)!}{(2n+2)!}\\)", "\\(\\frac{1}{(2n+2)(2n+1)}\\)", ["\\(\\frac{1}{2n+2}\\)", "\\(\\frac{1}{2n+1}\\)", "\\((2n+2)(2n+1)\\)"], "İki çarpan gelir.", "Two factors appear."],
    ["\\(\\lim\\sqrt[n]{n^3}\\)", "\\(\\lim\\sqrt[n]{n^3}\\)", "1", ["3", "∞", "0"], "(ⁿ√n)³ → 1.", "(ⁿ√n)³ → 1."],
    ["\\(\\left(\\frac{n+1}{n}\\right)^n\\) limiti", "The limit of \\(\\left(\\frac{n+1}{n}\\right)^n\\)", "\\(e\\)", ["1", "∞", "0"], "(1 + 1/n)ⁿ.", "(1 + 1/n)ⁿ."],
    ["\\(\\sum\\frac{1}{n^5}\\) için oran testi", "The ratio test for \\(\\sum\\frac{1}{n^5}\\)", ["karar vermez, ρ = 1", "gives no verdict, ρ = 1"], [["yakınsar der, ρ = 0", "says it converges, ρ = 0"], ["yakınsar der, ρ = 1/5", "says it converges, ρ = 1/5"], ["ıraksar der", "says it diverges"]], "p-serisi: yakınsar, ama oran testi bunu görmez.", "As a p-series it converges, but the ratio test cannot see it."],
    ["ρ > 1 ise neden ıraksar?", "Why does ρ > 1 mean divergence?", ["terimler büyür, 0'a gidemez", "the terms grow and cannot go to 0"], [["toplam negatif olur", "the sum becomes negative"], ["integral ıraksar", "the integral diverges"], ["işaret değişir", "the sign changes"]], "n'inci terim testi.", "The n-th term test."],
  ]),

  G("alternating", "Mutlak mı, şartlı mı?", "Absolute or conditional?", (r) => {
    const a = r.num(2, 9, 1), c = r.num(1, 9, 1), abs = t("mutlak yakınsak", "absolutely convergent"), con = t("şartlı yakınsak", "conditionally convergent"), far = t("ıraksak: terimler 0'a gitmiyor", "divergent: the terms do not go to 0"), div = t("ıraksak, terimler 0'a gittiği halde", "divergent although the terms go to 0");
    const [s, right, why] = r.pick([
      [`\\frac{(-1)^n}{n^{${a}}+${c}}`, abs, t(`Mutlak değer < ${M(`\\frac{1}{n^{${a}}}`)}.`, `The absolute value is below ${M(`\\frac{1}{n^{${a}}}`)}.`)], [`\\frac{(-1)^n}{\\sqrt[${a}]{n+${c}}}`.replace("\\sqrt[2]", "\\sqrt"), con, t(`Mutlak değerler p = 1/${a} ile ıraksar; terimler azalarak 0'a gider.`, `With p = 1/${a} the absolute values diverge; the terms decrease to 0.`)],
      [`(-1)^n\\frac{${a}n}{n+${c}}`, far, t(`Terimlerin büyüklüğünün limiti ${a}.`, `The size of the terms goes to ${a}.`)], [`\\frac{(-1)^n n}{n^2+${c}}`, con, t("Mutlak değerler 1/n gibi; terimler azalarak 0'a gider.", "The absolute values behave like 1/n; the terms decrease to 0.")],
      [`\\frac{\\cos(${a}n)}{n^2}`, abs, "|cos| ≤ 1."], [`\\frac{${a}+(-1)^n}{n+${c}}`, div, t(`${M(`\\sum\\frac{(-1)^n}{n+${c}}`)} yakınsar, ${M(`\\sum\\frac{${a}}{n+${c}}`)} ıraksar.`, `${M(`\\sum\\frac{(-1)^n}{n+${c}}`)} converges, ${M(`\\sum\\frac{${a}}{n+${c}}`)} diverges.`)],
      [`\\frac{(-${a})^n}{n!}`, abs, t("Oran testi: ρ = 0.", "Ratio test: ρ = 0.")], [`\\frac{(-1)^n}{\\ln(n+${c})}`, con, t("1/ln n > 1/n: mutlak değerler ıraksar; alterne test çalışır.", "1/ln n > 1/n: the absolute values diverge; the alternating test works.")],
    ]);
    return choose(r, M(sum(s, 2)), undefined, right, [abs, con, far, div].filter((x) => x !== right), [why]);
  }),
  G("alternating", "Hata sınırı", "The error bound", (r) => {
    const p = r.pick([1, 2, 3, 4]), T = r.pick([10, 20, 50, 100, 200, 500, 1000]); let N = 1; while ((N + 1) ** p <= T) N++;
    return val(t(`${M(sum(`\\frac{(-1)^{n+1}}{${pow("n", p)}}`))}: ${M(`\\text{hata} \\lt \\frac{1}{${T}}`)} olmasını garanti eden en az terim sayısı?`, `${M(sum(`\\frac{(-1)^{n+1}}{${pow("n", p)}}`))}: the least number of terms that guarantees an error below ${M(`\\frac{1}{${T}}`)}?`), N, [t(`Hata ≤ ilk atılan terim: ${M(`\\frac{1}{${(p === 1 ? "N+1" : pow("(N+1)", p))}} \\lt \\frac{1}{${T}}`)}.`, `Error ≤ first term left out: ${M(`\\frac{1}{${(p === 1 ? "N+1" : pow("(N+1)", p))}} \\lt \\frac{1}{${T}}`)}.`)], "N");
  }),
  C("alternating", [
    ["Mutlak yakınsak her seri yakınsaktır.", "Every absolutely convergent series converges.", true, "Tersi doğru değil: alterne harmonik.", "The converse fails: the alternating harmonic series."],
    ["Terimleri 0'a giden her alterne seri yakınsar.", "Every alternating series whose terms go to 0 converges.", false, "Büyüklükler bir yerden sonra azalan da olmalı.", "The sizes must also decrease from some place on."],
    ["Şartlı yakınsak bir serinin toplamı, terimlerin sırası değişince değişebilir.", "The sum of a conditionally convergent series may change when its terms are reordered.", true, "Riemann: her sayıya ulaşılır.", "Riemann: any number can be reached."],
    ["Alterne testin çalışmaması, serinin ıraksadığını gösterir.", "If the alternating test does not apply, the series diverges.", false, "Koşul sağlanmıyorsa başka test gerekir.", "If a condition fails you need another test."],
    ["\\(\\sum\\frac{(-1)^n}{n^{3/2}}\\) mutlak yakınsaktır.", "\\(\\sum\\frac{(-1)^n}{n^{3/2}}\\) converges absolutely.", true, "p = 3/2 > 1.", "p = 3/2 > 1."],
    ["Alterne serinin toplamı, ardışık iki kısmi toplam arasındadır (testin koşulları sağlanıyorsa).", "The sum of an alternating series lies between two consecutive partial sums (if the test applies).", true, "Toplamlar limitin bir sağında bir solunda.", "The sums fall on alternate sides of the limit."],
    ["\\(\\sum a_n\\) yakınsaksa \\(\\sum\\lvert a_n\\rvert\\) de yakınsaktır.", "If \\(\\sum a_n\\) converges, so does \\(\\sum\\lvert a_n\\rvert\\).", false, "(−1)ⁿ/n.", "(−1)ⁿ/n."],
  ]),

  G("series-strategy", "İlk hangi test?", "Which test first?", (r) => {
    const a = r.num(2, 9, 1), c = r.num(1, 9, 1), N = { nth: t("n'inci terim testi: ıraksar", "n-th term test: diverges"), ratio: t("oran testi: yakınsar", "ratio test: converges"), root: t("kök testi: yakınsar", "root test: converges"), rootD: t("kök testi: ıraksar", "root test: diverges"), limY: t("1/n² ile limit karşılaştırma: yakınsar", "limit comparison with 1/n²: converges"), limN: t("1/n ile limit karşılaştırma: ıraksar", "limit comparison with 1/n: diverges"), int: t("integral testi: yakınsar", "integral test: converges"), intD: t("integral testi: ıraksar", "integral test: diverges"), alt: t("alterne test: şartlı yakınsar", "alternating test: converges conditionally"), tele: t("teleskop: ıraksar", "telescoping: diverges") };
    const [s, right, wrong] = r.pick([
      [`\\frac{${a}n^2+1}{${k1(c)}n^2+n}`, N.nth, [N.limY, N.ratio, N.limN]], [`\\frac{n^${a}}{n!}`, N.ratio, [N.limY, N.nth, N.alt]], [`\\left(\\frac{n}{${a}n+${c}}\\right)^n`, N.root, [N.rootD, N.limN, N.nth]], [`\\left(\\frac{${a}n}{n+${c}}\\right)^n`, N.rootD, [N.root, N.limY, N.alt]],
      [`\\frac{${a}n+${c}}{n^3+1}`, N.limY, [N.limN, N.ratio, N.nth]], [`\\frac{${a}n}{n^2+${c}}`, N.limN, [N.limY, N.ratio, N.nth]], [`\\frac{1}{n(\\ln n)^${a}}`, N.int, [N.intD, N.ratio, N.nth]], [`\\frac{(-1)^n}{\\sqrt{${a}n+${c}}}`, N.alt, [N.nth, N.ratio, N.limY]], [`\\frac{${a}^n}{(n+${c})!}`, N.ratio, [N.nth, N.rootD, N.limN]], [`\\ln\\frac{n+${a}}{n+${a - 1}}`, N.tele, [N.ratio, N.limY, N.alt]],
    ]);
    return choose(r, M(sum(s, 2)), undefined, right, wrong, [t("Listeyi izleyin: terim → 0 mı, faktöriyel ya da üs var mı, yalnız kuvvetler mi, işaret değişiyor mu?", "Follow the list: does the term go to 0, is there a factorial or an n-th power, only powers, changing signs?")]);
  }),
  C("series-strategy", [
    ["\\(\\sum a_n\\) ıraksak, \\(\\sum b_n\\) yakınsaksa \\(\\sum(a_n+b_n)\\) ıraksar.", "If \\(\\sum a_n\\) diverges and \\(\\sum b_n\\) converges, then \\(\\sum(a_n+b_n)\\) diverges.", true, "Yakınsasaydı fark olan Σaₙ de yakınsardı.", "If it converged, so would the difference Σaₙ."],
    ["\\(\\sum a_n\\) ve \\(\\sum b_n\\) ıraksaksa \\(\\sum(a_n+b_n)\\) ıraksar.", "If \\(\\sum a_n\\) and \\(\\sum b_n\\) diverge, so does \\(\\sum(a_n+b_n)\\).", false, "aₙ = 1/n, bₙ = −1/n.", "aₙ = 1/n, bₙ = −1/n."],
    ["Pozitif terimli \\(\\sum a_n\\) yakınsaksa \\(\\sum a_n^2\\) de yakınsar.", "If \\(\\sum a_n\\) with positive terms converges, so does \\(\\sum a_n^2\\).", true, "Bir yerden sonra aₙ < 1 ve aₙ² < aₙ.", "From some place on aₙ < 1 and aₙ² < aₙ."],
    ["Kısmi toplamları sınırlı, terimleri pozitif olan seri yakınsar.", "A series of positive terms with bounded partial sums converges.", true, "Toplamlar artan ve sınırlı.", "The sums are increasing and bounded."],
    ["Oran testi 1 verirse seri ıraksar.", "If the ratio test gives 1, the series diverges.", false, "1/n²: ρ = 1, yakınsar.", "1/n²: ρ = 1, converges."],
    ["\\(\\sum\\sin\\frac{1}{n^2}\\) yakınsar.", "\\(\\sum\\sin\\frac{1}{n^2}\\) converges.", true, "1/n² ile limit karşılaştırma, c = 1.", "Limit comparison with 1/n², c = 1."],
    ["\\(\\sum\\frac{1}{n^{1+1/n}}\\) yakınsar, çünkü üs 1'den büyük.", "\\(\\sum\\frac{1}{n^{1+1/n}}\\) converges, because the exponent is above 1.", false, "Üs sabit değil: n^(1/n) → 1, terim 1/n gibi; ıraksar.", "The exponent is not constant: n^(1/n) → 1, the term is like 1/n; it diverges."],
  ]),
];
