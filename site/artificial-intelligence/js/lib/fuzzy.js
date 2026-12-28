// Fuzzy sets given by the corners of a piecewise straight line [[x, degree], …], rules, Mamdani and Sugeno inference; certainty factors.

/** The degree of x in a set; outside the corners the end value holds. */
export function degree(set, x) { if (x <= set[0][0]) return set[0][1]; for (let i = 1; i < set.length; i++) { const [a, p] = set[i - 1], [b, q] = set[i]; if (x <= b) return b === a ? q : p + ((q - p) * (x - a)) / (b - a); } return set.at(-1)[1]; }
export const both = Math.min, either = Math.max, not = (d) => 1 - d;
/** very = square, fairly = square root */
export const very = (d) => d * d, fairly = Math.sqrt;
/**
 * rules: { when: [variable, setName][], op: "and" | "or", gives: [variable?, setName], } on inputs { variable: x }
 * sets: { variable: { setName: corners } }
 */
export function fire(rules, sets, input) { return rules.map((r) => { const d = r.when.map(([v, s]) => degree(sets[v][s], input[v])); return { rule: r, degrees: d, strength: r.op === "or" ? Math.max(...d) : Math.min(...d) }; }); }
/** Mamdani: cut every conclusion at the strength of its rule, take the largest, find the centre of gravity on n + 1 points (as by hand) . */
export function mamdani(rules, sets, input, out, { from, to, n = 200 }) {
  const fired = fire(rules, sets, input), level = {}; for (const f of fired) level[f.rule.gives] = Math.max(level[f.rule.gives] ?? 0, f.strength);
  const at = (z) => Math.max(0, ...Object.entries(level).map(([s, l]) => Math.min(l, degree(sets[out][s], z)))), pts = Array.from({ length: n + 1 }, (_, i) => { const z = from + ((to - from) * i) / n; return [z, at(z)]; }), area = pts.reduce((a, [, d]) => a + d, 0);
  return { fired, level, at, pts, centre: area ? pts.reduce((a, [z, d]) => a + z * d, 0) / area : null };
}
/** Sugeno of order zero: the weighted mean of one number for each conclusion. */
export function sugeno(rules, sets, input, values) { const fired = fire(rules, sets, input), level = {}; for (const f of fired) level[f.rule.gives] = Math.max(level[f.rule.gives] ?? 0, f.strength); const l = Object.entries(level), w = l.reduce((a, [, x]) => a + x, 0); return { fired, level, value: w ? l.reduce((a, [s, x]) => a + x * values[s], 0) / w : null }; }
/** Two certainty factors for the same conclusion (MYCIN). */
export const combine = (a, b) => (a >= 0 && b >= 0 ? a + b * (1 - a) : a < 0 && b < 0 ? a + b * (1 + a) : (a + b) / (1 - Math.min(Math.abs(a), Math.abs(b))));
