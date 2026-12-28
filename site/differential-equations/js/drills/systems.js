// Topics 25–31: systems of linear equations
import { C, G, M, T, choose, form, fr, sg, t, val } from "../../../shared/js/calc/ask.js";
import { charPoly } from "../lib/ode.js";
import { kind } from "../lib/planar.js";
import { ex, k1, sum } from "./kit.js";

const say = (tr, en) => t(tr, en), e = (k) => (k === 0 ? "1" : ex(k, "t")), E = (k) => (k === 0 ? "" : T(ex(k, "t"), "t"));
const mat = (A) => `\\begin{pmatrix}${A.map((row) => row.join("&")).join("\\\\")}\\end{pmatrix}`, col = (v) => `\\begin{pmatrix}${v.join("\\\\")}\\end{pmatrix}`;
const line = (row) => sum([row[0], "x"], [row[1], "y"]), sysOf = (A) => `x' = ${line(A[0])}, \\quad y' = ${line(A[1])}`;
const two = (r, lo, hi) => { const a = r.num(lo, hi, 1); let c = a; while (c === a) c = r.num(lo, hi, 1); return [a, c]; };
const differ = (right, list) => [...new Set(list)].filter((s) => s !== right);
const det = ([[a, b], [c, d]]) => a * d - b * c, tr2 = ([[a], [, d]]) => a + d;
/** Whole-number matrices with chosen eigenvalues: A = P diag P⁻¹ with det P = ±1 */
const PAIRS = [[[1, 0], [1, 1]], [[1, 1], [1, 2]], [[1, 2], [1, 1]], [[2, 1], [1, 1]], [[1, -1], [0, 1]], [[1, 1], [2, 1]], [[1, 0], [2, 1]], [[1, -1], [2, -1]]];
const made = (v, w, l, m) => { const D = v[0] * w[1] - v[1] * w[0]; return [[(l * v[0] * w[1] - m * v[1] * w[0]) / D, ((m - l) * v[0] * w[0]) / D], [((l - m) * v[1] * w[1]) / D, (m * v[0] * w[1] - l * v[1] * w[0]) / D]].map((row) => row.map((x) => x || 0)); };
/** A matrix with two different eigenvalues and no zero in the corner, so that both unknowns are linked */
const real = (r, lo = -4, hi = 4) => { for (;;) { const [l, m] = two(r, lo, hi), [v, w] = r.pick(PAIRS), A = made(v, w, l, m); if (A[0][1] || A[1][0]) return { A, l, m, v, w }; } };
const spin = (r, a = r.num(-3, 3, 1), w = r.num(1, 3, 1)) => { const [p, b, c] = r.pick([[0, 1, -1], [0, -1, 1], [0, 2, -0.5], [1, 1, -2], [1, -2, 1], [0, -4, 0.25]]), k = w * (b % 1 || c % 1 ? 2 : 1), W = b % 1 || c % 1 ? 2 * w : w; void k; const A = p ? [[a + W, b * W], [c * W, a - W]] : [[a, b * W], [c * W, a]]; return { A, a, w: W }; };
const whole = (A) => A.flat().every(Number.isInteger);
const spun = (r, ...rest) => { for (;;) { const s = spin(r, ...rest); if (whole(s.A)) return s; } };
/** One coordinate as a formula in t, with what the tests need to check it */
const part = (q, A, x0, k, y, steps) => ({ ...form(q, y, steps, k ? "y" : "x", "t"), system: { A, x0, k, y } });
const NAMES = () => ({ saddle: say("eyer noktası", "saddle point"), in: say("kararlı düğüm", "stable node"), out: say("kararsız düğüm", "unstable node"), centre: say("merkez", "centre"), spin: say("kararlı sarmal", "stable spiral"), spout: say("kararsız sarmal", "unstable spiral") });
const nameOf = (A) => { const k = kind(A); return k.name === "saddle" || k.name === "centre" ? k.name : `${k.name === "spiral" ? "sp" : ""}${k.stable === "attracting" ? "in" : "out"}`; };

export const SYSTEMS = [
  G("elimination", "Tek denkleme indirmek", "Down to one equation", (r) => {
    let A; do A = [[r.num(-4, 4, 1), sg(r, -4, 4)], [sg(r, -4, 4), r.num(-4, 4, 1)]]; while (!tr2(A) || !det(A)); const q = (p, d) => M(`${sum([1, "x''"], [p, "x'"], [d, "x"])} = 0`), P = tr2(A), D = det(A), right = q(-P, D);
    return choose(r, say(`${M(sysOf(A))}. x'in sağladığı denklem?`, `${M(sysOf(A))}. The equation that x satisfies?`), undefined, right, differ(right, [q(P, D), q(-P, -D), q(-P, A[0][0] * A[1][1] + A[0][1] * A[1][0]), q(P, -D), q(-D, P), q(-P + 1, D)]), [M(`a+d = ${P}, \\quad ad-bc = ${D}`)]);
  }),
  G("elimination", "x'ten y'ye", "From x to y", (r) => {
    const b = r.pick([1, -1, 2]), [l, m] = two(r, -3, 4), a = r.num(-3, 3, 1), A = b * sg(r, -2, 3), B = b * sg(r, -2, 3), y = sum([(A * (l - a)) / b, e(l).replace(/^1$/, "")], [(B * (m - a)) / b, e(m).replace(/^1$/, "")]), x = sum([A, e(l).replace(/^1$/, "")], [B, e(m).replace(/^1$/, "")]);
    return form(say(`${M(`x' = ${line([a, b])}`)} ve ${M(`x = ${T(x, "t")}`)}. ${M("y(t)")}?`, `${M(`x' = ${line([a, b])}`)} and ${M(`x = ${T(x, "t")}`)}. ${M("y(t)")}?`), y, [M(`y = ${b === 1 ? `x'${sum([-a, "x"]).replace(/^(?=\d|x)/, "+").replace(/^\+?0$/, "")}` : `\\frac{x'${a === 0 ? "" : sum([-a, "x"]).replace(/^(?=\d|x)/, "+")}}{${b}}`}`), M(`x' = ${T(sum([A * l, e(l).replace(/^1$/, "")], [B * m, e(m).replace(/^1$/, "")]), "t")}`)], "y", "t");
  }),
  G("elimination", "Denklemden sisteme", "From an equation to a system", (r) => {
    const b = sg(r, -5, 5), c = sg(r, -6, 6), m = r.pick([1, 2]), S = (row) => M(mat([[0, 1], row])), right = S([-c, -b]);
    return choose(r, say(`${M(`${sum([m, "u''"], [m * b, "u'"], [m * c, "u"])} = 0`)}, ${M("x_1 = u,\\; x_2 = u'")}. ${M("\\mathbf x' = A\\mathbf x")} için A?`, `${M(`${sum([m, "u''"], [m * b, "u'"], [m * c, "u"])} = 0`)}, ${M("x_1 = u,\\; x_2 = u'")}. A in ${M("\\mathbf x' = A\\mathbf x")}?`), undefined, right, differ(right, [S([-b, -c]), S([c, b]), S([c, -b]), S([-c, b]), M(mat([[1, 0], [-c, -b]]))]), [M(`x_1' = x_2, \\quad x_2' = u'' = ${sum([-c, "u"], [-b, "u'"])}`)]);
  }),
  C("elimination", [
    ["İki birinci mertebe denklemin genel çözümünde iki sabit vardır.", "The general solution of two first-order equations has two constants.", true, "x ve y aynı iki sabiti paylaşır.", "x and y share the same two constants."], ["y'yi ayrı çözüp c₃ ve c₄ eklemek gerekir.", "You must solve for y separately and add c₃ and c₄.", false, "y, x'ten bulunur.", "y follows from x."], ["\\(u'''=u\\) üç denklemlik bir sisteme çevrilebilir.", "\\(u'''=u\\) can be turned into a system of three equations.", true, "x₁ = u, x₂ = u′, x₃ = u″.", "x₁ = u, x₂ = u′, x₃ = u″."],
    ["x ve y aynı ikinci mertebe denklemi sağlar.", "x and y satisfy the same second-order equation.", true, "İz ve determinant ikisi için ortak.", "Trace and determinant are common to both."], ["b = 0 ise x tek başına çözülebilir.", "If b = 0, x can be solved on its own.", true, "x′ = ax.", "x′ = ax."], ["Yok etme yalnız homogen sistemlerde çalışır.", "Elimination works for homogeneous systems only.", false, "Sağ yan da aynı işlemden geçer.", "The right side goes through the same steps."],
  ]),

  G("matrix-systems", "Büyük özdeğer", "The larger eigenvalue", (r) => { const { A, l, m } = real(r); return val(say(`${M(mat(A))} matrisinin büyük özdeğeri?`, `The larger eigenvalue of ${M(mat(A))}?`), String(Math.max(l, m)), [M(`${charPoly([1, -tr2(A), det(A)]).replaceAll("r", "\\lambda")} = 0`), M(`\\lambda = ${l},\\; ${m}`)], "\\lambda"); }),
  G("matrix-systems", "Özvektör", "The eigenvector", (r) => {
    let q; do q = real(r); while (q.v[0] * q.w[1] + q.v[1] * q.w[0] === 0 && r.num(0, 1, 1)); const { A, l, v, w } = q, right = M(col(v)), par = (u) => u[0] * v[1] === u[1] * v[0], W = [w, [v[1], v[0]], [v[0], -v[1]], [-v[1], v[0]], [1, 3], [3, -1], [3, 2]].filter((u) => !par(u)).map((u) => M(col(u)));
    return choose(r, say(`${M(`A = ${mat(A)}`)}. ${M(`\\lambda = ${l}`)} özvektörü?`, `${M(`A = ${mat(A)}`)}. An eigenvector for ${M(`\\lambda = ${l}`)}?`), undefined, right, differ(right, W), [M(`(A-\\lambda I)\\mathbf v = ${mat([[A[0][0] - l, A[0][1]], [A[1][0], A[1][1] - l]])}\\mathbf v = \\mathbf 0`)]);
  }),
  G("matrix-systems", "3×3 özdeğer", "A 3×3 eigenvalue", (r) => {
    const { A, l, m } = real(r, -3, 3), p = r.num(-5, 5, 1), u = r.num(-3, 3, 1), w = r.num(-3, 3, 1), k = Math.max(l, m, p);
    return val(say(`${M(mat([[p, 0, 0], [u, ...A[0]], [w, ...A[1]]]))} matrisinin en büyük özdeğeri?`, `The largest eigenvalue of ${M(mat([[p, 0, 0], [u, ...A[0]], [w, ...A[1]]]))}?`), String(k), [say(`İlk satır boyunca açın: ${M(`(${p}-\\lambda)`)} çarpanı ve 2×2'lik blok.`, `Expand along the first row: a factor ${M(`(${p}-\\lambda)`)} and a 2×2 block.`), M(`\\lambda = ${p},\\; ${l},\\; ${m}`)], "\\lambda");
  }),
  C("matrix-systems", [
    ["Özdeğerlerin çarpımı determinanttır.", "The product of the eigenvalues is the determinant.", true, "Toplamları da izdir.", "And their sum is the trace."], ["Sıfır vektörü bir özvektör olabilir.", "The zero vector can be an eigenvector.", false, "Tanım gereği olamaz.", "By definition it cannot."], ["λ = 0 bir özdeğer olabilir.", "λ = 0 can be an eigenvalue.", true, "O zaman det A = 0.", "Then det A = 0."],
    ["Üçgen matrisin özdeğerleri köşegenindedir.", "The eigenvalues of a triangular matrix are on its diagonal.", true, "Determinant köşegenin çarpımıdır.", "The determinant is the product of the diagonal."], ["Bir özvektörün 5 katı da özvektördür.", "Five times an eigenvector is an eigenvector.", true, "Doğrultu aynı.", "The direction is the same."], ["\\(\\det(A-\\lambda I)\\ne0\\) ise λ özdeğerdir.", "If \\(\\det(A-\\lambda I)\\ne0\\), λ is an eigenvalue.", false, "Sıfır olmalı.", "It must be zero."],
  ]),

  G("real-eigenvalues", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const { A, l, m, v, w } = real(r, -3, 3), c = sg(r, -3, 3), d = sg(r, -3, 3), x0 = [c * v[0] + d * w[0], c * v[1] + d * w[1]], k = v[0] && w[0] ? 0 : 1, y = sum([c * v[k], e(l).replace(/^1$/, "")], [d * w[k], e(m).replace(/^1$/, "")]);
    return part(say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. ${k ? "İkinci" : "Birinci"} bileşen ${M(k ? "y(t)" : "x(t)")}?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. The ${k ? "second" : "first"} component ${M(k ? "y(t)" : "x(t)")}?`), A, x0, k, y, [M(`\\lambda = ${l}: ${col(v)}, \\quad \\lambda = ${m}: ${col(w)}`), M(`c_1 = ${c}, \\quad c_2 = ${d}`)]);
  }),
  G("real-eigenvalues", "Resmi adlandırın", "Name the picture", (r) => {
    let A; do A = real(r).A; while (det(A) === 0); const N = NAMES(), k = nameOf(A), D = det(A);
    return choose(r, say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x`)}. Orijin?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x`)}. The origin?`), undefined, N[k], Object.values(N).filter((s) => s !== N[k]), [M(`\\operatorname{tr}A = ${tr2(A)}, \\quad \\det A = ${D}`), D < 0 ? say("det < 0: ters işaretli özdeğerler.", "det < 0: eigenvalues of opposite signs.") : say("Gerçel, aynı işaretli özdeğerler; işareti iz söyler.", "Real eigenvalues of the same sign; the trace tells which.")]);
  }),
  G("real-eigenvalues", "Eyerden kurtulan başlangıç", "The start that escapes the saddle", (r) => {
    const l = r.num(1, 4, 1), m = -r.num(1, 4, 1); let v, w, A; do { [v, w] = r.pick(PAIRS); A = made(v, w, l, m); } while (!w[0] || !w[1]); const k = sg(r, -3, 3);
    return val(say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\; \\mathbf x(0) = ${col([k * w[0], "\\alpha"])}`)}. Hangi α için çözüm orijine gider?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\; \\mathbf x(0) = ${col([k * w[0], "\\alpha"])}`)}. For which α does the solution go to the origin?`), String(k * w[1]), [M(`\\lambda = ${l},\\; ${m}`), say(`Başlangıç ${M(`\\lambda = ${m}`)} özvektörü ${M(col(w))} üzerinde olmalı.`, `The start must lie on ${M(col(w))}, the eigenvector of ${M(`\\lambda = ${m}`)}.`)], "\\alpha");
  }),
  C("real-eigenvalues", [
    ["det A < 0 ise orijin eyer noktasıdır.", "If det A < 0 the origin is a saddle.", true, "Özdeğerler ters işaretli.", "The eigenvalues have opposite signs."], ["Kararlı düğümde yörüngeler yavaş özvektöre teğet girer.", "At a stable node trajectories enter tangent to the slow eigenvector.", true, "Hızlı terim önce söner.", "The fast term dies first."], ["Eyer noktasında hiçbir çözüm orijine gitmez.", "At a saddle no solution goes to the origin.", false, "Negatif özvektör üzerindekiler gider.", "Those on the negative eigenvector do."],
    ["Bir özvektör doğrusu üzerinde başlayan çözüm o doğruda kalır.", "A solution that starts on an eigenvector line stays on it.", true, "\\(\\mathbf x = c\\mathbf ve^{\\lambda t}\\).", "\\(\\mathbf x = c\\mathbf ve^{\\lambda t}\\)."], ["İki pozitif özdeğer kararsız düğüm verir.", "Two positive eigenvalues give an unstable node.", true, "Her şey uzaklaşır.", "Everything moves away."], ["Gerçel özdeğerlerde yörüngeler orijini sonsuz kez dolanır.", "With real eigenvalues trajectories go round the origin for ever.", false, "Dolanma karmaşık özdeğer ister.", "That needs complex eigenvalues."],
  ]),

  G("complex-eigenvalues", "Başlangıç değer problemi", "Initial value problem", (r) => {
    let A, a, w, x0, S; const k = r.num(0, 1, 1); do { ({ A, a, w } = spun(r, r.num(-2, 2, 1))); x0 = [r.num(-3, 3, 1) * 2, sg(r, -2, 2) * 2]; S = (A[k][0] * x0[0] + A[k][1] * x0[1] - a * x0[k]) / w; } while (!Number.isInteger(S));
    const ins = sum([x0[k], `cos(${k1(w)}t)`], [S, `sin(${k1(w)}t)`]), y = a === 0 || ins === "0" ? ins : `${e(a)}*(${ins})`;
    return part(say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. ${k ? "İkinci" : "Birinci"} bileşen ${M(k ? "y(t)" : "x(t)")}?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. The ${k ? "second" : "first"} component ${M(k ? "y(t)" : "x(t)")}?`), A, x0, k, y, [M(`\\lambda = ${a === 0 ? "" : a}\\pm ${k1(w)}i`), say(`${M(`${E(a)}(p\\cos ${k1(w)}t+q\\sin ${k1(w)}t)`)}: p başlangıç değerinden, q türevin t = 0'daki değerinden.`, `${M(`${E(a)}(p\\cos ${k1(w)}t+q\\sin ${k1(w)}t)`)}: p from the initial value, q from the derivative at t = 0.`), M(`p = ${x0[k]}, \\quad ${a === 0 ? "" : `${a}p+`}${k1(w)}q = ${S * w + a * x0[k]}`)]);
  }),
  G("complex-eigenvalues", "Özdeğerleri okuyun", "Read the eigenvalues", (r) => { const { A, a, w } = spun(r), L = (p, q) => M(`${p === 0 ? "" : p}\\pm ${k1(q)}i`), right = L(a, w); return choose(r, say(`${M(mat(A))} özdeğerleri?`, `The eigenvalues of ${M(mat(A))}?`), undefined, right, differ(right, [L(2 * a, w), L(-a, w), L(a, 2 * w), L(a, w * w), L(a + 1, w), L(w, Math.abs(a) || 9)]), [M(`${charPoly([1, -tr2(A), det(A)]).replaceAll("r", "\\lambda")} = 0`)]); }),
  G("complex-eigenvalues", "Tür ve yön", "Kind and direction", (r) => {
    const { A, a } = spun(r), K = a === 0 ? [say("merkez", "centre")] : [a < 0 ? say("içe dönen sarmal", "inward spiral") : say("dışa dönen sarmal", "outward spiral")], all = [say("merkez", "centre"), say("içe dönen sarmal", "inward spiral"), say("dışa dönen sarmal", "outward spiral")], cw = say("saat yönünde", "clockwise"), cc = say("saat yönünün tersine", "counterclockwise"), d = A[1][0] < 0 ? cw : cc, S = (p, q) => `${p}, ${q}`, right = S(K[0], d);
    return choose(r, M(`\\mathbf x' = ${mat(A)}\\mathbf x`), undefined, right, differ(right, all.flatMap((p) => [S(p, cw), S(p, cc)])), [M(`\\operatorname{tr}A = ${tr2(A)}`), say(`(1, 0) noktasında hız ${M(col([A[0][0], A[1][0]]))}.`, `The velocity at (1, 0) is ${M(col([A[0][0], A[1][0]]))}.`)]);
  }),
  C("complex-eigenvalues", [
    ["Tek bir karmaşık özvektör iki gerçel çözüm verir.", "One complex eigenvector gives two real solutions.", true, "Gerçel ve sanal kısım.", "The real and the imaginary part."], ["α = 0 ise yörüngeler kapalı elipslerdir.", "If α = 0 the trajectories are closed ellipses.", true, "Zarf sabit.", "The envelope is constant."], ["α < 0 ise orijin kararsızdır.", "If α < 0 the origin is unstable.", false, "\\(e^{\\alpha t}\\) söner.", "\\(e^{\\alpha t}\\) dies out."],
    ["Dönme yönünü a₂₁'in işareti söyler.", "The sign of a₂₁ tells the sense of rotation.", true, "(1, 0)'daki hızın dikey bileşeni.", "It is the vertical part of the velocity at (1, 0)."], ["Merkez asimptotik kararlıdır.", "A centre is asymptotically stable.", false, "Yakında kalır ama yaklaşmaz.", "Solutions stay near but do not approach."], ["İzi 0, determinantı 9 olan matrisin özdeğerleri ±3i'dir.", "A matrix with trace 0 and determinant 9 has eigenvalues ±3i.", true, "λ² + 9 = 0.", "λ² + 9 = 0."],
  ]),

  G("repeated-eigenvalues", "Başlangıç değer problemi", "Initial value problem", (r) => {
    const { A, l } = defect(r), x0 = [r.num(-3, 3, 1), sg(r, -3, 3)], N = [[A[0][0] - l, A[0][1]], [A[1][0], A[1][1] - l]], g = N.map((n) => n[0] * x0[0] + n[1] * x0[1]), k = g[0] ? 0 : 1, y = `(${sum([x0[k], ""], [g[k], "t"])})*${e(l)}`;
    return part(say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. ${k ? "İkinci" : "Birinci"} bileşen ${M(k ? "y(t)" : "x(t)")}?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x, \\quad \\mathbf x(0) = ${col(x0)}`)}. The ${k ? "second" : "first"} component ${M(k ? "y(t)" : "x(t)")}?`), A, x0, k, y, [M(`\\lambda = ${l},\\; ${l}`), M("\\mathbf x = e^{\\lambda t}\\left[\\mathbf x_0+t(A-\\lambda I)\\mathbf x_0\\right]"), M(`(A-\\lambda I)\\mathbf x_0 = ${col(g)}`)]);
  }),
  G("repeated-eigenvalues", "Genelleştirilmiş özvektör", "Generalised eigenvector", (r) => {
    let A, l, v, a, b, N; do { ({ A, l, v } = defect(r)); N = [[A[0][0] - l, A[0][1]], [A[1][0], A[1][1] - l]]; a = [r.num(-2, 2, 1), r.num(-2, 2, 1)]; b = N.map((n) => n[0] * a[0] + n[1] * a[1]); } while (!(b[0] || b[1])); void v; const right = M(col(a)), hits = (u) => N.every((n, i) => n[0] * u[0] + n[1] * u[1] === b[i]), W = [b, [-a[0], -a[1]], [a[0] + 1, a[1]], [a[0], a[1] + 1], [a[1], a[0]], [a[0] - 1, a[1]], [a[0] + 2, a[1] + 1], [0, 0], [3, 1]].filter((u) => !hits(u)).map((u) => M(col(u)));
    return choose(r, say(`${M(`A = ${mat(A)}, \\; \\lambda = ${l}, \\; \\mathbf v = ${col(b)}`)}. ${M("(A-\\lambda I)\\mathbf w = \\mathbf v")} için bir w?`, `${M(`A = ${mat(A)}, \\; \\lambda = ${l}, \\; \\mathbf v = ${col(b)}`)}. A solution w of ${M("(A-\\lambda I)\\mathbf w = \\mathbf v")}?`), undefined, right, differ(right, W), [M(`A-\\lambda I = ${mat(N)}`)]);
  }),
  C("repeated-eigenvalues", [
    ["λ iki katlı ise her zaman t'li bir çözüm vardır.", "If λ is double, there is always a solution with t.", false, "İki özvektör varsa gerekmez.", "Not if there are two eigenvectors."], ["\\(A=\\lambda I\\) ise her vektör özvektördür.", "If \\(A=\\lambda I\\), every vector is an eigenvector.", true, "Yıldız düğüm.", "A star node."], ["w, v'nin katları kadar serbesttir.", "w is free up to multiples of v.", true, "(A − λI)v = 0.", "(A − λI)v = 0."],
    ["İkinci çözüm yalnız \\(t\\mathbf ve^{\\lambda t}\\)'dir.", "The second solution is just \\(t\\mathbf ve^{\\lambda t}\\).", false, "Yanında \\(\\mathbf we^{\\lambda t}\\) gerekir.", "It needs \\(\\mathbf we^{\\lambda t}\\) next to it."], ["Çakışıklık koşulu \\((\\operatorname{tr}A)^2=4\\det A\\)'dır.", "The condition for a double eigenvalue is \\((\\operatorname{tr}A)^2=4\\det A\\).", true, "Diskriminant sıfır.", "The discriminant is zero."], ["Kusurlu bir düğümde iki farklı düz yörünge doğrultusu vardır.", "A defective node has two different directions of straight trajectories.", false, "Yalnız bir özvektör var.", "There is only one eigenvector."],
  ]),

  G("fundamental-matrix", "Matris üstelinin bir girdisi", "One entry of the exponential", (r) => {
    let q; do q = real(r, -3, 3); while (!q.A[0][1] || !q.A[1][0]); const { A, l, m } = q, off = r.num(0, 1, 1), E1 = (x) => e(x).replace(/^1$/, ""), y = off ? `${fr(A[0][1], l - m)}*(${sum([1, E1(l)], [-1, E1(m)])})` : `(${sum([A[0][0] - m, E1(l)], [l - A[0][0], E1(m)])})/(${l - m})`;
    return part(say(`${M(`A = ${mat(A)}`)}. ${M("e^{At}")} matrisinin ${off ? "sağ" : "sol"} üst girdisi?`, `${M(`A = ${mat(A)}`)}. The upper ${off ? "right" : "left"} entry of ${M("e^{At}")}?`), A, off ? [0, 1] : [1, 0], 0, y, [M(`\\lambda = ${l},\\; ${m}`), say(`Bu, ${M(`\\mathbf x(0) = ${col(off ? [0, 1] : [1, 0])}`)} ile başlayan çözümün birinci bileşenidir.`, `It is the first component of the solution that starts at ${M(`\\mathbf x(0) = ${col(off ? [0, 1] : [1, 0])}`)}.`)]);
  }),
  G("fundamental-matrix", "Hangi matris?", "Which matrix?", (r) => {
    const a = sg(r, -3, 3), b = sg(r, -4, 4), w = r.num(1, 4, 1), e1 = E(a), c = `\\cos ${k1(w)}t`, s = `\\sin ${k1(w)}t`, bt = b < 0 ? `-${k1(-b)}t` : `${k1(b)}t`, [A, right, W] = r.pick([[[[a, b], [0, a]], `${e1}${mat([["1", bt], [0, 1]])}`, [`${e1}${mat([[1, b], [0, 1]])}`, mat([[e1, E(b)], [1, e1]]), `${e1}${mat([[1, 0], [bt, 1]])}`]], [[[0, w], [-w, 0]], mat([[c, s], [`-${s}`, c]]), [mat([[c, `-${s}`], [s, c]]), mat([[1, E(w)], [E(-w), 1]]), mat([[s, c], [`-${c}`, s]])]], [[[a, 0], [0, b === a ? b + 5 : b]], mat([[e1, 0], [0, E(b === a ? b + 5 : b) || 1]]), [mat([[e1, 1], [1, E(b === a ? b + 5 : b) || 1]]), mat([[E(b === a ? b + 5 : b) || 1, 0], [0, e1]]), mat([[E(2 * a), 0], [0, E(b === a ? b + 5 : b) || 1]])]]]);
    return choose(r, say(`${M(`A = ${mat(A)}`)}. ${M("e^{At}")}?`, `${M(`A = ${mat(A)}`)}. ${M("e^{At}")}?`), undefined, M(right), W.map(M), [say("t = 0'da birim matris, türevi t = 0'da A olmalı.", "It must be the identity at t = 0, and its derivative there must be A.")]);
  }),
  G("fundamental-matrix", "Determinant", "The determinant", (r) => { const A = [[r.num(-4, 4, 1), r.num(-4, 4, 1)], [r.num(-4, 4, 1), r.num(-4, 4, 1)]]; return form(say(`${M(`A = ${mat(A)}`)}. ${M("\\det e^{At}")}?`, `${M(`A = ${mat(A)}`)}. ${M("\\det e^{At}")}?`), e(tr2(A)), [M(`\\det e^{At} = e^{(\\operatorname{tr}A)t}, \\quad \\operatorname{tr}A = ${tr2(A)}`)], "\\det e^{At}", "t"); }),
  C("fundamental-matrix", [
    ["\\(e^{A\\cdot0}=I\\).", "\\(e^{A\\cdot0}=I\\).", true, "Serinin ilk terimi.", "The first term of the series."], ["\\(e^{A+B}=e^Ae^B\\) her zaman doğrudur.", "\\(e^{A+B}=e^Ae^B\\) is always true.", false, "AB = BA gerekir.", "It needs AB = BA."], ["\\(e^{At}\\)'nin tersi \\(e^{-At}\\)'dir.", "The inverse of \\(e^{At}\\) is \\(e^{-At}\\).", true, "At ile −At yer değiştirir.", "At and −At commute."],
    ["Bir temel matrisin sütunları çözümlerdir.", "The columns of a fundamental matrix are solutions.", true, "Bağımsız n çözüm.", "n independent solutions."], ["Bir sistemin yalnız bir temel matrisi vardır.", "A system has only one fundamental matrix.", false, "Sütunlar başka seçilebilir: Ψ(t)C.", "Other columns can be chosen: Ψ(t)C."], ["\\(N^2=0\\) ise \\(e^{Nt}=I+Nt\\).", "If \\(N^2=0\\) then \\(e^{Nt}=I+Nt\\).", true, "Seri orada biter.", "The series ends there."],
  ]),

  G("nonhomogeneous-systems", "Denge noktası", "The equilibrium", (r) => {
    let A; do A = [[r.num(-3, 3, 1), r.num(-3, 3, 1)], [r.num(-3, 3, 1), r.num(-3, 3, 1)]]; while (Math.abs(det(A)) < 1 || !A[0][1]); const k = [sg(r, -3, 3), sg(r, -3, 3)], b = A.map((n) => -(n[0] * k[0] + n[1] * k[1])), i = r.num(0, 1, 1);
    return val(say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x+${col(b)}`)}. Denge noktasının ${i ? "y" : "x"} koordinatı?`, `${M(`\\mathbf x' = ${mat(A)}\\mathbf x+${col(b)}`)}. The ${i ? "y" : "x"} coordinate of the equilibrium?`), String(k[i]), [M("A\\mathbf k+\\mathbf b = \\mathbf 0"), M(`\\mathbf k = ${col(k)}`)], i ? "y" : "x");
  }),
  G("nonhomogeneous-systems", "Üstel sağ yan", "An exponential right side", (r) => {
    const { A, l, m } = real(r, -3, 3), s = r.pick([-3, -2, -1, 1, 2, 3, 4].filter((x) => x !== l && x !== m)), a = [sg(r, -3, 3), sg(r, -3, 3)], b = [s * a[0] - A[0][0] * a[0] - A[0][1] * a[1], s * a[1] - A[1][0] * a[0] - A[1][1] * a[1]], right = M(`${col(a)}${E(s)}`), V = (u) => M(`${col(u)}${E(s)}`);
    return choose(r, say(`${M(`\\mathbf x' = ${mat(A)}\\mathbf x+${col(b)}${E(s)}`)} için özel çözüm?`, `A particular solution of ${M(`\\mathbf x' = ${mat(A)}\\mathbf x+${col(b)}${E(s)}`)}?`), undefined, right, differ(right, [V([-a[0], -a[1]]), V(b), V([a[1], a[0]]), V([a[0], -a[1]]), V([a[0] + 1, a[1]])]), [M(`\\mathbf x_p = \\mathbf a${E(s)}: \\quad (${s === 1 ? "" : s === -1 ? "-" : s}I-A)\\mathbf a = ${col(b)}`)]);
  }),
  G("nonhomogeneous-systems", "Doğru biçim", "The right form", (r) => {
    let l, m; do [l, m] = two(r, -3, 4); while (!l || !m); const s = r.pick([l, r.pick([5, 6, -5])]), hit = s === l, X = E(s), all = [`\\mathbf a${X}`, `\\mathbf at${X}`, `(\\mathbf at+\\mathbf d)${X}`, `(\\mathbf at^2+\\mathbf dt)${X}`].map(M), right = all[hit ? 2 : 0];
    return choose(r, say(`A'nın özdeğerleri ${M(`${l},\\; ${m}`)}; ${M(`\\mathbf g(t) = \\mathbf b${X}`)}. En genel durumda yeten en kısa tahmin?`, `The eigenvalues of A are ${M(`${l},\\; ${m}`)}; ${M(`\\mathbf g(t) = \\mathbf b${X}`)}. The shortest guess that is enough in general?`), undefined, right, differ(right, all), [hit ? say(`${M(String(s))} bir özdeğer: iki terim gerekir.`, `${M(String(s))} is an eigenvalue: two terms are needed.`) : say(`${M(String(s))} özdeğer değil.`, `${M(String(s))} is not an eigenvalue.`)]);
  }),
  C("nonhomogeneous-systems", [
    ["\\(\\Psi\\mathbf u'=\\mathbf g\\).", "\\(\\Psi\\mathbf u'=\\mathbf g\\).", true, "Parametrelerin değişiminin özü.", "The heart of variation of parameters."], ["Çakışmada tek denklemdeki gibi yalnız t ile çarpmak hep yeter.", "On overlap multiplying by t is always enough, as for one equation.", false, "Sabit vektörlü terim de gerekir.", "The term with a constant vector is needed too."], ["Sabit \\(\\mathbf b\\) için \\(\\mathbf x_p=-A^{-1}\\mathbf b\\) (det A ≠ 0).", "For constant \\(\\mathbf b\\), \\(\\mathbf x_p=-A^{-1}\\mathbf b\\) (det A ≠ 0).", true, "x′ = 0.", "x′ = 0."],
    ["Sabit bir kuvvet faz resminin türünü değiştirir.", "A constant force changes the kind of the phase portrait.", false, "Yalnız merkezini kaydırır.", "It only moves its centre."], ["\\(\\mathbf x=P\\mathbf y\\) sistemi iki ayrı denkleme böler.", "\\(\\mathbf x=P\\mathbf y\\) splits the system into two separate equations.", true, "P'nin sütunları özvektörlerse.", "If the columns of P are eigenvectors."], ["Genel çözüm, homogen çözüm ile bir özel çözümün toplamıdır.", "The general solution is the homogeneous one plus one particular solution.", true, "Tek denklemdeki gibi.", "As for a single equation."],
  ]),
];
/** A matrix with one eigenvalue l and only one eigenvector v */
function defect(r) {
  const l = sg(r, -3, 3), v = r.pick([[1, 0], [1, 1], [1, -1], [0, 1], [2, 1], [1, 2]]), k = r.pick([1, -1, 2]);
  // N = k·v·n^T with n ⟂ v, so N² = 0
  const n = [-v[1], v[0]]; return { l, v, A: [[l + k * v[0] * n[0], k * v[0] * n[1]], [k * v[1] * n[0], l + k * v[1] * n[1]]].map((row) => row.map((x) => x || 0)) };
}
