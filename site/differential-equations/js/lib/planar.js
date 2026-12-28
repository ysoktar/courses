// Linear systems x' = Ax in the plane: eigenvalues, eigenvectors, the kind of the origin, e^{At}.
export function eigen([[a, b], [c, d]]) {
  const T = a + d, D = a * d - b * c, disc = T * T - 4 * D, vector = (l) => { const v = Math.abs(b) > 1e-12 ? [b, l - a] : Math.abs(c) > 1e-12 ? [l - d, c] : Math.abs(l - a) < 1e-12 ? [1, 0] : [0, 1]; return tidy(v); };
  if (disc > 1e-9) { const r = [(T - Math.sqrt(disc)) / 2, (T + Math.sqrt(disc)) / 2]; return { kind: "real", trace: T, det: D, values: r, vectors: Math.abs(b) < 1e-12 && Math.abs(c) < 1e-12 ? r.map((l) => (Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1])) : r.map(vector) }; }
  if (disc < -1e-9) return { kind: "complex", trace: T, det: D, re: T / 2, im: Math.sqrt(-disc) / 2 };
  const l = T / 2, star = Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9; return { kind: "double", trace: T, det: D, values: [l, l], star, vectors: star ? [[1, 0], [0, 1]] : [vector(l)] };
}
/** A vector with small whole numbers where there is one, the first entry not negative */
function tidy([p, q]) {
  const m = Math.max(Math.abs(p), Math.abs(q)) || 1; p /= m; q /= m; if (p < 0 || (p === 0 && q < 0)) { p = -p; q = -q; }
  for (let k = 1; k <= 24; k++) if (Math.abs(Math.round(p * k) - p * k) < 1e-9 && Math.abs(Math.round(q * k) - q * k) < 1e-9) return [Math.round(p * k) || 0, Math.round(q * k) || 0];
  return p !== 0 ? [1, q / p] : [p, q];
}
/** saddle, node, spiral, centre, star, improper node or a whole line of equilibria; and whether the origin is stable */
export function kind(A) {
  const e = eigen(A), z = (v) => Math.abs(v) < 1e-9;
  if (z(e.det)) return { name: "line", stable: null };
  if (e.kind === "complex") return z(e.re) ? { name: "centre", stable: "stable" } : { name: "spiral", stable: e.re < 0 ? "attracting" : "unstable" };
  if (e.kind === "double") return { name: e.star ? "star" : "improper", stable: e.values[0] < 0 ? "attracting" : "unstable" };
  return e.values[0] * e.values[1] < 0 ? { name: "saddle", stable: "unstable" } : { name: "node", stable: e.values[1] < 0 ? "attracting" : "unstable" };
}
/** e^{At} by its closed form */
export function expm([[a, b], [c, d]], t) {
  const m = (a + d) / 2, D = m * m - (a * d - b * c), w = Math.sqrt(Math.abs(D)), C = D > 0 ? Math.cosh(w * t) : Math.cos(w * t), S = w < 1e-9 ? t : (D > 0 ? Math.sinh(w * t) : Math.sin(w * t)) / w, e = Math.exp(m * t);
  return [[e * (C + S * (a - m)), e * S * b], [e * S * c, e * (C + S * (d - m))]];
}
