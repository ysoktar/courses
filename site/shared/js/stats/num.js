// Numbers the probability and statistics courses need: special functions, integrals, roots, exact fractions. No drawing here.
const LANCZOS = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
/** ln Γ(x) for x > 0. */
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const z = x - 1, g = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(g) - g + Math.log(LANCZOS.reduce((s, c, i) => s + c / (z + i + 1), 0.99999999999980993));
}
const FACT = [1]; for (let i = 1; i <= 170; i++) FACT.push(FACT[i - 1] * i);
export const factorial = (n) => FACT[n] ?? Infinity;
/** n over k as a float; exact while it fits. */
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  if (n > 1000) return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1));
  let c = 1; for (let i = 1; i <= Math.min(k, n - k); i++) c = (c * (n - i + 1)) / i;
  return c < 2 ** 53 ? Math.round(c) : c;
}
/** Regularised lower incomplete gamma function P(a, x). */
export function gammaP(a, x) {
  if (x <= 0) return 0;
  const front = Math.exp(a * Math.log(x) - x - lgamma(a));
  if (x < a + 1) { let t = 1 / a, s = t; for (let k = 1; k < 1000 && t > s * 1e-17; k++) s += t *= x / (a + k); return s * front; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, f = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = 1 / (an * d + b || 1e-300); c = b + an / c || 1e-300; const m = c * d; f *= m; if (Math.abs(m - 1) < 1e-16) break; }
  return 1 - front * f;
}
/** Regularised incomplete beta function I_x(a, b). */
export function betaI(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaI(b, a, 1 - x);
  let c = 1, d = 1 / (1 - ((a + b) * x) / (a + 1) || 1e-300), f = d;
  for (let m = 1; m < 1000; m++) {
    for (const n of [(m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)), (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))]) { d = 1 / (1 + n * d || 1e-300); c = 1 + n / c || 1e-300; f *= c * d; }
    if (Math.abs(c * d - 1) < 1e-16) break;
  }
  return (Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)) * f) / a;
}
/** The standard normal CDF and its inverse. */
export const Phi = (z) => (z === Infinity ? 1 : z === -Infinity ? 0 : z > 0 ? 0.5 + gammaP(0.5, (z * z) / 2) / 2 : 0.5 - gammaP(0.5, (z * z) / 2) / 2);
/** x in [lo, hi] with f(x) = y, for a growing f. */
export function solve(f, y, lo, hi) { for (let i = 0; i < 200 && hi - lo > 1e-13 * Math.max(1, Math.abs(lo)); i++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; }
export const z = (p) => solve(Phi, p, -9, 9);

const X = [0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717], W = [0.2955242247147529, 0.2692667193099963, 0.219086362515982, 0.1494513491505806, 0.0666713443086881];
/** ∫ f from a to b (Gauss–Legendre on n pieces). */
export function integral(f, a, b, n = 16) { if (b <= a) return 0; const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) { const m = a + (i + 0.5) * h; for (let k = 0; k < 5; k++) s += W[k] * (f(m - (X[k] * h) / 2) + f(m + (X[k] * h) / 2)); } return (s * h) / 2; }

const gcd = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
/** An exact fraction. */
export class Frac {
  constructor(n, d = 1n) { n = BigInt(n); d = BigInt(d); if (d === 0n) throw new RangeError("division by zero"); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; this.n = n / g; this.d = d / g; }
  /** 3, "3/8", "0.25", "0,25" or a fraction */
  static of(x) {
    if (x instanceof Frac) return x;
    const s = String(x).trim().replace(",", ".").replace("−", "-"), m = /^(-?\d+)\/(\d+)$/.exec(s), k = /^(-?)(\d*)\.?(\d*)$/.exec(s);
    if (m) return new Frac(m[1], m[2]);
    if (!k || !(k[2] + k[3])) throw new RangeError(`not a number: ${s}`);
    return new Frac(`${k[1]}${k[2]}${k[3]}`, 10n ** BigInt(k[3].length));
  }
  plus(b) { b = Frac.of(b); return new Frac(this.n * b.d + b.n * this.d, this.d * b.d); }
  minus(b) { b = Frac.of(b); return new Frac(this.n * b.d - b.n * this.d, this.d * b.d); }
  times(b) { b = Frac.of(b); return new Frac(this.n * b.n, this.d * b.d); }
  over(b) { b = Frac.of(b); return new Frac(this.n * b.d, this.d * b.n); }
  pow(k) { return new Frac(this.n ** BigInt(k), this.d ** BigInt(k)); }
  get value() { return Number(this.n) / Number(this.d); }
  eq(b) { b = Frac.of(b); return this.n === b.n && this.d === b.d; }
  toString() { return this.d === 1n ? String(this.n).replace("-", "−") : `${String(this.n).replace("-", "−")}/${this.d}`; }
}
export const F = (a, b) => (b === undefined ? Frac.of(a) : Frac.of(a).over(b));
export const total = (l) => l.reduce((s, x) => s.plus(x), new Frac(0));
/** exact n over k */
export function binom(n, k) { if (k < 0 || k > n) return 0n; let c = 1n; for (let i = 1n; i <= BigInt(k); i++) c = (c * (BigInt(n) - i + 1n)) / i; return c; }
