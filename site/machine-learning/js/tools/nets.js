// Neurons and networks: activations, softmax, logic by hand, regions of the plane, one step of backpropagation, when to stop.
import { button, chart, choice, field, h, sample, show, slider, stats, t, tool } from "../../../shared/js/ui.js";
import { s, say, table } from "../../../shared/js/drawing.js";
import { stepper } from "../../../shared/js/stepper.js";
import { rng, sigmoid, softmax as soft } from "../lib/ml.js";
import { backprop as learn, earlyStop, fires, gate, gauss, holds, readFormula, trainNet } from "../lib/steps.js";
import { COLORS, num, pct, plane, shade, shares } from "./plane.js";

// ---------- activations ----------
const ACT = {
  sigmoid: ["sigmoid", sigmoid, (z) => sigmoid(z) * (1 - sigmoid(z)), t("Türevi en çok 0,25'tir ve uçlarda 0'a iner: doymuş bir nöron çok yavaş öğrenir.", "Its derivative is at most 0.25 and falls to 0 at the ends: a saturated neuron learns very slowly.")],
  tanh: ["tanh", Math.tanh, (z) => 1 - Math.tanh(z) ** 2, t("Türevi 0'da 1'dir ama uçlarda yine 0'a iner. Çıktısı 0 çevresinde ortalanır.", "Its derivative is 1 at 0 but also falls to 0 at the ends. The output is centred on 0.")],
  relu: ["ReLU", (z) => Math.max(0, z), (z) => (z > 0 ? 1 : 0), t("Artı tarafta türev hep 1. Eksi tarafta 0: hep orada kalan nöron öğrenemez.", "On the positive side the derivative is always 1. On the negative side it is 0: a neuron that stays there cannot learn.")],
  leaky: ["leaky ReLU", (z) => (z > 0 ? z : 0.1 * z), (z) => (z > 0 ? 1 : 0.1), t("Eksi tarafta küçük bir eğim (burada 0,1) bırakılır; nöron ölmez.", "A small slope (0.1 here) is left on the negative side, so the neuron does not die.")],
  sign: [t("işaret", "sign"), (z) => (z > 0 ? 1 : -1), () => 0, t("Türevi her yerde 0'dır: gradyan inişi ağırlıkları hangi yöne iteceğini bilemez.", "The derivative is 0 everywhere: gradient descent cannot tell which way to push the weights.")],
};
export function activations(host) {
  const box = h("div"), draw = () => { const [name, f, d, text] = ACT[which.value], v = z.value; show(box, chart({ height: 250, x: { label: "z", min: -5, max: 5 }, y: { label: t("değer", "value"), min: -1.2, max: which.value.endsWith("elu") || which.value === "leaky" ? 3 : 1.2 }, series: [{ name, color: "var(--accent)", points: sample(f, -5, 5, 400) }, { name: t("türevi", "derivative"), color: "#d2662b", dash: true, points: sample(d, -5, 5, 400) }], marks: [{ x: v, y: f(v) }] }), stats([["f(z)", num(f(v)), null, true], [t("türev", "derivative"), num(d(v))]]), say(text)); };
  const which = choice({ label: t("Fonksiyon", "Function"), options: Object.entries(ACT).map(([k, v]) => [k, v[0]]), value: "sigmoid", onChange: () => draw() }), z = slider({ label: "z", min: -5, max: 5, step: 0.1, value: 1, format: (v) => num(v, 1), onInput: () => draw() });
  tool(host, { title: t("Beş fonksiyon ve türevleri", "Five functions and their derivatives"), sub: t("Eğitim türevi kullanır: kesik çizgi 0'a yakınsa öğrenme durur.", "Training uses the derivative: where the dashed line is close to 0, learning stalls."), controls: [which.el, z.el], body: [box] }); draw();
}

// ---------- softmax ----------
export function softmax(host) {
  const NAME = [t("kedi", "cat"), t("köpek", "dog"), t("kuş", "bird")], Z = [2, 1, 0.1].map((v, i) => slider({ label: NAME[i], min: -5, max: 10, step: 0.1, value: v, format: (q) => num(q, 1), onInput: () => draw() })), box = h("div");
  const draw = () => { const p = soft(Z.map((q) => q.value)), c = Number(right.value), loss = -Math.log(p[c]); show(box, shares(p.map((v, i) => [NAME[i], v, num(v), i === c])), stats([[t("Doğru sınıfın olasılığı", "Probability of the right class"), num(p[c])], [t("Kayıp −ln p", "Loss −ln p"), num(loss), null, true]]), say(loss < 0.1 ? t("Doğru ve emin: kayıp neredeyse 0.", "Right and sure: the loss is almost 0.") : p[c] < 0.1 ? t("Emin ama yanlış: çapraz entropi bunu çok ağır cezalandırır.", "Sure but wrong: cross-entropy punishes this heavily.") : t("Bütün puanlara aynı sayıyı eklerseniz olasılıklar değişmez; yalnız aralarındaki farklar önemlidir.", "Adding the same number to every score changes nothing; only the differences matter."))); };
  const right = choice({ label: t("Doğru sınıf", "Right class"), options: NAME.map((n, i) => [String(i), n]), value: "0", onChange: () => draw() });
  tool(host, { title: t("Puanlardan olasılıklara", "From scores to probabilities"), sub: t("Ağın üç çıkış puanını değiştirin.", "Change the three output scores of the network."), controls: [...Z.map((q) => q.el), button(t("hepsine 1 ekle", "add 1 to all"), () => { Z.forEach((q) => { q.value += 1; }); draw(); }, "small"), right.el], body: [box] }); draw();
}

// ---------- one logical neuron ----------
const X = (i) => `x${"₁₂₃₄₅₆"[i]}`, bits = (n) => Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_q, i) => (k >> (n - 1 - i)) & 1));
export function neuron(host) {
  const use = [1, -1, 1], box = h("div"); let kind = "and";
  const draw = () => {
    const lit = use.flatMap((u, i) => (u ? [{ i, neg: u < 0 }] : [])); if (!lit.length) { show(box, say(t("En az bir girdi seçin.", "Choose at least one input."), false)); return; }
    const g = gate(kind, lit), p = lit.filter((l) => !l.neg).length, q = lit.length - p, name = lit.map((l) => (l.neg ? "¬" : "") + X(l.i)).join(kind === "and" ? " ∧ " : " ∨ "), total = (x) => g.w.reduce((a, { i, w }) => a + w * x[i], 0);
    show(box, h("p", { class: "sum" }, h("b", {}, name), ` : ${g.w.map(({ i, w }) => `w${"₁₂₃"[i]} = ${num(w)}`).join(", ")}; T = ${num(g.T)}`), h("p", { class: "small muted" }, kind === "and" ? `p = ${p} → T = ${p} − ${num(0.5)}` : `q = ${q} → T = ${num(0.5)} − ${q}`),
      table([...lit.map((l) => X(l.i)), t("toplam", "sum"), "> T ?"], bits(lit.length).map((b) => { const x = [0, 0, 0]; lit.forEach((l, k) => { x[l.i] = b[k]; }); return [...b.map(String), num(total(x)), fires(g, x) ? ["1", "good"] : ["0", "dim"]]; })));
  };
  tool(host, { title: t("Tek nöronla bir koşul", "One condition, one neuron"), sub: t("Her girdiyi düz ya da değillenmiş (¬) alın, ya da hiç kullanmayın.", "Take every input plain, negated (¬), or not at all."), controls: [choice({ label: t("İşlem", "Operation"), options: [["and", t("VE", "AND")], ["or", t("VEYA", "OR")]], value: kind, onChange: (v) => { kind = v; draw(); } }).el, ...use.map((u, i) => choice({ label: X(i), options: [["1", X(i)], ["-1", `¬${X(i)}`], ["0", t("yok", "off")]], value: String(u), onChange: (v) => { use[i] = Number(v); draw(); } }).el)], body: [box] }); draw();
}

// ---------- a formula → a network ----------
const TROUBLE = { empty: t("Bir ifade yazın.", "Type a formula."), sign: t("Okunamadı. x1 … x6, ! (değil), & (ve), | (veya) ve parantez kullanın.", "Not readable. Use x1 … x6, ! (not), & (and), | (or) and brackets."), level: t("Bu ifade iki katmandan derin. Önce parantezleri dağıtın; ya da değili parantezin içine taşıyın.", "This formula needs more than two layers. Expand the brackets first, or move the “not” inside them."), mixed: t("Aynı parantezin içinde hem ve hem veya var. Araya parantez koyun.", "There are both and and or inside one bracket. Add brackets."), twice: t("Aynı değişken bir parantezin içinde iki kez geçiyor. Önce sadeleştirin.", "A variable appears twice inside one bracket. Simplify first.") };
export function boolmlp(host) {
  const box = h("div"), input = field({ label: t("İfade", "Formula"), value: "(x1 & !x2) | (!x3 & x4 & x5)", width: 24, onInput: () => draw() });
  const draw = () => {
    const f = readFormula(input.value); if (f.error) { show(box, say(TROUBLE[f.error] ?? TROUBLE.sign, false)); return; }
    const units = f.terms.map((lit) => gate(f.inner, lit)), out = f.outer ? gate(f.outer, units.map((_, i) => ({ i, neg: false }))) : null, used = [...new Set(f.terms.flat().map((l) => l.i))].sort(), H = Math.max(used.length, units.length) * 62 + 20, yOf = (k, n) => (H * (k + 0.5)) / n;
    const w = (a, b, c, d, v) => s("line", { x1: a + 18, y1: b, x2: c - 18, y2: d, class: v < 0 ? "minus" : "plus" }), node = (x, y, text, sub) => s("g", {}, s("circle", { cx: x, cy: y, r: 18 }), s("text", { x, y: y + 5, "text-anchor": "middle", class: "v" }, text), sub && s("text", { x, y: y + 33, "text-anchor": "middle" }, sub));
    const net = s("svg", { viewBox: `0 0 460 ${H}`, class: "net", role: "img", "aria-label": t("Kurulan ağ", "The network") }, units.map((u, k) => u.w.map(({ i, w: v }) => w(60, yOf(used.indexOf(i), used.length), 235, yOf(k, units.length), v))), out && units.map((_, k) => w(235, yOf(k, units.length), 405, H / 2, 1)), used.map((i, k) => node(60, yOf(k, used.length), X(i))), units.map((u, k) => node(235, yOf(k, units.length), f.outer ? `h${"₁₂₃₄₅₆"[k] ?? k + 1}` : "ŷ", `T = ${num(u.T)}`)), out && node(405, H / 2, "ŷ", `T = ${num(out.T)}`));
    const rows = bits(f.n), run = (x) => { const q = units.map((u) => fires(u, x)); return { q, y: out ? fires(out, q) : q[0] }; }, same = rows.filter((x) => Boolean(run(x).y) === holds(f, x)).length, sign = (k) => (k === "and" ? t("VE", "AND") : t("VEYA", "OR"));
    show(box, net, h("p", { class: "small muted" }, t("Düz çizgi: ağırlık +1. Kesik çizgi: ağırlık −1. ", "Solid line: weight +1. Dashed line: weight −1. ") + (out ? t(`Gizli nöronlar ${sign(f.inner)}, çıkış ${sign(f.outer)}.`, `Hidden neurons: ${sign(f.inner)}. Output: ${sign(f.outer)}.`) : t("Tek nöron yetti.", "One neuron was enough."))), say(t(`${rows.length} girdinin ${same === rows.length ? "hepsinde" : `${same} tanesinde`} ağ, ifadeyle aynı sonucu veriyor.`, `The network agrees with the formula on ${same === rows.length ? "all" : same} of the ${rows.length} inputs.`), same === rows.length),
      h("details", { class: "small" }, h("summary", {}, t("Doğruluk tablosu", "Truth table")), table([...Array.from({ length: f.n }, (_, i) => X(i)), ...(out ? units.map((_, k) => `h${k + 1}`) : []), "ŷ"], rows.map((x) => { const r = run(x); return [...x.map(String), ...(out ? r.q.map((v) => [String(v), "dim"]) : []), [String(r.y), r.y ? "good" : "dim"]]; }))));
  };
  const put = (v) => button(v.replaceAll("&", "∧").replaceAll("|", "∨").replaceAll("!", "¬"), () => { input.value = v; draw(); }, "small");
  tool(host, { title: t("İfadeyi yazın, ağı görün", "Type a formula, see the network"), sub: t("& ve, | veya, ! değil. Önce kâğıtta tasarlayın, sonra karşılaştırın.", "& and, | or, ! not. Design it on paper first, then compare."), controls: [input.el, put("(x1 | !x2) & (x3 | x4)"), put("(x1 & x2) | (!x1 & !x2)"), put("x1 | (x2 & !x3)")], body: [box] }); draw();
}

// ---------- three lines, seven regions ----------
const SIDES = [([x]) => x > 0, ([, y]) => y > 0, ([x, y]) => 4 - x - y > 0], AREA = [[1.2, 1.2], [3.2, 3.2], [-1.2, 2], [2, -1.2], [-1, 6], [6, -1], [-1, -1]];
export function regions(host) {
  const box = h("div"), Z = [-2, 7]; const W = [1, 1, 1].map((v, i) => slider({ label: `w${"₁₂₃"[i]}`, min: -3, max: 3, step: 1, value: v, format: (q) => num(q), onInput: () => draw() })), T = slider({ label: "T", min: -4.5, max: 4.5, step: 0.5, value: 0.5, format: (v) => num(v, 1), onInput: () => draw() });
  const draw = () => {
    const code = (p) => SIDES.map((f) => (f(p) ? 1 : 0)), sum = (p) => code(p).reduce((a, v, i) => a + v * W[i].value, 0), on = AREA.map((p) => sum(p) > T.value), line = (a, b, c, d) => (P, Q) => s("line", { x1: P(a), y1: Q(b), x2: P(c), y2: Q(d), class: "new" }), n = on.filter(Boolean).length;
    show(box, h("div", { class: "two" }, plane({ x: Z, y: Z, under: [shade((u, v) => sum([u, v]) - T.value, Z, Z, 45, true), line(0, -2, 0, 7), line(-2, 0, 7, 0), line(-2, 6, 6, -2)], over: [(P, Q) => AREA.map((p) => s("text", { x: P(p[0]), y: Q(p[1]) + 4, "text-anchor": "middle", class: "code" }, code(p).join("")))] }),
      h("div", {}, table([t("kod h₁h₂h₃", "code h₁h₂h₃"), t("toplam", "sum"), "ŷ"], AREA.map((p, i) => [code(p).join(""), num(sum(p)), on[i] ? ["1", "good"] : ["0", "dim"]])), say(n === 1 && on[0] ? t("Yalnız üçgenin içi: üç koşulun VE'si.", "Only the inside of the triangle: the AND of the three conditions.") : n === 6 && !on[0] ? t("Üçgenin dışı: VE'nin değili.", "The outside of the triangle: the negation of the AND.") : n === 7 ? t("Her yer 1.", "Everything is 1.") : n === 0 ? t("Hiçbir yer 1 değil.", "Nothing is 1.") : t(`${n} bölge 1 veriyor. Tek bir çıkış nöronu her bölge kümesini seçemez; seçemediklerinde bir katman daha gerekir.`, `${n} regions give 1. One output neuron cannot choose every set of regions; for the others another layer is needed.`), (n === 1 && on[0]) || (n === 6 && !on[0]) || undefined))));
  };
  const set = (w, v) => { W.forEach((q, i) => { q.value = w[i]; }); T.value = v; draw(); };
  tool(host, { title: t("Bölgeleri çıkış nöronuyla seçin", "Choose regions with the output neuron"), sub: t("Üç gizli nöron üç doğruyu tutuyor. Önce üçgenin içini, sonra dışını boyamaya çalışın.", "Three hidden neurons hold the three lines. Try to shade the inside of the triangle, then the outside."), controls: [...W.map((q) => q.el), T.el, button(t("içi", "inside"), () => set([1, 1, 1], 2.5), "small"), button(t("dışı", "outside"), () => set([-1, -1, -1], -2.5), "small")], body: [box] }); draw();
}

// ---------- backpropagation ----------
const START = { h: [[0.4, 0.2, 0.1], [-0.3, 0.5, 0.1]], o: [0.6, -0.2, 0.05] };
export function backprop(host) {
  let net = START, times = 0; const x = [1, 0], box = h("div"), P = { x0: [50, 60], x1: [50, 190], h0: [220, 60], h1: [220, 190], o: [390, 125] };
  const st = stepper((k) => {
    const y = Number(goal.value), r = learn(net, x, y, eta.value), N = k === 3 ? r.next : net, d4 = (v) => num(v, 4);
    const edge = (a, b, v, at = 0.5) => { const [p, q] = P[a], [u, w] = P[b], X1 = p + 22, X2 = u - 22; return [s("line", { x1: X1, y1: q, x2: X2, y2: w }), s("text", { x: X1 + (X2 - X1) * at, y: q + (w - q) * at - 6, "text-anchor": "middle", class: k === 3 ? "d" : "" }, num(v))]; };
    const node = (id, v, bias, delta, on) => s("g", { class: on ? "on" : "" }, s("circle", { cx: P[id][0], cy: P[id][1], r: 22 }), s("text", { x: P[id][0], y: P[id][1] + 5, "text-anchor": "middle", class: "v" }, v), bias !== null && s("text", { x: P[id][0], y: P[id][1] - 29, "text-anchor": "middle" }, `b ${num(bias)}`), delta && s("text", { x: P[id][0], y: P[id][1] + 39, "text-anchor": "middle", class: "d" }, `δ ${delta}`));
    const TEXT = [
      t(`Girdi (1, 0), hedef ${y}.`, `Input (1, 0), target ${y}.`),
      t(`İleri: h₁ = ${num(r.h[0])}, h₂ = ${num(r.h[1])}, çıktı o = ${num(r.o)}. Kayıp ½(o − y)² = ${d4(r.loss)}.`, `Forward: h₁ = ${num(r.h[0])}, h₂ = ${num(r.h[1])}, output o = ${num(r.o)}. Loss ½(o − y)² = ${d4(r.loss)}.`),
      t(`Geri: δₒ = (o − y)·o(1 − o) = ${d4(r.dO)}. Her gizli nöron payını kendi ağırlığı oranında alır: δ₁ = ${d4(r.dH[0])}, δ₂ = ${d4(r.dH[1])}.`, `Backward: δₒ = (o − y)·o(1 − o) = ${d4(r.dO)}. Each hidden neuron takes a share in proportion to its weight: δ₁ = ${d4(r.dH[0])}, δ₂ = ${d4(r.dH[1])}.`),
      t(`Güncelleme: her ağırlıktan η · δ · (ağırlığa giren değer) çıkarılır. Yeni çıktı ${num(learn(r.next, x, y, 0).o)}, yeni kayıp ${d4(learn(r.next, x, y, 0).loss)}.`, `Update: from each weight subtract η · δ · (the value entering it). New output ${num(learn(r.next, x, y, 0).o)}, new loss ${d4(learn(r.next, x, y, 0).loss)}.`)];
    show(box, s("svg", { viewBox: "0 0 450 236", class: "net", role: "img", "aria-label": t("2–2–1 ağ", "2–2–1 network") }, edge("x0", "h0", N.h[0][0]), edge("x1", "h0", N.h[0][1], 0.25), edge("x0", "h1", N.h[1][0], 0.25), edge("x1", "h1", N.h[1][1]), edge("h0", "o", N.o[0]), edge("h1", "o", N.o[1]), node("x0", "1", null, null, k === 0), node("x1", "0", null, null, k === 0), node("h0", k ? num(r.h[0], 2) : "h₁", N.h[0][2], k >= 2 && num(r.dH[0], 4), k === 1 || k === 2), node("h1", k ? num(r.h[1], 2) : "h₂", N.h[1][2], k >= 2 && num(r.dH[1], 4), k === 1 || k === 2), node("o", k ? num(r.o, 2) : "o", N.o[2], k >= 2 && num(r.dO, 4), k === 1 || k === 2)), say(TEXT[k]), times ? h("p", { class: "small muted" }, t(`Bundan önce ${times} güncelleme yapıldı.`, `${times} updates have been made before this one.`)) : null);
  });
  const eta = slider({ label: t("Öğrenme oranı η", "Learning rate η"), min: 0.1, max: 5, step: 0.1, value: 1, format: (v) => num(v, 1), onInput: () => st.load(4, st.at) }), goal = choice({ label: t("Hedef y", "Target y"), options: [["1", "1"], ["0", "0"]], value: "1", onChange: () => st.load(4, st.at) }), go = (n) => { for (let i = 0; i < n; i++) net = learn(net, x, Number(goal.value), eta.value).next; times += n; st.load(4, 1); };
  tool(host, { title: t("Bir ileri, bir geri", "Once forward, once back"), sub: t("Sayfadaki ağ. Bütün nöronlar sigmoid.", "The network of the page. All neurons are sigmoid."), controls: [eta.el, goal.el, button(t("1 güncelleme yap", "Make 1 update"), () => go(1)), button(t("50 güncelleme yap", "Make 50 updates"), () => go(50)), button(t("Baştan", "Start again"), () => { net = START; times = 0; st.load(4); })], body: [st.el, box] }); st.load(4);
}

// ---------- early stopping ----------
export function earlystop(host) {
  const SEEDS = [10, 28, 23, 6, 4, 29, 30, 21]; let at = 0, runs; const box = h("div"), set = (r, n) => Array.from({ length: n }, () => { const a = 3 * r() - 1.5, b = 3 * r() - 1.5, y = a * a + b + 0.6 * gauss(r) > 0.6 ? 1 : 0; return [a, b, y]; });
  const load = () => { const seed = SEEDS[at % SEEDS.length], r = rng(seed * 31); runs = trainNet(set(r, 24), set(r, 200), { hidden: 14, epochs: 300, eta: 0.15, seed, batch: 4, spread: 0.5 }); draw(); };
  const draw = () => {
    const V = runs.map((q) => q[1]), e = earlyStop(V, wait.value), least = V.indexOf(Math.min(...V)), top = Math.min(1.6, Math.max(...runs.flat()) * 1.05);
    show(box, chart({ height: 280, x: { label: "epoch", min: 1, max: runs.length }, y: { label: t("kayıp", "loss"), min: 0, max: top }, series: [{ name: t("eğitim", "training"), color: COLORS[0], points: runs.map((q, i) => [i + 1, q[0]]) }, { name: t("doğrulama", "validation"), color: COLORS[1], points: runs.map((q, i) => [i + 1, q[1]]) }], guides: [{ x: e.stop + 1, label: t("dur", "stop") }], marks: [{ x: e.best + 1, y: V[e.best], label: t("saklanan", "kept") }] }),
      stats([[t("Saklanan epoch", "Epoch kept"), String(e.best + 1), null, true], [t("Durulan epoch", "Stopped at"), String(e.stop + 1)], [t("Yapılmayan eğitim", "Training saved"), pct((100 * (runs.length - e.stop - 1)) / runs.length)], [t("Gerçek en düşük", "True minimum"), String(least + 1)]]), e.best !== least ? say(t("Sabır az geldi: daha sonra daha iyi bir nokta vardı.", "Too little patience: a better point came later."), false) : say(t("En düşük doğrulama kaybı yakalandı.", "The lowest validation loss was caught."), true));
  };
  const wait = slider({ label: t("Sabır (epoch)", "Patience (epochs)"), min: 1, max: 60, step: 1, value: 10, format: String, onInput: draw });
  tool(host, { title: t("Ne zaman durmalı?", "When to stop?"), sub: t("14 gizli nöronlu bir ağ, tarayıcınızda 24 gürültülü örnekle 300 epoch eğitiliyor.", "A network with 14 hidden neurons, trained in your browser for 300 epochs on 24 noisy examples."), controls: [wait.el, button(t("Başka veri ve başlangıç", "Other data and start"), () => { at++; load(); })], body: [box] }); load();
}
