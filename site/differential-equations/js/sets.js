// The cards of the tools: matching pairs, and groups to sort into. Texts are a string or [Turkish, English].
export const MATCHES = {
  laplace: { title: ["f(t) ile F(s)", "f(t) and F(s)"], pairs: [["\\(1\\)", "\\(\\frac1s\\)"], ["\\(t^2\\)", "\\(\\frac{2}{s^3}\\)"], ["\\(e^{3t}\\)", "\\(\\frac{1}{s-3}\\)"], ["\\(\\sin 3t\\)", "\\(\\frac{3}{s^2+9}\\)"], ["\\(\\cos 3t\\)", "\\(\\frac{s}{s^2+9}\\)"], ["\\(t\\,e^{3t}\\)", "\\(\\frac{1}{(s-3)^2}\\)"], ["\\(e^{3t}\\cos 3t\\)", "\\(\\frac{s-3}{(s-3)^2+9}\\)"], ["\\(u_3(t)\\)", "\\(\\frac{e^{-3s}}{s}\\)"]] },
  roots: { title: ["Kökler ile çözüm", "Roots and solutions"], pairs: [["\\(r = 2,\\;-2\\)", "\\(c_1e^{2x}+c_2e^{-2x}\\)"], ["\\(r = \\pm2i\\)", "\\(c_1\\cos2x+c_2\\sin2x\\)"], ["\\(r = 2,\\;2\\)", "\\(c_1e^{2x}+c_2xe^{2x}\\)"], ["\\(r = 0,\\;2\\)", "\\(c_1+c_2e^{2x}\\)"], ["\\(r = 2\\pm i\\)", "\\(e^{2x}(c_1\\cos x+c_2\\sin x)\\)"], ["\\(r = 1\\pm2i\\)", "\\(e^{x}(c_1\\cos2x+c_2\\sin2x)\\)"], ["\\(r = 0,\\;0\\)", "\\(c_1+c_2x\\)"]] },
  portraits: { title: ["Özdeğerler ile faz resmi", "Eigenvalues and phase portraits"], pairs: [["\\(\\lambda = -1,\\;-3\\)", ["kararlı düğüm", "a stable node"]], ["\\(\\lambda = 1,\\;3\\)", ["kararsız düğüm", "an unstable node"]], ["\\(\\lambda = -1,\\;3\\)", ["eyer noktası", "a saddle point"]], ["\\(\\lambda = \\pm 2i\\)", ["merkez: kapalı eğriler", "a centre: closed curves"]], ["\\(\\lambda = -1\\pm2i\\)", ["içe dönen sarmal", "an inward spiral"]], ["\\(\\lambda = 1\\pm2i\\)", ["dışa açılan sarmal", "an outward spiral"]]] },
  models: { title: ["Cümle ile denklem", "Sentences and equations"], pairs: [[["Hız, kalan miktarla orantılı azalır.", "The rate of loss is proportional to what is left."], "\\(A' = -kA\\)"], [["Çay, odayla sıcaklık farkı kadar hızlı soğur.", "Tea cools as fast as its difference from the room."], "\\(T' = -k(T-M)\\)"], [["Nüfus büyür ama K'de durur.", "A population grows but stops at K."], "\\(P' = rP\\left(1-\\frac PK\\right)\\)"], [["Söylenti, bilenlerle bilmeyenlerin karşılaşmasıyla yayılır.", "A rumour spreads when knowers meet non-knowers."], "\\(y' = ky(N-y)\\)"], [["Düşen taşa hızın karesiyle artan direnç etki eder.", "A falling stone meets a drag that grows with the square of its speed."], "\\(mv' = mg-kv^2\\)"], [["Yay, uzamasıyla orantılı geri çeker.", "A spring pulls back in proportion to its stretch."], "\\(mu'' = -ku\\)"]] },
};
export const BUCKETS = {
  linearity: { title: ["Lineer mi?", "Linear or not?"], ask: ["Bu denklem…", "This equation is…"], groups: [["lineer", "linear"], ["lineer değil", "not linear"]], items: [
    ["\\(x^2y''+e^xy' = \\sin x\\)", 0, ["Katsayılar x'e bağlı olabilir; y'ye bağlı olamaz.", "The coefficients may depend on x but not on y."]],
    ["\\(y''+\\sin y = 0\\)", 1, ["sin y, y'nin birinci kuvveti değildir.", "sin y is not a first power of y."]],
    ["\\(yy' = x\\)", 1, ["y'nin önündeki katsayı y'ye bağlı.", "The coefficient of y′ depends on y."]],
    ["\\(y''' = x^3y+\\ln x\\)", 0, ["y birinci kuvvetten, çarpanı yalnız x.", "y appears to the first power, its factor is a function of x."]],
    ["\\((y')^2+y = 1\\)", 1, ["y′'nün karesi var.", "There is a square of y′."]],
    ["\\(\\dfrac{dy}{dt} = t^2y\\)", 0, ["y′ − t²y = 0 biçiminde.", "It has the form y′ − t²y = 0."]],
    ["\\(y'+xy = xy^3\\)", 1, ["y³: Bernoulli denklemi.", "y³: a Bernoulli equation."]],
    ["\\(\\sqrt{x}\\,y''-3y = 5\\)", 0, ["Kök, x'in üzerinde; y'nin değil.", "The root is over x and not over y."]] ] },
  types: { title: ["Hangi yöntem?", "Which method?"], ask: ["İlk bakışta en kısa yol?", "The shortest way at first sight?"], groups: [["ayrılabilir", "separable"], ["lineer", "linear"], ["homogen", "homogeneous"], ["tam", "exact"], ["Bernoulli", "Bernoulli"]], items: [
    ["\\(y' = x^2(1+y^2)\\)", 0, ["x'li çarpan · y'li çarpan.", "A factor in x times a factor in y."]],
    ["\\(y'+\\dfrac{2}{x}y = \\cos x\\)", 1, ["y birinci kuvvetten; μ = x².", "y to the first power; μ = x²."]],
    ["\\(y' = \\dfrac{x^2+y^2}{xy}\\)", 2, ["Üst ve alt aynı derecede: yalnız y/x'e bağlı.", "Top and bottom have the same degree: only y/x matters."]],
    ["\\((2xy+3)\\,dx+(x^2-1)\\,dy = 0\\)", 3, ["\\(M_y = 2x = N_x\\).", "\\(M_y = 2x = N_x\\)."]],
    ["\\(y'-y = e^xy^2\\)", 4, ["Sağda y²: v = 1/y.", "y² on the right: v = 1/y."]],
    ["\\(xy'-3y = x^5\\)", 1, ["x'e bölün: μ = x⁻³.", "Divide by x: μ = x⁻³."]],
    ["\\(y' = \\dfrac{y}{x}+e^{y/x}\\)", 2, ["Sağ yan yalnız y/x'in fonksiyonu.", "The right side is a function of y/x alone."]],
    ["\\((e^y+1)\\,dx+(xe^y+2y)\\,dy = 0\\)", 3, ["\\(M_y = e^y = N_x\\).", "\\(M_y = e^y = N_x\\)."]],
    ["\\(y' = e^{x-y}\\)", 0, ["eˣ · e⁻ʸ.", "eˣ · e⁻ʸ."]],
    ["\\(xy'+y = x^2y^4\\)", 4, ["y⁴: v = y⁻³.", "y⁴: v = y⁻³."]] ] },
  methods2: { title: ["Hangi araç?", "Which tool?"], ask: ["Bu denklem için en kısa yol?", "The shortest way for this equation?"], groups: [["belirsiz katsayılar", "undetermined coefficients"], ["parametrelerin değişimi", "variation of parameters"], ["y = xʳ", "y = xʳ"], ["mertebe düşürme", "reduction of order"]], items: [
    ["\\(y''-3y'+2y = x^2e^{x}\\)", 0, ["Sabit katsayı, sağda polinom · üstel.", "Constant coefficients, polynomial · exponential on the right."]],
    ["\\(y''+y = \\sec x\\)", 1, ["sec x'in türevleri bitmez; biçim tahmin edilemez.", "The derivatives of sec x never close up; no form can be guessed."]],
    ["\\(x^2y''-3xy'+4y = 0\\)", 2, ["Her terimde x'in kuvveti = türevin mertebesi.", "In each term the power of x equals the order of the derivative."]],
    [["\\(xy''-(x+1)y'+y = 0,\\; y_1 = e^x\\) verilmiş", "\\(xy''-(x+1)y'+y = 0\\), given \\(y_1 = e^x\\)"], 3, ["Bir çözüm biliniyor: y = v·eˣ.", "One solution is known: y = v·eˣ."]],
    ["\\(y''-2y'+y = \\dfrac{e^x}{x}\\)", 1, ["1/x bir polinom değildir.", "1/x is not a polynomial."]],
    ["\\(y''+4y = \\cos2x+x\\)", 0, ["İki parça ayrı ayrı tahmin edilir.", "The two parts are guessed one by one."]],
    ["\\(x^2y''+xy'-9y = 0\\)", 2, ["r² − 9 = 0.", "r² − 9 = 0."]],
    [["\\((1-x^2)y''-2xy'+2y = 0,\\; y_1 = x\\) verilmiş", "\\((1-x^2)y''-2xy'+2y = 0\\), given \\(y_1 = x\\)"], 3, ["Bir çözüm biliniyor: y = v·x.", "One solution is known: y = v·x."]] ] },
  overlap: { title: ["Özel çözümü x ile çarpmalı mı?", "Multiply the trial by x?"], ask: ["Homogen köklerle çakışma var mı?", "Is there an overlap with the roots?"], groups: [["çarpmaya gerek yok", "no extra factor"], ["x ile", "by x"], ["x² ile", "by x²"]], items: [
    ["\\(y''-3y'+2y = e^{3x}\\)", 0, ["Kökler 1, 2; anahtar 3.", "Roots 1, 2; key 3."]],
    ["\\(y''-3y'+2y = e^{2x}\\)", 1, ["Kökler 1, 2; anahtar 2 basit kök.", "Roots 1, 2; the key 2 is a simple root."]],
    ["\\(y''-4y'+4y = e^{2x}\\)", 2, ["2 çift kat kök.", "2 is a double root."]],
    ["\\(y''+9y = \\sin3x\\)", 1, ["Kökler ±3i; anahtar 3i.", "Roots ±3i; key 3i."]],
    ["\\(y''+9y = \\sin2x\\)", 0, ["Anahtar 2i kök değil.", "The key 2i is not a root."]],
    ["\\(y''+2y' = x^2\\)", 1, ["Polinomun anahtarı 0; 0 bir kök.", "The key of a polynomial is 0, and 0 is a root."]],
    ["\\(y'' = x+1\\)", 2, ["0 çift kat kök: iki kez integral almak demek.", "0 is a double root: it means integrating twice."]],
    ["\\(y''+2y'+5y = e^{-x}\\)", 0, ["Kökler −1 ± 2i; anahtar −1 onlardan biri değil.", "Roots −1 ± 2i; the key −1 is none of them."]] ] },
  damping: { title: ["Yay nasıl hareket eder?", "How does the spring move?"], ask: ["γ² ile 4mk'yı karşılaştırın.", "Compare γ² with 4mk."], groups: [["sönümsüz", "undamped"], ["az sönümlü", "underdamped"], ["kritik", "critical"], ["aşırı sönümlü", "overdamped"]], items: [
    ["\\(u''+9u = 0\\)", 0, ["γ = 0.", "γ = 0."]], ["\\(u''+2u'+5u = 0\\)", 1, ["4 < 20.", "4 < 20."]], ["\\(u''+6u'+9u = 0\\)", 2, ["36 = 36.", "36 = 36."]], ["\\(u''+5u'+4u = 0\\)", 3, ["25 > 16.", "25 > 16."]], ["\\(2u''+4u'+2u = 0\\)", 2, ["16 = 16.", "16 = 16."]], ["\\(4u''+u = 0\\)", 0, ["Sürtünme terimi yok.", "There is no damping term."]], ["\\(u''+u'+u = 0\\)", 1, ["1 < 4.", "1 < 4."]], ["\\(u''+10u'+16u = 0\\)", 3, ["100 > 64.", "100 > 64."]] ] },
  points: { title: ["x = 0 nasıl bir nokta?", "What kind of point is x = 0?"], ask: ["xQ/P ve x²R/P'nin limitlerine bakın.", "Look at the limits of xQ/P and x²R/P."], groups: [["adi", "ordinary"], ["düzgün tekil", "regular singular"], ["düzgün olmayan tekil", "irregular singular"]], items: [
    ["\\((1+x^2)y''+xy'-y = 0\\)", 0, ["P(0) = 1.", "P(0) = 1."]], ["\\(xy''+y'+xy = 0\\)", 1, ["xQ/P = 1, x²R/P = x²: ikisi de sonlu.", "xQ/P = 1, x²R/P = x²: both finite."]], ["\\(x^3y''+y = 0\\)", 2, ["x²R/P = 1/x sonsuza gider.", "x²R/P = 1/x is unbounded."]], ["\\(x^2y''+xy'+(x^2-4)y = 0\\)", 1, ["Bessel denklemi: 1 ve −4.", "Bessel's equation: 1 and −4."]], ["\\(x^2y''+y'+y = 0\\)", 2, ["xQ/P = 1/x sonsuza gider.", "xQ/P = 1/x is unbounded."]], ["\\(y''-2xy'+4y = 0\\)", 0, ["P hiç sıfır olmaz.", "P is never zero."]], ["\\(2xy''+(1+x)y'+y = 0\\)", 1, ["xQ/P → 1/2, x²R/P → 0.", "xQ/P → 1/2, x²R/P → 0."]], ["\\((x-1)y''+y = 0\\)", 0, ["Tekil nokta x = 1; 0'da P = −1.", "The singular point is x = 1; at 0, P = −1."]] ] },
};
