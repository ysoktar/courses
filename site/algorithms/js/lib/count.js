// How often every line of a piece of pseudocode runs, and what the total grows like.
import { Arr, load, plain, write } from "../lang/run.js";
import { parse } from "../lang/parse.js";

const shuffled = (n, seed = 7) => { const a = Array.from({ length: n }, (_, i) => i + 1); let r = seed; for (let i = n - 1; i > 0; i--) { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; const j = (r >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Arrays a call may ask for: Shuffled(n), Increasing(n), Decreasing(n), Zeros(n) */
export const MAKERS = { Shuffled: (n, seed) => Arr.of(shuffled(n, seed)), Increasing: (n) => Arr.of(Array.from({ length: n }, (_, i) => i + 1)), Decreasing: (n) => Arr.of(Array.from({ length: n }, (_, i) => n - i)), Zeros: (n) => Arr.of(Array(n).fill(0)) };
/** The program with one more algorithm at the end: the statements a call is made of. */
const withCall = (code, statements) => `${code}\nRun__()\n  ${statements}`;
/** @returns {{ counts: Map<number, number>, steps: number, printed: string[], value }} call: "F(A, n)" with statements before it divided by ";" */
export function measure(code, call, { n, limit = 3e6, seed = 1 } = {}) {
  const api = load(withCall(code, call.replace(/(^|;\s*)([^;]+)$/, "$1return $2")), { limit, seed, given: n === undefined ? {} : { n } });
  Object.assign(api.natives, MAKERS);
  const base = api.steps, value = api.call("Run__"), lines = code.split("\n").length, counts = new Map([...api.counts].filter(([l]) => l <= lines));
  void base; return { counts, steps: [...counts.values()].reduce((a, b) => a + b, 0), printed: api.printed, value };
}
export const RATES = [["1", () => 1], ["log n", (n) => Math.log2(n)], ["√n", Math.sqrt], ["n", (n) => n], ["n log n", (n) => n * Math.log2(n)], ["n√n", (n) => n ** 1.5], ["n²", (n) => n * n], ["n² log n", (n) => n * n * Math.log2(n)], ["n³", (n) => n ** 3], ["2ⁿ", (n) => 2 ** n]];
/** The rate whose quotient with the measured numbers changes least from n to 2n. ms: [[n, steps], …] */
export function rate(ms) { let best = null; for (const [name, f] of RATES) { const q = ms.map(([n, s]) => s / f(n)), d = Math.abs(Math.log(q.at(-1) / q.at(-2))); if (best === null || d < best.d - 1e-9) best = { name, d, q }; } return best; }

/** Runs the tests of an exercise. A line: "statements; left == right", or "[40000] …" with a limit on the number of steps.
 *  → [{ ok, name, want, got, slow? }] or { error: { line, message } } for a program that cannot be read */
export function check(code, tests) {
  const own = code.split("\n").length, out = [];
  parse(code);
  for (const raw of tests.split("\n").map((x) => x.trim()).filter(Boolean)) {
    const [, max, line] = /^(?:\[(\d+)\]\s*)?(.*)$/.exec(raw), at = line.lastIndexOf(" == "), left = line.slice(0, at), right = line.slice(at + 4), cut = left.lastIndexOf(";"), name = left.trim();
    const call = `${cut >= 0 ? `${left.slice(0, cut + 1)} ` : ""}return ${left.slice(cut + 1).trim()}`;
    try {
      const api = load(withCall(code, call), { limit: max ? Number(max) + 50 : 200000 }); Object.assign(api.natives, MAKERS);
      const got = api.call("Run__"), w = load(withCall("", `return ${right}`)); Object.assign(w.natives, MAKERS); const want = w.call("Run__");
      out.push({ ok: alike(got, want), name, want: write(want), got: got === undefined ? "–" : write(got), limit: max && Number(max), steps: api.steps });
    } catch (e) {
      if (e.line === undefined) throw e;
      const slow = max && api0(e); out.push({ ok: false, name, want: right, got: e.line > own ? e.message : `${e.message}`, line: e.line <= own ? e.line : null, slow: !!slow, limit: max && Number(max) });
    }
  }
  return out;
}
const api0 = (e) => /uzun sürdü|too long/.test(e.message);
const set = (v) => (v && v.kind === "set" ? [...v.items.map((x) => JSON.stringify(plain(x)))].sort().join() : null);
export const alike = (a, b) => (set(a) !== null && set(b) !== null ? set(a) === set(b) : JSON.stringify(plain(a), num) === JSON.stringify(plain(b), num));
const num = (k, v) => (typeof v === "number" ? (Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : String(v)) : v);
