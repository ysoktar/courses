// The open questions of the mock exams; every step of a solution is one point.
export const OPEN = {
  midterm: { minutes: 100, open: [
    { page: "limit-methods", q: "Limitleri L'Hôpital kullanmadan bulun: (a) \\(\\lim_{x\\to4}\\frac{x^2-16}{\\sqrt x-2}\\)  (b) \\(\\lim_{x\\to0}\\frac{\\sin6x}{\\tan2x}\\)", q_en: "Find the limits without L'Hôpital: (a) \\(\\lim_{x\\to4}\\frac{x^2-16}{\\sqrt x-2}\\)  (b) \\(\\lim_{x\\to0}\\frac{\\sin6x}{\\tan2x}\\)",
      steps: [
        ["(a) \\(x-4=(\\sqrt x-2)(\\sqrt x+2)\\) yazılır.", "(a) Writing \\(x-4=(\\sqrt x-2)(\\sqrt x+2)\\)."],
        ["Sadeleşince \\((x+4)(\\sqrt x+2)\\to8\\cdot4=32\\).", "After cancelling, \\((x+4)(\\sqrt x+2)\\to8\\cdot4=32\\)."],
        ["(b) \\(\\frac{\\sin6x}{6x}\\cdot\\frac{2x}{\\sin2x}\\cdot\\cos2x\\cdot3\\) biçimine getirilir.", "(b) Bringing it to \\(\\frac{\\sin6x}{6x}\\cdot\\frac{2x}{\\sin2x}\\cdot\\cos2x\\cdot3\\)."],
        ["Limit 3.", "The limit is 3."],
      ] },
    { page: "continuity", q: "\\(x^3+x=7\\) denkleminin bir çözümü olduğunu gösterin ve onu uzunluğu 1 olan bir aralığa yerleştirin.", q_en: "Show that \\(x^3+x=7\\) has a solution and place it in an interval of length 1.",
      steps: [
        ["\\(f(x)=x^3+x-7\\) tanımlanır; polinom olduğu için sürekli olduğu yazılır.", "Defining \\(f(x)=x^3+x-7\\) and stating that it is continuous as a polynomial."],
        ["\\(f(1)=-5\\lt0\\) ve \\(f(2)=3\\gt0\\).", "\\(f(1)=-5\\lt0\\) and \\(f(2)=3\\gt0\\)."],
        ["Ara değer teoreminin adıyla: (1, 2)'de \\(f(c)=0\\) olan bir c vardır.", "Naming the intermediate value theorem: there is a c in (1, 2) with \\(f(c)=0\\)."],
      ] },
    { page: "derivative", q: "\\(f(x)=\\sqrt{x+5}\\) fonksiyonunun türevini tanımdan bulun, sonra x = 4'teki teğeti yazın.", q_en: "Find the derivative of \\(f(x)=\\sqrt{x+5}\\) from the definition, then write the tangent at x = 4.",
      steps: [
        ["Fark oranı doğru yazılır: \\(\\frac{\\sqrt{x+h+5}-\\sqrt{x+5}}{h}\\).", "The difference quotient is written correctly: \\(\\frac{\\sqrt{x+h+5}-\\sqrt{x+5}}{h}\\)."],
        ["Eşlenikle çarpılınca \\(\\frac{1}{\\sqrt{x+h+5}+\\sqrt{x+5}}\\) olur.", "Multiplying by the conjugate gives \\(\\frac{1}{\\sqrt{x+h+5}+\\sqrt{x+5}}\\)."],
        ["h → 0: \\(f'(x)=\\frac{1}{2\\sqrt{x+5}}\\).", "h → 0: \\(f'(x)=\\frac{1}{2\\sqrt{x+5}}\\)."],
        ["\\(f(4)=3\\), \\(f'(4)=\\frac16\\): \\(y=3+\\frac16(x-4)\\).", "\\(f(4)=3\\), \\(f'(4)=\\frac16\\): \\(y=3+\\frac16(x-4)\\)."],
      ] },
    { page: "implicit", q: "\\(x^3+y^3=9xy\\) eğrisinin (4, 2)'deki teğetini bulun ve noktanın eğri üzerinde olduğunu gösterin.", q_en: "Find the tangent to \\(x^3+y^3=9xy\\) at (4, 2) and show that the point is on the curve.",
      steps: [
        ["\\(64+8=72\\) ve \\(9\\cdot4\\cdot2=72\\): nokta eğri üzerinde.", "\\(64+8=72\\) and \\(9\\cdot4\\cdot2=72\\): the point is on the curve."],
        ["\\(3x^2+3y^2y'=9y+9xy'\\); sağda çarpım kuralı kullanılmış olmalı.", "\\(3x^2+3y^2y'=9y+9xy'\\); the product rule must be used on the right."],
        ["Sayılar: \\(48+12y'=18+36y'\\), \\(y'=\\frac54\\).", "Numbers: \\(48+12y'=18+36y'\\), \\(y'=\\frac54\\)."],
        ["Teğet \\(y-2=\\frac54(x-4)\\).", "The tangent is \\(y-2=\\frac54(x-4)\\)."],
      ] },
    { page: "log-derivatives", q: "(a) \\(y=x^{\\cos x}\\) (x > 0) için \\(y'\\)'yi bulun. (b) \\(f(x)=x^5+2x-1\\) ise \\((f^{-1})'(2)\\) kaçtır?", q_en: "(a) Find \\(y'\\) for \\(y=x^{\\cos x}\\) (x > 0). (b) If \\(f(x)=x^5+2x-1\\), what is \\((f^{-1})'(2)\\)?",
      steps: [
        ["(a) \\(\\ln y=\\cos x\\ln x\\).", "(a) \\(\\ln y=\\cos x\\ln x\\)."],
        ["\\(y'=x^{\\cos x}\\left(\\frac{\\cos x}{x}-\\sin x\\ln x\\right)\\); y yerine yazılmış olmalı.", "\\(y'=x^{\\cos x}\\left(\\frac{\\cos x}{x}-\\sin x\\ln x\\right)\\); y must be written back."],
        ["(b) \\(f(1)=2\\), öyleyse \\(f^{-1}(2)=1\\).", "(b) \\(f(1)=2\\), so \\(f^{-1}(2)=1\\)."],
        ["\\(f'(1)=7\\), cevap \\(\\frac17\\).", "\\(f'(1)=7\\), the answer is \\(\\frac17\\)."],
      ] },
  ] },
  final: { minutes: 110, open: [
    { page: "sketching", q: "\\(f(x)=x^3-3x^2+4\\) fonksiyonunun artış aralıklarını, uçlarını, bükeyliğini bulun ve grafiğini kabaca çizin.", q_en: "Find the intervals of increase, the extreme values and the concavity of \\(f(x)=x^3-3x^2+4\\) and sketch its graph.",
      steps: [
        ["\\(f'=3x(x-2)\\): (−∞, 0) ve (2, ∞)'da artan, (0, 2)'de azalan.", "\\(f'=3x(x-2)\\): increasing on (−∞, 0) and (2, ∞), decreasing on (0, 2)."],
        ["Yerel maksimum (0, 4), yerel minimum (2, 0).", "Local maximum (0, 4), local minimum (2, 0)."],
        ["\\(f''=6x-6\\): 1'in solunda ∩, sağında ∪; büküm noktası (1, 2).", "\\(f''=6x-6\\): ∩ left of 1, ∪ right of it; inflection point (1, 2)."],
        ["\\(f=(x+1)(x-2)^2\\): eğri ekseni −1'de keser, 2'de eksene değer. Çizim bunlarla uyumlu.", "\\(f=(x+1)(x-2)^2\\): the curve crosses the axis at −1 and touches it at 2. The sketch agrees with this."],
      ] },
    { page: "optimization", q: "Çevresi 12 m olan, üstü yarım daire biçiminde kapanan dikdörtgen bir pencere yapılacak. En çok ışık alan (alanı en büyük) pencerenin yarıçapını bulun.", q_en: "A rectangular window with a semicircular top must have a perimeter of 12 m. Find the radius that lets in the most light (largest area).",
      steps: [
        ["Yarıçap r, dikdörtgenin yüksekliği h: çevre \\(2r+2h+\\pi r=12\\).", "Radius r, height of the rectangle h: perimeter \\(2r+2h+\\pi r=12\\)."],
        ["Alan \\(A=2rh+\\frac{\\pi r^2}{2}\\).", "Area \\(A=2rh+\\frac{\\pi r^2}{2}\\)."],
        ["h yok edilince \\(A=12r-2r^2-\\frac{\\pi r^2}{2}\\).", "Eliminating h, \\(A=12r-2r^2-\\frac{\\pi r^2}{2}\\)."],
        ["\\(A'=12-(4+\\pi)r=0\\), \\(r=\\frac{12}{4+\\pi}\\approx1.68\\) m.", "\\(A'=12-(4+\\pi)r=0\\), \\(r=\\frac{12}{4+\\pi}\\approx1.68\\) m."],
        ["\\(A''=-(4+\\pi)\\lt0\\): en büyük değer.", "\\(A''=-(4+\\pi)\\lt0\\): it is the maximum."],
      ] },
    { page: "fundamental", q: "(a) \\(\\frac{d}{dx}\\int_{2}^{x^3}\\cos(t^2)\\,dt\\)'yi bulun. (b) \\(\\int_1^4\\frac{x+2}{\\sqrt x}\\,dx\\)'i hesaplayın.", q_en: "(a) Find \\(\\frac{d}{dx}\\int_{2}^{x^3}\\cos(t^2)\\,dt\\). (b) Compute \\(\\int_1^4\\frac{x+2}{\\sqrt x}\\,dx\\).",
      steps: [
        ["(a) \\(\\cos(x^6)\\cdot3x^2\\); zincir çarpanı yazılmış olmalı.", "(a) \\(\\cos(x^6)\\cdot3x^2\\); the chain factor must be there."],
        ["(b) \\(x^{1/2}+2x^{-1/2}\\) diye bölünür.", "(b) Splitting into \\(x^{1/2}+2x^{-1/2}\\)."],
        ["Ters türev \\(\\frac23x^{3/2}+4x^{1/2}\\).", "Antiderivative \\(\\frac23x^{3/2}+4x^{1/2}\\)."],
        ["\\(\\left(\\frac{16}{3}+8\\right)-\\left(\\frac23+4\\right)=\\frac{26}{3}\\).", "\\(\\left(\\frac{16}{3}+8\\right)-\\left(\\frac23+4\\right)=\\frac{26}{3}\\)."],
      ] },
    { page: "strategy", q: "İntegralleri alın, her birinde yöntemin adını yazın: (a) \\(\\int x^2e^{2x}\\,dx\\)  (b) \\(\\int\\frac{x+7}{x^2+x-6}\\,dx\\)", q_en: "Evaluate the integrals and name the method for each: (a) \\(\\int x^2e^{2x}\\,dx\\)  (b) \\(\\int\\frac{x+7}{x^2+x-6}\\,dx\\)",
      steps: [
        ["(a) Kısmi integrasyon, iki kez, \\(u\\) polinom.", "(a) By parts, twice, with \\(u\\) the polynomial."],
        ["\\(e^{2x}\\left(\\frac{x^2}{2}-\\frac x2+\\frac14\\right)+C\\).", "\\(e^{2x}\\left(\\frac{x^2}{2}-\\frac x2+\\frac14\\right)+C\\)."],
        ["(b) Basit kesirler: \\(\\frac{A}{x-2}+\\frac{B}{x+3}\\).", "(b) Partial fractions: \\(\\frac{A}{x-2}+\\frac{B}{x+3}\\)."],
        ["\\(A=\\frac95,\\ B=-\\frac45\\).", "\\(A=\\frac95,\\ B=-\\frac45\\)."],
        ["\\(\\frac95\\ln|x-2|-\\frac45\\ln|x+3|+C\\).", "\\(\\frac95\\ln|x-2|-\\frac45\\ln|x+3|+C\\)."],
      ] },
    { page: "improper", q: "\\(\\int_1^{\\infty}\\frac{\\ln x}{x^2}\\,dx\\) yakınsar mı? Yakınsarsa değerini bulun.", q_en: "Does \\(\\int_1^{\\infty}\\frac{\\ln x}{x^2}\\,dx\\) converge? If so, find its value.",
      steps: [
        ["\\(\\lim_{t\\to\\infty}\\int_1^t\\) olarak yazılır.", "Writing it as \\(\\lim_{t\\to\\infty}\\int_1^t\\)."],
        ["Kısmi integrasyon: \\(-\\frac{\\ln x}{x}-\\frac1x\\).", "By parts: \\(-\\frac{\\ln x}{x}-\\frac1x\\)."],
        ["\\(\\frac{\\ln t}{t}\\to0\\) L'Hôpital ile gösterilir.", "Showing \\(\\frac{\\ln t}{t}\\to0\\) by L'Hôpital."],
        ["Yakınsar, değeri 1.", "It converges, with value 1."],
      ] },
  ] },
};
