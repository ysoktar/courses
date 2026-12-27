// Functions of a continuous variable: which x have g(x) ≤ y, and the density of g(X).
import * as D from "../../../shared/js/stats/dist.js";
export const XS = { unit: { name: ["X ~ U(0, 1)", "X ~ U(0, 1)"], d: D.uniform(0, 1) }, both: { name: ["X ~ U(−1, 1)", "X ~ U(−1, 1)"], d: D.uniform(-1, 1) }, exp: { name: ["X ~ Exp(1)", "X ~ Exp(1)"], d: D.exponential(1) }, z: { name: ["X ~ N(0, 1)", "X ~ N(0, 1)"], d: D.normal(0, 1) }, speed: { name: ["X ~ U(1, 3)", "X ~ U(1, 3)"], d: D.uniform(1, 3) } };
const pos = (d) => d.lo >= 0, any = () => true, NEED = ["Bu g, X'in negatif değerlerinde tanımsız. Başka bir X seçin.", "This g is undefined for negative x. Choose another X."];
/** inv(y): the pieces [x, |dx/dy|]; set(y): where g(x) ≤ y */
export const GS = {
  square: { name: ["Y = X²", "Y = X²"], f: (x) => x * x, ok: any, need: NEED, inv: (y) => (y > 0 ? [[Math.sqrt(y), 0.5 / Math.sqrt(y)], [-Math.sqrt(y), 0.5 / Math.sqrt(y)]] : []), set: (y) => [[-Math.sqrt(Math.max(0, y)), Math.sqrt(Math.max(0, y))]], rule: { unit: ["F(y) = √y, f(y) = 1/(2√y).", "F(y) = √y, f(y) = 1/(2√y)."], z: ["Bu, ki-kare dağılımıdır (ν = 1).", "This is the chi-squared distribution (ν = 1)."] } },
  root: { name: ["Y = √X", "Y = √X"], f: Math.sqrt, ok: pos, need: NEED, inv: (y) => [[y * y, 2 * y]], set: (y) => [[0, y * y]], rule: { unit: ["F(y) = y², f(y) = 2y.", "F(y) = y², f(y) = 2y."] } },
  line: { name: ["Y = 2X + 1", "Y = 2X + 1"], f: (x) => 2 * x + 1, ok: any, need: NEED, inv: (y) => [[(y - 1) / 2, 0.5]], set: (y) => [[-Infinity, (y - 1) / 2]], rule: { z: ["Normalin doğrusal işlevi yine normaldir: N(1, 4).", "A linear function of a normal is normal: N(1, 4)."] } },
  minus: { name: ["Y = −X", "Y = −X"], f: (x) => -x, ok: any, need: NEED, inv: (y) => [[-y, 1]], set: (y) => [[-y, Infinity]] },
  abs: { name: ["Y = |X|", "Y = |X|"], f: Math.abs, ok: any, need: NEED, inv: (y) => (y > 0 ? [[y, 1], [-y, 1]] : []), set: (y) => [[-Math.max(0, y), Math.max(0, y)]] },
  inverse: { name: ["Y = 1/X", "Y = 1/X"], f: (x) => 1 / x, ok: (d) => d.lo > 0, need: ["X 0'a yaklaşınca 1/X sınırsız büyür. X ~ U(1, 3) seçin.", "1/X grows without bound near 0. Choose X ~ U(1, 3)."], inv: (y) => [[1 / y, 1 / (y * y)]], set: (y) => [[1 / y, Infinity]] },
  log: { name: ["Y = −ln X", "Y = −ln X"], cap: 6, f: (x) => -Math.log(x), ok: pos, need: NEED, inv: (y) => [[Math.exp(-y), Math.exp(-y)]], set: (y) => [[Math.exp(-y), Infinity]], rule: { unit: ["Y ~ Exp(1): düzgün sayılardan üstel sayılar böyle üretilir.", "Y ~ Exp(1): this is how uniform numbers become exponential ones."] } },
  exp: { name: ["Y = eˣ", "Y = eˣ"], cap: 8, f: Math.exp, ok: any, need: NEED, inv: (y) => (y > 0 ? [[Math.log(y), 1 / y]] : []), set: (y) => [[-Infinity, y > 0 ? Math.log(y) : -Infinity]], rule: { z: ["Bu, lognormal dağılımdır.", "This is the lognormal distribution."] } },
};
const at = (d, x) => (x < d.lo || x > d.hi ? 0 : d.p(x));
/** Where g(x) ≤ y, cut to the values X can take. */
export const parts = (d, g, y) => g.set(y).map(([a, b]) => [Math.max(a, d.lo), Math.min(b, d.hi)]).filter(([a, b]) => b > a);
export function imageDensity(d, g) {
  const [a, b] = [Math.max(d.view[0], d.lo), Math.min(d.view[1], d.hi)], v = Array.from({ length: 401 }, (_, i) => g.f(a + ((b - a) * (i + 0.001)) / 400.01)).filter(Number.isFinite), lo = Math.min(...v), hi = Math.min(Math.max(...v), lo + (g.cap ?? 12));
  return { lo, hi, f: (y) => g.inv(y).reduce((s, [x, k]) => s + at(d, x) * k, 0) };
}
