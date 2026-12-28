// Topics 37–39: power series, singular points, Fourier series
import { C, G, M, T, choose, form, fr, sg, t, val } from "../../../shared/js/calc/ask.js";
import { coefficients as listOf, point, series } from "../lib/recur.js";
import { k1, sum } from "./kit.js";

const say = (tr, en) => t(tr, en), txt = (f) => (f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`), F = (s, x = "x") => T(s, x);
const wrap = (s) => (/[+-]/.test(s.slice(1)) ? `(${F(s)})` : F(s) === "1" ? "" : F(s)), k1Text = (s) => (s === "1" ? "" : s === "-1" ? "-" : F(s));
const differ = (right, list) => [...new Set(list)].filter((s) => s !== right);
const polyOf = (cs) => cs.map((c, i) => (c.n === 0n ? "" : `${c.n < 0n ? "-" : "+"}${txt(c).replace("-", "")}${i ? `*x${i > 1 ? `^${i}` : ""}` : ""}`)).join("").replace(/^\+/, "") || "0";
/** (αn + β) as TeX, with n + 1 kept simple */
const lin = (a, b) => sum([a, "n"], [b, ""]);
export const SERIES = [
  G("power-series", "Yineleme bağıntısı", "The recurrence", (r) => {
    const p = sg(r, -3, 3), q = sg(r, -4, 4), W = (s, a, b, d = "(n+2)(n+1)") => M(`a_{n+2} = ${s < 0 ? "-" : ""}\\frac{${lin(a, b)}}{${d}}a_n`), s = p > 0 ? -1 : 1, right = W(s, Math.abs(p), p > 0 ? q : -q);
    return choose(r, say(`${M(`${sum([1, "y''"], [p, "xy'"], [q, "y"])} = 0`)}, ${M("y = \\sum a_nx^n")}. Yineleme?`, `${M(`${sum([1, "y''"], [p, "xy'"], [q, "y"])} = 0`)}, ${M("y = \\sum a_nx^n")}. The recurrence?`), undefined, right, differ(right, [W(-s, Math.abs(p), p > 0 ? q : -q), W(s, Math.abs(p), p > 0 ? -q : q), W(s, Math.abs(p), p > 0 ? q : -q, "n(n-1)"), W(s, Math.abs(p) + 1, p > 0 ? q : -q)]), [M(`(n+2)(n+1)a_{n+2}+(${lin(p, q)})a_n = 0`)]);
  }),
  G("power-series", "İlk terimler", "The first terms", (r) => {
    const a = r.num(0, 3, 1), b = sg(r, -3, 3), [P, Q, R] = r.pick([["1", `${sum([sg(r, -2, 2), "x"])}`, String(b)], ["1", "0", `${k1(b)}x`], ["1", "0", `${k1(b)}x^2`], [`1${b > 0 ? "+" : "-"}x^2`, "0", String(b)], ["1", String(b), `${sg(r, -2, 2)}x`.replace(/^(-?)1x/, "$1x")]]), a0 = a, a1 = a === 0 ? 1 : r.num(-2, 2, 1), cs = series(...[P, Q, R].map((s) => listOf(s)), a0, a1, 4).slice(0, 5), y = polyOf(cs), eq = `${P === "1" ? "" : `(${F(P)})`}y''${Q === "0" ? "" : `${Q.startsWith("-") ? "" : "+"}${k1Text(Q)}y'`}${R.startsWith("-") ? "" : "+"}${k1Text(R)}y = 0`;
    return { ...form(say(`${M(`${eq}, \\; y(0) = ${a0}, \\; y'(0) = ${a1}`)}. ${M("x^4")} terimine kadar (dâhil) seri?`, `${M(`${eq}, \\; y(0) = ${a0}, \\; y'(0) = ${a1}`)}. The series up to and including ${M("x^4")}?`), y, [say(`${M(`a_0 = ${a0}, \\; a_1 = ${a1}`)}; ${M("x^0, x^1, x^2")} katsayılarını sıfıra eşitleyin.`, `${M(`a_0 = ${a0}, \\; a_1 = ${a1}`)}; set the coefficients of ${M("x^0, x^1, x^2")} to zero.`), M(`a_2 = ${F(txt(cs[2]), "")}, \\; a_3 = ${F(txt(cs[3]), "")}, \\; a_4 = ${F(txt(cs[4]), "")}`)], "y"), taylor: { P, Q, R, a0, a1, y } };
  }),
  G("power-series", "Yakınsaklık yarıçapı", "Radius of convergence", (r) => {
    const a = r.num(1, 6, 1), x0 = r.num(-3, 3, 1), [P, R, how] = r.pick([[`x^2+${a * a}`, x0 === 0 ? String(a) : `sqrt(${x0 * x0 + a * a})`, `\\pm ${k1(a)}i`], [`x^2-${a * a}`, String(Math.min(Math.abs(x0 - a), Math.abs(x0 + a))), `\\pm ${a}`], [`x-${a + 3}`, String(a + 3 - x0), String(a + 3)]]);
    if (R === "0") return val(say(`${M(`(x^2+${a * a})y''+xy'+y = 0`)}, ${M("x_0 = 0")}. Serinin yarıçapı en az kaç?`, `${M(`(x^2+${a * a})y''+xy'+y = 0`)}, ${M("x_0 = 0")}. The radius is at least?`), String(a), [say(`P'nin kökleri ${M(`\\pm ${k1(a)}i`)}.`, `The zeros of P are ${M(`\\pm ${k1(a)}i`)}.`)], "R");
    return val(say(`${M(`(${P})y''+xy'+y = 0`)}, ${M(`x_0 = ${x0}`)}. Serinin yarıçapı en az kaç?`, `${M(`(${P})y''+xy'+y = 0`)}, ${M(`x_0 = ${x0}`)}. The radius is at least?`), R, [say(`P'nin kökleri: ${M(how)}. En yakınına uzaklık.`, `The zeros of P: ${M(how)}. The distance to the nearest one.`)], "R");
  }),
  C("power-series", [
    ["Adi noktada iki bağımsız kuvvet serisi çözümü vardır.", "At an ordinary point there are two independent power series solutions.", true, "a₀ ve a₁ serbest.", "a₀ and a₁ are free."], ["Yarıçap hesabında P'nin karmaşık kökleri sayılmaz.", "Complex zeros of P do not count for the radius.", false, "Düzlemdeki uzaklıkları sayılır.", "Their distance in the plane counts."], ["\\(y''=\\sum_{n=0}^\\infty(n+2)(n+1)a_{n+2}x^n\\).", "\\(y''=\\sum_{n=0}^\\infty(n+2)(n+1)a_{n+2}x^n\\).", true, "İndis 2 kaydırıldı.", "The index is shifted by 2."],
    ["\\(a_1=y'(0)\\).", "\\(a_1=y'(0)\\).", true, "x₀ = 0 merkezinde.", "With centre x₀ = 0."], ["Sabit katsayılı bir denklemin serisi her x için yakınsar.", "The series for constant coefficients converges for all x.", true, "P'nin kökü yok.", "P has no zeros."], ["Farklı kuvvetli toplamlar doğrudan birleştirilebilir.", "Sums with different powers can be merged directly.", false, "Önce indis kaydırılır.", "Shift the index first."],
  ]),

  G("frobenius", "Nasıl bir nokta?", "What kind of point?", (r) => {
    const a = r.num(1, 5, 1), [P, Q, R] = r.pick([["x^2", `${a}x`, "x-1"], ["x^2", String(a), "1"], ["x", String(a), "x"], ["x^3", `${a}x`, "1"], [`x+${a}`, "x", "1"], ["x", "x", `${k1(a)}x`], ["2x^2", "x^2", String(a)], ["x^2", "x^3", `x^2+${a}x`]]), k = point(P, Q, R).kind, N = { ordinary: say("adi", "ordinary"), regular: say("düzgün tekil", "regular singular"), irregular: say("düzgün olmayan tekil", "irregular singular") };
    return choose(r, say(`${M(`${wrap(P)}y''+${wrap(Q)}y'+${wrap(R)}y = 0`)} için ${M("x = 0")}?`, `${M("x = 0")} for ${M(`${wrap(P)}y''+${wrap(Q)}y'+${wrap(R)}y = 0`)}?`), undefined, N[k], [...Object.values(N).filter((s) => s !== N[k]), say("karar verilemez", "it cannot be decided")], [M("x\\frac{Q}{P}, \\quad x^2\\frac{R}{P}"), say("İki limitin sonlu olup olmadığına bakın.", "Check whether both limits are finite.")]);
  }),
  G("frobenius", "Büyük indis kökü", "The larger indicial root", (r) => {
    // P = m x², Q = b x, R = c + x: m r(r−1) + b r + c with chosen roots p/m-ish
    const m = r.num(1, 3, 1), u = r.num(-3, 4, 1), w = r.num(-3, 3, 1); /* roots u/m and w */ const b = m - u - m * w, c = u * w, hi = u / m >= w ? fr(u, m) : String(w);
    return { ...val(say(`${M(`${k1(m)}x^2y''${b === 0 ? "" : `${b < 0 ? "-" : "+"}${k1(Math.abs(b))}xy'`}+(${sum([1, "x"], [c, ""])})y = 0`)}. ${M("x = 0")} için büyük indis kökü?`, `${M(`${k1(m)}x^2y''${b === 0 ? "" : `${b < 0 ? "-" : "+"}${k1(Math.abs(b))}xy'`}+(${sum([1, "x"], [c, ""])})y = 0`)}. The larger indicial root at ${M("x = 0")}?`), hi, [M(`${k1(m)}r(r-1)${b === 0 ? "" : `${b < 0 ? "-" : "+"}${k1(Math.abs(b))}r`}${c === 0 ? "" : `${c < 0 ? "-" : "+"}${Math.abs(c)}`} = 0`), M(`r = ${F(fr(u, m), "")},\\; ${w}`)], "r"), index: { P: `${m}x^2`, Q: `${b}x`, R: `x+${c}`.replace("+-", "-"), r: hi } };
  }),
  G("frobenius", "İkinci çözümün biçimi", "The form of the second solution", (r) => {
    const [a, b, i] = r.pick([["\\frac12", "0", 0], ["1", "\\frac13", 0], ["2", "2", 1], ["0", "0", 1], ["3", "1", 2], ["1", "-1", 2], ["\\frac12", "\\frac12", 1], ["\\frac32", "\\frac12", 2]]), x = (p) => (p === "0" ? "" : p === "1" ? "x" : `x^{${p}}`), S = "\\sum b_nx^n", all = [`${x(b)}${S}`, `y_1\\ln x+${x(b)}${S}`, `Cy_1\\ln x+${x(b)}${S}`].map((s, j) => `${M(s)}${j === 2 ? say(" (C sıfır olabilir)", " (C may be zero)") : ""}`);
    return choose(r, say(`İndis kökleri ${M(`r_1 = ${a}, \\; r_2 = ${b}`)}. İkinci çözümün biçimi?`, `The indicial roots are ${M(`r_1 = ${a}, \\; r_2 = ${b}`)}. The form of the second solution?`), undefined, all[i], [...all.filter((_, j) => j !== i), M("e^{x}\\sum b_nx^n")], [i === 0 ? say("Fark tam sayı değil.", "The difference is not an integer.") : i === 1 ? say("Kökler eşit: logaritma mutlaka gelir.", "Equal roots: the logarithm always appears.") : say("Fark pozitif tam sayı: logaritma gelebilir.", "The difference is a positive integer: a logarithm may appear.")]);
  }),
  C("frobenius", [
    ["Büyük indis kökü her zaman bir Frobenius çözümü verir.", "The larger indicial root always gives a Frobenius solution.", true, "Sorun yalnız küçük kökte çıkabilir.", "Trouble can come only from the smaller root."], ["Frobenius serisinin üssü r tam sayı olmalıdır.", "The exponent r of a Frobenius series must be an integer.", false, "½ gibi kesirler de olur.", "Fractions such as ½ are fine."], ["İki kök eşitse ikinci çözümde ln x bulunur.", "If the roots are equal, the second solution contains ln x.", true, "Cauchy–Euler'deki gibi.", "As for Cauchy–Euler."],
    ["P(x₀) = 0 ise nokta mutlaka düzgün olmayandır.", "If P(x₀) = 0 the point must be irregular.", false, "Limitler sonluysa düzgündür.", "It is regular if the limits are finite."], ["Cauchy–Euler denkleminde x = 0 düzgün tekildir.", "x = 0 is a regular singular point of a Cauchy–Euler equation.", true, "p₀ = b, q₀ = c.", "p₀ = b, q₀ = c."], ["y′ alınırken \\(x^{n+r}\\) için üs n iner.", "Differentiating \\(x^{n+r}\\) brings down n.", false, "n + r iner.", "It brings down n + r."],
  ]),

  G("fourier", "Bir katsayı", "One coefficient", (r) => {
    const n = r.num(1, 6, 1), k = r.num(1, 4, 1), i = r.num(0, 2, 1);
    if (i === 0) return coefficient(`${k1(k)}x`, "b", n, `${2 * k * (n % 2 ? 1 : -1)}/${n}`, [say("Tek fonksiyon: ", "Odd function: ") + M(`b_n = \\frac{2}{\\pi}\\int_0^{\\pi}${k1(k)}x\\sin nx\\,dx = \\frac{${2 * k}(-1)^{n+1}}{n}`)], `${k1(k)}x`);
    if (i === 1) return coefficient(`${k1(k)}\\lvert x\\rvert`, "a", n, n % 2 ? `-${4 * k}/(${n * n} pi)`.replace("(1 pi)", "pi") : "0", [say("Çift fonksiyon: ", "Even function: ") + M(`a_n = \\frac{2}{\\pi}\\int_0^{\\pi}${k1(k)}x\\cos nx\\,dx = \\frac{${2 * k}\\left((-1)^n-1\\right)}{\\pi n^2}`)], `${k}*abs`);
    return coefficient(`${k1(k)}x^2`, "a", n, `${4 * k * (n % 2 ? -1 : 1)}/${n * n}`, [say("Çift fonksiyon, iki kez kısmi integral: ", "Even function, by parts twice: ") + M(`a_n = \\frac{${4 * k}(-1)^n}{n^2}`)], `${k1(k)}x^2`);
  }),
  G("fourier", "Sabit terim", "The constant term", (r) => { const L = r.num(1, 4, 1), a = sg(r, -5, 5), b = r.num(-4, 5, 1), i = r.num(0, 1, 1); return i ? val(say(`f = ${a} (0 < x < ${L}), f = ${b} (−${L} < x < 0), periyot ${2 * L}. Sabit terim ${M("\\frac{a_0}{2}")}?`, `f = ${a} (0 < x < ${L}), f = ${b} (−${L} < x < 0), period ${2 * L}. The constant term ${M("\\frac{a_0}{2}")}?`), fr(a + b, 2), [say("f'nin bir periyottaki ortalaması.", "The mean of f over a period.")], "\\frac{a_0}{2}") : val(say(`${M(`f(x) = x^2, \\; -${L} \\lt x \\lt ${L}`)}, periyodik. Sabit terim ${M("\\frac{a_0}{2}")}?`, `${M(`f(x) = x^2, \\; -${L} \\lt x \\lt ${L}`)}, periodic. The constant term ${M("\\frac{a_0}{2}")}?`), fr(L * L, 3), [M(`\\frac{1}{${2 * L}}\\int_{-${L}}^{${L}}x^2\\,dx`)], "\\frac{a_0}{2}"); }),
  G("fourier", "Sıçramada değer", "The value at a jump", (r) => { const a = r.num(-6, 6, 1), b = r.num(-6, 6, 1); return val(say(`f sıçradığı noktada solda ${a}, sağda ${b} değerine yaklaşıyor. Fourier serisi orada kaça yakınsar?`, `At a jump f approaches ${a} from the left and ${b} from the right. What does its Fourier series converge to there?`), fr(a + b, 2), [say("İki yanın ortalaması.", "The mean of both sides.")]); }),
  C("fourier", [
    ["Tek bir fonksiyonun serisinde yalnız sinüsler vardır.", "The series of an odd function has only sines.", true, "aₙ = 0.", "aₙ = 0."], ["Sabit terim \\(a_0\\)'dır.", "The constant term is \\(a_0\\).", false, "a₀/2.", "a₀/2."], ["f'nin sıçradığı yerde seri ıraksar.", "The series diverges where f jumps.", false, "Ortalamaya yakınsar.", "It converges to the mean."],
    ["\\(\\int_{-\\pi}^{\\pi}\\sin2x\\cos3x\\,dx=0\\).", "\\(\\int_{-\\pi}^{\\pi}\\sin2x\\cos3x\\,dx=0\\).", true, "Diklik.", "Orthogonality."], ["\\(x^2\\cos x\\) çift fonksiyondur.", "\\(x^2\\cos x\\) is even.", true, "Çift × çift.", "Even × even."], ["Sürekli köşeli bir dalganın katsayıları, sıçrayan dalganınkinden yavaş küçülür.", "The coefficients of a continuous wave with corners shrink more slowly than those of a wave with jumps.", false, "Tersine: 1/n², 1/n'den hızlı.", "On the contrary: 1/n² is faster than 1/n."],
  ]),
];
function coefficient(show, kind, n, answer, steps, f) {
  return { ...val(say(`${M(`f(x) = ${show}, \\; -\\pi \\lt x \\lt \\pi`)}, ${M("2\\pi")} periyotlu. ${M(`${kind}_{${n}}`)}?`, `${M(`f(x) = ${show}, \\; -\\pi \\lt x \\lt \\pi`)} with period ${M("2\\pi")}. ${M(`${kind}_{${n}}`)}?`), answer, steps, `${kind}_{${n}}`), wave: { kind, n, f } };
}
