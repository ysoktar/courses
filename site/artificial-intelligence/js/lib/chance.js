// Probability tables, Markov chains and hidden Markov models. Every function gives the numbers a reader can check by hand.

/** Random numbers that repeat: rnd() in [0, 1). */
export function seeded(seed = 1) { let x = seed >>> 0 || 1; return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const sum = (l) => l.reduce((a, b) => a + b, 0);
export const normalise = (l) => { const s = sum(l); return s ? l.map((x) => x / s) : l; };

/** A joint table: { vars: string[], rows: [values[], p][] }. Keeps the rows that agree with `given` ({ var: value }) and sums out all but `ask`.
 *  @returns {{ rows: [values, p][], kept: number[], total }}  rows: before normalising */
export function ask({ vars, rows }, wanted, given = {}) {
  const kept = [], out = new Map();
  rows.forEach(([v, p], i) => { if (!Object.entries(given).every(([k, x]) => v[vars.indexOf(k)] === x)) return; kept.push(i); const key = wanted.map((w) => v[vars.indexOf(w)]); const k = key.join("\u0001"); out.set(k, [key, (out.get(k)?.[1] ?? 0) + p]); });
  const list = [...out.values()]; return { rows: list, kept, total: sum(list.map(([, p]) => p)) };
}
/** P(h | +) from the prior, the hit rate P(+|h) and the false alarm rate P(+|¬h): with the numbers out of n people. */
export function bayes(prior, hit, alarm, n = 1000) { const yes = prior * hit, no = (1 - prior) * alarm; return { yes, no, total: yes + no, post: yes / (yes + no), people: { sick: n * prior, hit: n * yes, alarm: n * no } }; }

/** One step of a chain; T[i][j] = P(next = j | now = i). */
export const move = (p, T) => p.map((_, j) => sum(p.map((x, i) => x * T[i][j])));
export function run(p, T, n) { const out = [p]; for (let i = 0; i < n; i++) out.push(move(out.at(-1), T)); return out; }
/** The stationary distribution, by elimination; null when there is more than one. */
export function stationary(T) {
  const n = T.length, A = Array.from({ length: n }, (_, j) => [...Array.from({ length: n }, (_, i) => (j === n - 1 ? 1 : T[i][j] - (i === j ? 1 : 0))), j === n - 1 ? 1 : 0]);
  for (let c = 0; c < n; c++) { let r = c; for (let k = c + 1; k < n; k++) if (Math.abs(A[k][c]) > Math.abs(A[r][c])) r = k; if (Math.abs(A[r][c]) < 1e-10) return null; [A[c], A[r]] = [A[r], A[c]]; for (let k = 0; k < n; k++) if (k !== c) { const f = A[k][c] / A[c][c]; for (let j = c; j <= n; j++) A[k][j] -= f * A[c][j]; } }
  return A.map((row, i) => row[n] / row[i]);
}
/** The chain of a surfer on pages with links: with probability d a random link, else any page. */
export const surfer = (links, d = 0.85) => { const n = links.length; return links.map((l) => Array.from({ length: n }, (_, j) => (1 - d) / n + (l.length ? (d * l.filter((x) => x === j).length) / l.length : d / n))); };

/**
 * A hidden Markov model: start P(X1), T[i][j], E[i][o]. seen: indices of the observations.
 * filter: per time { predicted, weighted, belief, scale }
 */
export function filter({ start, T, E }, seen) {
  const out = []; let b = null; for (const o of seen) { const predicted = b ? move(b, T) : start, weighted = predicted.map((p, i) => p * E[i][o]), scale = sum(weighted); b = normalise(weighted); out.push({ predicted, weighted, belief: b, scale }); } return out;
}
/** Smoothing: P(X_k | all observations), with the backward messages. */
export function smooth(m, seen) {
  const f = filter(m, seen), n = seen.length, back = Array(n); back[n - 1] = m.start.map(() => 1);
  for (let k = n - 2; k >= 0; k--) back[k] = m.start.map((_, i) => sum(m.start.map((__, j) => m.T[i][j] * m.E[j][seen[k + 1]] * back[k + 1][j])));
  return { forward: f, back, smoothed: f.map((x, k) => normalise(x.belief.map((p, i) => p * back[k][i]))) };
}
/** The most likely path (Viterbi): { best: number[][], from: number[][], path, p } */
export function viterbi({ start, T, E }, seen) {
  const best = [start.map((p, i) => p * E[i][seen[0]])], from = [start.map(() => null)];
  for (let k = 1; k < seen.length; k++) { const row = [], arg = []; start.forEach((_, j) => { let b = 0; start.forEach((__, i) => { if (best[k - 1][i] * T[i][j] > best[k - 1][b] * T[b][j] + 1e-15) b = i; }); arg.push(b); row.push(best[k - 1][b] * T[b][j] * E[j][seen[k]]); }); best.push(row); from.push(arg); }
  let i = best.at(-1).indexOf(Math.max(...best.at(-1))); const p = best.at(-1)[i], path = [i]; for (let k = seen.length - 1; k > 0; k--) { i = from[k][i]; path.unshift(i); } return { best, from, path, p };
}
/** A robot in a corridor of cells with doors (1) and walls (0): the model with states = cells. ok: the sensor is right with this probability; go: it really moves on. */
export function corridor(doors, { ok = 0.9, go = 0.8, ring = true } = {}) {
  const n = doors.length, T = doors.map((_, i) => { const r = Array(n).fill(0), j = ring ? (i + 1) % n : Math.min(n - 1, i + 1); r[j] += go; r[i] += 1 - go; return r; }); return { start: Array(n).fill(1 / n), T, E: doors.map((d) => (d ? [1 - ok, ok] : [ok, 1 - ok])) };
}
