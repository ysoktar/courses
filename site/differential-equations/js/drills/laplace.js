// Topics 32–36: the Laplace transform. Every answer in s or t comes with its partner, so that the tests can integrate.
import { C, G, M, T, choose, form, fr, sg, t } from "../../../shared/js/calc/ask.js";
import { eqTex, ex, ivp, k1, sum } from "./kit.js";

const say = (tr, en) => t(tr, en), e = (k) => ex(k, "t"), S = (a) => (a === 0 ? "s" : `(s${a < 0 ? "+" : "-"}${Math.abs(a)})`), bare = (a) => S(a).replace(/[()]/g, ""), FACT = [1, 1, 2, 6, 24], tn = (n) => (n === 1 ? "t" : `t^${n}`);
const two = (r, lo, hi) => { const a = r.num(lo, hi, 1); let c = a; while (c === a) c = r.num(lo, hi, 1); return [a, c]; };
const differ = (right, list) => [...new Set(list)].filter((s) => s !== right);
/** F(s) for a given f(t); from: where a breakpoint lies */
const into = (r, f, F, steps, ask = "") => ({ ...form(`${ask}${M(`\\mathcal L\\{${T(f, "t")}\\}`)}?`, F, steps, "F(s)", "s"), pair: { f, F } });
const back = (r, F, f, steps, show = T(F, "s")) => ({ ...form(`${M(`\\mathcal L^{-1}\\left\\{${show}\\right\\}`)}?`, f, steps, "f(t)", "t"), pair: { f, F } });
const lines = (list, x = "t") => sum(...list.map(([c, k]) => [c, k === 0 ? "" : ex(k, x)]));

export const LAPLACE = [
  G("laplace", "Tablodan", "From the table", (r) => {
    const a = sg(r, -5, 5), k = r.num(1, 5, 1), n = r.num(1, 4, 1), A = sg(r, -5, 5), B = sg(r, -4, 4), i = r.num(0, 3, 1);
    if (i === 0) return into(r, sum([A, tn(n)], [B, e(a)]), `${fr(A * FACT[n], 1)}/s^${n + 1}${B < 0 ? "-" : "+"}${Math.abs(B)}/${S(a)}`, [M(`\\mathcal L\\{t^{${n}}\\} = \\frac{${n}!}{s^{${n + 1}}}, \\quad \\mathcal L\\{e^{at}\\} = \\frac{1}{s-a}`.replace("t^{1}", "t"))]);
    if (i === 1) return into(r, sum([A, `cos(${k1(k)}t)`], [B, `sin(${k1(k)}t)`]), `(${sum([A, "s"], [B * k, ""])})/(s^2+${k * k})`, [M(`\\cos ${k1(k)}t \\to \\frac{s}{s^2+${k * k}}, \\quad \\sin ${k1(k)}t \\to \\frac{${k}}{s^2+${k * k}}`)]);
    if (i === 2) return into(r, sum([A, ""], [B, tn(n)]), `${A}/s${B < 0 ? "-" : "+"}${Math.abs(B) * FACT[n]}/s^${n + 1}`, [M(`\\mathcal L\\{t^{${n}}\\} = \\frac{${n}!}{s^{${n + 1}}}`.replace("t^{1}", "t"))]);
    return into(r, `(t${a < 0 ? "-" : "+"}${Math.abs(a)})^2`, `2/s^3${a < 0 ? "-" : "+"}${2 * Math.abs(a)}/s^2+${a * a}/s`, [say("Önce kareyi açın.", "Expand the square first.")]);
  }),
  G("laplace", "Kaydırma ve t ile çarpma", "Shifting, multiplying by t", (r) => {
    const a = sg(r, -4, 4), k = r.num(1, 4, 1), n = r.num(1, 4, 1), i = r.num(0, 3, 1), sh = say(`${M(T(e(a), "t"))} ile çarpmak: her s yerine ${M(bare(a))}.`, `Multiplying by ${M(T(e(a), "t"))}: put ${M(bare(a))} for every s.`);
    if (i === 0) return into(r, `${tn(n)} ${e(a)}`, `${FACT[n]}/${S(a)}^${n + 1}`, [M(`\\frac{${n}!}{s^{${n + 1}}}`), sh]);
    if (i === 1) return into(r, `${e(a)} cos(${k1(k)}t)`, `${S(a)}/(${S(a)}^2+${k * k})`, [M(`\\frac{s}{s^2+${k * k}}`), sh]);
    if (i === 2) return into(r, `${e(a)} sin(${k1(k)}t)`, `${k}/(${S(a)}^2+${k * k})`, [M(`\\frac{${k}}{s^2+${k * k}}`), sh]);
    const c = r.num(0, 1, 1); return c ? into(r, `t cos(${k1(k)}t)`, `(s^2-${k * k})/(s^2+${k * k})^2`, [M(`-\\frac{d}{ds}\\frac{s}{s^2+${k * k}}`)]) : into(r, `t sin(${k1(k)}t)`, `${2 * k}s/(s^2+${k * k})^2`, [M(`-\\frac{d}{ds}\\frac{${k}}{s^2+${k * k}}`)]);
  }),
  G("laplace", "Doğru dönüşüm hangisi?", "Which transform is right?", (r) => {
    const a = r.num(1, 4, 1), k = r.num(2, 5, 1), [f, right, wrong, why] = r.pick([[`e^{-${a}t}\\cos ${k}t`, `\\frac{s+${a}}{(s+${a})^2+${k * k}}`, [`\\frac{s}{(s+${a})^2+${k * k}}`, `\\frac{s-${a}}{(s-${a})^2+${k * k}}`, `\\frac{${k}}{(s+${a})^2+${k * k}}`, `\\frac{1}{s+${a}}\\cdot\\frac{s}{s^2+${k * k}}`], ["Her s kayar.", "Every s shifts."]], [`\\sin^2 ${k}t`, `\\frac{${2 * k * k}}{s(s^2+${4 * k * k})}`, [`\\frac{${k * k}}{(s^2+${k * k})^2}`, `\\frac{${k}}{s^2+${k * k}}`, `\\frac{${2 * k * k}}{s^2+${4 * k * k}}`], ["Yarım açı: (1 − cos 2kt)/2.", "Half angle: (1 − cos 2kt)/2."]], [`\\sin ${k}t\\cos ${k}t`, `\\frac{${k}}{s^2+${4 * k * k}}`, [`\\frac{${k}s}{(s^2+${k * k})^2}`, `\\frac{${2 * k}}{s^2+${4 * k * k}}`, `\\frac{${k}}{s^2+${k * k}}`], ["½ sin 2kt.", "½ sin 2kt."]]]);
    return choose(r, M(`\\mathcal L\\{${f}\\}`) + "?", undefined, M(right), wrong.map(M), [say(...why)]);
  }),
  C("laplace", [
    ["Dönüşüm lineerdir.", "The transform is linear.", true, "İntegral lineerdir.", "The integral is linear."], ["\\(\\mathcal L\\{fg\\}=\\mathcal L\\{f\\}\\mathcal L\\{g\\}\\).", "\\(\\mathcal L\\{fg\\}=\\mathcal L\\{f\\}\\mathcal L\\{g\\}\\).", false, "Çarpıma karşılık gelen konvolüsyondur.", "The product corresponds to a convolution."], ["\\(e^{t^2}\\) fonksiyonunun Laplace dönüşümü vardır.", "\\(e^{t^2}\\) has a Laplace transform.", false, "e⁻ˢᵗ'den hızlı büyür.", "It grows faster than any e⁻ˢᵗ falls."],
    ["\\(\\mathcal L\\{1\\}=\\frac1s\\), s > 0.", "\\(\\mathcal L\\{1\\}=\\frac1s\\), s > 0.", true, "∫e⁻ˢᵗdt.", "∫e⁻ˢᵗdt."], ["F(s), s → ∞ iken 0'a gider (alışılmış f için).", "F(s) goes to 0 as s → ∞ (for ordinary f).", true, "Ağırlık her şeyi söndürür.", "The weight kills everything."], ["\\(\\mathcal L\\{tf\\}=F'(s)\\).", "\\(\\mathcal L\\{tf\\}=F'(s)\\).", false, "−F′(s).", "−F′(s)."],
  ]),

  G("inverse-laplace", "Basit kesirler", "Partial fractions", (r) => {
    const [a, c] = two(r, -5, 5), A = sg(r, -4, 5), B = sg(r, -4, 5), i = r.num(0, 2, 1), wrap = (x) => (x.includes("s") && /[+-]/.test(x.slice(1)) ? `(${x})` : x);
    if (i === 0) return back(r, `${wrap(sum([A + B, "s"], [-A * c - B * a, ""]))}/(${S(a)}${S(c)})`, lines([[A, a], [B, c]]), [M(`\\frac{${A}}{${bare(a)}}${B < 0 ? "-" : "+"}\\frac{${Math.abs(B)}}{${bare(c)}}`)]);
    if (i === 1) return back(r, `${wrap(sum([A, "s"], [B - A * a, ""]))}/${S(a)}^2`, a === 0 ? sum([A, ""], [B, "t"]) : `(${sum([A, ""], [B, "t"])})*${e(a)}`, [M(`${sum([A, "s"], [B - A * a, ""])} = ${k1(A)}${a === 0 ? "s" : `(${bare(a)})`}${B < 0 ? "-" : "+"}${Math.abs(B)}`)]);
    const n = r.num(2, 4, 1); return back(r, `${A}/${S(a)}^${n + 1}`, `${fr(A, FACT[n])}*t^${n}${a === 0 ? "" : `*${e(a)}`}`, [M(`\\mathcal L\\{t^{${n}}\\} = \\frac{${FACT[n]}}{s^{${n + 1}}}`)]);
  }),
  G("inverse-laplace", "Kareye tamamlama", "Completing the square", (r) => {
    const a = r.num(-4, 4, 1), k = r.num(1, 4, 1), A = r.num(-3, 4, 1), B = sg(r, -4, 4), num = sum([A, "s"], [B * k - A * a, ""]), ins = sum([A, `cos(${k1(k)}t)`], [B, `sin(${k1(k)}t)`]), den = sum([1, "s^2"], [-2 * a, "s"], [a * a + k * k, ""]);
    return back(r, `(${num})/(${den})`, a === 0 ? ins : `${e(a)}*(${ins})`, [M(`${T(den, "s")} = ${a === 0 ? "s^2" : `(${bare(a)})^2`}+${k * k}`), M(`${T(num, "s")} = ${A === 0 ? "" : `${k1(A)}${a === 0 ? "s" : `(${bare(a)})`}${B < 0 ? "" : "+"}`}${B}\\cdot ${k}`)]);
  }),
  G("inverse-laplace", "İlk adım", "The first step", (r) => {
    const a = r.num(1, 4, 1), k = r.num(1, 4, 1), W = [say("farklı doğrusal çarpanlara ayır", "split into different linear factors"), say("paydayı kareye tamamla", "complete the square below"), say("katlı çarpan için iki kesir yaz", "write two fractions for a repeated factor"), say("\\(e^{-cs}\\)'i ayır, sonra kaydır", "set \\(e^{-cs}\\) aside, then shift")], [F, i] = r.pick([[`\\frac{s+5}{s^2+${2 * a}s+${a * a + k * k}}`, 1], [`\\frac{s+5}{s^2+${2 * a}s+${a * a}}`, 2], [`\\frac{s+7}{s^2+${a + a + k}s+${a * (a + k)}}`, 0], [`\\frac{e^{-${a}s}}{s^2+${k * k}}`, 3]]);
    return choose(r, say(`${M(`\\mathcal L^{-1}\\left\\{${F}\\right\\}`)} için ilk adım?`, `The first step for ${M(`\\mathcal L^{-1}\\left\\{${F}\\right\\}`)}?`), undefined, W[i], W.filter((_, j) => j !== i), [i === 3 ? say("Üstel çarpan bir kaydırmadır.", "The exponential factor is a shift.") : say("Paydanın diskriminantına bakın.", "Look at the discriminant of the denominator.")]);
  }),
  C("inverse-laplace", [
    ["\\(\\mathcal L^{-1}\\{\\frac1{s^2+4}\\}=\\sin2t\\).", "\\(\\mathcal L^{-1}\\{\\frac1{s^2+4}\\}=\\sin2t\\).", false, "½ sin 2t.", "½ sin 2t."], ["\\(\\frac1{(s-3)^2}\\) ters dönüşümü \\(te^{3t}\\).", "The inverse of \\(\\frac1{(s-3)^2}\\) is \\(te^{3t}\\).", true, "1/s², 3 kaydırılmış.", "1/s² shifted by 3."], ["Basit kesirler için payın derecesi paydanınkinden küçük olmalıdır.", "For partial fractions the degree above must be smaller than below.", true, "Laplace dönüşümlerinde zaten öyledir.", "For Laplace transforms it always is."],
    ["\\(s^2+6s+13=(s+3)^2+4\\).", "\\(s^2+6s+13=(s+3)^2+4\\).", true, "9 + 4 = 13.", "9 + 4 = 13."], ["\\(\\frac{s}{(s+1)^2+1}\\to e^{-t}\\cos t\\).", "\\(\\frac{s}{(s+1)^2+1}\\to e^{-t}\\cos t\\).", false, "Üstte s + 1 olmalı; −e⁻ᵗ sin t eksik.", "The top must be s + 1; −e⁻ᵗ sin t is missing."], ["\\(\\mathcal L^{-1}\\{FG\\}=fg\\).", "\\(\\mathcal L^{-1}\\{FG\\}=fg\\).", false, "f ∗ g.", "f ∗ g."],
  ]),

  G("laplace-ivp", "Y(s)'yi bulun", "Find Y(s)", (r) => {
    const b = r.num(-5, 5, 1), c = r.num(1, 9, 1), p = r.num(-3, 3, 1), q = r.num(-4, 4, 1), k = r.num(1, 4, 1), i = r.num(0, 1, 1), den = sum([1, "s^2"], [b, "s"], [c, ""]), top = sum([p, "s"], [q + b * p, ""]), [g, G1] = i ? [`${k}`, `${k}/s`] : [`${k1(k)}${e(-1)}`, `${k}/(s+1)`], eq = `${sum([1, "y''"], [b, "y'"], [c, "y"])} = ${g}`;
    return form(say(`${M(`${eqTex(eq, "t")}, \\; y(0) = ${p}, \\; y'(0) = ${q}`)}. ${M("Y(s)")}?`, `${M(`${eqTex(eq, "t")}, \\; y(0) = ${p}, \\; y'(0) = ${q}`)}. ${M("Y(s)")}?`), top === "0" ? `${G1}/(${den})` : `(${top}+${G1})/(${den})`, [M(`(${T(den, "s")})Y = ${top === "0" ? "" : `${T(top, "s")}+`}${T(G1, "s")}`)], "Y", "s");
  }),
  G("laplace-ivp", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const i = r.num(0, 2, 1);
    if (i === 0) { const [a, c] = two(r, -4, 3), A = sg(r, -3, 3), B = sg(r, -3, 3); return ivp(`${sum([1, "y''"], [-(a + c), "y'"], [a * c, "y"])} = 0`, [["y(0)", A + B], ["y'(0)", a * A + c * B]], lines([[A, a], [B, c]]), [M(`Y = \\frac{${sum([A + B, "s"], [-A * c - B * a, ""])}}{${bare(a) === "s" ? "s" : `(${bare(a)})`}${bare(c) === "s" ? "s" : `(${bare(c)})`}} = \\frac{${A}}{${bare(a)}}${B < 0 ? "-" : "+"}\\frac{${Math.abs(B)}}{${bare(c)}}`)], "t"); }
    if (i === 1) { const a = sg(r, -4, 4), k = r.num(1, 5, 1), c = sg(r, -4, 4); return ivp(`${sum([1, "y'"], [-a, "y"])} = ${-a * k}`, [["y(0)", k + c]], lines([[k, 0], [c, a]]), [M(`Y = \\frac{${k + c}}{${bare(a)}}${-a * k < 0 ? "-" : "+"}\\frac{${Math.abs(a * k)}}{s${bare(a) === "s" ? "" : `(${bare(a)})`}} = \\frac{${k}}{s}${c < 0 ? "-" : "+"}\\frac{${Math.abs(c)}}{${bare(a)}}`)], "t"); }
    const w = r.num(1, 3, 1), k = sg(r, -3, 3), B = sg(r, -3, 3); return ivp(`y''+${k1(w * w)}y = ${k * w * w}`, [["y(0)", 0], ["y'(0)", B * w]], sum([k, ""], [-k, `cos(${k1(w)}t)`], [B, `sin(${k1(w)}t)`]), [M(`Y = \\frac{${B * w}}{s^2+${w * w}}${k < 0 ? "-" : "+"}\\frac{${Math.abs(k) * w * w}}{s(s^2+${w * w})}`), M(`\\frac{${w * w}}{s(s^2+${w * w})} = \\frac1s-\\frac{s}{s^2+${w * w}}`)], "t");
  }),
  G("laplace-ivp", "Türevin dönüşümü", "The transform of a derivative", (r) => { const p = sg(r, -5, 5), q = sg(r, -5, 5), X = (a, b) => M(sum([1, "s^2Y"], [a, "s"], [b, ""])), right = X(-p, -q); return choose(r, say(`${M(`y(0) = ${p}, \\; y'(0) = ${q}`)}. ${M("\\mathcal L\\{y''\\}")}?`, `${M(`y(0) = ${p}, \\; y'(0) = ${q}`)}. ${M("\\mathcal L\\{y''\\}")}?`), undefined, right, differ(right, [X(p, q), X(-q, -p), X(-p, q), X(p, -q), X(0, -p)]), [M("s^2Y-s\\,y(0)-y'(0)")]); }),
  C("laplace-ivp", [
    ["\\(\\mathcal L\\{y'\\}=sY-y(0)\\).", "\\(\\mathcal L\\{y'\\}=sY-y(0)\\).", true, "Kısmi integral.", "Integration by parts."], ["Yöntem başlangıç koşullarını en sonda kullanır.", "The method uses the initial conditions at the very end.", false, "En başta, dönüşümün içinde.", "At the very beginning, inside the transform."], ["Y(s)'nin paydasında karakteristik polinom belirir.", "The characteristic polynomial shows up below in Y(s).", true, "as² + bs + c.", "as² + bs + c."],
    ["\\(-2y'\\) teriminden \\(-2sY-2y(0)\\) gelir.", "\\(-2y'\\) gives \\(-2sY-2y(0)\\).", false, "−2sY + 2y(0).", "−2sY + 2y(0)."], ["Sistemlerde de X ve Y için cebirsel denklemler elde edilir.", "For systems you get algebraic equations for X and Y as well.", true, "İki denklem, iki bilinmeyen.", "Two equations, two unknowns."], ["Koşullar t = 3'te verildiyse formül olduğu gibi kullanılır.", "If the conditions are given at t = 3, the formula is used as it is.", false, "Önce τ = t − 3.", "First τ = t − 3."],
  ]),

  G("step-functions", "Adım fonksiyonuyla yazmak", "Writing with step functions", (r) => {
    const a = r.num(1, 3, 1), b = a + r.num(1, 4, 1), p = sg(r, -5, 5), q = sg(r, -5, 5), P = (x, y, z) => M(`${sum([x, ""], [y, `u_{${a}}(t)`], [z, `u_{${b}}(t)`])}`), right = P(p, q - p, -q);
    return choose(r, say(`f = ${p} (0 ≤ t < ${a}), ${q} (${a} ≤ t < ${b}), sonra 0. Hangisi f'dir?`, `f = ${p} (0 ≤ t < ${a}), ${q} (${a} ≤ t < ${b}), then 0. Which one is f?`), undefined, right, differ(right, [P(p, q, 0), P(p, q, -q), P(p, q - p, q), P(p, p - q, q), P(p, q + p, -q)]), [say("Her değişimde yeni − eski.", "At each change new − old."), M(`${q}-${p < 0 ? `(${p})` : p} = ${q - p}, \\quad 0-${q < 0 ? `(${q})` : q} = ${-q}`)]);
  }),
  G("step-functions", "Üstel çarpan ile", "With the exponential factor", (r) => {
    const c = r.num(1, 5, 1), i = r.num(0, 3, 1), a = sg(r, -3, 3), k = r.num(1, 4, 1), A = r.num(1, 5, 1), K = (f, F, steps) => ({ ...form(`${M(`\\mathcal L\\{u_{${c}}(t)\\,${f.tex}\\}`)}?`, F, steps, "F(s)", "s"), pair: { f: f.is, F, from: c } }), E = `e^(-${k1(c)}s)`;
    if (i === 0) return K({ tex: String(A), is: String(A) }, `${k1(A)}${E}/s`, [M(`\\mathcal L\\{u_c\\} = \\frac{e^{-cs}}{s}`)]);
    if (i === 1) return K({ tex: "t", is: "t" }, `${E}*(1/s^2+${c}/s)`, [M(`g(t+${c}) = t+${c}`)]);
    if (i === 2) return K({ tex: `e^{${k1(a)}(t-${c})}`, is: `e^(${k1(a)}(t-${c}))` }, `${E}/${S(a)}`, [say("Fonksiyon zaten kaydırılmış.", "The function is already shifted."), M(`\\mathcal L\\{${T(e(a), "t")}\\} = \\frac{1}{${bare(a)}}`)]);
    return K({ tex: `\\sin ${k === 1 ? `(t-${c})` : `${k}(t-${c})`}`, is: `sin(${k1(k)}(t-${c}))` }, `${k}*${E}/(s^2+${k * k})`.replace(/^1\*/, ""), [M(`\\mathcal L\\{\\sin ${k1(k)}t\\} = \\frac{${k}}{s^2+${k * k}}`)]);
  }),
  G("step-functions", "Geri kaydırma", "Shifting back", (r) => {
    const c = r.num(1, 5, 1), a = sg(r, -4, 4), k = r.num(2, 4, 1), sh = `(t-${c})`, U = `u_{${c}}(t)`, [F, right, wrong] = r.pick([[`\\frac{e^{-${k1(c)}s}}{s${a < 0 ? "+" : "-"}${Math.abs(a)}}`, `${U}\\,e^{${k1(a)}${sh}}`, [`${U}\\,e^{${k1(a)}t}`, `e^{${k1(a)}${sh}}`, `${U}\\,e^{${k1(-a)}${sh}}`]], [`\\frac{e^{-${k1(c)}s}}{s^2+${k * k}}`, `\\frac{1}{${k}}${U}\\sin ${k}${sh}`, [`${U}\\sin ${k}${sh}`, `\\frac{1}{${k}}${U}\\sin ${k}t`, `\\frac{1}{${k}}${U}\\cos ${k}${sh}`]], [`\\frac{e^{-${k1(c)}s}}{s^2}`, `${U}\\,${sh}`, [`${U}\\,t`, `t-${c}`, `${U}\\,(t+${c})`]]]);
    return choose(r, `${M(`\\mathcal L^{-1}\\left\\{${F}\\right\\}`)}?`, undefined, M(right), wrong.map(M), [say(`Üsteli ayırın, ters dönüştürün, ${M("t")} yerine ${M(`t-${c}`)} koyun.`, `Set the exponential aside, invert, and put ${M(`t-${c}`)} for ${M("t")}.`)]);
  }),
  C("step-functions", [
    ["\\(\\mathcal L\\{\\delta(t-c)\\}=e^{-cs}\\).", "\\(\\mathcal L\\{\\delta(t-c)\\}=e^{-cs}\\).", true, "Deltanın süzme özelliği.", "The delta picks out one value."], ["\\(u_1(t)-u_3(t)\\), yalnız 1 ile 3 arasında 1'dir.", "\\(u_1(t)-u_3(t)\\) is 1 only between 1 and 3.", true, "Bir pencere.", "A window."], ["\\(\\mathcal L\\{u_2(t)t\\}=\\frac{e^{-2s}}{s^2}\\).", "\\(\\mathcal L\\{u_2(t)t\\}=\\frac{e^{-2s}}{s^2}\\).", false, "Bu, u₂(t)(t − 2)'nin dönüşümüdür.", "That is the transform of u₂(t)(t − 2)."],
    ["Birim darbe, m = 1 kütlenin hızını 1 artırır.", "A unit impulse raises the velocity of a mass m = 1 by 1.", true, "Momentum değişimi 1.", "The momentum changes by 1."], ["Adım fonksiyonu türevlenebilir bir fonksiyondur.", "The step function is differentiable everywhere.", false, "c'de sıçrar; “türevi” deltadır.", "It jumps at c; its “derivative” is the delta."], ["Bir adım kuvveti altında y(t) sıçrar.", "Under a step force y(t) jumps.", false, "y ve y′ sürekli kalır; y″ sıçrar.", "y and y′ stay continuous; y″ jumps."],
  ]),

  G("convolution", "Konvolüsyon hesaplayın", "Compute a convolution", (r) => {
    const a = sg(r, -4, 4), n = r.num(1, 3, 1), i = r.num(0, 3, 1), K = (f, g, h, steps) => ({ ...form(`${M(`${T(f, "t")} * ${T(g, "t")}`)}?`, h, steps, "(f*g)(t)", "t"), folded: { f, g, h } });
    if (i === 0) return K("1", e(a), `${fr(1, a)}*(${e(a)}-1)`, [M(`\\int_0^t ${T(e(a), "t").replaceAll("t", "\\tau")}\\,d\\tau`)]);
    if (i === 1) return K(tn(n), "1", `t^${n + 1}/${n + 1}`, [M(`\\int_0^t \\tau^{${n}}\\,d\\tau`.replace("^{1}", ""))]);
    if (i === 2) { let c = a; while (c === a) c = sg(r, -4, 4); return K(e(a), e(c), `${fr(1, a - c)}*(${e(a)}-${e(c)})`, [M(`\\frac{1}{(${bare(a)})(${bare(c)})} = \\frac{1}{${a - c}}\\left(\\frac{1}{${bare(a)}}-\\frac{1}{${bare(c)}}\\right)`)]); }
    return K("t", e(a), `(${e(a)}-1-${a < 0 ? `(${a})` : k1(a)}t)/${a * a}`, [M(`\\frac{1}{s^2(${bare(a)})}`), say("Basit kesirlere ayırın.", "Split into partial fractions.")]);
  }),
  G("convolution", "g(t) için formül", "The formula for any g(t)", (r) => {
    const w = r.num(2, 4, 1), a = r.num(1, 3, 1), b = a + r.num(1, 3, 1), I = (h) => M(`\\int_0^t ${h}\\,g(\\tau)\\,d\\tau`), d = "(t-\\tau)", [eq, right, wrong, H] = r.pick([[`y''+${w * w}y = g(t)`, `\\tfrac{1}{${w}}\\sin ${w}${d}`, [`\\sin ${w}${d}`, `\\tfrac{1}{${w}}\\cos ${w}${d}`, `\\tfrac{1}{${w}}\\sin ${w}\\tau`], `\\frac{1}{s^2+${w * w}}`], [`y'+${k1(a)}y = g(t)`, `e^{-${k1(a)}${d}}`, [`e^{${k1(a)}${d}}`, `\\tfrac{1}{${a + 1}}e^{-${k1(a)}${d}}`, `e^{-${k1(a)}\\tau}`], `\\frac{1}{s+${a}}`], [`y''+${a + b}y'+${a * b}y = g(t)`, `\\tfrac{1}{${b - a}}\\left(e^{-${k1(a)}${d}}-e^{-${k1(b)}${d}}\\right)`.replace("\\tfrac{1}{1}", ""), [`\\left(e^{-${k1(a)}${d}}+e^{-${k1(b)}${d}}\\right)`, `e^{-${a + b}${d}}`, `\\tfrac{1}{${a + b}}\\left(e^{${k1(a)}${d}}-e^{${k1(b)}${d}}\\right)`], `\\frac{1}{(s+${a})(s+${b})}`], [`y''+${k1(2 * a)}y'+${k1(a * a)}y = g(t)`, `${d}e^{-${k1(a)}${d}}`, [`e^{-${k1(a)}${d}}`, `${d}e^{${k1(a)}${d}}`, `\\tau e^{-${k1(a)}${d}}`], `\\frac{1}{(s+${a})^2}`]]);
    return choose(r, say(`${M(eq)}, bütün başlangıç değerleri 0. Çözüm?`, `${M(eq)}, all initial values 0. The solution?`), undefined, I(right), wrong.map(I), [M(`Y = G(s)\\cdot ${H}`)]);
  }),
  C("convolution", [
    ["\\(f*g=g*f\\).", "\\(f*g=g*f\\).", true, "FG = GF.", "FG = GF."], ["\\(f*1=f\\).", "\\(f*1=f\\).", false, "∫₀ᵗ f dτ.", "∫₀ᵗ f dτ."], ["\\(\\frac{F(s)}s\\), \\(\\int_0^tf\\,d\\tau\\)'nun dönüşümüdür.", "\\(\\frac{F(s)}s\\) is the transform of \\(\\int_0^tf\\,d\\tau\\).", true, "1 ∗ f.", "1 ∗ f."],
    ["İmpuls yanıtı, her g için yanıtı belirler.", "The impulse response determines the answer for every g.", true, "y = h ∗ g.", "y = h ∗ g."], ["\\((f*g)(0)=f(0)g(0)\\).", "\\((f*g)(0)=f(0)g(0)\\).", false, "0'dan 0'a integral: 0.", "The integral from 0 to 0 is 0."], ["\\(\\delta(t)*f=f\\).", "\\(\\delta(t)*f=f\\).", true, "Deltanın dönüşümü 1.", "The transform of the delta is 1."],
  ]),
];
