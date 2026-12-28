// Memory: Ebbinghaus's own measurements, a curve with reviews, and how a list that was typed back is marked.
/** Hours after learning, savings in per cent (Ebbinghaus, 1885, lists of nonsense syllables). */
export const SAVINGS = [[0.33, 58.2], [1, 44.2], [8.8, 35.8], [24, 33.7], [48, 27.8], [144, 25.4], [744, 21.1]];
/** What is left t days after the last review when each review makes the memory `gain` times as lasting. */
export function plan(reviews, { days = 60, first = 2, gain = 2.3 } = {}) {
  const points = []; let last = 0, s = first, k = 0;
  for (let t = 0; t <= days; t += 0.25) { if (k < reviews.length && t >= reviews[k]) { s *= gain; last = t; k++; } points.push([t, 100 / (1 + (t - last) / s) ** 0.9]); }
  return points;
}
const fold = (w) => w.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");
/** The words of the list that were typed, in any order, small slips of accents forgiven; and words that were not on it. */
export function mark(list, typed) {
  const words = typed.split(/[\s,;]+/).map(fold).filter(Boolean), keys = list.map(fold);
  return { got: keys.map((k) => words.includes(k)), extra: [...new Set(words)].filter((w) => !keys.includes(w)).length };
}
