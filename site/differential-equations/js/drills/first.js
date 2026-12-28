// Topics 1–14: equations of first order
import { C, G, M, T, choose, form, fr, sg, t, val } from "../../../shared/js/calc/ask.js";
import { ex, ivp, k1, sum } from "./kit.js";

const say = (tr, en) => t(tr, en), two = (r, lo, hi) => { const a = r.num(lo, hi, 1); let c = a; while (c === a) c = r.num(lo, hi, 1); return [a, c]; };
export const FIRST = [
  G("what-is-ode", "Mertebe ve lineerlik", "Order and linearity", (r) => {
    const a = r.num(2, 9, 1), [eq, n, lin, why] = r.pick([[`y''+${a}xy' = \\sin x`, 2, 1, ["Katsayılar yalnız x'e bağlı.", "The coefficients depend on x alone."]], [`(y')^2+${a}y = x`, 1, 0, ["y′'nün karesi var.", "There is a square of y′."]], [`y'''-${a}y\\,y' = 0`, 3, 0, ["yy′ çarpımı var.", "There is a product yy′."]], [`x^3y''-e^xy = ${a}`, 2, 1, ["y birinci kuvvetten.", "y to the first power."]], [`y''+${a}\\cos y = 0`, 2, 0, ["cos y lineer değil.", "cos y is not linear."]], [`y^{(4)}+${a}y = x^2`, 4, 1, ["y ve türevi birinci kuvvetten.", "y and its derivative to the first power."]], [`y'''+x^2y' = ${a}y`, 3, 1, ["Hepsi birinci kuvvetten.", "All to the first power."]], [`y' = ${a}x^2+y^3`, 1, 0, ["y³ var.", "There is a y³."]]]);
    const L = (k, l) => say(`${k}. mertebe, ${l ? "lineer" : "lineer değil"}`, `order ${k}, ${l ? "linear" : "not linear"}`);
    return choose(r, M(eq), undefined, L(n, lin), [L(n, !lin), L(n === 1 ? 2 : n - 1, lin), L(n === 1 ? 2 : n - 1, !lin), L(n + 1, lin)], [say(...why)]);
  }),
  G("what-is-ode", "Hangi r?", "Which r?", (r) => {
    const [a, c] = two(r, -6, 6), hi = Math.max(a, c), eq = sum([1, "y''"], [-(a + c), "y'"], [a * c, "y"]);
    return val(say(`${M("y = e^{rx}")}, ${M(`${eq} = 0`)} denklemini iki r için çözer. Büyük olan?`, `${M("y = e^{rx}")} solves ${M(`${eq} = 0`)} for two values of r. The larger one?`), String(hi), [M(`${sum([1, "r^2"], [-(a + c), "r"], [a * c, ""])} = 0`), M(`r = ${a},\\; ${c}`)], "r");
  }),
  G("what-is-ode", "Aileden bir eğri", "One curve of the family", (r) => {
    const k = r.num(1, 5, 1), a = sg(r, -5, 5), b = sg(r, -4, 4), y = sum([a, `cos(${k1(k)}x)`], [b, `sin(${k1(k)}x)`]);
    return ivp(`y''+${k1(k * k)}y = 0`, [["y(0)", a], ["y'(0)", b * k]], y, [M(`y = c_1\\cos ${k1(k)}x+c_2\\sin ${k1(k)}x`), M(`y(0) = c_1 = ${a}, \\quad y'(0) = ${k1(k)}c_2 = ${b * k}`)], "x", say("Genel çözüm kosinüs ve sinüsten oluşur. ", "The general solution is made of a cosine and a sine. "));
  }),
  C("what-is-ode", [
    ["\\(y''+\\sin(x)\\,y=0\\) lineerdir.", "\\(y''+\\sin(x)\\,y=0\\) is linear.", true, "sin x, x'in fonksiyonu; y birinci kuvvetten.", "sin x is a function of x; y is to the first power."],
    ["İkinci mertebeden bir denklemin genel çözümünde iki sabit vardır.", "The general solution of a second-order equation has two constants.", true, "Mertebe kadar sabit.", "As many constants as the order."],
    ["Bir fonksiyon denklemi tek bir noktada sağlıyorsa çözümdür.", "A function that satisfies the equation at one point is a solution.", false, "Bir aralıktaki her noktada sağlamalı.", "It must hold at every point of an interval."],
    ["\\(x^2+y^2=25\\) bir çözümü kapalı olarak verebilir.", "\\(x^2+y^2=25\\) may give a solution implicitly.", true, "Örneğin y′ = −x/y denkleminin.", "For example of y′ = −x/y."],
    ["\\((y')^3=x\\) üçüncü mertebedendir.", "\\((y')^3=x\\) has order three.", false, "Birinci mertebe: üs, türevin sırası değil.", "Order one: a power is not the order of a derivative."],
    ["\\(y=0\\) her homogen lineer denklemin çözümüdür.", "\\(y=0\\) solves every homogeneous linear equation.", true, "Bütün terimler sıfır olur.", "All the terms become zero."],
  ]),

  G("direction-fields", "Bir noktada eğim", "The slope at a point", (r) => {
    const a = r.num(1, 4, 1), x = sg(r, -3, 3), y = sg(r, -3, 3), [f, v] = r.pick([[`${k1(a)}x-y`, a * x - y], [`x^2-${k1(a)}y`, x * x - a * y], [`${k1(a)}x y`, a * x * y], [`y^2-${a}`, y * y - a], [`y(${a}-y)`, y * (a - y)]]);
    return val(say(`${M(`y' = ${T(f, "xy")}`)} alanında ${M(`(${x};\\, ${y})`)} noktasındaki eğim?`, `The slope at ${M(`(${x},\\, ${y})`)} in the field of ${M(`y' = ${T(f, "xy")}`)}?`), String(v), [say("x ve y'yi yerine koyun.", "Put in x and y.")], "y'");
  }),
  G("direction-fields", "Euler ile iki adım", "Two Euler steps", (r) => {
    const h = r.pick([0.1, 0.2, 0.5]), y0 = r.num(1, 4, 1), a = r.num(1, 3, 1), [f, g] = r.pick([[`x+${k1(a)}y`, (x, y) => x + a * y], [`${k1(a)}x-y`, (x, y) => a * x - y], [`y-${a}`, (_, y) => y - a], [`${a}-x y`, (x, y) => a - x * y]]), y1 = y0 + h * g(0, y0), y2 = y1 + h * g(h, y1), s = (v) => String(Math.round(v * 1e6) / 1e6);
    return val(M(`y' = ${T(f, "xy")}, \\; y(0) = ${y0}, \\; h = ${h}`) + say(`. Euler: ${M("y_2")}?`, `. Euler: ${M("y_2")}?`), s(y2), [M(`y_1 = ${y0}+${h}\\cdot(${s(g(0, y0))}) = ${s(y1)}`), M(`y_2 = ${s(y1)}+${h}\\cdot(${s(g(h, y1))})`)], "y_2");
  }),
  G("direction-fields", "Yatay çizgicikler", "Level strokes", (r) => {
    const a = r.num(1, 6, 1), c = r.num(2, 5, 1), [f, right, wrong] = r.pick([[`y-${k1(c)}x-${a}`, `y = ${k1(c)}x+${a}`, [`y = ${a}`, `y = -${k1(c)}x+${a}`, `x = ${a}`]], [`y(${a}-y)`, `y = 0,\\; y = ${a}`, [`y = ${a}`, `x = 0,\\; x = ${a}`, `y = -${a}`]], [`x^2+y^2-${a * a}`, `x^2+y^2 = ${a * a}`, [`y = ${a}`, `x^2-y^2 = ${a * a}`, `x = \\pm ${a}`]], [`(x-${a})y^2+x-${a}`, `x = ${a}`, [`y = ${a}`, `y = 0`, `x = -${a}`]]]);
    return choose(r, say(`${M(`y' = ${T(f, "xy")}`)} alanında çizgicikler nerede yataydır?`, `Where are the strokes level in the field of ${M(`y' = ${T(f, "xy")}`)}?`), undefined, M(right), wrong.map(M), [M("y' = 0")]);
  }),
  C("direction-fields", [
    ["\\(y'=f(y)\\) alanında aynı yükseklikteki çizgicikler paraleldir.", "In the field of \\(y'=f(y)\\) strokes at the same height are parallel.", true, "Eğim yalnız y'ye bağlı.", "The slope depends on y alone."],
    ["\\(y'=f(x)\\) alanında aynı yükseklikteki çizgicikler hep paraleldir.", "In the field of \\(y'=f(x)\\) strokes at the same height are always parallel.", false, "Aynı dikey üzerindekiler paraleldir.", "Those on the same vertical are."],
    ["Euler yönteminde h yarıya inince hata yaklaşık yarıya iner.", "Halving h roughly halves the error of Euler's method.", true, "Birinci mertebeden yöntem.", "It is a first-order method."],
    ["Euler yöntemi doğrusal çözümlerde tam sonuç verir.", "Euler's method is exact when the solution is a line.", true, "Eğim adım boyunca değişmez.", "The slope does not change along the step."],
    ["Yukarı bükülen bir çözümde Euler gerçek değerin üstünde kalır.", "For a solution that bends upwards Euler stays above the true value.", false, "Altında kalır: eski, daha küçük eğimi kullanır.", "Below: it uses the old, smaller slope."],
    ["Yön alanını çizmek için denklemi çözmek gerekir.", "You must solve the equation to draw its field.", false, "Eğim doğrudan f(x, y)'dir.", "The slope is f(x, y) itself."],
  ]),

  G("modelling", "Cümleden denkleme", "From a sentence to an equation", (r) => {
    const a = r.num(2, 12, 1), p = r.num(2, 9, 1), d = `0.0${p}`, [tr, en, right, wrong] = r.pick([
      [`Hesaba yılda %${p} faiz işliyor ve yılda ${a} bin TL çekiliyor. B: bakiye (bin TL).`, `An account earns ${p} % a year and ${a} thousand are taken out each year. B: the balance in thousands.`, `B' = ${d}B-${a}`, [`B' = ${a}-${d}B`, `B' = ${d}B+${a}`, `B' = ${d}(B+${a})`]],
      [`Göle günde ${a} kg kirletici giriyor, içindekinin %${p}'i her gün parçalanıyor.`.replace(/%(\d)'i/, (_, x) => `%${x} kadarı`), `A lake receives ${a} kg of a pollutant a day; ${p} % of what is there breaks down each day.`, `P' = ${a}-${d}P`, [`P' = ${d}P-${a}`, `P' = ${a}P-${d}`, `P' = ${a}-${d}t`]],
      [`Çay, ${a + 14} °C'lik odada farkla orantılı bir hızla soğuyor (k = ${d}).`, `Tea cools in a room at ${a + 14} °C at a rate proportional to the difference (k = ${d}).`, `T' = -${d}(T-${a + 14})`, [`T' = -${d}T`, `T' = ${d}(T-${a + 14})`, `T' = -${d}(T+${a + 14})`]],
      [`Bir nüfus %${p} hızla büyüyor ama ${a} binin üstüne çıkamıyor. P: bin.`, `A population grows at ${p} % but cannot exceed ${a} thousand. P in thousands.`, `P' = ${d}P\\left(1-\\frac{P}{${a}}\\right)`, [`P' = ${d}P-${a}`, `P' = ${d}\\left(1-\\frac{P}{${a}}\\right)`, `P' = ${d}P(P-${a})`]],
    ]);
    return choose(r, say(tr, en), undefined, M(right), wrong.map(M), [say("Giren eksi çıkan; “orantılı” bir çarpandır.", "In minus out; “proportional” is a factor.")]);
  }),
  G("modelling", "k'yi bulmak", "Finding k", (r) => {
    const T0 = r.num(2, 6, 1), q = r.pick([2, 3, 4, 5]);
    return val(say(`Bir miktar, kendisiyle orantılı bir hızla azalıyor: ${M("A' = -kA")}. ${T0} saatte 1/${q}'i yok oldu. k?`.replace(/1\/2'i/, "yarısı").replace(/1\/3'i/, "üçte biri").replace(/1\/4'i/, "dörtte biri").replace(/1\/5'i/, "beşte biri"), `An amount falls at a rate proportional to itself: ${M("A' = -kA")}. In ${T0} hours a fraction of 1/${q} was lost. k?`), `ln(${q}/${q - 1})/${T0}`, [say(`Kalan: ${M(`1-\\frac{1}{${q}} = \\frac{${q - 1}}{${q}}`)}.`, `Left: ${M(`1-\\frac{1}{${q}} = \\frac{${q - 1}}{${q}}`)}.`), M(`e^{-${T0}k} = \\frac{${q - 1}}{${q}}`)], "k");
  }),
  G("modelling", "Denge değeri", "The equilibrium", (r) => {
    const c = r.num(2, 9, 1), y = r.num(2, 12, 1) * 5, a = c * y, u = r.pick(["y", "P", "Q"]);
    return val(say(`${M(`${u}' = ${a}-${c}${u}`)} modelinde uzun vadeli değer?`, `The long-run value in the model ${M(`${u}' = ${a}-${c}${u}`)}?`), String(y), [M(`${u}' = 0 \\Rightarrow ${c}${u} = ${a}`)], u);
  }),
  C("modelling", [
    ["Denklemin iki yanının birimi aynı olmalıdır.", "Both sides of the equation must have the same unit.", true, "Örneğin kg/dk = kg/dk.", "For example kg/min = kg/min."],
    ["“Üçte biri çözündü” ise A = A₀/3 olur.", "If “a third has dissolved”, then A = A₀/3.", false, "Kalan 2A₀/3.", "What is left is 2A₀/3."],
    ["Limit hız, düşme denkleminde v′ = 0 koyarak bulunur.", "The limiting speed comes from v′ = 0 in the falling equation.", true, "mg = γv.", "mg = γv."],
    ["Hızla orantılı direnç denklemi doğrusal olmaktan çıkarır.", "Drag proportional to the speed makes the equation nonlinear.", false, "mv′ = mg − γv lineerdir; v² olsaydı olmazdı.", "mv′ = mg − γv is linear; with v² it would not be."],
    ["A′ = −kA için yarıya inme süresi başlangıç miktarına bağlıdır.", "For A′ = −kA the time to halve depends on the initial amount.", false, "ln 2/k: A₀ sadeleşir.", "ln 2/k: A₀ cancels."],
    ["Giren eksi çıkan ilkesi nüfus için de geçerlidir.", "In minus out holds for populations too.", true, "Doğum ve göç eksi ölüm.", "Births and arrivals minus deaths."],
  ]),

  G("linear", "Başlangıç değer problemi", "Initial value problem", (r) => {
    if (r.num(0, 1, 1)) { const a = sg(r, -5, 5), k = sg(r, -6, 6), y0 = r.num(-5, 5, 1), c = y0 - k; return ivp(`${sum([1, "y'"], [a, "y"])} = ${a * k}`, [["y(0)", y0]], sum([k, ""], [c, ex(-a)]), [M(`\\mu = ${T(ex(a))}, \\quad (\\mu y)' = ${T(sum([a * k, ex(a)]))}`), M(`y = ${k}+c\\,${T(ex(-a))}, \\quad c = ${c}`)]); }
    const n = r.num(1, 4, 1), m = r.num(1, 3, 1), k = r.num(1, 4, 1), y1 = r.num(0, 7, 1), c = y1 - k;
    return ivp(`x y'+${k1(n)}y = ${k * (n + m)}x^${m}`.replace("x^1", "x"), [["y(1)", y1]], sum([k, m === 1 ? "x" : `x^${m}`], [c, `(1/x^${n})`]).replace("(1/x^1)", "(1/x)"), [M(`\\mu = x^{${n}}`.replace("^{1}", "")), M(`(x^{${n}}y)' = ${k * (n + m)}x^{${n + m - 1}}`.replaceAll("^{1}", "")), M(`y = ${k1(k)}x^{${m}}+\\frac{c}{x^{${n}}}, \\quad c = ${c}`.replaceAll("^{1}", ""))]);
  }),
  G("linear", "İntegral çarpanı", "The integrating factor", (r) => {
    const a = r.num(1, 5, 1), [eq, mu, p] = r.pick([[`y'+${k1(2 * a)}x\\,y = 1`, `e^(${k1(a)}x^2)`, `${2 * a}x`], [`x\\,y'-${k1(a)}y = x^2`, `x^(-${a})`, `-\\frac{${a}}{x}`], [`x\\,y'+${k1(a)}y = \\sin x`, `x^${a}`, `\\frac{${a}}{x}`], [`y'-${k1(a)}y = x`, ex(-a), `-${a === 1 ? 1 : a}`], [`y'+\\cos(x)\\,y = ${a}`, "e^(sin(x))", "\\cos x"], [`(x+${a})\\,y'+2y = x`, `(x+${a})^2`, `\\frac{2}{x+${a}}`]]);
    return form(say(`${M(eq)} için ${M("\\mu(x)")}? (Sabit çarpan yazmayın; x > 0.)`, `${M("\\mu(x)")} for ${M(eq)}? (No constant factor; x > 0.)`), mu, [say("Önce y′'nün katsayısı 1 olmalı.", "First the coefficient of y′ must be 1."), M(`p(x) = ${p}, \\quad \\mu = e^{\\int p\\,dx}`)], "\\mu");
  }),
  C("linear", [
    ["\\(xy'+y=e^y\\) lineerdir.", "\\(xy'+y=e^y\\) is linear.", false, "eʸ var.", "There is an eʸ."],
    ["μ'ya bir sabit çarpan koymak sonucu değiştirmez.", "A constant factor in μ does not change the result.", true, "İki yandan sadeleşir.", "It cancels on both sides."],
    ["\\(y'+3y=12\\) çözümlerinin hepsi 4'e yaklaşır.", "All solutions of \\(y'+3y=12\\) approach 4.", true, "y = 4 + ce⁻³ˣ.", "y = 4 + ce⁻³ˣ."],
    ["Lineer denklemde sabit c en sona eklenir.", "In a linear equation the constant c is added at the very end.", false, "İntegralde gelir ve μ'ya bölünür.", "It comes with the integral and is divided by μ."],
    ["\\(2y'+6y=1\\) için \\(\\mu=e^{6x}\\).", "For \\(2y'+6y=1\\), \\(\\mu=e^{6x}\\).", false, "Önce 2'ye bölün: e³ˣ.", "Divide by 2 first: e³ˣ."],
    ["Lineer bir denklemin iki çözümünün farkı homogen denklemi çözer.", "The difference of two solutions of a linear equation solves the homogeneous one.", true, "Sağ yanlar birbirini götürür.", "The right sides cancel."],
  ]),

  G("separable", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const k = r.num(0, 2, 1), a = r.num(1, 4, 1), y0 = r.num(1, 5, 1);
    if (k === 0) { const n = r.num(1, 3, 1), s = r.pick([1, -1]); return ivp(`y' = ${s < 0 ? "-" : ""}${k1(a * (n + 1))}x^${n} y`.replace("x^1 ", "x "), [["y(0)", y0]], `${k1(y0)}e^(${s < 0 ? "-" : ""}${k1(a)}x^${n + 1})`, [M(`\\int\\frac{dy}{y} = ${s < 0 ? "-" : ""}\\int ${a * (n + 1)}x^{${n}}\\,dx`.replace("^{1}", "")), M(`\\ln|y| = ${s < 0 ? "-" : ""}${k1(a)}x^{${n + 1}}+c`)]); }
    if (k === 1) return ivp(`y' = ${3 * a}x^2/(2y)`, [["y(0)", y0]], `sqrt(${k1(a)}x^3+${y0 * y0})`, [M(`2y\\,dy = ${3 * a}x^2\\,dx`), M(`y^2 = ${k1(a)}x^3+c, \\quad c = ${y0 * y0}`), say("y(0) > 0: artı kök.", "y(0) > 0: the positive root.")]);
    return ivp(`y' = ${k1(a)}y^2`, [["y(0)", y0]], `${y0}/(1-${k1(a * y0)}x)`, [M(`-\\frac{1}{y} = ${k1(a)}x+c, \\quad c = -\\frac{1}{${y0}}`)]);
  }),
  G("separable", "Kaybolan çözümler", "Lost solutions", (r) => {
    const a = r.num(1, 5, 1), [Y, right, wrong] = r.pick([[`(y^2-${a * a})`, `y = \\pm ${a}`, [`y = ${a}`, `y = ${a * a + 1}`, "y = 0"]], [`y(y-${a})`, `y = 0,\\; y = ${a}`, [`y = ${a}`, "y = 0", `y = 0,\\; y = -${a}`]], [`(y+${a})`, `y = -${a}`, [`y = ${a}`, "y = 0", `y = \\pm ${a}`]]]), X = r.pick(["x", "e^x", "\\cos x"]);
    return choose(r, say(`${M(`y' = ${X}\\,${Y}`)} denkleminde bölerken kaybolan sabit çözümler?`, `Which constant solutions are lost by dividing in ${M(`y' = ${X}\\,${Y}`)}?`), undefined, M(right), wrong.map(M), [say("y'li çarpanın kökleri sabit çözümdür.", "The zeros of the factor in y are constant solutions.")]);
  }),
  G("separable", "Nerede patlar?", "Where does it blow up?", (r) => { const a = r.num(1, 4, 1), b = r.num(1, 5, 1); return val(say(`${M(`y' = ${k1(a)}y^2, \\; y(0) = ${b}`)}. Çözüm hangi x'te sonsuza gider?`, `${M(`y' = ${k1(a)}y^2, \\; y(0) = ${b}`)}. At which x does the solution become infinite?`), fr(1, a * b), [M(`y = \\frac{${b}}{1-${k1(a * b)}x}`)], "x"); }),
  C("separable", [
    ["\\(y'=x+y\\) ayrılabilir.", "\\(y'=x+y\\) separates.", false, "Toplam çarpanlara ayrılmaz.", "A sum does not factor."], ["\\(y'=e^{x-y}\\) ayrılabilir.", "\\(y'=e^{x-y}\\) separates.", true, "eˣ · e⁻ʸ.", "eˣ · e⁻ʸ."], ["Otonom her denklem ayrılabilir.", "Every autonomous equation separates.", true, "X(x) = 1.", "X(x) = 1."],
    ["\\(\\ln|y|=x+c\\) ise \\(y=e^x+c\\).", "If \\(\\ln|y|=x+c\\) then \\(y=e^x+c\\).", false, "y = Ceˣ.", "y = Ceˣ."], ["\\(y'=1+x+y+xy\\) ayrılabilir.", "\\(y'=1+x+y+xy\\) separates.", true, "(1 + x)(1 + y).", "(1 + x)(1 + y)."], ["Bölerken kaybolan çözüm C'nin bir değeriyle hep geri gelir.", "A solution lost by dividing always comes back for some C.", false, "Bazıları tekil kalır.", "Some stay singular."],
  ]),

  G("homogeneous", "v'nin denklemi", "The equation of v", (r) => {
    const a = r.num(1, 5, 1), [y, F, d] = r.pick([[`\\frac{x^2+${a}y^2}{xy}`, `(1+${k1(a - 1)}v^2)/v`.replace("0v", "0*v"), `\\frac{1+${k1(a)}v^2}{v}`], [`\\frac yx+${a}`, String(a), `v+${a}`], [`\\frac{x+${k1(a)}y}{x}`, a === 1 ? "1" : `1+${k1(a - 1)}v`, `1+${k1(a)}v`], [`\\frac{y^2+${a + 1}xy}{x^2}`, `v^2+${k1(a)}v`, `v^2+${a + 1}v`], [`\\frac yx+e^{${k1(a)}y/x}`, `e^(${k1(a)}v)`, `v+e^{${k1(a)}v}`]]), show = y.replace("+1y", "+y");
    return form(say(`${M(`y' = ${show}`)} için ${M("y = vx")} konuyor. ${M("x\\,v'")}, v cinsinden?`, `Put ${M("y = vx")} into ${M(`y' = ${show}`)}. ${M("x\\,v'")} in terms of v?`), F.replace("1+0*v^2", "1").replace("(1+v^2)/v", "(1+v^2)/v"), [M(`v+xv' = ${d}`), say("v'yi çıkarın.", "Subtract v.")], "x\\,v'", "v");
  }),
  G("homogeneous", "Başlangıç değer problemi", "Initial value problem", (r) => { const a = sg(r, -5, 5), b = r.num(-4, 4, 1); return ivp(`x y' = ${sum([1, "y"], [a, "x"])}`, [["y(1)", b]], sum([a, "x ln(x)"], [b, "x"]), [M(`y = vx: \\; xv' = ${a}`), M(`v = ${k1(a)}\\ln x+c, \\quad c = ${b}`)]); }),
  G("homogeneous", "Hangisi homogen?", "Which one is homogeneous?", (r) => {
    const a = r.num(2, 7, 1), good = r.pick([`y' = \\frac{x^2+${a}y^2}{xy}`, `y' = \\frac{x-${a}y}{x+y}`, `xy' = y+\\sqrt{x^2+${a}y^2}`, `y' = \\frac yx+\\sin\\frac{${a}y}{x}`]), bad = [`y' = \\frac{x+${a}}{y}`, `y' = \\frac{x^2+y}{x^2}`, `y' = x+${a}y`, `y' = \\frac{x^2+${a}y}{xy}`, `y' = \\sin(${a}xy)`];
    return choose(r, say("Hangisi y = vx ile ayrılır?", "Which one separates with y = vx?"), undefined, M(good), bad.map(M), [say("Bütün terimler aynı derecede olmalı.", "All terms must have the same degree.")]);
  }),
  C("homogeneous", [
    ["\\(y=vx\\) ise \\(y'=v'x\\).", "If \\(y=vx\\) then \\(y'=v'x\\).", false, "y′ = v + xv′.", "y′ = v + xv′."], ["Homogen denklemin alanında orijinden çıkan bir doğru üzerindeki eğimler eşittir.", "In the field of a homogeneous equation the slopes along a line through the origin are equal.", true, "Eğim yalnız y/x'e bağlı.", "The slope depends on y/x alone."], ["\\(y'=\\frac{x+y+1}{x-y}\\) homogendir.", "\\(y'=\\frac{x+y+1}{x-y}\\) is homogeneous.", false, "1'in derecesi 0.", "The 1 has degree 0."],
    ["Yanıtı v cinsinden bırakmak yeterlidir.", "It is enough to leave the answer in v.", false, "v = y/x ile geri dönülür.", "Go back with v = y/x."], ["\\((x^2+y^2)dx-2xy\\,dy=0\\) homogendir.", "\\((x^2+y^2)dx-2xy\\,dy=0\\) is homogeneous.", true, "Üç terim de 2. derece.", "All three terms have degree 2."], ["“Homogen” sözcüğü lineer denklemlerde sağ yanın sıfır olması demektir.", "For linear equations “homogeneous” means that the right side is zero.", true, "Aynı sözcük, başka anlam.", "The same word with another meaning."],
  ]),

  G("exact", "Bilinmeyen katsayı", "The unknown coefficient", (r) => {
    const k = r.num(2, 6, 1), a = r.num(1, 5, 1), [q, ans, s] = r.pick([[`(b\\,x y^2+${a})\\,dx+(${2 * k}x^2y+y)\\,dy = 0`, 2 * k, `2bxy = ${4 * k}xy`], [`(${3 * k}x^2y+y^2)\\,dx+(b\\,x^3+2xy)\\,dy = 0`, k, `${3 * k}x^2+2y = 3bx^2+2y`], [`(b\\,y\\cos x+${k1(a)}x)\\,dx+(${k}\\sin x+y)\\,dy = 0`, k, `b\\cos x = ${k}\\cos x`], [`(y e^{xy}+${a})\\,dx+(b\\,x e^{xy}+y^2)\\,dy = 0`, 1, "(1+xy)e^{xy} = b(1+xy)e^{xy}"]]);
    return val(say(`${M(q)} hangi b için tamdır?`, `For which b is ${M(q)} exact?`), String(ans), [M("M_y = N_x"), M(s)], "b");
  }),
  G("exact", "F'yi kurmak", "Building F", (r) => {
    const a = r.num(1, 4, 1), b = r.num(1, 5, 1), [F, Mx, Ny] = r.pick([[`${k1(a)}x^2 y+${k1(b)}y^2`, `${2 * a}xy`, `${k1(a)}x^2+${2 * b}y`], [`${k1(a)}x y^2+${k1(b)}x^2`, `${k1(a)}y^2+${2 * b}x`, `${2 * a}xy`], [`x^3+${k1(a)}x y+${k1(b)}y^3`, `3x^2+${k1(a)}y`, `${k1(a)}x+${3 * b}y^2`], [`x sin(y)+${k1(a)}x^2`, `\\sin y+${2 * a}x`, "x\\cos y"]]);
    return form(say(`${M(`(${Mx})\\,dx+(${Ny})\\,dy = 0`)}, çözüm ${M("F(x,y) = c")}. ${M("F(0,\\,0) = 0")} olan F?`, `${M(`(${Mx})\\,dx+(${Ny})\\,dy = 0`)} has the solution ${M("F(x,y) = c")}. F with ${M("F(0,\\,0) = 0")}?`), F, [M(`F = \\int(${Mx})\\,dx+h(y)`), M(`F_y = ${Ny}`)], "F", "xy");
  }),
  G("exact", "Tam mı?", "Exact or not?", (r) => {
    const a = r.num(2, 6, 1), good = r.pick([`(${2 * a}xy+1)\\,dx+(${a}x^2+y)\\,dy = 0`, `(y^2+x)\\,dx+(2xy-${a})\\,dy = 0`, `(e^y+${a}x)\\,dx+(xe^y+y)\\,dy = 0`]), bad = [`${a}y\\,dx+x\\,dy = 0`, `(xy+1)\\,dx+(x^2+y)\\,dy = 0`, `(y^2+x)\\,dx-(2xy-${a})\\,dy = 0`, `(x+y)\\,dx+(${a}x+y)\\,dy = 0`];
    return choose(r, say("Hangisi tamdır?", "Which one is exact?"), undefined, M(good), bad.map(M), [M("M_y = N_x")]);
  }),
  C("exact", [
    ["Ayrılabilir \\(M(x)dx+N(y)dy=0\\) her zaman tamdır.", "A separated equation \\(M(x)dx+N(y)dy=0\\) is always exact.", true, "İki türev de 0.", "Both derivatives are 0."], ["Tamlık için \\(M_x=N_y\\) gerekir.", "Exactness needs \\(M_x=N_y\\).", false, "\\(M_y = N_x\\).", "\\(M_y = N_x\\)."], ["\\(h'(y)\\) içinde x kalması bir hata işaretidir.", "An x left in \\(h'(y)\\) is a sign of a mistake.", true, "h yalnız y'ye bağlı olmalı.", "h may depend on y alone."],
    ["\\(y'=\\frac AB\\) için N = B alınır.", "For \\(y'=\\frac AB\\) take N = B.", false, "A dx − B dy = 0: N = −B.", "A dx − B dy = 0: N = −B."], ["Tam denklemin çözümü bir seviye eğrisidir.", "The solution of an exact equation is a level curve.", true, "F(x, y) = c.", "F(x, y) = c."], ["Çözümde y'yi yalnız bırakmak zorunludur.", "You must solve the answer for y.", false, "Kapalı çözüm geçerlidir.", "An implicit solution is valid."],
  ]),

  G("integrating-factors", "Çarpanı bulmak", "Finding the factor", (r) => {
    const a = r.num(1, 5, 1);
    if (r.num(0, 1, 1)) { const n = r.num(1, 4, 1); return form(say(`${M(`(${k1(n + 1)}y+${k1(a)}x)\\,dx+x\\,dy = 0`)}: yalnız x'e bağlı ${M("\\mu(x)")}? (Sabit çarpansız.)`, `${M(`(${k1(n + 1)}y+${k1(a)}x)\\,dx+x\\,dy = 0`)}: ${M("\\mu(x)")} in x alone? (No constant factor.)`), n === 1 ? "x" : `x^${n}`, [M(`\\frac{M_y-N_x}{N} = \\frac{${n + 1}-1}{x} = \\frac{${n}}{x}`)], "\\mu"); }
    const n = r.num(1, 4, 1); return form(say(`${M(`y\\,dx+(${k1(n + 1)}x+${k1(a)}y^2)\\,dy = 0`)}: yalnız y'ye bağlı ${M("\\mu(y)")}? (Sabit çarpansız.)`, `${M(`y\\,dx+(${k1(n + 1)}x+${k1(a)}y^2)\\,dy = 0`)}: ${M("\\mu(y)")} in y alone? (No constant factor.)`), n === 1 ? "y" : `y^${n}`, [M(`\\frac{N_x-M_y}{M} = \\frac{${n + 1}-1}{y} = \\frac{${n}}{y}`)], "\\mu", "y");
  }),
  G("integrating-factors", "Çarptıktan sonra", "After multiplying", (r) => {
    const n = r.num(2, 5, 1), a = r.num(1, 4, 1);
    return form(say(`${M(`(${n}y+${a * (n + 1)}x)\\,dx+x\\,dy = 0`)}, ${M(`\\mu = x^{${n - 1}}`.replace("^{1}", ""))} ile tam olur. ${M("F(0,\\,0) = 0")} olan F?`, `${M(`(${n}y+${a * (n + 1)}x)\\,dx+x\\,dy = 0`)} becomes exact with ${M(`\\mu = x^{${n - 1}}`.replace("^{1}", ""))}. F with ${M("F(0,\\,0) = 0")}?`), `x^${n} y+${k1(a)}x^${n + 1}`, [M(`F_x = ${n}x^{${n - 1}}y+${a * (n + 1)}x^{${n}}`.replace("^{1}", "")), M(`F_y = x^{${n}}`)], "F", "xy");
  }),
  C("integrating-factors", [
    ["\\(\\frac{M_y-N_x}N\\) yalnız x'e bağlıysa \\(\\mu(x)\\) vardır.", "If \\(\\frac{M_y-N_x}N\\) depends on x alone, a \\(\\mu(x)\\) exists.", true, "μ = exp(∫ oran dx).", "μ = exp(∫ quotient dx)."], ["Çarpan, denklemin çözüm eğrilerini değiştirir.", "The factor changes the solution curves.", false, "−M/N oranı aynı kalır.", "The quotient −M/N stays the same."], ["Her denklemin yalnız x'e ya da y'ye bağlı bir çarpanı vardır.", "Every equation has a factor in x alone or y alone.", false, "İki oran da karışık çıkabilir.", "Both quotients may be mixed."],
    ["\\(y\\,dx-x\\,dy=0\\) için \\(\\frac1{y^2}\\) bir çarpandır.", "\\(\\frac1{y^2}\\) is a factor for \\(y\\,dx-x\\,dy=0\\).", true, "d(x/y) = 0 olur.", "It gives d(x/y) = 0."], ["\\(y\\,dx-x\\,dy=0\\) için tek çarpan \\(\\frac1{y^2}\\)'dir.", "\\(\\frac1{y^2}\\) is the only factor for \\(y\\,dx-x\\,dy=0\\).", false, "1/x² ve 1/(xy) de olur.", "1/x² and 1/(xy) work too."], ["Lineer denklemin μ'sü bu yöntemin özel hâlidir.", "The μ of a linear equation is a special case of this method.", true, "N = 1, \\(M_y = p\\).", "N = 1, \\(M_y = p\\)."],
  ]),

  G("bernoulli", "v'nin denklemi", "The equation of v", (r) => {
    const n = r.num(2, 5, 1), p = sg(r, -4, 4), q = sg(r, -4, 4), m = 1 - n, L = (a, c) => M(`${sum([1, "v'"], [a, "v"])} = ${c}`);
    return choose(r, say(`${M(`${sum([1, "y'"], [p, "y"])} = ${k1(q)}y^{${n}}`)}, ${M(`v = y^{${m}}`)}. v'nin denklemi?`, `${M(`${sum([1, "y'"], [p, "y"])} = ${k1(q)}y^{${n}}`)}, ${M(`v = y^{${m}}`)}. The equation of v?`), undefined, L(m * p, m * q), [L(p, q), L(m * p, q), L(-m * p, m * q), L(p, m * q), L(m * p, -m * q)], [M(`v' = ${m === -1 ? "-" : m}y^{${-n}}y'`), say(`p ve q, ${M(String(m))} ile çarpılır.`, `p and q are multiplied by ${M(String(m))}.`)]);
  }),
  G("bernoulli", "Başlangıç değer problemi", "Initial value problem", (r) => {
    // y' + a y = b y²: 1/y = b/a + (1/y0 − b/a)e^{ax}; with b = a·k the numbers stay whole
    const a = sg(r, -3, 3), k = r.num(1, 4, 1), c = sg(r, 1, 4), y0 = fr(1, k + c);
    return ivp(`${sum([1, "y'"], [a, "y"])} = ${k1(a * k)}y^2`, [["y(0)", y0]], `1/(${k}+${c === 1 ? "" : c}${ex(a)})`, [M(`v = \\frac1y: \\; ${sum([1, "v'"], [-a, "v"])} = ${-a * k}`), M(`v = ${k}+c\\,${T(ex(a))}, \\quad v(0) = ${k + c}`)]);
  }),
  C("bernoulli", [
    ["\\(y'+xy=xy^{-1}\\) bir Bernoulli denklemidir.", "\\(y'+xy=xy^{-1}\\) is a Bernoulli equation.", true, "n = −1, v = y².", "n = −1, v = y²."], ["n = 3 için \\(v=y^{-3}\\).", "For n = 3, \\(v=y^{-3}\\).", false, "v = y¹⁻³ = y⁻².", "v = y¹⁻³ = y⁻²."], ["Lojistik denklem bir Bernoulli denklemidir.", "The logistic equation is a Bernoulli equation.", true, "n = 2.", "n = 2."],
    ["n > 1 ise y = 0 da bir çözümdür.", "If n > 1, y = 0 is a solution too.", true, "İki yan da sıfır.", "Both sides are zero."], ["\\(y'+y=\\sin y\\) bir Bernoulli denklemidir.", "\\(y'+y=\\sin y\\) is a Bernoulli equation.", false, "Sağda y'nin bir kuvveti yok.", "There is no power of y on the right."], ["Dönüşümden sonra v için lineer bir denklem kalır.", "After the substitution a linear equation for v is left.", true, "Yöntemin amacı bu.", "That is the point of the method."],
  ]),

  G("substitutions", "Yeni değişkenin denklemi", "The equation of the new variable", (r) => {
    const a = r.num(1, 4, 1), b = r.num(1, 3, 1), c = r.num(1, 5, 1), u = `${k1(a)}x+${k1(b)}y+${c}`, [f, F, d] = r.pick([[`(${u})^2`, `${a}+${k1(b)}v^2`, "v^2"], [`e^{${u}}`, `${a}+${k1(b)}e^v`, "e^v"], [`\\frac{1}{${u}}`, `${a}+${b}/v`, "\\frac1v"], [`\\sqrt{${u}}`, `${a}+${k1(b)}sqrt(v)`, "\\sqrt v"]]);
    return form(say(`${M(`y' = ${f}, \\quad v = ${u}`)}. ${M("v'")}, v cinsinden?`, `${M(`y' = ${f}, \\quad v = ${u}`)}. ${M("v'")} in terms of v?`), F, [M(`v' = ${a}+${k1(b)}y'`), M(`y' = ${d}`)], "v'", "v");
  }),
  G("substitutions", "Clairaut: zarf", "Clairaut: the envelope", (r) => {
    const a = sg(r, -4, 4), d = 4 * a, ans = `${d > 0 ? "-" : ""}x^2/${Math.abs(d)}`;
    const q = form(say(`${M(`y = xy'${a > 0 ? "+" : "-"}${k1(Math.abs(a))}(y')^2`)} denkleminin tekil çözümü (doğruların zarfı)?`, `The singular solution of ${M(`y = xy'${a > 0 ? "+" : "-"}${k1(Math.abs(a))}(y')^2`)} (the envelope of the lines)?`), ans, [M(`x+f'(p) = x${2 * a > 0 ? "+" : "-"}${Math.abs(2 * a)}p = 0`), M(`p = ${T(fr(-1, 2 * a), "")}x`), say("p'yi denkleme koyun.", "Put p into the equation.")], "y");
    return { ...q, check: { eq: `y = x y'${a > 0 ? "+" : "-"}${k1(Math.abs(a))}(y')^2`, y: ans, x: "x", conds: [] } };
  }),
  G("substitutions", "Riccati", "Riccati", (r) => {
    // y' = 1 + (x − y)²·k …: y1 = x is a solution of y' = 1 + k(y − x)²; y = x + 1/u, u' = −k
    const k = r.num(1, 4, 1), c = r.num(1, 5, 1);
    return ivp(`y' = 1+${k1(k)}(y-x)^2`, [["y(0)", fr(1, c)]], `x+1/(${c}-${k1(k)}x)`, [M("y_1 = x, \\quad y = x+\\frac1u"), M(`u' = -${k}, \\quad u = ${c}-${k1(k)}x`)], "x", say(`${M("y_1 = x")} bir çözüm. `, `${M("y_1 = x")} is one solution. `));
  }),
  C("substitutions", [
    ["\\(y=xy'+f(y')\\) denkleminin çözümleri arasında doğrular vardır.", "Among the solutions of \\(y=xy'+f(y')\\) there are lines.", true, "y = cx + f(c).", "y = cx + f(c)."], ["Riccati denklemi bir çözümü bilinmeden de her zaman formülle çözülür.", "Riccati's equation can always be solved by a formula, even if no solution is known.", false, "Genel formülü yoktur.", "There is no general formula."], ["\\(y'=\\cos(x+y)\\) için u = x + y işe yarar.", "u = x + y helps with \\(y'=\\cos(x+y)\\).", true, "u′ = 1 + cos u ayrılır.", "u′ = 1 + cos u separates."],
    ["y'nin geçmediği ikinci mertebe denklemde p = y′ denir.", "In a second-order equation without y, put p = y′.", true, "Mertebe bir düşer.", "The order drops by one."], ["Clairaut denkleminin zarfı, ailedeki doğrulardan biridir.", "The envelope of a Clairaut equation is one of the lines of the family.", false, "Hepsine teğet ayrı bir eğridir.", "It is a separate curve that touches them all."], ["\\(y'=\\frac{x-y-3}{x+y-1}\\) kaydırmayla homogen olur.", "\\(y'=\\frac{x-y-3}{x+y-1}\\) becomes homogeneous by a shift.", true, "Başlangıç, doğruların kesişimine taşınır.", "The origin moves to the crossing of the lines."],
  ]),

  G("existence", "En geniş aralık", "The largest interval", (r) => {
    const a = r.num(2, 5, 1), b = r.num(1, 3, 1), x0 = r.pick([-a - 2, 0, b + 1 > a - 1 ? 0 : 0, a + 3]), eq = `(x^2-${a * a})y'+xy = \\frac{1}{x+${a + 2 + b}}`, z = a + 2 + b, I = (p, q) => `(${p},\\, ${q})`.replace(",", t(";", ",")), right = x0 === 0 ? I(-a, a) : x0 > a ? I(a, "\\infty") : I(-z, -a);
    return choose(r, say(`${M(`${eq}, \\; y(${x0}) = 1`)}. Çözümün kesin var olduğu en geniş aralık?`, `${M(`${eq}, \\; y(${x0}) = 1`)}. The largest interval on which a solution surely exists?`), undefined, M(right), [I(-a, a), I(a, "\\infty"), I(-z, -a), I("-\\infty", "\\infty"), I("-\\infty", -a), I(-z, a)].map(M), [say(`Sorunlu noktalar: ${M(`\\pm ${a}, \\; -${z}`)}.`, `Trouble spots: ${M(`\\pm ${a}, \\; -${z}`)}.`)]);
  }),
  G("existence", "Teklik güvencesi yok", "No promise of uniqueness", (r) => {
    const a = r.num(1, 5, 1), c = r.num(1, 4, 1), P = (x, y) => M(`y(${x}) = ${y}`), [f, right, wrong, why] = r.pick([[`${a}y^{1/3}`, P(c, 0), [P(0, c), P(c, 1), P(0, -c)], `f_y = \\frac{${a}}{3}y^{-2/3}`], [`\\sqrt{y-${a}}`, P(0, a), [P(0, a + 1), P(a, a + c + 1), P(c, a + 7)], `f_y = \\frac{1}{2\\sqrt{y-${a}}}`], [`(y-x)^{2/3}`, P(c, c), [P(0, c), P(c, c + 1), P(c + 1, 0)], "f_y = \\frac23(y-x)^{-1/3}"]]);
    return choose(r, say(`${M(`y' = ${f}`)}. Teorem hangi koşulda teklik <em>vermez</em>?`, `${M(`y' = ${f}`)}. For which condition does the theorem <em>not</em> give uniqueness?`), undefined, right, wrong, [M(why), say("Orada sınırsız.", "It is unbounded there.")]);
  }),
  C("existence", [
    ["Teklik geçerliyse iki çözüm eğrisi kesişemez.", "Where uniqueness holds, two solution curves cannot cross.", true, "Kesişim noktasından iki çözüm geçerdi.", "Two solutions would pass through the crossing."], ["f her yerde sürekliyse çözüm her x için vardır.", "If f is continuous everywhere, the solution exists for all x.", false, "y′ = y² sonlu x'te patlar.", "y′ = y² blows up at a finite x."], ["Lineer denklemde aralık katsayılardan okunur.", "For a linear equation the interval is read off the coefficients.", true, "p ve g'nin sürekli olduğu parça.", "The piece where p and g are continuous."],
    ["\\(y'=y^{1/3},\\;y(0)=0\\) tek çözümlüdür.", "\\(y'=y^{1/3},\\;y(0)=0\\) has only one solution.", false, "y = 0 ve \\((2x/3)^{3/2}\\).", "y = 0 and \\((2x/3)^{3/2}\\)."], ["∂f/∂y sınırsızsa teklik kesinlikle bozulur.", "If ∂f/∂y is unbounded, uniqueness surely fails.", false, "Teorem susar; teklik yine de olabilir.", "The theorem is silent; the solution may still be unique."], ["Aralık başlangıç noktasını içermelidir.", "The interval must contain the starting point.", true, "Sorunlu noktanın ötesine atlanmaz.", "It does not jump over a trouble spot."],
  ]),

  G("which-type", "Hangi tür?", "Which type?", (r) => {
    const a = r.num(2, 7, 1), N = { s: say("ayrılabilir", "separable"), l: say("lineer", "linear"), h: say("homogen", "homogeneous"), e: say("tam", "exact"), b: say("Bernoulli", "Bernoulli"), u: say("u = ax + by + c dönüşümü", "the substitution u = ax + by + c") };
    const [eq, k, tr, en] = r.pick([[`y' = x^${a}(1+y^2)`, "s", "x'li ve y'li çarpan.", "A factor in x and one in y."], [`y'+\\frac{${a}}{x}y = \\cos x`, "l", "y birinci kuvvetten.", "y to the first power."], [`y' = \\frac{x^2+${a}y^2}{xy}`, "h", "Bütün terimler 2. derece.", "All terms of degree 2."], [`(${a}x^2+2xy)\\,dx+(x^2+\\cos y)\\,dy = 0`, "e", "\\(M_y = 2x = N_x\\).", "\\(M_y = 2x = N_x\\)."], [`y'+y = xy^${a}`, "b", `Sağda \\(y^${a}\\).`, `\\(y^${a}\\) on the right.`], [`y' = (x+y+${a})^2`, "u", "Kare içinde x + y toplu.", "x + y stands together inside the square."], [`y' = \\frac{y}{x}+\\tan\\frac{y}{x}+0`.replace("+0", ""), "h", "Yalnız y/x var.", "Only y/x appears."], [`(${a}+ye^{xy})\\,dx+(xe^{xy}+y^2)\\,dy = 0`, "e", "\\(M_y = N_x = (1+xy)e^{xy}\\).", "\\(M_y = N_x = (1+xy)e^{xy}\\)."], [`xy'-${a}y = x^${a + 2}e^x`, "l", "x'e bölünce standart biçim.", "Divide by x for the standard form."]]);
    return choose(r, say(`${M(eq)} için doğru başlangıç?`, `The right start for ${M(eq)}?`), undefined, N[k], Object.entries(N).filter(([q]) => q !== k).map((q) => q[1]), [say(tr, en)]);
  }),
  G("which-type", "Doğru dönüşüm", "The right substitution", (r) => {
    const n = r.num(2, 5, 1), a = r.num(2, 6, 1), [eq, right, wrong, tr, en] = r.pick([[`y'+${a}y = xy^${n}`, `v = y^{${1 - n}}`, ["v = \\frac yx", `v = y^{${n}}`, `v = ${a}x+y`], "Bernoulli: 1 − n.", "Bernoulli: 1 − n."], [`xy' = y+\\sqrt{x^2+${a}y^2}`, "v = \\frac yx", ["v = y^{-1}", `v = x+${a}y`, "v = xy"], "Homogen.", "Homogeneous."], [`y' = \\sin(${a}x+y)`, `v = ${a}x+y`, ["v = \\frac yx", "v = \\sin y", `v = ${a}xy`], "Sinüsün içi yeni değişken.", "The inside of the sine is the new variable."], [`xy''+${a}y' = x^2`, "v = y'", ["v = \\frac yx", "v = xy", "v = y^{-1}"], "y yok: mertebe düşer.", "No y: the order drops."]]);
    return choose(r, M(eq), undefined, M(right), wrong.map(M), [say(tr, en)]);
  }),
  C("which-type", [
    ["Bir denklem hem lineer hem ayrılabilir olabilir.", "An equation can be both linear and separable.", true, "y′ = xy.", "y′ = xy."], ["\\(y'=\\frac{y}{x+y^2}\\) x'e göre lineer yazılabilir.", "\\(y'=\\frac{y}{x+y^2}\\) can be written as linear in x.", true, "dx/dy = x/y + y.", "dx/dy = x/y + y."], ["\\(y'=x^2+y^2\\) ayrılabilir.", "\\(y'=x^2+y^2\\) separates.", false, "Toplam ayrılmaz; aslında bir Riccati denklemidir.", "A sum does not; it is a Riccati equation."],
    ["Tam olmayan bir denklem çözülemez.", "An equation that is not exact cannot be solved.", false, "Çarpan ya da başka yöntem denenir.", "Try a factor or another method."], ["\\(y'=\\frac{x+y}{x}\\) hem homogen hem lineerdir.", "\\(y'=\\frac{x+y}{x}\\) is both homogeneous and linear.", true, "1 + y/x.", "1 + y/x."], ["\\(y'=e^{x+y}\\) lineerdir.", "\\(y'=e^{x+y}\\) is linear.", false, "eʸ var; ama ayrılabilir.", "There is an eʸ; but it separates."],
  ]),

  G("mixing", "Depodaki tuz", "Salt in a tank", (r) => {
    const f = r.num(2, 8, 1), V = f * r.pick([10, 20, 25, 50]), k = r.pick([0, 0.1, 0.2, 0.3, 0.4]), Q0 = r.num(1, 9, 1) * 5, E = Math.round(V * k * 100) / 100, m = V / f, c = Math.round((Q0 - E) * 100) / 100, q0 = c === 0 ? Q0 + 5 : Q0, d = Math.round((q0 - E) * 100) / 100;
    const q = form(say(`${V} L depoda ${q0} kg tuz var. Litresinde ${String(k).replace(".", ",")} kg tuz olan su ${f} L/dk giriyor, karışım ${f} L/dk çıkıyor. ${M("Q(t)")}?`, `A tank of ${V} L holds ${q0} kg of salt. Water with ${k} kg of salt per litre enters at ${f} L/min, the mixture leaves at ${f} L/min. ${M("Q(t)")}?`), sum([E, ""], [d, `e^(-t/${m})`]), [M(`Q' = ${Math.round(f * k * 100) / 100}-\\frac{Q}{${m}}`), M(`Q = ${E}+(${q0}-${E})e^{-t/${m}}`)], "Q", "t");
    return { ...q, check: { eq: `y' = ${Math.round(f * k * 100) / 100}-y/${m}`, y: sum([E, ""], [d, `e^(-t/${m})`]), x: "t", conds: [["y(0)", q0]] } };
  }),
  G("mixing", "Soğuma", "Cooling", (r) => {
    const M0 = r.pick([10, 15, 20, 25]), g = r.pick([80, 160, 40]), T0 = r.pick([5, 10, 12]), n = r.num(2, 3, 1), ans = M0 + g / 2 ** n;
    return val(say(`${M0 + g} °C'lik bir cisim ${M0} °C'lik odada ${T0} dakikada ${M0 + g / 2} °C'ye indi. ${n * T0}. dakikada kaç °C?`, `A body at ${M0 + g} °C cools to ${M0 + g / 2} °C in ${T0} minutes in a room at ${M0} °C. How many °C after ${n * T0} minutes?`), String(ans), [say(`Fark her ${T0} dakikada yarıya iner: ${M(`${g} \\to ${g / 2} \\to ${g / 4}${n === 3 ? ` \\to ${g / 8}` : ""}`)}.`, `The gap halves every ${T0} minutes: ${M(`${g} \\to ${g / 2} \\to ${g / 4}${n === 3 ? ` \\to ${g / 8}` : ""}`)}.`), M(`T = ${M0}+${g / 2 ** n}`)], "T");
  }),
  G("mixing", "Ne zaman?", "When?", (r) => {
    const h = r.num(2, 9, 1), q = r.pick([3, 5, 10]); return val(say(`Yarı ömrü ${h} saat olan bir maddenin ${M(`\\frac{1}{${q}}`)} kadarı ne zaman kalır? (Saat; ln ile yazın.)`, `The half-life of a substance is ${h} hours. When is ${M(`\\frac{1}{${q}}`)} of it left? (Hours; use ln.)`), `${h}ln(${q})/ln(2)`, [M(`\\left(\\tfrac12\\right)^{t/${h}} = \\frac{1}{${q}}`)], "t");
  }),
  C("mixing", [
    ["Giren ve çıkan akış eşitse hacim değişmez.", "If inflow and outflow are equal, the volume stays the same.", true, "V′ = 0.", "V′ = 0."], ["Çıkan tuz hızı, çıkan akış × Q'dur.", "The salt leaves at outflow × Q.", false, "× Q/V.", "× Q/V."], ["Uzun vadede depo, girenin derişimini alır (akışlar eşitse).", "In the long run the tank takes the concentration of the inflow (equal flows).", true, "Q → V · (girenin derişimi).", "Q → V · (concentration of the inflow)."],
    ["Soğuyan cismin sıcaklığı üstel olarak 0'a gider.", "The temperature of a cooling body goes to 0 exponentially.", false, "Fark sıfıra gider, sıcaklık odanınkine.", "The gap goes to zero, the temperature to that of the room."], ["İki yarı ömürde maddenin tamamı biter.", "After two half-lives the substance is gone.", false, "Dörtte biri kalır.", "A quarter is left."], ["\\(k=\\frac{\\ln2}{\\tau}\\).", "\\(k=\\frac{\\ln2}{\\tau}\\).", true, "\\(e^{-k\\tau} = \\frac12\\).", "\\(e^{-k\\tau} = \\frac12\\)."],
  ]),

  G("autonomous", "Kararlılık", "Stability", (r) => {
    const a = r.num(1, 3, 1), b = a + r.num(1, 3, 1), W = { s: say("kararlı", "stable"), u: say("kararsız", "unstable"), h: say("yarı kararlı", "semistable"), n: say("denge değil", "not an equilibrium") }, [f, y, k] = r.pick([[`y(${a}-y)`, a, "s"], [`y(${a}-y)`, 0, "u"], [`(y-${a})(y-${b})`, a, "s"], [`(y-${a})(y-${b})`, b, "u"], [`(y-${a})^2`, a, "h"], [`y^2(${b}-y)`, 0, "h"], [`(y-${a})(y+${b})`, b, "n"], [`${b}-y`, b, "s"]]);
    return choose(r, say(`${M(`y' = ${f}`)} için ${M(`y = ${y}`)}?`, `${M(`y = ${y}`)} for ${M(`y' = ${f}`)}?`), undefined, W[k], Object.entries(W).filter(([q]) => q !== k).map((q) => q[1]), [say("f'nin iki yandaki işaretine bakın.", "Look at the sign of f on both sides.")]);
  }),
  G("autonomous", "Nereye gider?", "Where does it go?", (r) => {
    const a = r.num(2, 5, 1), b = a + r.num(1, 4, 1), [f, y0, lim] = r.pick([[`y(y-${a})(${b}-y)`, a - 1, 0], [`y(y-${a})(${b}-y)`, `${a}.5`, b], [`y(${a}-y)`, 1, a], [`y(${a}-y)`, b + 2, a], [`(y-${a})(y-${b})`, 0, a]]);
    return val(say(`${M(`y' = ${f}, \\; y(0) = ${y0}`)}. ${M("t \\to \\infty")} için y'nin limiti?`, `${M(`y' = ${f}, \\; y(0) = ${y0}`)}. The limit of y as ${M("t \\to \\infty")}?`), String(lim), [say("Dengeleri bulun, başlangıçtaki işarete bakın.", "Find the equilibria and look at the sign at the start.")], "\\lim y");
  }),
  G("autonomous", "Lojistik büyüme", "Logistic growth", (r) => {
    const K = r.num(2, 12, 1) * 100, p = r.pick([1, 2, 4, 5]); if (r.num(0, 1, 1)) return val(say(`${M(`P' = 0.${p}P\\left(1-\\frac{P}{${K}}\\right)`)}. En yüksek büyüme hızı?`, `${M(`P' = 0.${p}P\\left(1-\\frac{P}{${K}}\\right)`)}. The highest growth rate?`), String((p * K) / 40), [M(`P = \\frac{K}{2} = ${K / 2}`), M(`0.${p}\\cdot ${K / 2}\\cdot\\tfrac12`)], "P'_{\\max}");
    const q = r.num(2, 9, 1), P0 = K / (q + 1); return Number.isInteger(P0) ? form(say(`${M(`P' = P\\left(1-\\frac{P}{${K}}\\right), \\; P(0) = ${P0}`)}. ${M("P(t)")}?`, `${M(`P' = P\\left(1-\\frac{P}{${K}}\\right), \\; P(0) = ${P0}`)}. ${M("P(t)")}?`), `${K}/(1+${q}e^(-t))`, [M(`A = \\frac{K-P_0}{P_0} = ${q}`)], "P", "t") : form(say(`${M(`P' = P\\left(1-\\frac{P}{${K}}\\right), \\; P(0) = ${K / 2}`)}. ${M("P(t)")}?`, `${M(`P' = P\\left(1-\\frac{P}{${K}}\\right), \\; P(0) = ${K / 2}`)}. ${M("P(t)")}?`), `${K}/(1+e^(-t))`, [M("A = \\frac{K-P_0}{P_0} = 1")], "P", "t");
  }),
  C("autonomous", [
    ["\\(f'(y^*)\\lt0\\) ise denge kararlıdır.", "If \\(f'(y^*)\\lt0\\) the equilibrium is stable.", true, "İki yandan da ona gelinir.", "It is approached from both sides."], ["Bir çözüm kararlı dengeyi aşıp öteki yana geçebilir.", "A solution may cross a stable equilibrium.", false, "Teklik izin vermez.", "Uniqueness forbids it."], ["Lojistik büyüme P = K'de en hızlıdır.", "Logistic growth is fastest at P = K.", false, "P = K/2'de.", "At P = K/2."],
    ["Otonom denklemin çözüm eğrileri zamanda kaydırılınca yine çözümdür.", "Shifting a solution of an autonomous equation in time gives a solution.", true, "Denklemde t yok.", "There is no t in the equation."], ["İki ardışık basit dengenin ikisi de kararlı olabilir.", "Two neighbouring simple equilibria can both be stable.", false, "f aralarında işaret değiştirmek zorunda kalırdı.", "f would have to change sign between them."], ["Eşikten az avlanma nüfusu mutlaka yok eder.", "Any harvest below the threshold wipes the population out.", false, "h < rK/4 ise kararlı bir denge kalır.", "For h < rK/4 a stable equilibrium is left."],
  ]),
];
