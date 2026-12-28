// The numbers behind the research tools: a made-up experiment, points with a given correlation, twins, detection.
import { Phi, z } from "../../../shared/js/stats/num.js";
import { source } from "../../../shared/js/stats/dist.js";

const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
export function pearson(p) { const mx = mean(p.map((q) => q.x)), my = mean(p.map((q) => q.y)); let a = 0, b = 0, c = 0; for (const { x, y } of p) { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; } return a / Math.sqrt(b * c); }

/** A study of a new way to work: each person has a motivation (which raises the score by itself) and is in one group. */
export function study({ n = 60, effect, random, seed }) {
  const r = source(seed), people = Array.from({ length: n }, () => ({ drive: gauss(r), luck: gauss(r) }));
  const order = people.map((_, i) => i).sort((a, b) => (random ? 0 : people[b].drive + 0.5 * people[b].luck - people[a].drive - 0.5 * people[a].luck));
  if (random) for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  order.forEach((k, i) => { people[k].treated = i < n / 2; });
  for (const p of people) p.score = 60 + 8 * p.drive + 5 * gauss(r) + (p.treated ? effect : 0);
  const of = (g) => people.filter((p) => p.treated === g), gap = mean(of(true).map((p) => p.score)) - mean(of(false).map((p) => p.score));
  return { people, gap, driveGap: mean(of(true).map((p) => p.drive)) - mean(of(false).map((p) => p.drive)) };
}
/** n points whose correlation is exactly r. */
export function cloud(n, r, seed) {
  const g = source(seed), unit = (v) => { const m = mean(v), c = v.map((q) => q - m), s = Math.sqrt(mean(c.map((q) => q * q))); return c.map((q) => q / s); };
  const x = unit(Array.from({ length: n }, () => gauss(g))), e0 = unit(Array.from({ length: n }, () => gauss(g))), b = mean(x.map((q, i) => q * e0[i])), e = unit(e0.map((q, i) => q - b * x[i]));
  return x.map((q, i) => ({ x: q, y: r * q + Math.sqrt(1 - r * r) * e[i] }));
}
/** Days of a year at the seaside: the heat moves both ice cream and rescues; neither moves the other. */
export function days(n, seed) { const g = source(seed); return Array.from({ length: n }, () => { const heat = 12 + 24 * g(); return { heat, x: 40 + 9 * (heat - 12) + 28 * gauss(g), y: Math.max(0, 1 + 0.42 * (heat - 12) + 1.5 * gauss(g)) }; }); }
/** Falconer's estimate: twins → shares of genes, shared surroundings and the rest. */
export const falconer = (mz, dz) => ({ h: 2 * (mz - dz), c: 2 * dz - mz, e: 1 - mz });

/** The four outcomes for a sensitivity d' and a criterion c, measured from the middle of the noise. */
export const outcomes = (d, c) => ({ hit: 1 - Phi(c - d), miss: Phi(c - d), alarm: 1 - Phi(c), reject: Phi(c) });
/** d' and the bias from the rates of hits and false alarms. */
export const sensitivity = (hit, alarm) => ({ d: z(hit) - z(alarm), bias: -(z(hit) + z(alarm)) / 2 });
/** Agreement of two observers beyond what their hit rates alone would give. */
export function consistency(a, b) { const n = a.length, p = a.filter(Boolean).length / n, q = b.filter(Boolean).length / n, same = a.filter((v, i) => v === b[i]).length / n, chance = p * q + (1 - p) * (1 - q); return { p, q, same, chance, kappa: chance === 1 ? NaN : (same - chance) / (1 - chance) }; }
