// The mathematics behind the pages about cost: recurrences, limits of quotients, and counted experiments.
/** The levels of the recursion tree of T(n) = a·T(n/b) + n^k with n = b^h. */
export function levels(a, b, k, h) { return Array.from({ length: h + 1 }, (_, i) => { const size = b ** (h - i), nodes = a ** i; return { i, nodes, size, work: nodes * size ** k }; }); }
/** The master theorem for T(n) = a·T(n/b) + n^k: { cas: 1 | 2 | 3, e: log_b a } (1: the leaves win, 2: every level the same, 3: the root wins) */
export function master(a, b, k) { const e = Math.log(a) / Math.log(b); return { e, cas: Math.abs(e - k) < 1e-9 ? 2 : e > k ? 1 : 3 }; }

const L = Math.log2;
/** Pairs f, g; r: log₂ of f/g as a function of m = log₂ n; sign: "o" f grows more slowly, "t" the same, "w" f grows faster. */
export const LIMITS = [
  { f: "3n² + 10n", g: "n²", r: (m) => L(3 + 10 / 2 ** m), to: 30, sign: "t", why: ["f/g = 3 + 10/n → 3. Pozitif bir sabit: aynı büyüme.", "f/g = 3 + 10/n → 3. A positive constant: the same growth."] },
  { f: "n log₂ n", g: "n^(6/5)", r: (m) => L(m) - 0.2 * m, to: 60, from: 1, sign: "o", why: ["f/g = log n / n^0,2 → 0. n'nin her pozitif kuvveti log n'yi yener, ama burada ancak n ≈ 4 milyondan sonra.", "f/g = log n / n^0.2 → 0. Every positive power of n beats log n, but here only from n ≈ 4 million on."] },
  { f: "log₂(n⁵)", g: "log₈ n", r: () => L(15), to: 30, from: 1, sign: "t", why: ["log₂(n⁵) = 5 log₂ n, log₈ n = (log₂ n)/3: oran hep 15. Logaritmanın tabanı ve içindeki kuvvet yalnızca sabit çarpandır.", "log₂(n⁵) = 5 log₂ n and log₈ n = (log₂ n)/3: the quotient is always 15. The base of a logarithm and a power inside it are constant factors."] },
  { f: "2^n", g: "2^(n/2)", r: (m) => 2 ** m / 2, to: 5, sign: "w", why: ["f/g = 2^(n/2) → ∞. Üstteki sabit çarpan, logaritmadakinin tersine, önemlidir.", "f/g = 2^(n/2) → ∞. Unlike with logarithms, a constant factor in the exponent matters."] },
  { f: "2^(n+5)", g: "2^n", r: () => 5, to: 5, sign: "t", why: ["f/g = 2⁵ = 32. Üsse eklenen sabit yalnızca çarpandır.", "f/g = 2⁵ = 32. A constant added to the exponent is just a factor."] },
  { f: "(log₂ n)¹⁰", g: "√n", r: (m) => 10 * L(m) - m / 2, to: 220, from: 1, sign: "o", why: ["Oran önce çok büyür, sonunda 0'a iner: polinom, logaritmanın her kuvvetini yener.", "The quotient grows a lot at first and goes to 0 in the end: a polynomial beats every power of the logarithm."] },
  { f: "2^(√log₂ n)", g: "n^(1/10)", r: (m) => Math.sqrt(m) - 0.1 * m, to: 250, sign: "o", why: ["İkisini de 2'nin kuvveti yapın: √(log n) ile 0,1·log n karşılaştırılır; ikincisi kazanır.", "Write both as powers of 2: compare √(log n) with 0.1·log n; the second one wins."] },
  { f: "n!", g: "2^n", r: (m) => { let s = 0; for (let i = 2; i <= Math.round(2 ** m); i++) s += L(i); return s - 2 ** m; }, to: 6, sign: "w", why: ["n!/2ⁿ = (1/2)(2/2)(3/2)…(n/2): çarpanlar sınırsız büyür.", "n!/2ⁿ = (1/2)(2/2)(3/2)…(n/2): the factors grow without bound."] },
];

/** Comparisons counted while sorting. kinds: insertion, merge, last (quicksort, last element as pivot), random */
export function comparisons(kind, list, random = Math.random) {
  const a = [...list]; let c = 0;
  if (kind === "insertion") { for (let j = 1; j < a.length; j++) { const k = a[j]; let i = j - 1; while (i >= 0 && (c++, a[i] > k)) { a[i + 1] = a[i]; i--; } a[i + 1] = k; } return c; }
  if (kind === "merge") { const go = (l) => { if (l.length < 2) return l; const m = l.length >> 1, x = go(l.slice(0, m)), y = go(l.slice(m)), out = []; let i = 0, j = 0; while (i < x.length && j < y.length) { c++; out.push(x[i] <= y[j] ? x[i++] : y[j++]); } return [...out, ...x.slice(i), ...y.slice(j)]; }; go(a); return c; }
  const todo = [[0, a.length - 1]];
  while (todo.length) { const [p, r] = todo.pop(); if (p >= r) continue; if (kind === "random") { const k = p + Math.floor(random() * (r - p + 1)); [a[k], a[r]] = [a[r], a[k]]; } const x = a[r]; let i = p - 1; for (let j = p; j < r; j++) { c++; if (a[j] <= x) { i++; [a[i], a[j]] = [a[j], a[i]]; } } [a[i + 1], a[r]] = [a[r], a[i + 1]]; todo.push([p, i], [i + 2, r]); }
  return c;
}
/** Comparisons counted while finding the k-th smallest element with a random pivot. */
export function selectComparisons(list, k, random = Math.random) { let a = [...list], c = 0; for (;;) { if (a.length <= 1) return c; const x = a[Math.floor(random() * a.length)], lo = a.filter((v) => v < x); c += a.length - 1; if (k === lo.length + 1) return c; if (k <= lo.length) a = lo; else { k -= lo.length + 1; a = a.filter((v) => v > x); } } }

const perms = (n) => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n, ...p.slice(i)])));
/** The orders of n things that are still possible, and an opponent who always gives the answer that leaves more of them. An order gives the size of every thing. */
export class Adversary {
  constructor(n) { this.n = n; this.left = perms(n); this.asked = []; }
  ask(i, j) { const yes = this.left.filter((p) => p[i] < p[j]), no = this.left.filter((p) => p[i] > p[j]), less = yes.length >= no.length; this.left = less ? yes : no; this.asked.push([i, j, less, yes.length, no.length]); return less; }
  known(i, j) { return this.left.every((p) => p[i] < p[j]) || this.left.every((p) => p[i] > p[j]); }
}
