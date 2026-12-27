// What the question types of a practice generator are made of (see practice.js).
import { t } from "./ui.js";

/** A question type of the page `page`: make(r) draws one question. */
export const G = (page, tr, en, make) => ({ page, get name() { return t(tr, en); }, make });
export const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r.num(0, i, 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const some = (r, list, n) => shuffle(r, list).slice(0, n);
/** An exact number. */
export const exact = (q, code, answer, steps) => ({ q, code, answer, unit: "", steps, tol: 0 });
/** One right option among three wrong ones, in random order; the solution ends in the right one. */
export const choose = (r, q, code, right, wrong, steps) => { const others = some(r, new Set(wrong.filter((w) => w !== right)), 3), options = shuffle(r, [right, ...others]); return { q, code, options, answer: options.indexOf(right), steps: [...steps, `→ ${right}`] }; };
export const two = (q, code, options, first, steps) => ({ q, code, options, answer: first ? 0 : 1, steps });
