// The algorithms and sequences of the course as pure functions: the tools draw their steps, the tests check them.

/** Insertion sort as steps { line, a, j, i, key, note }: `line` is the line of the pseudo-code that has just run. */
export function insertionSteps(input) {
  const a = [...input], steps = [];
  let shifts = 0, compares = 0;
  const add = (line, j, i, key, hole = null) => steps.push({ line, a: [...a], j, i, key, hole, shifts, compares });
  for (let j = 1; j < a.length; j++) {
    const key = a[j];
    let i = j - 1;
    add(2, j, i, key, j);
    while (i >= 0) {
      compares++;
      if (a[i] <= key) break;
      a[i + 1] = a[i]; shifts++;
      add(5, j, i, key, i);
      i--;
    }
    a[i + 1] = key;
    add(7, j, i, key);
  }
  return { steps, sorted: a, shifts, compares };
}

/** One merge of two sorted runs, step by step: { i, j, out, from: "L" | "R", inv: pairs counted in this step }. */
export function mergeSteps(L, R) {
  const steps = [], out = [];
  let i = 0, j = 0;
  while (i < L.length || j < R.length) {
    const left = j >= R.length || (i < L.length && L[i] <= R[j]);
    const inv = left ? 0 : L.length - i;
    out.push(left ? L[i] : R[j]);
    steps.push({ i, j, out: [...out], from: left ? "L" : "R", inv });
    if (left) i++; else j++;
  }
  return steps;
}
/** Merge sort as a tree of calls { a, sorted, inv, cross, kids }. */
export function mergeSort(a) {
  if (a.length < 2) return { a, sorted: [...a], inv: 0, cross: 0, kids: [] };
  const m = Math.ceil(a.length / 2), l = mergeSort(a.slice(0, m)), r = mergeSort(a.slice(m)), steps = mergeSteps(l.sorted, r.sorted), cross = steps.reduce((s, x) => s + x.inv, 0);
  return { a, sorted: steps.at(-1).out, cross, inv: l.inv + r.inv + cross, kids: [l, r] };
}
export function binarySearch(a, x) {
  const steps = [];
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    steps.push({ lo, hi, mid });
    if (a[mid] === x) return { steps, at: mid };
    if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
  }
  return { steps, at: -1 };
}
/** aⁿ by halving: the calls from the outside in, and the number of multiplications. */
export function powerCalls(n) {
  const calls = [n];
  let mults = 0;
  while (n > 0) { mults += n % 2 ? 2 : 1; n = Math.floor(n / 2); calls.push(n); }
  return { calls, mults };
}

// ---- heaps (positions from 1, as in the notes; a[0] is position 1)
/** HEAPIFY(A, i, n) as steps { a, i, largest, swap }. Changes a. */
export function heapify(a, i, n = a.length, steps = []) {
  for (;;) {
    let largest = i;
    if (2 * i <= n && a[2 * i - 1] > a[i - 1]) largest = 2 * i;
    if (2 * i + 1 <= n && a[2 * i] > a[largest - 1]) largest = 2 * i + 1;
    const swap = largest !== i;
    steps.push({ a: [...a], i, largest, swap, n });
    if (!swap) return steps;
    [a[i - 1], a[largest - 1]] = [a[largest - 1], a[i - 1]];
    i = largest;
  }
}
export function buildHeap(a) {
  const steps = [];
  for (let i = Math.floor(a.length / 2); i >= 1; i--) { steps.push({ call: i, a: [...a], n: a.length }); heapify(a, i, a.length, steps); }
  steps.push({ end: true, a: [...a], n: a.length });
  return steps;
}
export function heapSort(input) {
  const a = [...input], steps = buildHeap(a);
  for (let n = a.length; n > 1; n--) {
    [a[0], a[n - 1]] = [a[n - 1], a[0]];
    steps.push({ out: n, a: [...a], n: n - 1 });
    heapify(a, 1, n - 1, steps);
  }
  steps.push({ end: true, sorted: true, a: [...a], n: 0 });
  return { steps, sorted: a };
}
/** Raise position i to its place: used by insert and increase-key. */
export function siftUp(a, i) {
  const steps = [{ a: [...a], i }];
  while (i > 1 && a[(i >> 1) - 1] < a[i - 1]) { const p = i >> 1; [a[i - 1], a[p - 1]] = [a[p - 1], a[i - 1]]; i = p; steps.push({ a: [...a], i }); }
  return steps;
}
export const isMaxHeap = (a, n = a.length) => { for (let i = 2; i <= n; i++) if (a[(i >> 1) - 1] < a[i - 1]) return false; return true; };

// ---- recurrences
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** log_b a as { value, p, q } with p/q when it is a simple fraction. */
export function logRatio(a, b) {
  for (let q = 1; q <= 6; q++) for (let p = 0; p <= 24; p++) if (gcd(p, q) === 1 || p === 0) if (Math.abs(b ** p - a ** q) < 1e-9 * b ** p) return { value: p / q, p, q };
  return { value: Math.log(a) / Math.log(b), p: null, q: null };
}
/**
 * The master theorem for T(n) = a T(n/b) + n^p lg^k n.
 * → { e: log_b a, kase: 1 | 2 | 3 | null, power, log, why }: T(n) = Θ(n^power lg^log n); kase null when no case applies.
 */
export function master(a, b, p, k = 0) {
  const e = logRatio(a, b), d = p - e.value, eq = Math.abs(d) < 1e-9;
  if (eq && k >= 0) return { e, kase: 2, power: e.value, log: k + 1 };
  if (eq) return { e, kase: null, why: "log-gap" };
  return d < 0 ? { e, kase: 1, power: e.value, log: 0 } : { e, kase: 3, power: p, log: k, ratio: a / b ** p };
}
/** The p with Σ aᵢ / bᵢ^p = 1 (Akra–Bazzi). parts: [[a, b], …]. */
export function akraBazzi(parts) {
  const g = (p) => parts.reduce((s, [a, b]) => s + a / b ** p, 0) - 1;
  let lo = -20, hi = 40;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Levels of the recursion tree of T(n) = Σ aᵢ T(n/bᵢ) + n^p: [{ level, nodes, work }], work as a share of n^p. */
export function treeLevels(parts, p, depth) {
  const share = parts.reduce((s, [a, b]) => s + a / b ** p, 0), nodes = parts.reduce((s, [a]) => s + a, 0);
  return Array.from({ length: depth }, (_, i) => ({ level: i, nodes: nodes ** i, work: share ** i }));
}

// ---- recurrent problems
export function hanoi(n, from = 0, to = 2, via = 1) { return n ? [...hanoi(n - 1, from, via, to), [n, from, to], ...hanoi(n - 1, via, to, from)] : []; }
export const lineRegions = (n) => (n * (n + 1)) / 2 + 1;
export const bentRegions = (n) => 2 * n * n - n + 1;
/** Every q-th person leaves a circle of n: { order, survivor }. */
export function josephus(n, q = 2) {
  const ring = Array.from({ length: n }, (_, i) => i + 1), order = [];
  let at = 0;
  while (ring.length > 1) { at = (at + q - 1) % ring.length; order.push(ring.splice(at, 1)[0]); at %= ring.length; }
  return { order, survivor: ring[0] };
}
export const josephusJ = (n) => { const l = n - 2 ** Math.floor(Math.log2(n)); return 2 * l + 1; };
export const harmonic = (n) => { let s = 0; for (let k = 1; k <= n; k++) s += 1 / k; return s; };
