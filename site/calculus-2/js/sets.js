// The cards of the tools: matching pairs, and groups to sort into. Texts are a string or [Turkish, English].
export const MATCHES = {
  maclaurin: { title: ["Fonksiyon ile serisi", "Functions and their series"], pairs: [["\\(\\frac{1}{1-x}\\)", "\\(1+x+x^2+x^3+\\dots\\)"], ["\\(e^x\\)", "\\(1+x+\\frac{x^2}{2!}+\\frac{x^3}{3!}+\\dots\\)"], ["\\(\\sin x\\)", "\\(x-\\frac{x^3}{3!}+\\frac{x^5}{5!}-\\dots\\)"], ["\\(\\cos x\\)", "\\(1-\\frac{x^2}{2!}+\\frac{x^4}{4!}-\\dots\\)"], ["\\(\\ln(1+x)\\)", "\\(x-\\frac{x^2}{2}+\\frac{x^3}{3}-\\dots\\)"], ["\\(\\arctan x\\)", "\\(x-\\frac{x^3}{3}+\\frac{x^5}{5}-\\dots\\)"]] },
  polar: { title: ["Denklem ile eğri", "Equations and curves"], pairs: [["\\(r=3\\)", ["merkezi kutupta olan çember", "a circle about the pole"]], ["\\(r=4\\cos\\theta\\)", ["kutuptan geçen, merkezi x ekseninde çember", "a circle through the pole with its centre on the x axis"]], ["\\(r=1+\\cos\\theta\\)", ["kardioid", "a cardioid"]], ["\\(r=1+2\\cos\\theta\\)", ["iç halkalı limaçon", "a limaçon with an inner loop"]], ["\\(r=\\cos3\\theta\\)", ["3 yapraklı gül", "a rose with 3 petals"]], ["\\(r=\\sin2\\theta\\)", ["4 yapraklı gül", "a rose with 4 petals"]], ["\\(r=\\theta\\)", ["sarmal", "a spiral"]]] },
  surfaces: { title: ["Denklem ile yüzey", "Equations and surfaces"], pairs: [["\\(z=x^2+y^2\\)", ["çanak (paraboloit)", "a bowl (paraboloid)"]], ["\\(z=\\sqrt{x^2+y^2}\\)", ["koni", "a cone"]], ["\\(z=x^2-y^2\\)", ["eyer", "a saddle"]], ["\\(x+2y+z=4\\)", ["düzlem", "a plane"]], ["\\(x^2+y^2+z^2=9\\)", ["küre", "a sphere"]], ["\\(x^2+y^2=9\\)", ["silindir", "a cylinder"]]] },
};
export const BUCKETS = {
  methods: { title: ["Disk mi, kabuk mu?", "Discs or shells?"], ask: ["Kolay olan yol hangisi?", "Which way is the easy one?"], groups: [["disk ya da halka, dx", "discs or washers, dx"], ["disk ya da halka, dy", "discs or washers, dy"], ["kabuk, dx", "shells, dx"], ["kabuk, dy", "shells, dy"]], items: [
    [["\\(y=\\sqrt x\\) altı, x ekseni", "under \\(y=\\sqrt x\\), x axis"], 0, ["Dik şerit eksene dik: π∫x dx.", "The upright strip is perpendicular to the axis: π∫x dx."]],
    [["\\(y=x-x^3\\) altı, y ekseni", "under \\(y=x-x^3\\), y axis"], 2, ["x, y cinsinden yazılamaz: 2π∫x(x − x³)dx.", "x cannot be written in terms of y: 2π∫x(x − x³)dx."]],
    [["\\(x=y^2\\) ile \\(x=4\\) arası, y ekseni", "between \\(x=y^2\\) and \\(x=4\\), y axis"], 1, ["Yatay şerit eksene dik: π∫(16 − y⁴)dy.", "The level strip is perpendicular to the axis: π∫(16 − y⁴)dy."]],
    [["\\(x=y(3-y)\\) ile y ekseni arası, x ekseni", "between \\(x=y(3-y)\\) and the y axis, x axis"], 3, ["Yatay şerit eksene paralel: 2π∫y·y(3 − y)dy.", "The level strip is parallel to the axis: 2π∫y·y(3 − y)dy."]],
    [["\\(y=e^{-x^2}\\) altı, \\(x\\ge0\\), y ekseni", "under \\(y=e^{-x^2}\\), \\(x\\ge0\\), y axis"], 2, ["x çarpanı integrali kurtarır.", "The factor x saves the integral."]],
    [["\\(y=\\cos x\\) altı, \\(0\\le x\\le\\frac{\\pi}{2}\\), x ekseni", "under \\(y=\\cos x\\), \\(0\\le x\\le\\frac{\\pi}{2}\\), x axis"], 0, ["π∫cos²x dx.", "π∫cos²x dx."]],
  ] },
  tests: { title: ["Hangi test?", "Which test?"], ask: ["Önce hangi testi denersiniz?", "Which test would you try first?"], groups: [["n'inci terim", "n-th term"], ["geometrik / p-serisi", "geometric / p-series"], ["limit karşılaştırma", "limit comparison"], ["oran ya da kök", "ratio or root"], ["alterne", "alternating"], ["integral", "integral"]], items: [
    ["\\(\\sum\\frac{n}{5n+2}\\)", 0, ["Terim 1/5'e gider: ıraksar.", "The term goes to 1/5: diverges."]], ["\\(\\sum\\frac{2^{n}}{7^{n+1}}\\)", 1, ["r = 2/7: yakınsar.", "r = 2/7: converges."]],
    ["\\(\\sum\\frac{4}{n^{6/5}}\\)", 1, ["p = 6/5 > 1: yakınsar.", "p = 6/5 > 1: converges."]], ["\\(\\sum\\frac{\\sqrt n+3}{n^2-n+1}\\)", 2, ["bₙ = 1/n^(3/2): yakınsar.", "bₙ = 1/n^(3/2): converges."]],
    ["\\(\\sum\\frac{n^2}{n^3+8}\\)", 2, ["bₙ = 1/n: ıraksar.", "bₙ = 1/n: diverges."]], ["\\(\\sum\\frac{6^n\\,n}{(n+1)!}\\)", 3, ["Faktöriyel: ρ = 0, yakınsar.", "A factorial: ρ = 0, converges."]],
    ["\\(\\sum\\left(\\frac{3n}{2n+1}\\right)^n\\)", 3, ["Kök: ρ = 3/2, ıraksar.", "Root: ρ = 3/2, diverges."]], ["\\(\\sum\\frac{(-1)^n}{\\sqrt[3]{n}}\\)", 4, ["Şartlı yakınsar.", "Converges conditionally."]],
    ["\\(\\sum\\frac{1}{n\\sqrt{\\ln n}}\\)", 5, ["u = ln x: ıraksar.", "u = ln x: diverges."]],
  ] },
  systems: { title: ["Hangi koordinat?", "Which coordinates?"], ask: ["İntegrali hangi koordinatta kurarsınız?", "In which coordinates would you set up the integral?"], groups: [["dik (x, y, z)", "box (x, y, z)"], ["silindirik", "cylindrical"], ["küresel", "spherical"]], items: [
    [["0 ≤ x ≤ 2, 0 ≤ y ≤ 3, 0 ≤ z ≤ x + y", "0 ≤ x ≤ 2, 0 ≤ y ≤ 3, 0 ≤ z ≤ x + y"], 0, ["Taban bir dikdörtgen.", "The base is a rectangle."]], [["\\(z=x^2+y^2\\) ile \\(z=4\\) arası", "between \\(z=x^2+y^2\\) and \\(z=4\\)"], 1, ["r² ≤ z ≤ 4.", "r² ≤ z ≤ 4."]],
    [["\\(x^2+y^2+z^2\\le9\\) küresi", "the ball \\(x^2+y^2+z^2\\le9\\)"], 2, ["ρ ≤ 3.", "ρ ≤ 3."]], [["\\(z=\\sqrt{x^2+y^2}\\) konisi ile \\(\\rho=2\\) küresi arası", "between the cone \\(z=\\sqrt{x^2+y^2}\\) and the sphere \\(\\rho=2\\)"], 2, ["0 ≤ φ ≤ π/4, 0 ≤ ρ ≤ 2.", "0 ≤ φ ≤ π/4, 0 ≤ ρ ≤ 2."]],
    [["\\(x+y+z\\le1\\) dörtyüzlüsü (birinci sekizde bir)", "the tetrahedron \\(x+y+z\\le1\\) (first octant)"], 0, ["Yüzler düzlem.", "Its faces are planes."]], [["\\(x^2+y^2\\le4\\) silindirinin \\(z=y+3\\) altında kalan parçası", "the part of the cylinder \\(x^2+y^2\\le4\\) below \\(z=y+3\\)"], 1, ["r ≤ 2, 0 ≤ z ≤ r sin θ + 3.", "r ≤ 2, 0 ≤ z ≤ r sin θ + 3."]],
  ] },
};
