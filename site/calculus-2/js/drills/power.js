// Topics 14–18: power series and Taylor series
import { C, F, G, M, T, choose, form, fr, gcd, sg, t, tex, parse, val } from "../../../shared/js/calc/ask.js";
import { interval } from "../../../shared/js/calc/set.js";

const sum = (s, from = 0) => `\\sum_{n=${from}}^{\\infty} ${s}`, k1 = (a) => (a === 1 ? "" : a), fact = (n) => (n < 2 ? 1 : n * fact(n - 1));
/** x − a and x + a as text */
const off = (a) => (a === 0 ? "x" : a > 0 ? `x-${a}` : `x+${-a}`), pw = (a, e) => (a === 0 ? `x^{${e}}` : `(${off(a)})^{${e}}`);
/** A typed polynomial as TeX in the order in which it is written: 1 + 2x + 2x² */
const rising = (p) => p.split(/(?<=[^(^*/+-])(?=[+-](?![^(]*\)))/).map((s, i) => { const sign = /^[+-]/.test(s) ? s[0] : "+", x = T(s.replace(/^[+-]/, "")); return i ? ` ${sign} ${x}` : (sign === "-" ? "-" : "") + x; }).join("");
const cap = (s) => s.replace(/\^\{1\}/g, "").replace(/\^\{n\}/g, "^n");

export const POWER = [
  G("power-series", "Yarıçap", "The radius", (r) => {
    const a = r.num(-4, 4, 1), k = r.num(2, 7, 1), p = r.num(1, 3, 1), m = r.num(2, 5, 1), np = p === 1 ? "n" : `n^${p}`;
    const [s, y, how] = r.pick([
      [`\\frac{${pw(a, "n")}}{${np}\\,${k}^n}`, k, `\\frac{|${off(a)}|}{${k}}`], [`${k}^n\\,${np}\\,${pw(a, "n")}`, fr(1, k), `${k}|${off(a)}|`], [`\\frac{${pw(a, "2n")}}{${k * k}^n}`, k, `\\frac{|${off(a)}|^2}{${k * k}}`],
      [`\\frac{n!\\,${pw(a, "n")}}{n^n}`, "e", `\\frac{|${off(a)}|}{e}`], [`\\frac{(2n)!}{(n!)^2}\\,${pw(a, "n")}`, "1/4", `4|${off(a)}|`], [`\\frac{(${m}x+${k})^n}{${np}}`, fr(1, m), `|${m}x+${k}|`], [`\\left(\\frac{n}{${m}n+1}\\right)^n ${pw(a, "n")}`, m, `\\frac{|${off(a)}|}{${m}}`],
    ]);
    return val(t(`Yakınsaklık yarıçapı: ${M(cap(sum(s, 1)))}`, `The radius of convergence: ${M(cap(sum(s, 1)))}`), y, [M(`\\rho(x) = ${how} \\lt 1`)], "R");
  }),
  G("power-series", "Aralık ve uçlar", "The interval and its ends", (r) => {
    const a = r.num(-3, 5, 1), k = r.num(2, 6, 1), kind = r.pick([0, 1, 2, 3]), L = a - k, H = a + k, E = [["n", "[)", t("sağ uç harmonik, sol uç alterne", "right end harmonic, left end alternating")], ["n^2", "[]", t("iki uçta da p = 2", "p = 2 at both ends")], ["", "()", t("iki uçta da terimler 0'a gitmiyor", "at both ends the terms do not go to 0")], ["(-1)^n", "(]", t("sağ uç alterne, sol uç harmonik", "right end alternating, left end harmonic")]][kind];
    const s = kind === 3 ? `\\frac{(-1)^n ${pw(a, "n")}}{n\\,${k}^n}` : `\\frac{${pw(a, "n")}}{${E[0] ? `${E[0]}\\,` : ""}${k}^n}`, I = (e) => M(interval(L, H, e));
    return choose(r, t(`Yakınsaklık aralığı: ${M(cap(sum(s, 1)))}`, `The interval of convergence: ${M(cap(sum(s, 1)))}`), undefined, I(E[1]), ["[)", "[]", "()", "(]"].filter((e) => e !== E[1]).map(I), [M(`|${off(a)}| \\lt ${k}`), `${E[2]}.`]);
  }),
  C("power-series", [
    ["Bir kuvvet serisi en az bir noktada yakınsar.", "Every power series converges at one point at least.", true, "Merkezinde: x = a.", "At its centre x = a."],
    ["Yakınsaklık kümesi iki ayrı aralık olabilir.", "The set of convergence can be two separate intervals.", false, "Hep merkezin çevresinde tek aralıktır.", "It is always one interval about the centre."],
    ["Yarıçapın içinde yakınsaklık mutlaktır.", "Inside the radius the convergence is absolute.", true, "Oran testi mutlak değerlerle yapılır.", "The ratio test uses absolute values."],
    ["\\(\\sum c_nx^n\\) x = 4'te yakınsıyorsa x = −4'te de yakınsar.", "If \\(\\sum c_nx^n\\) converges at x = 4, it converges at x = −4.", false, "Öteki uç olabilir.", "It may be the other end."],
    ["\\(\\sum c_nx^n\\) x = 4'te yakınsıyorsa x = −3'te de yakınsar.", "If \\(\\sum c_nx^n\\) converges at x = 4, it converges at x = −3.", true, "R ≥ 4 > 3.", "R ≥ 4 > 3."],
    ["Uçlardaki yakınsaklık oran testiyle belirlenir.", "Convergence at the ends is settled by the ratio test.", false, "Uçlarda ρ = 1: test susar.", "At the ends ρ = 1: the test is silent."],
    ["\\(\\sum n!\\,x^n\\) yalnız x = 0'da yakınsar.", "\\(\\sum n!\\,x^n\\) converges only at x = 0.", true, "R = 0.", "R = 0."],
  ]),

  G("series-operations", "Kesri açın", "Expand a fraction", (r) => {
    const k = r.num(2, 7, 1), n = r.num(2, 4, 1), [s, right, wrong, how] = r.pick([
      [`\\frac{1}{1+${k}x}`, `(-${k})^n x^n`, [`${k}^n x^n`, `(-1)^n ${k}x^n`, `\\frac{(-1)^n x^n}{${k}^n}`], `u = -${k}x`],
      [`\\frac{1}{${k}-x}`, `\\frac{x^n}{${k}^{n+1}}`, [`\\frac{x^n}{${k}^{n}}`, `${k}^n x^n`, `\\frac{(-1)^nx^n}{${k}^{n+1}}`], `\\frac{1}{${k}}\\cdot\\frac{1}{1-x/${k}}`],
      [`\\frac{x}{1-x^${n}}`, `x^{${n}n+1}`, [`x^{${n}n}`, `x^{n+${n}}`, `(-1)^n x^{${n}n+1}`], `u = x^${n}, \\; \\text{${t("sonra x ile çarp", "then times x")}}`],
      [`\\frac{1}{1+x^${n}}`, `(-1)^n x^{${n}n}`, [`x^{${n}n}`, `(-1)^n x^{n+${n}}`, `(-1)^n x^{${n}n+1}`], `u = -x^${n}`],
      [`\\frac{1}{${k}+x}`, `\\frac{(-1)^nx^n}{${k}^{n+1}}`, [`\\frac{x^n}{${k}^{n+1}}`, `(-${k})^nx^n`, `\\frac{(-1)^nx^n}{${k}^{n}}`], `\\frac{1}{${k}}\\cdot\\frac{1}{1-(-x/${k})}`],
    ]);
    return choose(r, M(`${s} = \\;?`), undefined, M(sum(right)), wrong.map((x) => M(sum(x))), [M(how)]);
  }),
  G("series-operations", "Sayı serisini toplayın", "Sum a series of numbers", (r) => {
    const q = r.num(2, 6, 1), p = r.num(1, q - 1, 1), g = gcd(p, q), P = p / g, Q = q / g, X = `${P}/${Q}`, x = `\\left(\\frac{${P}}{${Q}}\\right)^n`;
    const [s, y, how, f] = r.pick([[`n${x}`, `${X}/(1-${X})^2`, "\\sum nx^n = \\frac{x}{(1-x)^2}", 1], [`\\frac{1}{n}${x}`, `-ln(1-${X})`, "\\sum\\frac{x^n}{n} = -\\ln(1-x)", 1], [`(-1)^{n+1}\\frac{1}{n}${x}`, `ln(1+${X})`, "\\sum\\frac{(-1)^{n+1}x^n}{n} = \\ln(1+x)", 1], [`(n+1)${x}`, `1/(1-${X})^2`, "\\sum (n+1)x^n = \\frac{1}{(1-x)^2}", 0]]);
    return val(`${t("Toplam:", "The sum:")} ${M(sum(s, f))}`, y, [M(how), M(`x = \\frac{${P}}{${Q}}`)], "S");
  }),
  F("series-operations", [
    ["\\(\\ln(1-x)\\) serisi hangi integralden çıkar?", "Which integral gives the series of \\(\\ln(1-x)\\)?", "\\(-\\int_0^x\\frac{dt}{1-t}\\)", ["\\(\\int_0^x\\frac{dt}{1-t}\\)", "\\(\\int_0^x\\frac{dt}{1+t}\\)", "\\(\\int_0^x\\frac{dt}{1+t^2}\\)"], "ln(1 − x)'in türevi −1/(1 − x).", "The derivative of ln(1 − x) is −1/(1 − x)."],
    ["Terim terim integral alınınca ne değişebilir?", "What may change when you integrate term by term?", ["uçlardaki yakınsaklık", "convergence at the ends"], [["yarıçap", "the radius"], ["merkez", "the centre"], ["hiçbir şey", "nothing at all"]], "1/(1 + x) x = 1'de ıraksar, ln(1 + x) yakınsar.", "1/(1 + x) diverges at x = 1, ln(1 + x) converges."],
    ["\\(\\arctan x\\)'in serisinde \\(x^7\\)'nin katsayısı?", "The coefficient of \\(x^7\\) in the series of \\(\\arctan x\\)?", "\\(-\\frac17\\)", ["\\(\\frac17\\)", "\\(-\\frac1{7!}\\)", "0"], "x − x³/3 + x⁵/5 − x⁷/7.", "x − x³/3 + x⁵/5 − x⁷/7."],
    ["\\(\\frac{1}{1-x}\\cdot\\frac{1}{1-x}\\) açılımında \\(x^4\\)'ün katsayısı?", "The coefficient of \\(x^4\\) in \\(\\frac{1}{1-x}\\cdot\\frac{1}{1-x}\\)?", "5", ["1", "4", "2"], "Σ(n + 1)xⁿ.", "Σ(n + 1)xⁿ."],
    ["\\(\\frac{1}{x}\\)'i a = 2 çevresinde açmak için paydaya ne üretilir?", "To expand \\(\\frac{1}{x}\\) about a = 2, the denominator is written as", "\\(2+(x-2)\\)", ["\\(1-(1-x)\\)", "\\(2-(x+2)\\)", "\\(x\\cdot1\\)"], "Sonra 2 dışarı: ½ · 1/(1 + (x − 2)/2).", "Then take out 2: ½ · 1/(1 + (x − 2)/2)."],
    ["\\(1-\\frac13+\\frac15-\\frac17+\\dots\\)", "\\(1-\\frac13+\\frac15-\\frac17+\\dots\\)", "\\(\\frac{\\pi}{4}\\)", ["\\(\\ln2\\)", "\\(\\frac{\\pi}{2}\\)", "\\(\\frac{\\pi^2}{6}\\)"], "arctan 1.", "arctan 1."],
  ]),

  G("taylor", "Taylor polinomu", "A Taylor polynomial", (r) => {
    const k = r.num(2, 5, 1), [f, p, a, how] = r.pick([[`e^(${k}x)`, `1+${k}x+${fr(k * k, 2)}x^2+${fr(k ** 3, 6)}x^3`, 0, `u = ${k}x`], [`sin(${k}x)`, `${k}x-${fr(k ** 3, 6)}x^3`, 0, `u = ${k}x`], [`cos(${k}x)`, `1-${fr(k * k, 2)}x^2`, 0, `u = ${k}x`], [`ln(1+${k}x)`, `${k}x-${fr(k * k, 2)}x^2+${fr(k ** 3, 3)}x^3`, 0, `u = ${k}x`], [`x e^(-${k}x)`, `x-${k}x^2+${fr(k * k, 2)}x^3`, 0, `x\\left(1-${k}x+\\frac{${k * k}x^2}{2}\\right)`], [`1/x`, `1/${k}-(x-${k})/${k * k}+(x-${k})^2/${k ** 3}`, k, "f' = -x^{-2}, \\; f'' = 2x^{-3}"], [`ln(x)`, `ln(${k})+(x-${k})/${k}-(x-${k})^2/${2 * k * k}`, k, "f' = x^{-1}, \\; f'' = -x^{-2}"], ["sqrt(x)", `${k}+(x-${k * k})/${2 * k}-(x-${k * k})^2/${8 * k ** 3}`, k * k, "f' = \\tfrac12x^{-1/2}, \\; f'' = -\\tfrac14x^{-3/2}"]]);
    const d = a ? 2 : 3, q = form(t(`${M(`f(x) = ${T(f)}`)} için a = ${a} çevresinde ${d}. derece Taylor polinomu?`, `The Taylor polynomial of degree ${d} of ${M(`f(x) = ${T(f)}`)} about a = ${a}?`), p, [M(how), M(`c_n = \\frac{f^{(n)}(${a})}{n!}`)]);
    q.steps[q.steps.length - 1] = M(`P_${d}(x) = ${rising(p)}`);
    return q;
  }),
  G("taylor", "Toplamı tanıyın", "Recognise the sum", (r) => {
    const k = r.pick([2, 3, 4, 6]), [s, y, how, f] = r.pick([[`\\frac{${k}^n}{n!}`, `e^${k}`, `e^x, \\; x = ${k}`, 0], [`\\frac{(-1)^n ${k}^n}{n!}`, `e^(-${k})`, `e^x, \\; x = -${k}`, 0], [`\\frac{(-1)^n \\pi^{2n}}{${k * k}^{n}(2n)!}`, [0, "1/2", "sqrt(2)/2", 0, "sqrt(3)/2"][k - 2], `\\cos x, \\; x = \\frac{\\pi}{${k}}`, 0], [`\\frac{(-1)^n \\pi^{2n+1}}{${k}^{2n+1}(2n+1)!}`, [1, "sqrt(3)/2", "sqrt(2)/2", 0, "1/2"][k - 2], `\\sin x, \\; x = \\frac{\\pi}{${k}}`, 0], [`\\frac{1}{${k}^n\\,n!}`, `e^(1/${k})`, `e^x, \\; x = \\frac{1}{${k}}`, 0], [`\\frac{1}{n\\,${k}^n}`, `ln(${fr(k, k - 1)})`, `-\\ln(1-x), \\; x = \\frac{1}{${k}}`, 1], [`\\frac{${k}^n}{n!}`, `e^${k}-1`, t("n = 0 terimi eksik", "the term n = 0 is missing"), 1]]);
    return val(`${t("Toplam:", "The sum:")} ${M(sum(s, f))}`, y, [how.includes("x = ") ? M(how) : how], "S");
  }),
  G("taylor", "Bir türevin değeri", "The value of a derivative", (r) => {
    const m = r.pick([1, 2, 3]), k = r.pick([1, 2, 3]), j = r.pick([1, 2]), n = m + 2 * j, sin = r.pick([true, false]), e = sin ? m + 2 * j + 1 : n, c = sin ? (j % 2 ? -1 : 1) * k ** (2 * j + 1) : (j % 2 ? -1 : 1) * k ** (2 * j), d = sin ? fact(2 * j + 1) : fact(2 * j), f = sin ? `x^${m} sin(${k1(k)}x)` : `x^${m} cos(${k1(k)}x)`;
    return val(t(`${M(`f(x) = ${T(f)}`)} ise ${M(`f^{(${e})}(0)`)}?`, `If ${M(`f(x) = ${T(f)}`)}, what is ${M(`f^{(${e})}(0)`)}?`), c * fact(e) / d, [t(`${M(`x^{${e}}`)}'in katsayısı ${M(`c = ${tex(parse(`${c}/${d}`))}`)}.`, `The coefficient of ${M(`x^{${e}}`)} is ${M(`c = ${tex(parse(`${c}/${d}`))}`)}.`), M(`f^{(${e})}(0) = ${e}!\\,c`)], `f^{(${e})}(0)`);
  }),

  G("taylor-remainder", "Hata sınırı", "A bound for the error", (r) => {
    const q = r.num(2, 5, 1), n = r.pick([1, 2, 3]), [f, p, y, how] = r.pick([["\\sin x", n === 1 ? "x" : n === 2 ? "x-\\frac{x^3}{6}" : "x-\\frac{x^3}{6}+\\frac{x^5}{120}", fr(1, fact(2 * n + 1) * q ** (2 * n + 1)), `\\frac{x^{${2 * n + 1}}}{${2 * n + 1}!}`], ["\\cos x", n === 1 ? "1" : n === 2 ? "1-\\frac{x^2}{2}" : "1-\\frac{x^2}{2}+\\frac{x^4}{24}", fr(1, fact(2 * n) * q ** (2 * n)), `\\frac{x^{${2 * n}}}{${2 * n}!}`], ["\\ln(1+x)", n === 1 ? "x" : n === 2 ? "x-\\frac{x^2}{2}" : "x-\\frac{x^2}{2}+\\frac{x^3}{3}", fr(1, (n + 1) * q ** (n + 1)), `\\frac{x^{${n + 1}}}{${n + 1}}`], ["\\arctan x", n === 1 ? "x" : n === 2 ? "x-\\frac{x^3}{3}" : "x-\\frac{x^3}{3}+\\frac{x^5}{5}", fr(1, (2 * n + 1) * q ** (2 * n + 1)), `\\frac{x^{${2 * n + 1}}}{${2 * n + 1}}`]]);
    return val(t(`${M(`x = \\frac{1}{${q}}`)} için ${M(`${f} \\approx ${p}`)} alınıyor. İlk atılan terimin verdiği hata sınırı?`, `${M(`${f} \\approx ${p}`)} is used at ${M(`x = \\frac{1}{${q}}`)}. The bound given by the first term left out?`), y, [t("Alterne ve azalan: hata ≤ ilk atılan terim.", "Alternating and decreasing: error ≤ first term left out.")], `\\left.${how}\\right|_{x=1/${q}}`);
  }),
  G("taylor-remainder", "Kaçıncı derece?", "Which degree?", (r) => {
    const big = r.pick([1, 2]), T0 = r.pick([100, 1000, 10000]), M0 = 3 ** big; let n = 1; while (M0 * big ** (n + 1) * T0 >= fact(n + 1)) n++;
    return val(t(`${M(`e${big === 1 ? "" : "^2"}`)}, ${M("e^x")}'in Maclaurin polinomuyla hesaplanıyor. ${M(`e^c \\lt ${M0}`)} alarak ${M(`|R_n| \\lt \\frac{1}{${T0}}`)} olmasını sağlayan en küçük n?`, `${M(`e${big === 1 ? "" : "^2"}`)} is computed with the Maclaurin polynomial of ${M("e^x")}. Using ${M(`e^c \\lt ${M0}`)}, the smallest n with ${M(`|R_n| \\lt \\frac{1}{${T0}}`)}?`), n, [M(`|R_n| \\le \\frac{${M0}${big === 1 ? "" : `\\cdot ${big}^{n+1}`}}{(n+1)!}`), M(`(n+1)! \\gt ${M0 * T0}${big === 1 ? "" : `\\cdot ${big}^{n+1}`}`)], "n");
  }),
  F("taylor-remainder", [
    ["\\(R_n(x)\\) nedir?", "What is \\(R_n(x)\\)?", "\\(\\frac{f^{(n+1)}(c)}{(n+1)!}(x-a)^{n+1}\\)", ["\\(\\frac{f^{(n)}(c)}{n!}(x-a)^n\\)", "\\(\\frac{f^{(n+1)}(a)}{(n+1)!}(x-a)^{n+1}\\)", "\\(f^{(n+1)}(c)(x-a)^{n+1}\\)"], "Bir sonraki terim, türevi c'de.", "The next term, with its derivative at c."],
    ["Kalan terimdeki c için ne biliyoruz?", "What do we know about c in the remainder?", ["a ile x arasında", "it lies between a and x"], [["a'ya eşit", "it equals a"], ["x'ten büyük", "it is larger than x"], ["ikisinin ortası", "it is the midpoint"]], "Ortalama değer teoreminin genellemesi.", "It generalises the mean value theorem."],
    ["Taylor serisi f'ye eşittir, eğer", "The Taylor series equals f if", "\\(R_n(x)\\to0\\)", [["seri yakınsarsa", "the series converges"], ["f sürekliyse", "f is continuous"], "\\(f^{(n)}(a)\\to0\\)"], "e^(−1/x²)'nin serisi yakınsar ama f'ye değil.", "The series of e^(−1/x²) converges, but not to f."],
    ["\\(\\sin x\\) için kalan sınırında M kaç alınabilir?", "Which M can be used for \\(\\sin x\\)?", "1", ["0", "\\(x\\)", "\\(n!\\)"], "Bütün türevler ±sin ya da ±cos.", "All derivatives are ±sin or ±cos."],
    ["\\(\\sqrt{9.2}\\) için en iyi merkez?", "The best centre for \\(\\sqrt{9.2}\\)?", "\\(a=9\\)", ["\\(a=0\\)", "\\(a=1\\)", "\\(a=9.2\\)"], "Yakın ve kökü bilinen bir sayı.", "A nearby number whose root is known."],
    ["\\(f'''\\equiv0\\) ise \\(P_2\\) hatası", "If \\(f'''\\equiv0\\), the error of \\(P_2\\) is", "0", ["\\(\\frac{1}{3!}\\)", ["bilinemez", "unknown"], "\\(f''(c)\\)"], "f ikinci dereceden bir polinomdur.", "f is a quadratic polynomial."],
  ]),

  G("taylor-uses", "Limit", "Limits", (r) => {
    const k = r.num(2, 6, 1), m = r.num(1, 4, 1), [f, d, y, ex] = r.pick([[`\\sin ${k}x-${k}x`, "x^3", fr(-(k ** 3), 6), `\\sin u = u-\\frac{u^3}{6}+\\dots`], [`e^{${k}x}-1-${k}x`, "x^2", fr(k * k, 2), "e^u = 1+u+\\frac{u^2}{2}+\\dots"], [`1-\\cos ${k}x`, "x^2", fr(k * k, 2), "\\cos u = 1-\\frac{u^2}{2}+\\dots"], [`\\ln(1+${k}x)-${k}x`, "x^2", fr(-k * k, 2), "\\ln(1+u) = u-\\frac{u^2}{2}+\\dots"], [`x-\\arctan x`, `${k}x^3`, fr(1, 3 * k), "\\arctan x = x-\\frac{x^3}{3}+\\dots"], [`e^{${k}x^2}-\\cos ${m}x`.replace("\\cos 1x", "\\cos x"), "x^2", fr(2 * k + m * m, 2), "e^{u} = 1+u+\\dots, \\quad \\cos v = 1-\\frac{v^2}{2}+\\dots"], [`\\sqrt{1+${2 * k}x}-1-${k}x`, "x^2", fr(-k * k, 2), "\\sqrt{1+u} = 1+\\frac u2-\\frac{u^2}{8}+\\dots"]]);
    const s = `\\lim_{x\\to0}\\frac{${f}}{${d}}`;
    return val(M(s), y, [M(ex)], s);
  }),
  G("taylor-uses", "Binom serisi", "The binomial series", (r) => { const m = r.pick(["1/2", "-1/2", "1/3", "-1", "-2", "-3", "2/3"]), k = sg(r, -3, 3), n = r.pick([2, 3]), u = k === 1 ? "x" : k === -1 ? "-x" : `${k}x`; return val(t(`${M(T(`(1+${k < 0 ? `(${u})` : u})^(${m})`))} açılımında ${M(`x^${n}`)} katsayısı?`, `The coefficient of ${M(`x^${n}`)} in ${M(T(`(1+${k < 0 ? `(${u})` : u})^(${m})`))}?`), n === 2 ? `(${m})*(${m}-1)/2*(${k})^2` : `(${m})*(${m}-1)*(${m}-2)/6*(${k})^3`, [M(n === 2 ? "\\frac{m(m-1)}{2!}u^2" : "\\frac{m(m-1)(m-2)}{3!}u^3"), M(`m = ${T(m)}, \\quad u = ${u}`)], "c"); }),
  G("taylor-uses", "İntegrali seriyle", "An integral by series", (r) => {
    const k = r.num(2, 4, 1), [f, y, ex] = r.pick([["e^{-x^2}", `1/${k}-1/${3 * k ** 3}`, "1-x^2"], ["\\cos(x^2)", `1/${k}-1/${10 * k ** 5}`, "1-\\frac{x^4}{2}"], ["\\frac{\\sin x}{x}", `1/${k}-1/${18 * k ** 3}`, "1-\\frac{x^2}{6}"], ["\\frac{1}{1+x^4}", `1/${k}-1/${5 * k ** 5}`, "1-x^4"], ["\\sin(x^2)", `1/${3 * k ** 3}-1/${42 * k ** 7}`, "x^2-\\frac{x^6}{6}"]]), s = `\\int_0^{1/${k}} ${f}\\,dx`;
    return val(t(`Serinin sıfırdan farklı ilk iki terimiyle ${M(s)} yaklaşık kaçtır?`, `Approximate ${M(s)} with the first two non-zero terms of the series.`), y, [M(`${f} \\approx ${ex}`)], `\\int_0^{1/${k}} \\left(${ex}\\right)dx`);
  }),
  C("taylor-uses", [
    ["\\(e^{i\\pi}=-1\\).", "\\(e^{i\\pi}=-1\\).", true, "cos π + i sin π.", "cos π + i sin π."],
    ["\\((1+x)^5\\)'in binom serisi sonsuzdur.", "The binomial series of \\((1+x)^5\\) is endless.", false, "m = 5: x⁵'ten sonra katsayılar 0.", "m = 5: the coefficients after x⁵ are 0."],
    ["\\(\\lim_{x\\to0}\\frac{x-\\sin x}{x^3}\\) için \\(\\sin x\\approx x\\) almak yeter.", "For \\(\\lim_{x\\to0}\\frac{x-\\sin x}{x^3}\\) it is enough to use \\(\\sin x\\approx x\\).", false, "x³ terimine kadar açmak gerekir: 1/6.", "You must expand up to x³: 1/6."],
    ["\\(\\sqrt{1+x}\\approx1+\\frac x2\\), küçük x için gerçek değerden büyüktür.", "For small x ≠ 0, \\(1+\\frac x2\\) is larger than \\(\\sqrt{1+x}\\).", true, "Sıradaki terim −x²/8.", "The next term is −x²/8."],
    ["\\(\\int\\frac{\\sin x}{x}dx\\) bir kuvvet serisi olarak yazılabilir.", "\\(\\int\\frac{\\sin x}{x}dx\\) can be written as a power series.", true, "Terim terim: x − x³/18 + …", "Term by term: x − x³/18 + …"],
    ["\\(\\cos\\theta=\\frac{e^{i\\theta}+e^{-i\\theta}}{2}\\).", "\\(\\cos\\theta=\\frac{e^{i\\theta}+e^{-i\\theta}}{2}\\).", true, "Euler formülünü θ ve −θ için toplayın.", "Add Euler's formula for θ and −θ."],
  ]),
];
