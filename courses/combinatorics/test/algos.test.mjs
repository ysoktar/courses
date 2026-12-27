import test from "node:test";
import assert from "node:assert/strict";
import * as A from "../../../site/combinatorics/js/lib/algos.js";
import { compile } from "../../../site/combinatorics/js/lib/expr.js";

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const random = (n, seed) => Array.from({ length: n }, (_, i) => ((i + 3) * 7919 * (seed + 11)) % 97);
const inversions = (a) => a.reduce((s, x, i) => s + a.slice(i + 1).filter((y) => y < x).length, 0);
test("sorting: insertion, merge and heap sort agree with sort(); shifts are inversions", () => {
  for (let s = 0; s < 40; s++) {
    const a = random(s % 13, s), want = [...a].sort((x, y) => x - y), ins = A.insertionSteps(a), m = a.length ? A.mergeSort(a) : { sorted: [], inv: 0 }, h = A.heapSort(a);
    assert.deepEqual(ins.sorted, want); assert.deepEqual(m.sorted, want); assert.deepEqual(h.sorted, want);
    assert.equal(ins.shifts, inversions(a)); assert.equal(m.inv, inversions(a));
    const b = [...a]; A.buildHeap(b); assert.ok(A.isMaxHeap(b));
  }
});
test("the notes' heap example: 4 1 3 2 16 9 10 14 8 7", () => {
  const a = [4, 1, 3, 2, 16, 9, 10, 14, 8, 7]; A.buildHeap(a);
  assert.deepEqual(a, [16, 14, 10, 8, 7, 9, 3, 2, 4, 1]);
  a.push(15); A.siftUp(a, 11); assert.ok(A.isMaxHeap(a)); assert.equal(a[1], 15);
});
test("binary search and powers", () => {
  const a = [3, 5, 7, 8, 9, 12, 15];
  a.forEach((x, i) => assert.equal(A.binarySearch(a, x).at, i));
  assert.equal(A.binarySearch(a, 10).at, -1);
  assert.deepEqual(A.powerCalls(13).calls, [13, 6, 3, 1, 0]);
});
test("master theorem", () => {
  const m = (...x) => { const r = A.master(...x); return [r.kase, r.power, r.log]; };
  assert.deepEqual(m(4, 2, 1), [1, 2, 0]);
  assert.deepEqual(m(4, 2, 2), [2, 2, 1]);
  assert.deepEqual(m(4, 2, 3), [3, 3, 0]);
  assert.equal(A.master(4, 2, 2, -1).kase, null);
  assert.deepEqual(m(2, 2, 1, 1), [2, 1, 2]);
  assert.deepEqual(m(8, 3, 2), [3, 2, 0]);
  const h = A.master(3, 2.5, 1, 1); assert.equal(h.kase, 1); near(h.power, Math.log(3) / Math.log(2.5));
  assert.deepEqual([A.logRatio(8, 4).p, A.logRatio(8, 4).q], [3, 2]);
  near(A.akraBazzi([[2, 2]]), 1); near(A.akraBazzi([[1, 2], [1, 3]]), 0.787884911, 1e-6);
  // T(n) = T(n/4) + T(n/2) + n²: level i costs (5/16)^i n²
  near(A.treeLevels([[1, 4], [1, 2]], 2, 3)[2].work, (5 / 16) ** 2);
});
test("Hanoi, lines, Josephus", () => {
  for (let n = 0; n < 9; n++) {
    const moves = A.hanoi(n), pegs = [Array.from({ length: n }, (_, i) => n - i), [], []];
    assert.equal(moves.length, 2 ** n - 1);
    for (const [d, a, b] of moves) { assert.equal(pegs[a].pop(), d); assert.ok(!pegs[b].length || pegs[b].at(-1) > d); pegs[b].push(d); }
    assert.equal(pegs[2].length, n);
  }
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(A.lineRegions), [1, 2, 4, 7, 11, 16]);
  assert.deepEqual([0, 1, 2, 3].map(A.bentRegions), [1, 2, 7, 16]);
  for (let n = 1; n < 200; n++) assert.equal(A.josephus(n).survivor, A.josephusJ(n));
  assert.deepEqual(A.josephus(10), { order: [2, 4, 6, 8, 10, 3, 7, 1, 9], survivor: 5 });
});
test("typed expressions", () => {
  const f = (s, v) => compile(s)(v);
  near(f("n(n+1)/2", { n: 10 }), 55); near(f("(n-1)2^(n+1)+2", { n: 5 }), 258); near(f("k²·2^k", { k: 3 }), 72);
  near(f("n lg n", { n: 8 }), 24); near(f("lg^2 n", { n: 8 }), 9); near(f("2(n+1)H(n)-2n", { n: 3 }), 8 * 11 / 6 - 6); near(f("n!", { n: 5 }), 120); near(f("-n^2", { n: 3 }), -9); near(f("nk", { n: 3, k: 4 }), 12);
  for (const s of ["n+", "(n", "q", "n)", "n$2"]) assert.throws(() => compile(s));
});
/** Every closed form the lessons state, against direct computation. */
test("the closed forms of the course", () => {
  const S = (a, b, f) => { let s = 0; for (let k = a; k <= b; k++) s += f(k); return s; }, H = A.harmonic;
  for (let n = 1; n < 12; n++) {
    near(S(0, n, (k) => k * 2 ** k), (n - 1) * 2 ** (n + 1) + 2);
    for (const x of [3, 0.5, -2]) {
      near(S(0, n, (k) => k * x ** k), (x + n * x ** (n + 2) - (n + 1) * x ** (n + 1)) / (1 - x) ** 2);
      near(S(0, n, (k) => k * k * x ** k), (x * (1 + x) - x ** (n + 1) * ((n + 1) ** 2 - (2 * n * n + 2 * n - 1) * x + n * n * x * x)) / (1 - x) ** 3, 1e-8);
    }
    near(S(1, n, (k) => k * k), (n * (n + 0.5) * (n + 1)) / 3);
    near(S(0, n - 1, H), n * H(n) - n);
    near(S(1, n, (k) => S(1, k - 1, (j) => 1 / (k - j))), n * H(n) - n);
    const C = [0]; for (let m = 1; m <= n; m++) C.push(m + 1 + (2 / m) * C.reduce((a, b) => a + b, 0));
    near(C[n], 2 * (n + 1) * H(n) - 2 * n);
    // f(0)=α, f(n)=f(n−1)+βn³+γ
    const [al, be, ga] = [3, 2, 5]; near(al + S(1, n, (k) => be * k ** 3 + ga), al + (be * n * n * (n + 1) ** 2) / 4 + ga * n);
    // T0 = 2, 4Tn = (n/2)T(n−1) + 8·n!   →   Tn = n!(16 − 14/8ⁿ)/7
    let T = 2, fact = 1; for (let m = 1; m <= n; m++) { fact *= m; T = ((m / 2) * T + 8 * fact) / 4; } near(T, (fact * (16 - 2 / 8 ** n)) / 7);
    const R = [7]; for (let m = 1; m <= n; m++) R.push(2 * R[m - 1] + 5); near(R[n - 1], 2 ** (n - 1) * 7 + (2 ** (n - 1) - 1) * 5);
  }
  // f(1)=α, f(n)=4f(n/2)+βn²+γ for n = 2^k
  for (let k = 0; k < 8; k++) { const g = (n) => (n === 1 ? 3 : 4 * g(n / 2) + 2 * n * n + 6), n = 2 ** k; near(g(n), 3 * n * n + 2 * n * n * k + 6 * (n * n - 1) / 3); }
  // the generalized Josephus recurrence
  const f = (n, a, b, c) => (n === 1 ? a : n % 2 ? 2 * f((n - 1) / 2, a, b, c) + c : 2 * f(n / 2, a, b, c) + b);
  for (let n = 1; n < 70; n++) { const m = 2 ** Math.floor(Math.log2(n)), l = n - m; near(f(n, 5, 3, 4), m * 5 + (m - 1 - l) * 3 + l * 4); }
});
