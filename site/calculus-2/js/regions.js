// Regions of the plane described in both orders. dydx: [x from, x to, lower y, upper y]; dxdy: [y from, y to, left x, right x]; several pieces when the boundary changes.
export const REGIONS = {
  triangle: { name: ["y = x'in altındaki üçgen", "the triangle under y = x"], f: "x y", dydx: [["0", "2", "0", "x"]], dxdy: [["0", "2", "y", "2"]] },
  lens: { name: ["y = x² ile y = 2x arası", "between y = x² and y = 2x"], f: "x+y", dydx: [["0", "2", "x^2", "2x"]], dxdy: [["0", "4", "y/2", "sqrt(y)"]] },
  root: { name: ["y = √x'in altı, x = 4'e kadar", "under y = √x up to x = 4"], f: "y", dydx: [["0", "4", "0", "sqrt(x)"]], dxdy: [["0", "2", "y^2", "4"]] },
  bell: { name: ["e^(y²): yalnız bir sırada çözülür", "e^(y²): only one order works"], f: "e^(y^2)", dydx: [["0", "1", "x", "1"]], dxdy: [["0", "1", "0", "y"]], note: ["\\(e^{y^2}\\)'nin y'ye göre bilinen bir ters türevi yok; önce dx alınca bir \\(y\\) çarpanı gelir ve \\(u = y^2\\) çalışır.", "\\(e^{y^2}\\) has no elementary antiderivative in y; taking dx first brings in a factor \\(y\\), and \\(u = y^2\\) works."] },
  roof: { name: ["iki doğrunun altındaki çatı", "a roof under two lines"], f: "1", dydx: [["0", "1", "0", "x"], ["1", "2", "0", "2-x"]], dxdy: [["0", "1", "y", "2-y"]], note: ["Dikey şerit x = 1'de tavan değiştirir: iki integral. Yatay şeritle bir integral yeter.", "The vertical strip changes its ceiling at x = 1: two integrals. With a horizontal strip one is enough."] },
  half: { name: ["üst yarım daire", "the upper half disc"], f: "y", dydx: [["-2", "2", "0", "sqrt(4-x^2)"]], dxdy: [["0", "2", "-sqrt(4-y^2)", "sqrt(4-y^2)"]] },
  log: { name: ["y = ln x'in altı", "under y = ln x"], f: "1", dydx: [["1", "e", "0", "ln(x)"]], dxdy: [["0", "1", "e^y", "e"]] },
  sideways: { name: ["x = y² ile x = y + 2 arası", "between x = y² and x = y + 2"], f: "1", dydx: [["0", "1", "-sqrt(x)", "sqrt(x)"], ["1", "4", "x-2", "sqrt(x)"]], dxdy: [["-1", "2", "y^2", "y+2"]], note: ["Yatay şerit her yerde aynı iki eğri arasında: dx dy burada daha kısa.", "The horizontal strip always runs between the same two curves: dx dy is shorter here."] },
};
