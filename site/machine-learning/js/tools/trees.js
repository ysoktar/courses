// Neighbours, curves that are too stiff or too bendy, decision trees and crowds of trees.
import { button, chart, choice, h, sample, show, slider, stats, t, tool } from "../../../shared/js/ui.js";
import { check, s, say, table, treeSvg } from "../../../shared/js/drawing.js";
import { stepper } from "../../../shared/js/stepper.js";
import { adaboost as boost, entropy, gini, knnRank, knnVote, mean, rng, splitStats, uniq } from "../lib/ml.js";
import { gauss, leaves, polyfit, regressionTree, rmse, treeValue } from "../lib/steps.js";
import { COLORS, key, MINUS, num, pct, plane, PLUS, shade } from "./plane.js";

const TRAIN = COLORS[0], VALID = COLORS[1];

// ---------- nearest neighbours ----------
const HOMES = [[1.4, 7.2], [2.3, 8.4], [3.1, 6.6], [1.9, 5.3], [4.1, 7.9], [3.7, 5.2], [5.2, 6.6], [6.3, 8.6], [7.4, 2.6]].map((x) => ({ x, y: 1 })).concat([[6.9, 3.5], [8.3, 4.6], [7.6, 1.6], [5.7, 2.2], [8.9, 2.8], [6.4, 4.8], [4.5, 3.1], [3.0, 7.4]].map((x) => ({ x, y: 0 })));
export function neighbours(host) {
  let q = [5.4, 5]; const box = h("div"), vote = (pts, x) => knnVote(knnRank(pts, x, metric.value), k.value, { weighted: weigh.value }).label;
  const draw = () => {
    const near = knnRank(HOMES, q, metric.value).slice(0, k.value), train = HOMES.filter((p) => vote(HOMES, p.x) !== p.y).length, out = HOMES.filter((p, i) => vote(HOMES.filter((_, j) => j !== i), p.x) !== p.y).length, plus = near.filter((p) => p.y).length, w = (list) => list.reduce((a, p) => a + 1 / Math.max(p.d, 1e-9), 0), answer = vote(HOMES, q);
    show(box, h("div", { class: "two" }, h("div", {}, plane({ pts: HOMES.map((p) => ({ x: p.x[0], y: p.x[1], plus: p.y })), onPick: (a, b) => { q = [a, b]; draw(); }, under: [shade((a, b) => (vote(HOMES, [a, b]) ? 1 : -1), [0, 10], [0, 10], 32), (P, Q) => near.map((p) => s("line", { x1: P(q[0]), y1: Q(q[1]), x2: P(p.x[0]), y2: Q(p.x[1]), class: "nl" }))], over: [(P, Q) => s("circle", { cx: P(q[0]), cy: Q(q[1]), r: 6, class: "q" })] }), key(PLUS(), MINUS(), ["q", t("yeni nokta", "new point")])),
      h("div", {}, say(weigh.value ? t(`Oylar 1/uzaklık ile tartılıyor: ● ${num(w(near.filter((p) => p.y)), 2)}, ■ ${num(w(near.filter((p) => !p.y)), 2)}. Karar ${answer ? "●" : "■"}.`, `Votes weighted by 1/distance: ● ${num(w(near.filter((p) => p.y)), 2)}, ■ ${num(w(near.filter((p) => !p.y)), 2)}. The answer is ${answer ? "●" : "■"}.`) : t(`En yakın ${k.value} komşuda ${plus} ●, ${k.value - plus} ■. Karar ${answer ? "●" : "■"}.`, `Among the nearest ${k.value}: ${plus} ●, ${k.value - plus} ■. The answer is ${answer ? "●" : "■"}.`)),
        stats([[t("Eğitim hatası", "Training error"), `${train} / ${HOMES.length}`], [t("Birini dışarıda bırak", "Leave one out"), `${out} / ${HOMES.length}`, t("yeni veride beklenen", "expected on new data"), true]]), h("p", { class: "small muted" }, t("Karşı bölgenin içindeki iki nokta yanlış etiketli. K = 1 iken çevrelerinde ada oluşur.", "Two points inside the other region carry a wrong label. With K = 1 they form islands.")))));
  };
  const k = slider({ label: "K", min: 1, max: 17, step: 2, value: 1, format: String, onInput: draw }), metric = choice({ label: t("Uzaklık", "Distance"), options: [["euclid", t("Öklid", "Euclidean")], ["manhattan", "Manhattan"]], value: "euclid", onChange: draw }), weigh = check(t("yakın komşu daha çok saysın", "closer neighbours count more"), false, draw);
  tool(host, { title: t("K'yi değiştirin, sınırı izleyin", "Change K and watch the border"), sub: t("Yeni bir nokta için düzleme dokunun.", "Tap the plane to place a new point."), controls: [k.el, metric.el, weigh.el], body: [box] }); draw();
}

// ---------- the degree of a curve ----------
const truth = (x) => Math.sin(2.6 * x) * 0.8 + 0.4 * x, noisy = (seed, n) => { const r = rng(seed); return Array.from({ length: n }, () => { const x = 2 * r() - 1; return [x, truth(x) + 0.22 * gauss(r)]; }); };
export function fit(host) {
  let seed = 1; const N = 14, box = h("div");
  const draw = () => {
    const d = deg.value, tr = noisy(seed, N), va = noisy(900 + seed, 150), errors = Array.from({ length: 11 }, (_, q) => { const f = polyfit(tr, q); return [q, Math.min(1, rmse(f, tr)), Math.min(1, rmse(f, va))]; }), f = polyfit(tr, d), best = errors.reduce((a, b) => (b[2] < a[2] ? b : a))[0];
    const others = many.value ? Array.from({ length: 20 }, (_, i) => polyfit(noisy(300 + i + seed * 40, N), d)) : [], axis = { x: { label: "x", min: -1, max: 1 }, y: { label: "y", min: -2, max: 2 } }, middle = (x) => mean(others.map((g) => g(x)));
    show(box, h("div", { class: "two" }, h("div", {}, many.value ? chart({ narrow: true, height: 270, ...axis, series: [...others.map((g) => ({ name: "", color: "color-mix(in srgb, var(--accent) 34%, transparent)", points: sample(g, -1, 1, 60) })), { name: "", color: "var(--accent)", points: sample(middle, -1, 1, 60) }, { name: "", color: "var(--text)", dash: true, points: sample(truth, -1, 1, 60) }] }) : chart({ narrow: true, height: 270, ...axis, series: [{ name: t("gerçek", "truth"), color: "var(--text-2)", dash: true, points: sample(truth, -1, 1) }, { name: t("model", "model"), color: "var(--accent)", points: sample(f, -1, 1) }], marks: tr.map(([x, y]) => ({ x, y, color: TRAIN })) }), many.value && h("p", { class: "small muted" }, t("İnce: 20 ayrı eğitim kümesinden 20 model. Kalın: ortalamaları. Kesik: gerçek eğri. Kalının kesikten uzaklığı yanlılık, incelerin yayılması varyanstır.", "Thin: 20 models from 20 training sets. Thick: their mean. Dashed: the truth. How far the thick line is from the dashed one is the bias; how much the thin ones spread is the variance."))),
      h("div", {}, chart({ narrow: true, height: 270, x: { label: t("derece", "degree"), min: 0, max: 10 }, y: { label: "RMSE", min: 0, max: 1 }, series: [{ name: t("eğitim", "training"), color: TRAIN, points: errors.map((e) => [e[0], e[1]]) }, { name: t("doğrulama", "validation"), color: VALID, points: errors.map((e) => [e[0], e[2]]) }], guides: [{ x: d, label: "" }] }))),
      say(errors[d][2] < errors[best][2] * 1.15 ? t(`Derece ${d} iyi bir seçim: doğrulama hatası en düşük değerine yakın.`, `Degree ${d} is a good choice: the validation error is close to its minimum.`) : d < best ? t("Yetersiz öğrenme: eğri fazla yalın, iki hata da yüksek.", "Underfitting: the curve is too simple, and both errors are high.") : t("Aşırı öğrenme: eğitim hatası düşük, doğrulama hatası yüksek.", "Overfitting: the training error is low and the validation error is high."), errors[d][2] < errors[best][2] * 1.15));
  };
  const deg = slider({ label: t("Polinomun derecesi", "Degree of the polynomial"), min: 0, max: 10, step: 1, value: 1, format: String, onInput: draw }), many = check(t("20 ayrı eğitim kümesiyle dene", "try 20 different training sets"), false, draw);
  tool(host, { title: t("Model ne kadar esnek olmalı?", "How flexible should the model be?"), sub: t("14 gürültülü eğitim örneği ve görülmemiş 150 örnek.", "14 noisy training examples and 150 unseen ones."), controls: [deg.el, many.el, button(t("Yeni veri", "New data"), () => { seed++; draw(); })], body: [box] }); draw();
}

// ---------- impurity ----------
export function impurity(host) {
  const box = h("div"), wrong = ([a, b]) => Math.min(a, b) / (a + b || 1), M = [["entropy", t("Entropi", "Entropy"), entropy], ["gini", "Gini", gini], ["error", t("Hata oranı", "Error rate"), wrong]];
  const S = [[t("Sol kol: A", "Left: A"), 30], [t("Sol kol: B", "Left: B"), 10], [t("Sağ kol: A", "Right: A"), 10], [t("Sağ kol: B", "Right: B"), 30]].map(([label, value]) => slider({ label, min: 0, max: 40, step: 1, value, format: String, onInput: () => draw() }));
  const draw = () => {
    const [a, b, c, d] = S.map((q) => q.value), n = a + b + c + d; if (!n) { show(box, say(t("En az bir örnek gerekli.", "At least one example is needed."), false)); return; }
    const all = [a + c, b + d], dot = (p, name) => ({ x: p[0] / (p[0] + p[1]), y: entropy(p), label: name });
    show(box, h("div", { class: "two" }, chart({ narrow: true, height: 260, x: { label: t("A'nın payı", "share of A"), min: 0, max: 1 }, y: { label: t("karışıklık", "impurity"), min: 0, max: 1.05 }, series: M.map(([, name, f], i) => ({ name, color: COLORS[i], points: sample((p) => f([p, 1 - p]), 0, 1) })), marks: [dot(all, t("önce", "before")), a + b && { ...dot([a, b], t("sol", "left")), color: COLORS[3] }, c + d && { ...dot([c, d], t("sağ", "right")), color: COLORS[3] }].filter(Boolean) }), h("div", { class: "tight" },
      table(["", t("önce", "before"), t("sol", "left"), t("sağ", "right"), t("bölününce", "after"), t("kazanç", "gain")], [[["A / B", "l"], `${all[0]} / ${all[1]}`, `${a} / ${b}`, `${c} / ${d}`, "", ""], ...M.map(([, name, f]) => { const after = ((a + b) * f([a, b]) + (c + d) * f([c, d])) / n; return [[name, "l"], num(f(all)), num(f([a, b])), num(f([c, d])), num(after), [num(f(all) - after), "hot"]]; })]))));
  };
  const set = (v) => { S.forEach((q, i) => { q.value = v[i]; }); draw(); };
  tool(host, { title: t("Bir bölünme ne kadar iyi?", "How good is a split?"), sub: t("Kollara düşen A ve B sayılarını değiştirin.", "Change how many A and B fall into the branches."), controls: [...S.map((q) => q.el), button(t("1. bölünme", "Split 1"), () => set([30, 10, 10, 30]), "small"), button(t("2. bölünme", "Split 2"), () => set([20, 40, 20, 0]), "small"), button(t("İşe yaramayan", "Useless"), () => set([10, 10, 30, 30]), "small")], body: [box] }); draw();
}

// ---------- a tree from the table of the page ----------
const W = { yes: t("var", "yes"), no: t("yok", "no"), new: t("yeni", "new"), mid: t("orta", "medium"), old: t("eski", "old"), month: t("aylık", "monthly"), year: t("yıllık", "yearly"), out: t("iptal", "cancel"), stay: t("kalır", "stay") }, ATTR = [t("Şikâyet", "Complaint"), t("Müşteri", "Customer"), t("Sözleşme", "Contract")], END = t("Sonuç", "Result");
const CLIENTS = ["yes new month out", "yes mid month out", "yes mid year out", "yes old month out", "no new month out", "no new month out", "no new year stay", "no mid month stay", "no mid year stay", "no old month stay", "no old year stay", "no old year stay"].map((row) => { const v = row.split(" ").map((k) => W[k]); return { [ATTR[0]]: v[0], [ATTR[1]]: v[1], [ATTR[2]]: v[2], [END]: v[3] }; }), CLASSES = [W.out, W.stay];
export function treebuilder(host) {
  const splits = new Map(), path = (p) => p.join("/"), box = h("div"), info = h("div"); let sel = "", crit = "entropy";
  const counts = (rows) => CLASSES.map((c) => rows.filter((r) => r[END] === c).length), H = (c) => (crit === "entropy" ? entropy(c) : gini(c)), used = (p, a) => p.some((q) => q.startsWith(`${a}=`)), split = (rows, a) => splitStats(rows, a, END, CLASSES, crit);
  const walk = () => { const out = []; let id = 0; const go = (rows, p, parent, edge) => { const me = id++, a = splits.get(path(p)), c = counts(rows), pure = !c[0] || !c[1]; out.push({ id: me, parent, edge, rows, p, a, pure, label: a ?? (pure ? (c[0] ? W.out : W.stay) : `${c[0]} / ${c[1]}`), sub: a || pure ? `${c[0]} / ${c[1]}` : num(H(c)), cls: a ? "" : pure ? "good" : sel === path(p) ? "on" : "wait", shape: "box", onPick: a || pure ? undefined : () => { sel = path(p); draw(); } }); if (a) for (const b of split(rows, a).branches) go(b.rows, [...p, `${a}=${b.value}`], me, b.value); }; go(CLIENTS, [], null); return out; };
  const draw = () => {
    let list = walk(); const open = list.filter((n) => !n.a && !n.pure), cur = open.find((n) => path(n.p) === sel) ?? open[0]; sel = cur ? path(cur.p) : ""; list = walk();
    show(box, treeSvg(list, { gapX: 84, gapY: 84, r: 19, label: t("Karar ağacı", "Decision tree") }));
    if (!cur) { const q = list.filter((n) => n.a).length, l = list.length - q; show(info, say(t(`Bütün yapraklar saf: ${q} soru, ${l} yaprak.`, `Every leaf is pure: ${q} questions, ${l} leaves.`), true)); return; }
    const c = counts(cur.rows), rows = ATTR.filter((a) => !used(cur.p, a)).map((a) => split(cur.rows, a)), top = Math.max(...rows.map((r) => r.gain));
    show(info, h("p", {}, h("b", {}, cur.p.length ? cur.p.map((q) => q.replace("=", " = ")).join(", ") : t("Kök", "Root")), t(`: ${c[0]} iptal, ${c[1]} kalır; karışıklık ${num(H(c))}. Hangi soruyu soralım?`, `: ${c[0]} cancel, ${c[1]} stay; impurity ${num(H(c))}. Which question should we ask?`)),
      table([[t("soru", "question"), "l"], [t("kollar (iptal / kalır)", "branches (cancel / stay)"), "l"], t("kalan", "left"), t("kazanç", "gain"), ""], rows.map((r) => [[r.feature, "l"], [r.branches.map((b) => `${b.value} ${b.counts.join("/")}`).join(", "), "l"], num(r.weighted), [num(r.gain), r.gain > top - 1e-9 ? "hot" : ""], button(t("böl", "split"), () => { splits.set(sel, r.feature); sel = ""; draw(); }, "small")])));
  };
  const greedy = () => { splits.clear(); const go = (rows, p) => { const c = counts(rows), left = ATTR.filter((a) => !used(p, a)); if (!c[0] || !c[1] || !left.length) return; const r = left.map((a) => split(rows, a)).reduce((a, b) => (b.gain > a.gain + 1e-12 ? b : a)); splits.set(path(p), r.feature); for (const b of r.branches) go(b.rows, [...p, `${r.feature}=${b.value}`]); }; go(CLIENTS, []); draw(); };
  tool(host, { title: t("Ağacı kendiniz kurun", "Grow the tree yourself"), sub: t("Yukarıdaki 12 müşteri. Kesikli düğüme dokunun, kazançları karşılaştırın, bölün. En kötü soruyla da başlayıp ağacın ne kadar büyüdüğüne bakın.", "The 12 customers above. Tap a dashed node, compare the gains and split. Try starting with the worst question too, and see how large the tree gets."), controls: [choice({ label: t("Ölçü", "Measure"), options: [["entropy", t("entropi", "entropy")], ["gini", "Gini"]], value: crit, onChange: (v) => { crit = v; draw(); } }).el, button(t("Baştan", "Start again"), () => { splits.clear(); sel = ""; draw(); }), button(t("Hep en büyük kazanç", "Always the largest gain"), greedy, "primary")], body: [box, info] }); draw();
}

// ---------- how deep should a tree grow ----------
export function regtree(host) {
  let seed = 3; const box = h("div");
  const draw = () => {
    const tr = noisy(seed, 40), va = noisy(700 + seed, 200), grow = (d) => regressionTree(tr, d, min.value), at = Array.from({ length: 9 }, (_, d) => { const q = grow(d), f = (x) => treeValue(q, x); return [d, rmse(f, tr), rmse(f, va)]; }), tree = grow(depth.value), best = at.reduce((a, b) => (b[2] < a[2] - 1e-9 ? b : a))[0];
    show(box, h("div", { class: "two" }, chart({ narrow: true, height: 260, x: { label: "x", min: -1, max: 1 }, y: { label: "y", min: -2, max: 2 }, series: [{ name: t("gerçek", "truth"), color: "var(--text-2)", dash: true, points: sample(truth, -1, 1) }, { name: t("ağaç", "tree"), color: "var(--accent)", points: sample((x) => treeValue(tree, x), -1, 1, 600) }], marks: tr.map(([x, y]) => ({ x, y, color: TRAIN })) }),
      chart({ narrow: true, height: 260, x: { label: t("en büyük derinlik", "maximum depth"), min: 0, max: 8 }, y: { label: "RMSE", min: 0, max: 0.8 }, series: [{ name: t("eğitim", "training"), color: TRAIN, points: at.map((r) => [r[0], r[1]]) }, { name: t("doğrulama", "validation"), color: VALID, points: at.map((r) => [r[0], r[2]]) }], guides: [{ x: depth.value, label: "" }] })),
      stats([[t("Yaprak", "Leaves"), String(leaves(tree))], [t("Eğitim hatası", "Training error"), num(at[depth.value][1], 2)], [t("Doğrulama hatası", "Validation error"), num(at[depth.value][2], 2), null, true], [t("En iyi derinlik", "Best depth"), String(best), t("doğrulamaya göre", "by validation")]]));
  };
  const depth = slider({ label: t("En büyük derinlik", "Maximum depth"), min: 0, max: 8, step: 1, value: 8, format: String, onInput: draw }), min = slider({ label: t("Yaprakta en az örnek", "Smallest leaf"), min: 1, max: 12, step: 1, value: 1, format: String, onInput: draw });
  tool(host, { title: t("Ağaç ne kadar büyümeli?", "How large should the tree grow?"), sub: t("40 gürültülü örnek ve bir regresyon ağacı. Basamaklar yaprakların ortalamalarıdır.", "40 noisy examples and a regression tree. The steps are the means of its leaves."), controls: [depth.el, min.el, button(t("Yeni veri", "New data"), () => { seed++; draw(); })], body: [box] }); draw();
}

// ---------- bootstrap ----------
export function bootstrap(host) {
  let seed = 4; const box = h("div");
  const draw = () => {
    const N = n.value, r = rng(seed), draws = Array.from({ length: N }, () => r.int(1, N)), out = Array.from({ length: N }, (_, i) => i + 1).filter((i) => !draws.includes(i)), many = mean(Array.from({ length: 300 }, () => 1 - uniq(Array.from({ length: N }, () => r.int(1, N))).length / N));
    show(box, h("ul", { class: "chips" }, h("li", { class: "lab" }, t("Çekilenler", "Drawn")), draws.map((d) => h("li", { class: draws.filter((q) => q === d).length > 1 ? "on chip" : "" }, String(d)))), h("ul", { class: "chips" }, h("li", { class: "lab" }, t("Torba dışı", "Out of bag")), out.length ? out.map((d) => h("li", {}, String(d))) : h("li", { class: "lab" }, t("yok", "none"))),
      stats([[t("Bu örneklemde dışarıda kalan", "Left out this time"), pct((100 * out.length) / N)], [t("300 örneklemin ortalaması", "Mean of 300 samples"), pct(100 * many, 1)], [t("Formül (1 − 1/n)ⁿ", "Formula (1 − 1/n)ⁿ"), pct(100 * (1 - 1 / N) ** N, 1), t("sınırı %36,8", "limit 36.8%"), true]]));
  };
  const n = slider({ label: t("Eğitim örneği (n)", "Training examples (n)"), min: 2, max: 40, step: 1, value: 10, format: String, onInput: draw });
  tool(host, { title: t("Yerine koyarak çekmek", "Drawing with replacement"), sub: t("1'den n'ye numaralı örneklerden n kez çekiyoruz. Renkliler birden çok kez gelenlerdir.", "We draw n times from the examples numbered 1 to n. The coloured ones came more than once."), controls: [n.el, button(t("Yeniden çek", "Draw again"), () => { seed++; draw(); }, "primary")], body: [box] }); draw();
}

// ---------- AdaBoost ----------
const TEN = [[1, 6.5, 1], [2.2, 3, 1], [3, 8.4, 1], [4.6, 9, 1], [7.4, 8, 1], [2.8, 5.4, -1], [4.4, 2, -1], [6, 5.6, -1], [6.8, 3.2, -1], [8.8, 6.2, -1]];
const STUMPS = [0, 1].flatMap((axis) => { const v = TEN.map((p) => p[axis]).sort((a, b) => a - b); return v.slice(1).map((q, i) => (q + v[i]) / 2).flatMap((at) => [1, -1].map((side) => ({ name: `x${axis ? "₂" : "₁"} ${side > 0 ? "<" : ">"} ${num(at, 1)}`, axis, at, side, f: (x) => (x[axis] < at ? side : -side) }))); });
export function adaboost(host) {
  const X = TEN.map((p) => p.slice(0, 2)), y = TEN.map((p) => p[2]), R = boost(X, y, STUMPS, 6).rounds.filter((r) => !r.stop), stump = (r) => STUMPS.find((q) => q.name === r.best.name), F = (k, x) => R.slice(0, k).reduce((a, r) => a + r.alpha * stump(r).f(x), 0), box = h("div");
  const st = stepper((k) => {
    const w = k ? R[k - 1].next : R[0].w, last = k && stump(R[k - 1]), bad = k ? TEN.filter((p, i) => Math.sign(F(k, X[i])) !== y[i]).length : null;
    show(box, h("div", { class: "two" }, h("div", {}, plane({ pts: TEN.map(([a, b, c], i) => ({ x: a, y: b, plus: c > 0, r: 4 + 16 * Math.sqrt(w[i]) * 0.9 })), under: [k && shade((a, b) => F(k, [a, b]), [0, 10], [0, 10], 40), k && ((P, Q) => (last.axis ? s("line", { x1: P(0), x2: P(10), y1: Q(last.at), y2: Q(last.at), class: "new" }) : s("line", { x1: P(last.at), x2: P(last.at), y1: Q(0), y2: Q(10), class: "new" })))].filter(Boolean) }), key(PLUS(), MINUS())),
      h("div", {}, k ? table(["", t("kütük: ● derse", "stump: says ● if"), "ε", "α"], R.slice(0, k).map((r, i) => [String(i + 1), r.best.name, num(r.eps), [num(r.alpha), i === k - 1 ? "hot" : ""]])) : say(t("Başta her örneğin ağırlığı 1/10. İlk kütük için ileri gidin.", "At the start every example weighs 1/10. Go forward for the first stump.")), k > 0 && say(bad ? t(`Oylama ${bad} örnekte yanılıyor. Büyüyen noktalar, son kütüğün bilemedikleridir; sıradaki kütük onlara bakacak.`, `The vote is wrong on ${bad} examples. The points that grew are those the last stump missed; the next stump will look at them.`) : t(`${k} zayıf kütüğün oyu bütün örnekleri doğru sınıflandırıyor.`, `The vote of ${k} weak stumps classifies every example correctly.`), !bad))));
  });
  tool(host, { title: t("AdaBoost adım adım", "AdaBoost step by step"), sub: t("Noktanın büyüklüğü ağırlığıdır, renkli bölge o ana kadarki oylamanın sonucudur.", "The size of a point is its weight, the shaded region is the vote so far."), body: [st.el, box] }); st.load(R.length + 1);
}
