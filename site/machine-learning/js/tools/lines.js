// Models with one line: regression, probabilities, walking downhill, the perceptron.
import { button, chart, choice, h, sample, show, slider, stats, t, tool } from "../../../shared/js/ui.js";
import { s, say, table } from "../../../shared/js/drawing.js";
import { stepper } from "../../../shared/js/stepper.js";
import { leastSquares1, logLoss, mean, sigmoid, sum } from "../lib/ml.js";
import { key, line as border, num, plane, shade } from "./plane.js";

const HOURS = [1, 2, 3, 4, 5], POINTS = [52, 58, 61, 70, 74];
export function line(host) {
  const best = leastSquares1(HOURS, POINTS), box = h("div"), draw = () => {
    const f = (x) => b0.value + b1.value * x, e = POINTS.map((y, i) => y - f(HOURS[i])), sse = sum(e.map((v) => v * v)), done = sse < best.sse + 0.05;
    show(box, h("div", { class: "two" }, plane({ x: [0, 6], y: [40, 85], names: [t("saat", "hours"), t("puan", "points")], pts: HOURS.map((x, i) => ({ x, y: POINTS[i], plus: true })), under: [(P, Q) => s("line", { x1: P(0), y1: Q(f(0)), x2: P(6), y2: Q(f(6)), class: "new" }), (P, Q) => HOURS.map((x, i) => { const a = Math.abs(Q(POINTS[i]) - Q(f(x))); return s("rect", { x: P(x), y: Math.min(Q(POINTS[i]), Q(f(x))), width: a, height: a, class: "sq-err" }); })] }),
      h("div", {}, stats([["SSE", num(sse, 1), t("karelerin toplam alanı", "total area of the squares"), true], ["R²", num(1 - sse / best.sst, 3), t(`1 − SSE / ${num(best.sst)}`, `1 − SSE / ${num(best.sst)}`)]]), table([t("saat", "hours"), t("puan", "points"), t("tahmin", "prediction"), t("artık", "residual")], HOURS.map((x, i) => [String(x), String(POINTS[i]), num(f(x), 1), num(e[i], 1)])), say(done ? t("En küçük kareler doğrusu: SSE daha fazla küçülmez.", "The least-squares line: the SSE cannot get smaller.") : t(`En iyi doğrunun SSE'si ${num(best.sse, 1)}.`, `The best line has an SSE of ${num(best.sse, 1)}.`), done || undefined))));
  };
  const b1 = slider({ label: t("Eğim b₁", "Slope b₁"), min: -5, max: 12, step: 0.1, value: 2, format: (v) => num(v, 1), onInput: draw }), b0 = slider({ label: t("Kesişim b₀", "Intercept b₀"), min: 30, max: 75, step: 0.1, value: 55, format: (v) => num(v, 1), onInput: draw });
  tool(host, { title: t("Doğruyu elle yerleştirin", "Place the line by hand"), sub: t("Karelerin kenarı artıktır. Toplam alanı küçültmeye çalışın.", "The side of each square is a residual. Try to make the total area small."), controls: [b1.el, b0.el, button(t("En iyi doğru", "Best line"), () => { b1.value = best.w1; b0.value = best.w0; draw(); })], body: [box] }); draw();
}

const EXAM = [[0.8, 0], [1.3, 0], [1.9, 0], [2.3, 1], [2.6, 0], [3, 1], [3.4, 0], [3.8, 1], [4.4, 1], [5.2, 1]];
export function logistic(host) {
  const box = h("div"), loss = (a, b) => mean(EXAM.map(([x, y]) => logLoss(sigmoid(a + b * x), y)));
  let a = -4, b = 1.5; const best = [...Array(20000)].reduce(([p, q]) => { const d = EXAM.map(([x, y]) => [sigmoid(p + q * x) - y, x]); return [p - 0.3 * mean(d.map((v) => v[0])), q - 0.3 * mean(d.map((v) => v[0] * v[1]))]; }, [0, 0]);
  const draw = () => {
    const L = loss(a, b), at = b ? -a / b : NaN, miss = EXAM.filter(([x, y]) => (a + b * x > 0 ? 1 : 0) !== y).length;
    show(box, chart({ height: 260, x: { label: t("çalışma saati", "hours of study"), min: 0, max: 6 }, y: { label: t("geçme olasılığı", "probability of passing"), min: -0.05, max: 1.05 }, series: [{ name: "p", color: "var(--accent)", points: sample((x) => sigmoid(a + b * x), 0, 6) }], marks: EXAM.map(([x, y]) => ({ x, y, color: y ? "#2f7fc4" : "#d2662b" })), guides: [{ x: at, label: "" }, { y: 0.5, label: "" }] }),
      stats([[t("Ortalama kayıp", "Mean loss"), num(L, 3), t(`en küçüğü ${num(loss(...best), 3)}`, `smallest ${num(loss(...best), 3)}`), true], [t("Karar sınırı −b₀/b₁", "Border −b₀/b₁"), Number.isFinite(at) ? num(at, 2) : "–"], [t("Yanlış sınıflanan", "Misclassified"), `${miss} / ${EXAM.length}`], [t("Bir saatin odds çarpanı", "Odds factor of one hour"), num(Math.exp(b), 2), "e^b₁"]]));
  };
  const s0 = slider({ label: "b₀", min: -12, max: 4, step: 0.1, value: a, format: (v) => num(v, 1), onInput: (v) => { a = v; draw(); } }), s1 = slider({ label: "b₁", min: -2, max: 6, step: 0.1, value: b, format: (v) => num(v, 1), onInput: (v) => { b = v; draw(); } });
  tool(host, { title: t("S eğrisini uydurun", "Fit the S-curve"), sub: t("On öğrenci: 1 geçti, 0 kaldı. b₁ eğrinin dikliğini, −b₀/b₁ yerini belirler.", "Ten students: 1 passed, 0 failed. b₁ sets how steep the curve is, −b₀/b₁ where it stands."), controls: [s0.el, s1.el, button(t("En küçük kayıp", "Smallest loss"), () => { [a, b] = best; s0.value = a; s1.value = b; draw(); })], body: [box] }); draw();
}

const HILLS = { one: { f: (w) => (w - 3) ** 2, d: (w) => 2 * (w - 3), x: [-3, 9], y: [-2, 40], start: 0 }, two: { f: (w) => 0.05 * w ** 4 - 0.8 * w ** 2 + 0.6 * w + 5, d: (w) => 0.2 * w ** 3 - 1.6 * w + 0.6, x: [-5, 5], y: [0, 14], start: 4.2 } };
export function descent(host) {
  let kind = "one", path = []; const box = h("div"), load = (at = 0) => { const H = HILLS[kind]; path = [from.value]; for (let i = 0; i < 25 && Math.abs(path.at(-1)) < 1e4; i++) path.push(path.at(-1) - eta.value * H.d(path.at(-1))); st.load(path.length, Math.min(at, path.length - 1)); };
  const st = stepper((i) => {
    const H = HILLS[kind], w = path[i], seen = path.slice(0, i + 1).filter((v) => v >= H.x[0] && v <= H.x[1]), g = H.d(w), end = path.at(-1), away = Math.abs(end) > 50, swing = !away && Math.abs(end - path.at(-2)) > 0.5;
    show(box, chart({ height: 270, x: { label: "w", min: H.x[0], max: H.x[1] }, y: { label: "L(w)", min: H.y[0], max: H.y[1] }, series: [{ name: "L", color: "var(--text-2)", points: sample(H.f, ...H.x) }, { name: t("izlenen yol", "the path"), color: "var(--accent)", points: (seen.length ? seen : [H.x[0]]).map((v) => [v, H.f(v)]) }], marks: seen.map((v, k) => ({ x: v, y: H.f(v), label: k === seen.length - 1 ? `w = ${num(w)}` : undefined })) }),
      h("p", { class: "sum" }, `w ← ${num(w)} − ${num(eta.value)} · ${g < 0 ? `(${num(g)})` : num(g)} = ${num(w - eta.value * g)}`), away ? say(t("Adımlar büyüyor: öğrenme oranı fazla büyük, w uzaklaşıyor.", "The steps keep growing: the learning rate is too large and w runs away."), false) : swing ? say(t("w çukurun iki yamacı arasında gidip geliyor, dibe inmiyor.", "w jumps between the two slopes and never settles."), false) : say(kind === "two" ? (Math.abs(H.d(end)) < 0.05 ? (end > 0 ? t("Sağdaki çukura indi, ama soldaki daha derin: burası yerel en küçük.", "It reached the valley on the right, but the left one is deeper: this is a local minimum.") : t("Daha derin olan çukura indi.", "It reached the deeper valley.")) : t("25 adımda henüz bir çukurun dibine varamadı.", "In 25 steps it has not reached the bottom of a valley yet.")) : Math.abs(end - 3) < 0.05 ? t("25 adımda dibe (w = 3) vardı.", "In 25 steps it reached the bottom (w = 3).") : t(`25 adım sonunda w = ${num(end, 2)}: yön doğru ama ilerleme yavaş.`, `After 25 steps w = ${num(end, 2)}: the direction is right but progress is slow.`)));
  });
  const eta = slider({ label: t("Öğrenme oranı η", "Learning rate η"), min: 0.01, max: 1.2, step: 0.01, value: 0.1, format: (v) => num(v, 2), onInput: () => load(st.at) }), from = slider({ label: t("Başlangıç w", "Start w"), min: -3, max: 8, step: 0.1, value: 0, format: (v) => num(v, 1), onInput: () => load(0) });
  tool(host, { title: t("Yokuş aşağı", "Downhill"), sub: t("Sayfadaki kayıp için η = 0,1, 1 ve 1,1 değerlerini deneyin; sonra iki çukurlu kayba geçin.", "Try η = 0.1, 1 and 1.1 on the loss of the page; then change to the loss with two valleys."), controls: [choice({ label: t("Kayıp", "Loss"), options: [["one", "(w − 3)²"], ["two", t("iki çukur", "two valleys")]], value: kind, onChange: (v) => { kind = v; from.value = HILLS[v].start; eta.value = 0.1; load(); } }).el, eta.el, from.el], body: [st.el, box] }); load();
}

const TASKS = { only: [t("x₁ açık, x₂ kapalı", "x₁ on, x₂ off"), ([a, b]) => a && !b], and: [t("VE", "AND"), ([a, b]) => a && b], or: [t("VEYA", "OR"), ([a, b]) => a || b], xor: ["XOR", ([a, b]) => a !== b] }, ORDER = [[1, 0], [1, 1], [0, 1], [0, 0]];
export function perceptron(host) {
  let task = "only", steps = [], clean; const box = h("div"), Z = [-0.6, 1.6];
  const load = () => { // targets −1 and +1; Δw = η(y − ŷ)x moves by 2η, and z = 0 counts as −1, as on the page
    const data = ORDER.map((x) => ({ x, y: TASKS[task][1](x) ? 1 : -1 })); steps = []; let w = [0, 0, 0]; clean = false;
    for (let e = 1; e <= 12 && !clean; e++) { clean = true; for (const { x, y } of data) { const z = w[0] + w[1] * x[0] + w[2] * x[1], out = z > 1e-9 ? 1 : -1, d = rate() * (y - out), next = [w[0] + d, w[1] + d * x[0], w[2] + d * x[1]]; if (d) clean = false; steps.push({ e, x, y, z, out, w, next, wrong: d !== 0 }); w = next; } }
    st.load(steps.length);
  };
  const st = stepper((i) => {
    const q = steps[i], v = q.next, end = i === steps.length - 1;
    show(box, h("div", { class: "two" }, h("div", {}, plane({ x: Z, y: Z, pts: ORDER.map((x) => ({ x: x[0], y: x[1], plus: TASKS[task][1](x) })), under: [v.some((c) => Math.abs(c) > 1e-9) && shade((a, b) => v[0] + v[1] * a + v[2] * b, Z, Z, 24), border([v[1], v[2], v[0]], Z, Z)].filter(Boolean), over: [(P, Q) => s("circle", { cx: P(q.x[0]), cy: Q(q.x[1]), r: 12, class: "ring" })] }), key(["a", "y = +1"], ["b", "y = −1"], ["ring", t("sıradaki örnek", "current example")])),
      h("div", {}, h("p", {}, h("b", {}, t(`${q.e}. epoch`, `Epoch ${q.e}`)), t(`, örnek (${q.x.join(", ")}), y = ${num(q.y)}`, `, example (${q.x.join(", ")}), y = ${num(q.y)}`)), table(["", "w₀", "w₁", "w₂"], [[[t("önce", "before"), "l"], ...q.w.map((c) => num(c))], [[t("sonra", "after"), "l"], ...v.map((c) => [num(c), q.wrong ? "hot" : ""])]]), say(q.wrong ? t(`z = ${num(q.z)}, ŷ = ${num(q.out)}: yanlış. Ağırlıklar η(y − ŷ)x kadar değişir, η(y − ŷ) = ${num(rate() * (q.y - q.out))}.`, `z = ${num(q.z)}, ŷ = ${num(q.out)}: wrong. The weights change by η(y − ŷ)x, with η(y − ŷ) = ${num(rate() * (q.y - q.out))}.`) : t(`z = ${num(q.z)}, ŷ = ${num(q.out)}: doğru, ağırlıklar aynı kalır.`, `z = ${num(q.z)}, ŷ = ${num(q.out)}: right, the weights stay.`), !q.wrong), end && say(clean ? t(`${q.e}. epoch'ta hiç yanlış yok: öğrenme bitti.`, `No mistake in epoch ${q.e}: learning is over.`) : t("12 epoch sonra hâlâ yanlış var. Bu noktaları tek bir doğru ayıramaz, algoritma hiç durmaz.", "There are still mistakes after 12 epochs. No single line separates these points, so the algorithm never stops."), clean))));
  });
  const eta = choice({ label: "η", options: [["0.1", num(0.1)], ["0.5", num(0.5)], ["1", "1"]], value: "0.1", onChange: () => load() }), rate = () => Number(eta.value);
  tool(host, { title: t("Perceptron öğreniyor", "The perceptron learns"), sub: t("Ağırlıklar 0'dan başlar, örnekler (1,0), (1,1), (0,1), (0,0) sırasıyla gelir.", "The weights start at 0 and the examples come in the order (1,0), (1,1), (0,1), (0,0)."), controls: [choice({ label: t("Görev", "Task"), options: Object.entries(TASKS).map(([k, v]) => [k, v[0]]), value: task, onChange: (v) => { task = v; load(); } }).el, eta.el], body: [st.el, box] }); load();
}
