// Topics 15–24: equations of second and higher order
import { C, G, M, T, choose, form, fr, sg, t, val } from "../../../shared/js/calc/ask.js";
import { charPoly, general, lhs, roots, trial } from "../lib/ode.js";
import { ex, ivp, k1, sum } from "./kit.js";

const say = (tr, en) => t(tr, en), two = (r, lo, hi) => { const a = r.num(lo, hi, 1); let c = a; while (c === a) c = r.num(lo, hi, 1); return [a, c]; };
const eq2 = (b, c) => sum([1, "y''"], [b, "y'"], [c, "y"]);
/** One multiplication of polynomials given as lists, highest power first */
const times = (p, q) => { const o = Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { o[i + j] += a * b; })); return o; };
const differ = (right, list) => [...new Set(list)].filter((s) => s !== right);
export const HIGHER = [
  G("second-order", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const [a, c] = two(r, -4, 4), A = sg(r, -3, 4), B = sg(r, -3, 4), eq = eq2(-(a + c), a * c), poly = charPoly([1, -(a + c), a * c]);
    return ivp(`${eq} = 0`, [["y(0)", A + B], ["y'(0)", a * A + c * B]], sum([A, a === 0 ? "" : ex(a)], [B, c === 0 ? "" : ex(c)]), [M(`${poly} = 0 \\Rightarrow r = ${a},\\; ${c}`), M(`c_1+c_2 = ${A + B}, \\quad ${sum([a, "c_1"], [c, "c_2"]).replace(/c_(\d)/g, "c_$1")} = ${a * A + c * B}`)]);
  }),
  G("second-order", "Çözümden denkleme", "From the solution to the equation", (r) => {
    const [a, c] = two(r, -5, 5), E = (b, d) => M(`${eq2(b, d)} = 0`), right = E(-(a + c), a * c);
    return choose(r, say(`Genel çözümü ${M(`c_1${a === 0 ? "" : T(ex(a))}+c_2${c === 0 ? "" : T(ex(c))}`)} olan denklem?`, `The equation whose general solution is ${M(`c_1${a === 0 ? "" : T(ex(a))}+c_2${c === 0 ? "" : T(ex(c))}`)}?`), undefined, right, differ(right, [E(a + c, a * c), E(-(a + c), -a * c), E(a * c, -(a + c)), E(a + c, -a * c), E(-(a - c), a * c), E(-(a + c) + 1, a * c)]), [M(`(r${a < 0 ? "+" : "-"}${Math.abs(a)})(r${c < 0 ? "+" : "-"}${Math.abs(c)}) = ${charPoly([1, -(a + c), a * c])}`)]);
  }),
  G("second-order", "Sınırlı kalmak", "Staying bounded", (r) => {
    const p = r.num(1, 4, 1), n = r.num(1, 4, 1), A = sg(r, -5, 5);
    return val(say(`${M(`${eq2(n - p, -p * n)} = 0, \\; y(0) = ${A}, \\; y'(0) = \\beta`)}. Çözümün ${M("x \\to \\infty")} için sıfıra gitmesini sağlayan β?`, `${M(`${eq2(n - p, -p * n)} = 0, \\; y(0) = ${A}, \\; y'(0) = \\beta`)}. Which β makes the solution go to zero as ${M("x \\to \\infty")}?`), String(-n * A), [M(`r = ${p},\\; ${-n}`), say(`${M(T(ex(p)))} terimi olmamalı: ${M(`y = ${k1(A)}${T(ex(-n))}`)}.`, `The term ${M(T(ex(p)))} must be missing: ${M(`y = ${k1(A)}${T(ex(-n))}`)}.`)], "\\beta");
  }),
  C("second-order", [
    ["\\(y''=9y\\) çözümleri \\(e^{\\pm3x}\\)'tir.", "The solutions of \\(y''=9y\\) are \\(e^{\\pm3x}\\).", true, "r² = 9.", "r² = 9."], ["İki çözümün toplamı homogen lineer denklemin çözümüdür.", "The sum of two solutions solves the homogeneous linear equation.", true, "Üst üste koyma ilkesi.", "The superposition principle."], ["İki çözümün çarpımı da çözümdür.", "The product of two solutions is a solution too.", false, "Genellikle değildir.", "In general it is not."],
    ["Karakteristik polinomda y yerine 1 yazılır.", "In the characteristic polynomial y becomes 1.", true, "y → 1, y′ → r, y″ → r².", "y → 1, y′ → r, y″ → r²."], ["\\(y''+3y'=0\\) için tek kök −3'tür.", "The only root for \\(y''+3y'=0\\) is −3.", false, "r = 0 da var: sabitler çözümdür.", "There is r = 0 as well: constants are solutions."], ["İki kök de negatifse her çözüm sıfıra gider.", "If both roots are negative, every solution goes to zero.", true, "İki üstel de söner.", "Both exponentials die out."],
  ]),

  G("wronskian", "Wronskian hesaplayın", "Compute the Wronskian", (r) => {
    const [a, c] = two(r, -3, 4), n = r.num(1, 3, 1), k = r.num(1, 5, 1), [f, g, w] = r.pick([[ex(a), ex(c), sum([c - a, a + c === 0 ? "" : ex(a + c)])], [`cos(${k1(k)}x)`, `sin(${k1(k)}x)`, String(k)], [`x^${n}`, `x^${n + 2}`, `2x^${2 * n + 1}`], [ex(k), `x${ex(k)}`, ex(2 * k)], ["x", ex(k), `(${k1(k)}x-1)${ex(k)}`]]);
    return form(say(`${M(`W(${T(f)},\\; ${T(g)})`)}?`, `${M(`W(${T(f)},\\; ${T(g)})`)}?`), w, [M("W = y_1y_2'-y_1'y_2")], "W");
  }),
  G("wronskian", "Abel formülü", "Abel's formula", (r) => {
    const a = r.num(1, 5, 1), W0 = r.num(2, 7, 1);
    if (r.num(0, 1, 1)) return form(say(`${M(`y''+${k1(a)}y'+q(x)y = 0`)} için ${M(`W(0) = ${W0}`)}. ${M("W(x)")}?`, `${M(`y''+${k1(a)}y'+q(x)y = 0`)} with ${M(`W(0) = ${W0}`)}. ${M("W(x)")}?`), `${W0}${ex(-a)}`, [M("W = Ce^{-\\int p\\,dx}")], "W");
    return form(say(`${M(`x^2y''+${k1(a)}xy'+q(x)y = 0`)} için ${M(`W(1) = ${W0}`)}. ${M("W(x)")}? (x > 0)`, `${M(`x^2y''+${k1(a)}xy'+q(x)y = 0`)} with ${M(`W(1) = ${W0}`)}. ${M("W(x)")}? (x > 0)`), `${W0}/x^${a}`, [M(`p = \\frac{${a}}{x}, \\quad W = Cx^{-${a}}`)], "W");
  }),
  C("wronskian", [
    ["W bir noktada sıfır değilse iki fonksiyon bağımsızdır.", "If W is not zero at one point, the two functions are independent.", true, "Bağımlı olsalardı W her yerde 0 olurdu.", "If they were dependent, W would be 0 everywhere."], ["Aynı lineer denklemin iki çözümünde W ya hep 0'dır ya hiç.", "For two solutions of the same linear equation W is always 0 or never.", true, "Abel: W = C exp(−∫p dx).", "Abel: W = C exp(−∫p dx)."], ["\\(e^x\\) ile \\(5e^x\\) bir temel küme oluşturur.", "\\(e^x\\) and \\(5e^x\\) form a fundamental set.", false, "Biri ötekinin katı.", "One is a multiple of the other."],
    ["\\(\\sin2x\\) ile \\(\\sin x\\cos x\\) bağımsızdır.", "\\(\\sin2x\\) and \\(\\sin x\\cos x\\) are independent.", false, "sin 2x = 2 sin x cos x.", "sin 2x = 2 sin x cos x."], ["\\(y''+q(x)y=0\\) için W sabittir.", "For \\(y''+q(x)y=0\\) W is constant.", true, "p = 0.", "p = 0."], ["Sıralamayı değiştirmek W'nin işaretini değiştirir.", "Swapping the functions changes the sign of W.", true, "Determinantın iki sütunu yer değiştirir.", "Two columns of the determinant change places."],
  ]),

  G("complex-roots", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const a = r.num(-3, 2, 1), w = r.num(1, 4, 1), A = sg(r, -4, 4), B = sg(r, -3, 3), inside = sum([A, `cos(${k1(w)}x)`], [B, `sin(${k1(w)}x)`]);
    return ivp(`${eq2(-2 * a, a * a + w * w)} = 0`, [["y(0)", A], ["y'(0)", a * A + w * B]], a === 0 ? inside : `${ex(a)}*(${inside})`, [M(`r = ${a === 0 ? "" : a}\\pm ${k1(w)}i`), M(`c_1 = ${A}, \\quad ${a === 0 ? "" : `${a}\\cdot(${A})+`}${k1(w)}c_2 = ${a * A + w * B}`)]);
  }),
  G("complex-roots", "Kökleri okuyun", "Read the roots", (r) => {
    const a = r.num(-4, 4, 1), w = r.num(1, 5, 1), S = (x, y) => M(`${x === 0 ? "" : T(ex(x))}${x === 0 ? "" : "("}c_1\\cos ${k1(y)}x+c_2\\sin ${k1(y)}x${x === 0 ? "" : ")"}`), right = S(a, w);
    return choose(r, say(`${M(`${eq2(-2 * a, a * a + w * w)} = 0`)} genel çözümü?`, `The general solution of ${M(`${eq2(-2 * a, a * a + w * w)} = 0`)}?`), undefined, right, differ(right, [S(-a, w), S(2 * a, w), S(a, 2 * w), S(w, Math.abs(a) || 7), S(a, w + 1), S(a + 1, w)]), [M(`r = \\frac{${2 * a}\\pm\\sqrt{${-4 * w * w}}}{2} = ${a === 0 ? "" : a}\\pm ${k1(w)}i`)]);
  }),
  G("complex-roots", "Genlik", "The amplitude", (r) => { const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [1, 1, "sqrt(2)"], [1, 2, "sqrt(5)"], [2, 3, "sqrt(13)"], [1, 3, "sqrt(10)"]]), w = r.num(1, 5, 1), s = r.pick([1, -1]); return val(say(`${M(T(sum([p, `cos(${k1(w)}x)`], [s * q, `sin(${k1(w)}x)`])))} salınımının genliği?`, `The amplitude of ${M(T(sum([p, `cos(${k1(w)}x)`], [s * q, `sin(${k1(w)}x)`])))}?`), String(h), [M(`R = \\sqrt{${p}^2+${q}^2}`)], "R"); }),
  C("complex-roots", [
    ["\\(y''+4y'+5y=0\\) çözümleri salınarak söner.", "Solutions of \\(y''+4y'+5y=0\\) oscillate and die out.", true, "r = −2 ± i.", "r = −2 ± i."], ["Gerçel katsayılı bir denklemde karmaşık kökler eşlenik çiftler hâlinde gelir.", "With real coefficients complex roots come in conjugate pairs.", true, "Bu yüzden kosinüs ile sinüs birlikte gelir.", "That is why a cosine comes with a sine."], ["β salınımın genliğini verir.", "β gives the amplitude of the oscillation.", false, "Açısal hızını verir.", "It gives the angular speed."],
    ["\\(y''-4y=0\\) salınır.", "\\(y''-4y=0\\) oscillates.", false, "r = ±2 gerçel.", "r = ±2 is real."], ["α > 0 ise salınım büyür.", "If α > 0 the oscillation grows.", true, "Zarf \\(e^{\\alpha x}\\).", "The envelope is \\(e^{\\alpha x}\\)."], ["\\(e^{i\\pi}=1\\).", "\\(e^{i\\pi}=1\\).", false, "cos π = −1.", "cos π = −1."],
  ]),

  G("repeated-roots", "Başlangıç değer problemi", "Initial value problem", (r) => { const a = sg(r, -4, 4), A = sg(r, -5, 5), B = sg(r, -4, 4); return ivp(`${eq2(-2 * a, a * a)} = 0`, [["y(0)", A], ["y'(0)", a * A + B]], `(${sum([A, ""], [B, "x"])})${ex(a)}`, [M(`r = ${a},\\; ${a}: \\quad y = (c_1+c_2x)${T(ex(a))}`), M(`c_1 = ${A}, \\quad ${k1(a)}c_1+c_2 = ${a * A + B}`)]); }),
  G("repeated-roots", "İkinci çözüm", "The second solution", (r) => {
    const n = r.num(1, 4, 1), m = r.num(1, 4, 1), a = sg(r, -4, 4), [eq, y1, y2] = r.pick([[`${eq2(-2 * a, a * a)} = 0`, ex(a), `x${ex(a)}`], [`x^2y''+${k1(2 * m)}xy'${m * m + m === 0 ? "" : ""}+${m * m - m}y = 0`.replace("+0y", ""), `x^(-${m})`, `x^(1-${m})`], [`x^2y''-${2 * n - 1 === 1 ? "" : 2 * n - 1}xy'+${k1(n * n)}y = 0`, n === 1 ? "x" : `x^${n}`, `${n === 1 ? "x" : `x^${n}`} ln(x)`]]);
    if (y1 === "x^(-1)" && y2 === "x^(1-1)") return choose(r, say(`${M("xy''+2y' = 0")}, ${M("y_1 = \\frac1x")}. Bağımsız ikinci çözüm?`, `${M("xy''+2y' = 0")}, ${M("y_1 = \\frac1x")}. An independent second solution?`), undefined, M("1"), ["\\ln x", "x", "\\frac{1}{x^2}", "\\frac{\\ln x}{x}"].map(M), [M("v''=0"), M("y_2 = x\\cdot\\tfrac1x")]);
    const R = y2, W = [`x^2${y1}`, `${y1}*(1+x)`, `x${ex(a + 1)}`, `ln(x)${ex(a)}`].map((s) => M(T(s)));
    return choose(r, say(`${M(eq)}, ${M(`y_1 = ${T(y1)}`)}. Bağımsız ikinci çözüm? (x > 0)`, `${M(eq)}, ${M(`y_1 = ${T(y1)}`)}. An independent second solution? (x > 0)`), undefined, M(T(R)), differ(M(T(R)), W), [M("y_2 = y_1\\int\\frac{e^{-\\int p\\,dx}}{y_1^2}\\,dx")]);
  }),
  C("repeated-roots", [
    ["Δ = 0 ise iki çözüm \\(e^{rx}\\) ve \\(xe^{rx}\\)'tir.", "If Δ = 0 the two solutions are \\(e^{rx}\\) and \\(xe^{rx}\\).", true, "v″ = 0.", "v″ = 0."], ["\\(xe^{-2x}\\) sonunda sonsuza gider.", "\\(xe^{-2x}\\) finally goes to infinity.", false, "Üstel, x'i yener: 0'a gider.", "The exponential beats x: it goes to 0."], ["Mertebe düşürme yalnız sabit katsayıda çalışır.", "Reduction of order works only for constant coefficients.", false, "Bir çözüm bilinen her lineer denklemde çalışır.", "It works for every linear equation with one known solution."],
    ["Mertebe düşürmede v'li terim hep yok olur.", "In reduction of order the term with v itself always vanishes.", true, "y₁ bir çözüm olduğu için.", "Because y₁ is a solution."], ["\\(y''+6y'+9y=0\\) çakışık köklüdür.", "\\(y''+6y'+9y=0\\) has a repeated root.", true, "(r + 3)².", "(r + 3)²."], ["Kritik sönümde kütle sonsuz kez salınır.", "With critical damping the mass oscillates for ever.", false, "Dengeyi en çok bir kez geçer.", "It passes the equilibrium at most once."],
  ]),

  G("undetermined", "Özel çözüm", "A particular solution", (r) => {
    const k = r.num(0, 3, 1);
    if (k === 0) { const [a, c] = two(r, -4, 4), s = r.pick([-2, -1, 1, 2, 3].filter((v) => v !== a && v !== c)), A = sg(r, -3, 3), P = (s - a) * (s - c); return part(`${eq2(-(a + c), a * c)} = ${T(`${k1(A * P)}${ex(s)}`)}`, `${eq2(-(a + c), a * c)} = ${k1(A * P)}${ex(s)}`, `${k1(A)}${ex(s)}`, [M(`y_p = A${T(ex(s))}`), M(`A\\cdot p(${s}) = ${k1(P)}A = ${A * P}`)]); }
    if (k === 1) { const w = r.num(1, 3, 1), q = r.pick([2, 3, 5, 6, 7, 8, 10].filter((v) => v !== w * w)), A = sg(r, -3, 3), n = A * (q - w * w); return part(`y''+${q}y = ${T(`${k1(n)}cos(${k1(w)}x)`)}`, `y''+${q}y = ${k1(n)}cos(${k1(w)}x)`, `${k1(A)}cos(${k1(w)}x)`, [M(`y_p = A\\cos ${k1(w)}x`), M(`A(${q}-${w * w}) = ${n}`)]); }
    if (k === 2) { const b = r.num(1, 4, 1), c = r.num(1, 5, 1), A = sg(r, -3, 3), B = r.num(-4, 4, 1), n0 = b * A + c * B; return part(`${eq2(b, c)} = ${T(sum([c * A, "x"], [n0, ""]))}`, `${eq2(b, c)} = ${sum([c * A, "x"], [n0, ""])}`, sum([A, "x"], [B, ""]), [M("y_p = Ax+B"), M(`${k1(c)}A = ${c * A}, \\quad ${k1(b)}A+${k1(c)}B = ${n0}`)]); }
    const [a, c] = two(r, -4, 4), A = sg(r, -3, 3); return part(`${eq2(-(a + c), a * c)} = ${a === 0 ? A * (a - c) : T(`${k1(A * (a - c))}${ex(a)}`)}`, `${eq2(-(a + c), a * c)} = ${a === 0 ? A * (a - c) : `${k1(A * (a - c))}${ex(a)}`}`, a === 0 ? `${k1(A)}x` : `${k1(A)}x${ex(a)}`, [say(`${M(`r = ${a}`)} bir köktür: tahmin x ile çarpılır.`, `${M(`r = ${a}`)} is a root: multiply the guess by x.`), M(`A(${a}-(${c})) = ${A * (a - c)}`)]);
  }),
  G("undetermined", "Doğru biçim", "The right form", (r) => {
    const [a, c] = two(r, -3, 3), rep = r.num(0, 1, 1), coefs = rep ? [1, -2 * a, a * a] : [1, -(a + c), a * c], list = roots(coefs), g = r.pick([{ alpha: a, degree: 0 }, { alpha: a, degree: 1 }, { alpha: 0, degree: 2 }, { alpha: a, beta: 2 }, { alpha: 0, beta: 3 }]), { s, text } = trial(list, g), side = `${g.degree ? (g.degree === 1 ? "x" : "x^2") : ""}${g.alpha ? T(ex(g.alpha)) : ""}${g.beta ? `\\sin ${g.beta}x` : ""}` || "5", none = [{ re: 77, im: 0, times: 1 }], W = [trial(none, g).text, s < 2 ? trial([{ re: g.alpha, im: g.beta ?? 0, times: s + 1 }], g).text : null, trial(none, { ...g, degree: (g.degree ?? 0) + 1 }).text, trial([{ re: g.alpha, im: g.beta ?? 0, times: 3 }], g).text, g.beta ? `A${g.alpha ? T(ex(g.alpha)) : ""}\\sin ${g.beta}x` : `A${side === "5" ? "" : side}+B`].filter(Boolean);
    return choose(r, say(`${M(`${lhs(coefs)} = ${side}`)} için özel çözümün biçimi?`, `The form of a particular solution for ${M(`${lhs(coefs)} = ${side}`)}?`), undefined, M(text), differ(text, W).map(M), [M(`r = ${list.map((q) => q.re).join(",\\; ")}${rep ? `\\;(\\times2)` : ""}`), s ? say(`Çakışma: ${M(s === 1 ? "x" : "x^2")} ile çarpılır.`, `Overlap: multiply by ${M(s === 1 ? "x" : "x^2")}.`) : say("Çakışma yok.", "No overlap.")]);
  }),
  C("undetermined", [
    ["Sağ yanda yalnız sin varsa tahminde cos da bulunmalıdır.", "If the right side has only a sine, the guess still needs a cosine.", true, "Türev biri ötekine çevirir.", "Differentiating turns one into the other."], ["\\(\\tan x\\) için belirsiz katsayılar kullanılır.", "Undetermined coefficients work for \\(\\tan x\\).", false, "Türevleri sonlu bir aile değil.", "Its derivatives are not a finite family."], ["\\(y''-y=e^x\\) için \\(y_p=Ae^x\\).", "For \\(y''-y=e^x\\), \\(y_p=Ae^x\\).", false, "r = 1 kök: Axeˣ.", "r = 1 is a root: Axeˣ."],
    ["\\(y''+y'=x\\) için tahmin \\(x(Ax+B)\\)'dir.", "For \\(y''+y'=x\\) the guess is \\(x(Ax+B)\\).", true, "Sabitler homogen çözüm.", "Constants solve the homogeneous equation."], ["Başlangıç koşulları yalnız homogen kısma uygulanır.", "Initial conditions apply to the homogeneous part only.", false, "Toplama: \\(y_h+y_p\\).", "To the sum: \\(y_h+y_p\\)."], ["Sağ yan iki terimin toplamıysa özel çözümler ayrı ayrı bulunup toplanır.", "If the right side is a sum, find particular solutions separately and add them.", true, "Lineerlik.", "Linearity."],
  ]),

  G("variation", "u₁′ ve u₂′", "u₁′ and u₂′", (r) => {
    const k = r.num(1, 4, 1), w = r.num(1, 2, 1), [eq, y1, y2, g, u1, u2, W] = r.pick([[`y''+${k1(w * w)}y = ${k}\\sec ${k1(w)}x`, `cos(${k1(w)}x)`, `sin(${k1(w)}x)`, `${k}sec(${k1(w)}x)`, `-${fr(k, w)}*tan(${k1(w)}x)`, fr(k, w), w], [`y''-2y'+y = \\frac{${k1(k)}e^x}{x}`.replace("{e", "{e"), "e^x", "x e^x", "", String(-k), `${k}/x`, "e^{2x}"], [`y''-y = ${k}`, "e^x", "e^(-x)", "", `${fr(k, 2)}*e^(-x)`, `-${fr(k, 2)}*e^x`, -2]]), first = r.num(0, 1, 1), ans = first ? u1 : u2;
    void g;
    return form(say(`${M(eq)}, ${M(`y_1 = ${T(y1)}, \\; y_2 = ${T(y2)}`)}. ${M(first ? "u_1'" : "u_2'")}?`, `${M(eq)}, ${M(`y_1 = ${T(y1)}, \\; y_2 = ${T(y2)}`)}. ${M(first ? "u_1'" : "u_2'")}?`), ans, [M(`W = ${W}`), M(first ? "u_1' = -\\frac{y_2\\,g}{W}" : "u_2' = \\frac{y_1\\,g}{W}")], first ? "u_1'" : "u_2'");
  }),
  G("variation", "g(x) hangisi?", "Which is g(x)?", (r) => { const a = r.num(2, 6, 1), m = r.num(3, 5, 1); const [eq, g] = r.pick([[`x^2y''-2xy'+2y = ${a}x^${m}`, m === 3 ? `${a}x` : `${a}x^${m - 2}`], [`${a}y''+${a}y = \\tan x`, `tan(x)/${a}`], [`xy''-(x+1)y'+y = ${a}x^2`, `${a}x`], [`(x^2+1)y''-2xy'+2y = ${a}(x^2+1)^2`, `${a}(x^2+1)`]]); return form(say(`${M(eq)} için parametrelerin değişimi formülüne giren ${M("g(x)")}?`, `The ${M("g(x)")} that goes into variation of parameters for ${M(eq)}?`), g, [say("y″'nün katsayısı 1 olmalı: bölün.", "The coefficient of y″ must be 1: divide.")], "g"); }),
  G("variation", "Özel çözüm", "A particular solution", (r) => { const k = r.num(1, 5, 1), n = r.pick([[`y''-2y'+y = \\frac{${k1(2 * k)}e^x}{x^3}`, `y''-2y'+y = ${2 * k}e^x/x^3`, `${k1(k)}e^x/x`, ["u_1' = -\\frac{2}{x^2}, \\quad u_2' = \\frac{2}{x^3}", 1]], [`x^2y''-2xy'+2y = ${2 * k}x^3`, `x^2 y''-2x y'+2y = ${2 * k}x^3`, `${k1(k)}x^3`, ["y_1 = x,\\; y_2 = x^2,\\; W = x^2", 0]]]); return part(n[0], n[1], n[2], [M(n[3][0].replace(/\\frac\{2\}/g, `\\frac{${2 * k}}`)), M("y_p = u_1y_1+u_2y_2")]); }),
  C("variation", [
    ["Yöntem sabit katsayı gerektirmez.", "The method does not need constant coefficients.", true, "y₁ ve y₂ bilinsin yeter.", "It is enough to know y₁ and y₂."], ["\\(u_1'y_1+u_2'y_2=g\\).", "\\(u_1'y_1+u_2'y_2=g\\).", false, "Bu toplam 0; türevlisi g'dir.", "This sum is 0; the one with derivatives is g."], ["u₁ ve u₂'deki integral sabitleri özel çözüm için atılabilir.", "The constants of integration in u₁, u₂ may be dropped for a particular solution.", true, "Yalnız homogen çözüm eklerler.", "They only add a homogeneous solution."],
    ["\\(y''+y=\\sec x\\) belirsiz katsayılarla çözülür.", "\\(y''+y=\\sec x\\) is solved by undetermined coefficients.", false, "sec'in türev ailesi sonsuz.", "sec has an infinite family of derivatives."], ["W işareti yanlışsa \\(y_p\\)'nin işareti de değişir.", "If W has the wrong sign, so has \\(y_p\\).", true, "İki u′ de W'ye bölünür.", "Both u′ are divided by W."], ["Yöntem yalnız g(x) = 0 iken çalışır.", "The method works only when g(x) = 0.", false, "Tam tersine, g ≠ 0 için.", "On the contrary: it is for g ≠ 0."],
  ]),

  G("cauchy-euler", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const k = r.num(0, 2, 1), A = sg(r, -3, 4), B = sg(r, -3, 4), pw = (n) => (n === 0 ? "" : n === 1 ? "x" : n < 0 ? `(1/x${n === -1 ? "" : `^${-n}`})` : `x^${n}`), E = (b, c) => `${sum([1, "x^2 y''"], [b, "x y'"], [c, "y"])} = 0`;
    if (k === 0) { const [a, c] = two(r, -3, 4); return ivp(E(1 - a - c, a * c), [["y(1)", A + B], ["y'(1)", a * A + c * B]], sum([A, pw(a)], [B, pw(c)]), [M(`r(r-1)${sum([1 - a - c, "r"], [a * c, ""]).replace(/^(?!-)/, "+")} = 0`), M(`r = ${a},\\; ${c}`)]); }
    if (k === 1) { const a = r.pick([-2, -1, 1, 2, 3]); return ivp(E(1 - 2 * a, a * a), [["y(1)", A], ["y'(1)", a * A + B]], `(${sum([A, ""], [B, "ln(x)"])})*${pw(a)}`, [M(`r = ${a},\\; ${a}: \\quad y = x^{${a}}(c_1+c_2\\ln x)`)]); }
    const w = r.num(1, 3, 1); return ivp(E(1, w * w), [["y(1)", A], ["y'(1)", B * w]], sum([A, `cos(${k1(w)}ln(x))`], [B, `sin(${k1(w)}ln(x))`]), [M(`r^2+${w * w} = 0, \\quad r = \\pm ${k1(w)}i`), M(`y = c_1\\cos(${k1(w)}\\ln x)+c_2\\sin(${k1(w)}\\ln x)`)]);
  }),
  G("cauchy-euler", "v = ln x", "v = ln x", (r) => { const b = sg(r, -5, 6), c = sg(r, -6, 6), D = (p) => M(`${sum([1, "Y''"], [p, "Y'"], [c, "Y"])} = 0`), right = D(b - 1); return choose(r, say(`${M(`${sum([1, "x^2y''"], [b, "xy'"], [c, "y"])} = 0`)}, ${M("v = \\ln x")} ile hangi denkleme döner?`, `What does ${M(`${sum([1, "x^2y''"], [b, "xy'"], [c, "y"])} = 0`)} become with ${M("v = \\ln x")}?`), undefined, right, differ(right, [D(b), D(b + 1), D(1 - b), D(-b), D(b + 2)]), [M("x^2y'' = Y''-Y', \\quad xy' = Y'")]); }),
  C("cauchy-euler", [
    ["\\(x^2y''+xy'+y=0\\) çözümleri \\(\\cos(\\ln x),\\sin(\\ln x)\\)'tir.", "The solutions of \\(x^2y''+xy'+y=0\\) are \\(\\cos(\\ln x),\\sin(\\ln x)\\).", true, "r² + 1 = 0.", "r² + 1 = 0."], ["İndis denklemi \\(r^2+br+c=0\\)'dır.", "The equation for r is \\(r^2+br+c=0\\).", false, "r² + (b − 1)r + c = 0.", "r² + (b − 1)r + c = 0."], ["Çakışık kökte ln x çarpanı gelir.", "For a double root a factor ln x appears.", true, "v = ln x dilinde v çarpanı.", "In the language of v = ln x it is a factor v."],
    ["\\(x^2y''+3y'+y=0\\) bir Cauchy–Euler denklemidir.", "\\(x^2y''+3y'+y=0\\) is a Cauchy–Euler equation.", false, "y′'nün katsayısı x'li olmalı.", "The coefficient of y′ must contain x."], ["\\(xy''+y'=0\\), x ile çarpılınca Cauchy–Euler olur.", "\\(xy''+y'=0\\) becomes Cauchy–Euler after multiplying by x.", true, "x²y″ + xy′ = 0.", "x²y″ + xy′ = 0."], ["x = 0'da da çözüm güvence altındadır.", "A solution is guaranteed at x = 0 too.", false, "x²'nin kökü: tekil nokta.", "x² is zero there: a singular point."],
  ]),

  G("higher-order", "Köklerden genel çözüm", "From roots to the general solution", (r) => {
    const a = sg(r, -3, 3), w = r.num(1, 3, 1), p = r.num(-2, 2, 1), t2 = r.num(2, 3, 1), R = r.pick([[{ re: 0, im: 0, times: t2 }, { re: a, im: 0, times: 1 }], [{ re: a, im: 0, times: 2 }, { re: 0, im: w, times: 1 }], [{ re: p, im: w, times: 2 }], [{ re: a, im: 0, times: 1 }, { re: p, im: w, times: 1 }], [{ re: 0, im: 0, times: 1 }, { re: a, im: 0, times: t2 }]]), show = (l) => M(l.flatMap((q) => Array(q.times).fill(q.im ? `${q.re || ""}\\pm ${k1(q.im)}i` : String(q.re))).join(",\\; ")), g = (l) => M(`y = ${general(l)}`), ch = (f) => R.map(f), right = g(R);
    return choose(r, say(`Karakteristik kökler ${show(R)}. Genel çözüm?`, `The characteristic roots are ${show(R)}. The general solution?`), undefined, right, differ(right, [g(ch((q) => ({ ...q, times: 1 }))), g(ch((q) => ({ ...q, re: -q.re }))), g(ch((q) => (q.im ? { re: q.im, im: Math.abs(q.re) || 4, times: q.times } : { ...q, times: q.times + 1 }))), g(ch((q) => ({ ...q, re: q.re + 1 }))), g(ch((q) => (q.im ? { ...q, im: q.im + 1 } : { ...q, re: q.re - 1 }))), g(ch((q) => ({ ...q, re: q.re - 2 })))]), [say("Kök m katlı ise 1, x, …, x^{m−1} ile çarpılır.".replace("x^{m−1}", M("x^{m-1}")), "A root of multiplicity m is multiplied by 1, x, …, x^{m−1}.".replace("x^{m−1}", M("x^{m-1}")))]);
  }),
  G("higher-order", "Üçüncü mertebe", "Order three", (r) => {
    const z = r.num(-3, 3, 1); let [a, c] = two(r, -3, 3); while (a === z || c === z) [a, c] = two(r, -3, 3); const S = [z, a, c].sort((p, q) => p - q), poly = times(times([1, -z], [1, -a]), [1, -c]);
    return val(say(`${M(`${lhs(poly)} = 0`)} denkleminin bir çözümü ${M(z === 0 ? "1" : T(ex(z)))}. En büyük karakteristik kök?`, `One solution of ${M(`${lhs(poly)} = 0`)} is ${M(z === 0 ? "1" : T(ex(z)))}. The largest characteristic root?`), String(S[2]), [say(`Polinomu ${M(z === 0 ? "r" : `r${z < 0 ? "+" : "-"}${Math.abs(z)}`)}'e bölün.`.replace("'e bölün", " ile bölün"), `Divide the polynomial by ${M(z === 0 ? "r" : `r${z < 0 ? "+" : "-"}${Math.abs(z)}`)}.`), M(`r = ${S.join(",\\; ")}`)], "r_{\\max}");
  }),
  G("higher-order", "Kaç sabit?", "How many constants?", (r) => { const a = sg(r, -4, 4), m = r.num(1, 3, 1), n = r.num(1, 3, 1), k = r.num(1, 2, 1), w = r.num(1, 4, 1); return val(say(`Karakteristik polinom ${M(`r^{${m}}(r${a < 0 ? "+" : "-"}${Math.abs(a)})^{${n}}(r^2+${w * w})^{${k}}`.replaceAll("^{1}", ""))}. Genel çözümde kaç sabit vardır?`, `The characteristic polynomial is ${M(`r^{${m}}(r${a < 0 ? "+" : "-"}${Math.abs(a)})^{${n}}(r^2+${w * w})^{${k}}`.replaceAll("^{1}", ""))}. How many constants are in the general solution?`), String(m + n + 2 * k), [say("Polinomun derecesi kadar.", "As many as the degree.")], `${m}+${n}+2\\cdot ${k}`); }),
  C("higher-order", [
    ["\\(y^{(4)}-y=0\\) kökleri ±1, ±i'dir.", "The roots for \\(y^{(4)}-y=0\\) are ±1, ±i.", true, "(r² − 1)(r² + 1).", "(r² − 1)(r² + 1)."], ["\\(y'''=0\\) çözümü \\(c_1+c_2x+c_3x^2\\).", "The solution of \\(y'''=0\\) is \\(c_1+c_2x+c_3x^2\\).", true, "r = 0 üç katlı.", "r = 0 three times."], ["İki katlı ±2i dört sabit verir.", "±2i with multiplicity two gives four constants.", true, "cos 2x, sin 2x ve x ile çarpılmışları.", "cos 2x, sin 2x and both times x."],
    ["Tek dereceli gerçel bir polinomun gerçel kökü olmayabilir.", "A real polynomial of odd degree may have no real root.", false, "En az bir gerçel kökü vardır.", "It has at least one real root."], ["\\(r^3-8=0\\) üç katlı kök 2 verir.", "\\(r^3-8=0\\) gives 2 as a triple root.", false, "2 ve iki karmaşık kök.", "2 and two complex roots."], ["Beşinci mertebe için beş başlangıç koşulu gerekir.", "Order five needs five initial conditions.", true, "y'den y⁗'ye.", "From y to its fourth derivative."],
  ]),

  G("higher-nonhomogeneous", "Doğru biçim", "The right form", (r) => {
    const m = r.num(1, 2, 1), a = sg(r, -2, 2), w = r.num(1, 2, 1), [poly, list, g, side] = r.pick([[times(m === 1 ? [1, 0] : [1, 0, 0], [1, -a]), [{ re: 0, im: 0, times: m }, { re: a, im: 0, times: 1 }], { alpha: 0, degree: 1 }, "x"], [times([1, 0], [1, -2 * a, a * a]), [{ re: 0, im: 0, times: 1 }, { re: a, im: 0, times: 2 }], { alpha: a, degree: 0 }, T(ex(a))], [times([1, 0, w * w], [1, -a]), [{ re: a, im: 0, times: 1 }, { re: 0, im: w, times: 1 }], { alpha: 0, beta: w }, `\\cos ${k1(w)}x`], [times(m === 1 ? [1, 0] : [1, 0, 0], [1, 0, w * w]), [{ re: 0, im: 0, times: m }, { re: 0, im: w, times: 1 }], { alpha: 0, degree: 0 }, "6"]]), { s, text } = trial(list, g), lift = (k) => trial(k === 0 ? [] : [{ re: g.alpha, im: g.beta ?? 0, times: k }], g).text;
    return choose(r, say(`${M(`${lhs(poly)} = ${side}`)} için özel çözümün biçimi?`, `The form of a particular solution for ${M(`${lhs(poly)} = ${side}`)}?`), undefined, M(text), differ(text, [lift(0), lift(1), lift(2), lift(3), lift(4)]).map(M), [say(`Sağ yanın kökü ${s} katlı: ${M(s === 0 ? "x^0" : s === 1 ? "x" : `x^${s}`)} ile çarpılır.`, `The root of the right side has multiplicity ${s}: multiply by ${M(s === 0 ? "x^0" : s === 1 ? "x" : `x^${s}`)}.`)]);
  }),
  G("higher-nonhomogeneous", "Özel çözüm", "A particular solution", (r) => {
    const k = r.num(1, 4, 1), a = r.pick([2, 3, -1, -2]), v = r.num(0, 2, 1);
    if (v === 0) return part(`${sum([1, "y'''"], [-a, "y''"])} = ${-2 * a * k}`, `${sum([1, "y'''"], [-a, "y''"])} = ${-2 * a * k}`, `${k1(k)}x^2`, [say("0 iki katlı kök: " + M("y_p = Ax^2") + ".", "0 is a double root: " + M("y_p = Ax^2") + "."), M(`${-2 * a}A = ${-2 * a * k}`)]);
    if (v === 1) { const P = a ** 4 - 1; return part(`y^{(4)}-y = ${T(`${k * P}${ex(a)}`)}`, `y''''-y = ${k * P}${ex(a)}`, `${k1(k)}${ex(a)}`, a === -1 ? [] : [M(`A(${a}^4-1) = ${k * P}`.replace(/\((-\d)\^4/, "(($1)^4"))]); }
    return part(`y'''+y' = ${T(`${2 * k}cos(2x)`)}`, `y'''+y' = ${2 * k}cos(2x)`, `-${fr(k, 3)}*sin(2x)`, [M("y_p = A\\cos 2x+B\\sin 2x"), M(`-6B = ${2 * k}, \\quad A = 0`)]);
  }),
  G("higher-nonhomogeneous", "Yok edici", "The annihilator", (r) => {
    const a = sg(r, -4, 4), w = r.num(1, 4, 1), D = (s) => M(s.replace("D-0", "D")), f = `(D${a < 0 ? "+" : "-"}${Math.abs(a)})`, [g, right, wrong] = r.pick([[`x${T(ex(a))}`, `${f}^2`, [f, `D${f}`, `D^2${f}`, `(D^2${a < 0 ? "+" : "-"}${Math.abs(a)})`]], [`\\sin ${k1(w)}x`, `D^2+${w * w}`, [`D^2-${w * w}`, `D+${w}`, `(D^2+${w * w})^2`, `D^2+${w === 1 ? 7 : w}`]], ["x^2", "D^3", ["D^2", "D", "(D-2)", "D^2-1"]], [`x+${T(ex(a))}`, `D^2${f}`, [`D${f}`, `${f}^2`, `D^2+${f}`, `D^3${f}`]]]);
    return choose(r, say(`${M(g)} fonksiyonunu sıfırlayan en düşük dereceli operatör?`, `The operator of lowest degree that turns ${M(g)} into zero?`), undefined, D(right), wrong.map(D), [say("Sağ yanın köklerini yazın.", "Write down the roots of the right side.")]);
  }),
  C("higher-nonhomogeneous", [
    ["(D − 2)(D + 1) ile (D + 1)(D − 2) aynıdır (sabit katsayıda).", "(D − 2)(D + 1) equals (D + 1)(D − 2) for constant coefficients.", true, "Sabit katsayılı operatörler yer değiştirir.", "Operators with constant coefficients commute."], ["\\((D-2)e^{2x}=0\\).", "\\((D-2)e^{2x}=0\\).", true, "2e²ˣ − 2e²ˣ.", "2e²ˣ − 2e²ˣ."], ["Sağ yanın kökü üç katlıysa tahmin x ile çarpılır.", "If the root of the right side is triple, the guess is multiplied by x.", false, "x³ ile.", "By x³."],
    ["\\(y'''=e^{x}\\) için \\(y_p=e^x\\).", "\\(y_p=e^x\\) for \\(y'''=e^{x}\\).", true, "Üç kez türevi yine eˣ.", "Its third derivative is eˣ again."], ["n. mertebede parametrelerin değişimi n tane u′ ister.", "In order n variation of parameters needs n functions u′.", true, "n denklem, n bilinmeyen.", "n equations, n unknowns."], ["\\((D^2+1)\\) operatörü \\(x\\)'i sıfırlar.", "\\((D^2+1)\\) turns \\(x\\) into zero.", false, "Sonuç x.", "The result is x."],
  ]),

  G("vibrations", "Serbest titreşim", "Free vibration", (r) => {
    const w = r.num(1, 5, 1), m = r.num(1, 4, 1), k = m * w * w, A = sg(r, -4, 4), B = r.num(-3, 3, 1), v = r.num(0, 1, 1);
    if (v) return val(say(`m = ${m} kg, k = ${k} N/m, sönüm yok. Periyot?`, `m = ${m} kg, k = ${k} N/m, no damping. The period?`), `2pi/${w}`, [M(`\\omega_0 = \\sqrt{\\frac{${k}}{${m}}} = ${w}`)], "T");
    return ivp(`${k1(m)}y''+${k1(k)}y = 0`, [["y(0)", A], ["y'(0)", B * w]], sum([A, `cos(${k1(w)}t)`], [B, `sin(${k1(w)}t)`]), [M(`\\omega_0 = ${w}`), M(`c_2 = \\frac{${B * w}}{${w}}`)], "t");
  }),
  G("vibrations", "Kritik sönüm", "Critical damping", (r) => { const m = r.pick([1, 2, 4]), w = r.num(1, 5, 1), k = m * w * w; return val(say(`m = ${m}, k = ${k}. Kritik sönüm için γ?`, `m = ${m}, k = ${k}. γ for critical damping?`), String(2 * m * w), [M(`\\gamma^2 = 4mk = ${4 * m * k}`)], "\\gamma"); }),
  G("vibrations", "Rezonans", "Resonance", (r) => {
    const w = r.num(1, 5, 1), F0 = 2 * w * r.num(1, 3, 1), A = F0 / (2 * w);
    if (r.num(0, 1, 1)) return ivp(`y''+${k1(w * w)}y = ${F0}cos(${k1(w)}t)`, [["y(0)", 0], ["y'(0)", 0]], `${k1(A)}t sin(${k1(w)}t)`, [say(`Kuvvet doğal frekansta: ${M(`y_p = t(A\\cos ${k1(w)}t+B\\sin ${k1(w)}t)`)}.`, `The force has the natural frequency: ${M(`y_p = t(A\\cos ${k1(w)}t+B\\sin ${k1(w)}t)`)}.`), M(`${2 * w}B = ${F0}, \\quad A = 0`)], "t");
    const O = (x) => M(`\\cos ${k1(x)}t`); return choose(r, say(`${M(`y''+${k1(w * w)}y = F(t)`)}. Hangi kuvvet genliği sınırsız büyütür?`, `${M(`y''+${k1(w * w)}y = F(t)`)}. Which force makes the amplitude grow without bound?`), undefined, O(w), [O(w + 1), O(2 * w + 1 === w ? 9 : 2 * w + 1), O(w * w === w ? 7 : w * w + 1), M(T(ex(-w, "t"), "t"))], [M(`\\omega_0 = ${w}`)]);
  }),
  C("vibrations", [
    ["Az sönümde kütle dengeden sonsuz kez geçer.", "With weak damping the mass passes the equilibrium again and again.", true, "Kökler karmaşık.", "The roots are complex."], ["Aşırı sönüm dengeye en çabuk dönüştür.", "Overdamping gives the fastest return to equilibrium.", false, "Kritik sönüm.", "Critical damping does."], ["Sönümlü bir sistemde kalıcı hâl başlangıç koşullarına bağlıdır.", "In a damped system the steady state depends on the initial conditions.", false, "Başlangıcın izi söner.", "The trace of the start dies out."],
    ["Yay sabiti dört katına çıkarsa doğal frekans iki katına çıkar.", "If the spring constant is four times as large, the natural frequency doubles.", true, "ω₀ = √(k/m).", "ω₀ = √(k/m)."], ["Sönümlü rezonansta genlik sonsuza gider.", "With damping the amplitude at resonance is infinite.", false, "Büyük ama sonlu kalır.", "It is large but finite."], ["RLC devresinde direnç, sönümün karşılığıdır.", "In an RLC circuit the resistance plays the part of damping.", true, "R ↔ γ.", "R ↔ γ."],
  ]),
];
/** A particular solution: any one is right, because a homogeneous part may be added */
function part(show, eq, yp, steps) {
  const q = form(say(`${M(show)} için bir özel çözüm ${M("y_p")}? (Yalnız gereken terimler.)`, `A particular solution ${M("y_p")} of ${M(show)}? (Only the terms that are needed.)`), yp, steps, "y_p");
  return { ...q, check: { eq, y: yp, x: "x", conds: [] } };
}
