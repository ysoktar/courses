// The question types of the practice generator. Models are drawn backwards from a chosen optimum, so the numbers stay small; `check`
// works the answer out another way (corner by corner, or with the simplex core), and the tests compare the two.
import { t } from "../../shared/js/ui.js";
import { G, choose as oneOf } from "../../shared/js/questions.js";
import { fmt } from "../../shared/js/stats/plot.js";
import { F, Frac } from "../../shared/js/stats/num.js";
import { cmp, dot, dual, isZero, linear, lines, lp, neg, relation, sub, valueAt } from "../../shared/js/lp/model.js";
import { pivot, ratios, sensitivity, solve } from "../../shared/js/lp/simplex.js";
import { corners } from "../../shared/js/lp/region.js";

const n4 = (x) => fmt(x, 4), T = (tr, en) => t(tr, en);
/** A fraction as text; long ones as a decimal too. */
const say = (x) => (x instanceof Frac ? String(x).replace("-", "−") : n4(x));
const pt = (list) => `(${list.map(say).join("; ")})`, pm = (k, name) => `${k < 0 ? "−" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}${name}`;
/** 3y₁, but y₁ for one of it */
const co = (k, name) => `${k === 1 ? "" : k}${name}`;
/** A number; the last step is work = answer. */
const value = (q, code, x, steps, work, check, unit = "") => { const v = x instanceof Frac ? x.value : x; return { q, code, answer: v, unit, tol: 0, tolAbs: Math.max(0.006, Math.abs(v) * 2e-4), steps: [...steps, `${work} = ${say(x)}${x instanceof Frac && !Number.isInteger(v) ? ` ≈ ${fmt(v, 6)}` : ""}${unit ? ` ${unit}` : ""}`], check }; };
const choose = (r, q, code, right, wrong, steps, check) => ({ ...oneOf(r, q, code, right, wrong, steps), check, right });
const comma = (s) => s.replace(/(?<=\d)\.(?=\d)/g, ",");
/** Facts: [question tr, en, right, wrong options, why tr, why en]; an option is a string or [tr, en]. */
const facts = (rows, ask = "", askE = "") => (r) => { const [q, e, right, wrong, why, whyE] = r.pick(rows), s = (o) => { const [a, b] = Array.isArray(o) ? o : [o, o]; return t(comma(a), b); }; return choose(r, t(`${comma(q)} ${ask}`, `${e} ${askE}`).trim(), undefined, s(right), wrong.map(s), [t(comma(why), whyE)]); };
const claims = (rows) => (r) => { const [q, e, yes, why, whyE] = r.pick(rows), o = [T("doğru", "true"), T("yanlış", "false")]; return { q: t(`Doğru mu? ${q}`, `True or false? ${e}`), options: o, answer: yes ? 0 : 1, steps: [t(why, whyE), yes ? o[0] : o[1]] }; };
const show = (m, z) => { const l = lines(m, say, z); return [l.goal, ...l.rows.map((s) => `   ${s}`), `   ${l.signs.join("; ")}`].join("\n"); };
/** A tableau as text in columns */
const grid = (head, rows) => { const w = head.map((_, k) => Math.max(...[head, ...rows].map((x) => String(x[k]).length))); return [head, ...rows].map((x) => x.map((s, k) => (k ? String(s).padStart(w[k]) : String(s).padEnd(w[k]))).join("  ")).join("\n"); };
const tab = (T0, std) => grid(["", ...std.cols.map((c) => c.name), t("sağ", "rhs")], [["z", ...T0.z.map(say), say(T0.z0)], ...T0.A.map((a, i) => [std.cols[T0.basis[i]].name, ...a.map(say), say(T0.b[i])])]);
const best = (m) => { const list = corners(m).map((c) => valueAt(m, c.x)); return list.reduce((a, x) => (cmp(x, a) * (m.sense === "max" ? 1 : -1) > 0 ? x : a)).value; };

/** Two resources, two products, both binding at a whole corner x with whole shadow prices y. slack: a third constraint with room */
function plan(r, { sense = "max", slack = false } = {}) {
  for (;;) {
    const A = [[r.num(1, 4, 1), r.num(1, 3, 1)], [r.num(1, 3, 1), r.num(1, 4, 1)]], d = A[0][0] * A[1][1] - A[0][1] * A[1][0], x = [r.num(2, 9, 1), r.num(2, 9, 1)], y = [r.num(1, 5, 1), r.num(1, 5, 1)];
    if (!d || Math.abs(d) > 5) continue;
    const b = A.map((a) => a[0] * x[0] + a[1] * x[1]), c = [0, 1].map((j) => A[0][j] * y[0] + A[1][j] * y[1]), op = sense === "max" ? "<=" : ">=", room = slack ? r.num(1, 4, 1) : 0, rows = [[A[0], op, b[0]], [A[1], op, b[1]]];
    if (slack) rows.push([[0, 1], op, sense === "max" ? x[1] + room : Math.max(1, x[1] - room)]);
    const m = lp(sense, c, rows);
    if (corners(m).length < (sense === "max" ? 4 : 2)) continue;
    return { A, b, c, x, y, z: c[0] * x[0] + c[1] * x[1], d, m, room: slack ? Math.abs(rows[2][2] - x[1]) : 0 };
  }
}
/** A maximisation with n variables, two ≤ constraints */
function wide(r) {
  for (;;) {
    const m = lp("max", [r.num(3, 9, 1), r.num(3, 9, 1), r.num(2, 9, 1)], [[[r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1)], "<=", r.num(12, 40, 2)], [[r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1)], "<=", r.num(12, 40, 2)]]), s = solve(m);
    if (s.status === "optimal" && !s.many && !s.degenerate && s.steps.length > 2) return { m, s };
  }
}
const top = (c) => { const k = c.map((x) => x.value), lo = Math.min(...k); return lo < 0 && k.filter((x) => x === lo).length === 1 ? k.indexOf(lo) : -1; };

const TYPES = [
  // ---- 1 linear programs
  G("linear-programs", "Doğrusal mı?", "Is it linear?", (r) => {
    const a = r.num(2, 9, 1), b = r.num(2, 9, 1), good = [`${a}x₁ − ${b}x₂ ≤ 0`, `x₁ + ${a}x₂ ≥ ${b}`, `x₁ = ${a}x₂ + ${b}`, `(x₁ + x₂)/${a} ≤ ${b}`, `${a}(x₁ − x₂) ≤ x₃`], bad = [[`x₁x₂ ≤ ${a * b}`, "x₁x₂"], [`x₁² + x₂ ≤ ${a * b}`, "x₁²"], [`√x₁ + x₂ ≥ ${a}`, "√x₁"], [`${a}/x₁ + x₂ ≤ ${b}`, `${a}/x₁`], [`max(x₁, x₂) ≥ ${a}`, "max(…) ≥"]], w = r.pick(bad);
    return choose(r, T("Hangisi doğrusal değildir ve doğrusal kısıtlarla da yazılamaz?", "Which one is not linear and cannot be written with linear constraints either?"), undefined, w[0], good, [t(`Sorun ${w[1]} teriminde: değişken yalnız sabitle çarpılıp toplanabilir. Ötekiler düzenlenince a₁x₁ + a₂x₂ + … biçimine girer.`, `The trouble is the term ${w[1]}: a variable may only be multiplied by a constant and added. The others can be rearranged to a₁x₁ + a₂x₂ + …`)]);
  }),
  G("linear-programs", "Hangi varsayım?", "Which assumption?", facts([
    ["İki kat üretince kâr iki katından az artıyor, çünkü fiyat düşüyor.", "Doubling the output less than doubles the profit, as the price falls.", ["orantılılık", "proportionality"], [["toplanabilirlik", "additivity"], ["bölünebilirlik", "divisibility"], ["kesinlik", "certainty"]], "Bir birimin katkısı miktara bağlı.", "The contribution of a unit depends on the amount."],
    ["Yarım uçak satın alınamaz.", "You cannot buy half an aeroplane.", ["bölünebilirlik", "divisibility"], [["toplanabilirlik", "additivity"], ["orantılılık", "proportionality"], ["kesinlik", "certainty"]], "Değişken kesirli olamıyor: tam sayılı programlama gerekir.", "The variable cannot be a fraction: integer programming is needed."],
    ["İki ürün birlikte satılınca biri ötekinin satışını azaltıyor.", "Sold together, one product takes sales from the other.", ["toplanabilirlik", "additivity"], [["bölünebilirlik", "divisibility"], ["orantılılık", "proportionality"], ["kesinlik", "certainty"]], "Toplam, ayrı ayrı katkıların toplamı değil.", "The total is not the sum of separate contributions."],
    ["Gelecek ayın talebi yalnız kabaca biliniyor.", "Next month's demand is known only roughly.", ["kesinlik", "certainty"], [["toplanabilirlik", "additivity"], ["bölünebilirlik", "divisibility"], ["orantılılık", "proportionality"]], "Katsayılar bilinen sabitler sayılır; duyarlılık çözümlemesi bu yüzden gerekir.", "Coefficients are taken as known constants; that is why sensitivity analysis matters."],
    ["Makineyi çalıştırmanın, üretim miktarından bağımsız sabit bir hazırlık maliyeti var.", "Starting the machine has a fixed cost that does not depend on the amount made.", ["orantılılık", "proportionality"], [["toplanabilirlik", "additivity"], ["bölünebilirlik", "divisibility"], ["kesinlik", "certainty"]], "İlk birim ötekilerden pahalı.", "The first unit costs more than the others."],
    ["Karışımdaki iki kimyasal birlikteyken etkileri toplamdan fazla.", "Two chemicals in a mixture do more together than the sum of their effects.", ["toplanabilirlik", "additivity"], [["orantılılık", "proportionality"], ["bölünebilirlik", "divisibility"], ["kesinlik", "certainty"]], "Etkileşim, x₁x₂ gibi bir terim demektir.", "An interaction means a term like x₁x₂."],
  ], "DP'nin hangi varsayımı bozuluyor?", "Which assumption of LP fails?")),
  // ---- 2 product mix
  G("product-mix", "Kısıtı yazın", "Write the constraint", (r) => {
    const a = r.pick([12, 15, 20, 24, 30]), b = r.pick([10, 18, 25, 40, 45]), h = r.num(5, 16, 1), right = `${a}x₁ + ${b}x₂ ≤ ${60 * h}`;
    return choose(r, t(`Bir masa ${a}, bir dolap ${b} dakika montaj ister. Montajda günde ${h} saat var. x₁ masa, x₂ dolap sayısı. Kısıt?`, `A table takes ${a} and a cupboard ${b} minutes of assembly. There are ${h} assembly hours a day. x₁ tables, x₂ cupboards. The constraint?`), undefined, right, [`${a}x₁ + ${b}x₂ ≤ ${h}`, `x₁/${a} + x₂/${b} ≤ ${60 * h}`, `${a}x₁ + ${b}x₂ ≥ ${60 * h}`, `${b}x₁ + ${a}x₂ ≤ ${60 * h}`], [t(`Sol yan dakika, sağ yan da dakika olmalı: ${h} · 60 = ${60 * h}. Kaynak kullanımı eldekini geçemez: ≤.`, `The left side is in minutes, so the right side must be too: ${h} · 60 = ${60 * h}. Use cannot exceed what there is: ≤.`)]);
  }),
  G("product-mix", "Planı sınayın", "Test a plan", (r) => {
    const p = plan(r), u = [p.x[0] + r.num(-2, 2, 1), p.x[1] + r.num(-2, 2, 1)], use = p.A.map((a) => a[0] * u[0] + a[1] * u[1]), over = use.map((v, i) => v > p.b[i]), names = [T("uygun", "feasible"), T("yalnız 1. kısıt bozuk", "only constraint 1 fails"), T("yalnız 2. kısıt bozuk", "only constraint 2 fails"), T("iki kısıt da bozuk", "both constraints fail")], k = over[0] + 2 * over[1];
    return choose(r, t(`x = ${pt(u)} planı için ne doğrudur?`, `What is true of the plan x = ${pt(u)}?`), show(p.m), names[k], names, use.map((v, i) => `(${i + 1}) ${p.A[i][0]}·${u[0]} + ${p.A[i][1]}·${u[1]} = ${v} ${over[i] ? ">" : "≤"} ${p.b[i]}`));
  }),
  // ---- 3 blending
  G("blending", "Oranı doğrusal yapın", "Make the ratio linear", (r) => {
    const a = r.pick([10, 15, 20, 25]), b = r.pick([35, 40, 50, 60]), g = r.pick([28, 30, 32]), right = `${pm(a - g, "x₁").replace(/^\+ /, "").replace("− ", "−")} ${pm(b - g, "x₂")} ≥ 0`;
    return value(t(`Birinci karışım maddesi %${a}, ikincisi %${b} protein içerir. Karışım en az %${g} protein içermeli. Kısıtı k₁x₁ + k₂x₂ ≥ 0 biçiminde (yüzde olarak) yazın. k₂?`, `The first ingredient holds ${a}%, the second ${b}% protein. The mixture must hold at least ${g}%. Write the constraint as k₁x₁ + k₂x₂ ≥ 0 (in per cent). k₂?`), undefined, b - g, [`${a}x₁ + ${b}x₂ ≥ ${g}(x₁ + x₂)`, right], `k₂ = ${b} − ${g}`, () => { const x1 = b - g, x2 = g - a; return Math.abs((a * x1 + b * x2) / (x1 + x2) - g) < 1e-9 ? (x1 * (g - a)) / x2 : NaN; });
  }),
  G("blending", "En ucuz karışım", "The cheapest mixture", (r) => {
    const a = r.pick([10, 20]), b = r.pick([40, 50, 60]), g = r.pick([25, 30, 35]), p = r.num(3, 8, 1), q = p + r.num(2, 9, 1), N = r.pick([10, 20, 50, 100]), x = new Frac((g - a) * N, b - a), cost = x.times(q - p).plus(p * N);
    return value(t(`A maddesi %${a} şeker, kilosu ${p} TL; B maddesi %${b} şeker, kilosu ${q} TL. En az %${g} şekerli ${N} kg karışımın en düşük maliyeti?`, `Ingredient A: ${a}% sugar, ${p} TL per kg; B: ${b}% sugar, ${q} TL per kg. The lowest cost of ${N} kg of a mixture with at least ${g}% sugar?`), undefined, cost, [t("B pahalı: şeker koşulunu tam sağlayacak kadar kullanın.", "B is dearer: use just enough for the sugar condition."), `${a}(${N} − x_B) + ${b}x_B = ${g * N}  →  x_B = ${say(x)}`], `${p}·${say(F(N).minus(x))} + ${q}·${say(x)}`, () => solve(lp("min", [p, q], [[[1, 1], "=", N], [[a - g, b - g], ">=", 0]])).z.value, "TL");
  }),
  // ---- 4 scheduling
  G("scheduling", "O gün kim çalışıyor?", "Who works that day?", (r) => {
    const d = r.num(1, 7, 1), run = r.pick([4, 5]), on = Array.from({ length: run }, (_, k) => ((d - 1 - k + 14) % 7) + 1).sort((a, b) => a - b), sum = (l) => l.map((k) => `x${sub(k)}`).join(" + "), shift = (l, k) => l.map((v) => ((v - 1 + k + 7) % 7) + 1).sort((a, b) => a - b), need = r.num(8, 20, 1);
    return choose(r, t(`Herkes art arda ${run} gün çalışıyor. xᵢ, işe i. gün (1 = pazartesi, … 7 = pazar) başlayanların sayısı. ${d}. günün gereksinimi ${need}. Kısıt?`, `Everybody works ${run} days in a row. xᵢ is the number who start on day i (1 = Monday, … 7 = Sunday). Day ${d} needs ${need} people. The constraint?`), undefined, `${sum(on)} ≥ ${need}`, [`${sum(shift(on, run - 1))} ≥ ${need}`, `${sum(shift(on, 1))} ≥ ${need}`, `x${sub(d)} ≥ ${need}`, `${sum(shift(on, -1))} ≥ ${need}`], [t(`${d}. gün işte olanlar, o gün ya da önceki ${run - 1} gün içinde başlayanlardır (hafta döner).`, `At work on day ${d} are those who started that day or in the ${run - 1} days before (the week wraps round).`)]);
  }),
  G("scheduling", "Hesapsız alt sınır", "A bound without computing", (r) => {
    const run = r.pick([4, 5]), need = Array.from({ length: 7 }, () => r.num(6, 20, 1)), s = need.reduce((a, b) => a + b, 0), hi = Math.max(...need), x = Math.max(hi, Math.ceil(s / run));
    return value(t(`Günlük gereksinimler: ${need.join(", ")}. Herkes haftada ${run} gün çalışıyor. Kişi sayısı için “toplam adam–gün” ve “en kalabalık gün” sınırlarının büyüğü (tam sayı olarak)?`, `Daily needs: ${need.join(", ")}. Everybody works ${run} days a week. The larger of the bounds from “total person-days” and “busiest day” (as a whole number of people)?`), undefined, x, [`${s}/${run} = ${n4(s / run)} → ${Math.ceil(s / run)}`, t(`en kalabalık gün: ${hi}`, `busiest day: ${hi}`)], `max(${Math.ceil(s / run)}, ${hi})`, () => { let k = 0; while (k * run < s || k < hi) k++; return k; });
  }),
  // ---- 5 planning
  G("planning", "Stok dengesi", "The inventory balance", (r) => {
    const s0 = r.num(5, 30, 5), d = [r.num(20, 60, 5), r.num(20, 60, 5), r.num(20, 60, 5)], p = [Math.max(0, d[0] - s0) + r.num(0, 20, 5), d[1] + r.num(-5, 20, 5)], s1 = s0 + p[0] - d[0], s2 = s1 + p[1] - d[1], e = r.num(0, 20, 5); if (s2 < 0) p[1] += 10;
    const s = s1 + p[1] - d[1], p3 = Math.max(0, d[2] + e - s);
    return value(t(`Başlangıç stoku ${s0}. Talepler ${d.join(", ")}. 1. dönem ${p[0]}, 2. dönem ${p[1]} üretiliyor. 3. dönem sonunda en az ${e} kalması için 3. dönemde en az kaç üretilmeli?`, `Opening inventory ${s0}. Demands ${d.join(", ")}. Production is ${p[0]} in period 1 and ${p[1]} in period 2. How much must be made at least in period 3 to end with at least ${e}?`), undefined, p3, [`I₁ = ${s0} + ${p[0]} − ${d[0]} = ${s1}`, `I₂ = ${s1} + ${p[1]} − ${d[1]} = ${s}`], p3 ? `P₃ = ${d[2]} + ${e} − ${s}` : `P₃ = max(0, ${d[2]} + ${e} − ${s})`, () => Math.max(0, d.reduce((a, b) => a + b) + e - s0 - p[0] - p[1]));
  }),
  G("planning", "Bugün mü, sonra mı?", "Now or later?", (r) => {
    const c1 = r.num(20, 40, 1), up = r.num(-3, 9, 1), h = r.num(1, 5, 1), n = r.num(1, 3, 1), c2 = c1 + up, now = c1 + n * h, o = [t(`şimdi üretip saklamak (birim ${now})`, `make now and store (unit cost ${now})`), t(`o dönem üretmek (birim ${c2})`, `make in that period (unit cost ${c2})`), T("ikisi eşit", "both the same"), t("tablo olmadan bilinemez", "cannot be told without a table")];
    return choose(r, t(`Birim üretim maliyeti bugün ${c1}, ${n} dönem sonra ${c2}; bir birimi bir dönem saklamak ${h}. Kapasite boşsa ${n} dönem sonraki talep için hangisi ucuz?`, `Unit production cost is ${c1} today and ${c2} in ${n} period(s); storing a unit for one period costs ${h}. With free capacity, which is cheaper for the demand in ${n} period(s)?`), undefined, now < c2 ? o[0] : now > c2 ? o[1] : o[2], o, [`${c1} + ${n}·${h} = ${now} ${now < c2 ? "<" : now > c2 ? ">" : "="} ${c2}`]);
  }),
  // ---- 6 flows
  G("flows", "Dengeyi kurun", "Balance a node", (r) => {
    const a = r.num(20, 60, 5), b = r.num(20, 60, 5), c = r.num(10, 30, 5), loss = r.pick([10, 20, 25, 40, 50]), inn = a + b, out = F(inn).times(new Frac(100 - loss, 100)), x = out.minus(c);
    return value(t(`Bir ara tesise ${a} ve ${b} ton giriyor. İşlemede %${loss} fire var. Çıkanın ${c} tonu yerelde kullanılıyor, gerisi gönderiliyor. Kaç ton gönderilir?`, `${a} and ${b} tons enter an intermediate plant. ${loss}% is lost in processing. Of what comes out, ${c} tons are used locally and the rest is shipped. How many tons are shipped?`), undefined, x, [`${a} + ${b} = ${inn}`, `${inn} · ${n4(1 - loss / 100)} = ${say(out)}`], `${say(out)} − ${c}`, () => (inn * (100 - loss)) / 100 - c, "ton");
  }),
  G("flows", "Nakit akışı", "Cash flow", (r) => {
    const c = r.pick([100, 200, 500]), i = r.pick([5, 8, 10]), g = r.pick([20, 25, 30]), a = r.num(1, 9, 1) * (c / 10), x = F(c - a).times(new Frac(100 + i, 100)).times(new Frac(100 + i, 100)).plus(F(a).times(new Frac(100 + g, 100)));
    return value(t(`${c} bin TL var. A yatırımı 2 yıl sonra parayı %${g} fazlasıyla verir; kalan her yıl %${i} faizde durur. A'ya ${a} konursa 2. yılın sonunda kaç bin TL olur?`, `You have ${c} thousand TL. Investment A returns the money plus ${g}% after 2 years; the rest earns ${i}% each year. If ${a} goes into A, how many thousand TL are there after 2 years?`), undefined, x, [t(`A: ${a} · ${n4(1 + g / 100)} = ${fmt(a * (1 + g / 100), 7)}`, `A: ${a} · ${n4(1 + g / 100)} = ${fmt(a * (1 + g / 100), 7)}`), `${c - a} · ${n4(1 + i / 100)}² = ${fmt((c - a) * (1 + i / 100) ** 2, 7)}`], `${fmt(a * (1 + g / 100), 7)} + ${fmt((c - a) * (1 + i / 100) ** 2, 7)}`, () => { let cash = c - a; for (let k = 0; k < 2; k++) cash += (cash * i) / 100; return cash + a + (a * g) / 100; });
  }),
  // ---- 7 linearising
  G("linearising", "Doğrusal karşılığı", "The linear version", facts([
    ["min max(2x₁; x₂ + 3)", "min max(2x₁; x₂ + 3)", ["min t; t ≥ 2x₁; t ≥ x₂ + 3", "min t; t ≥ 2x₁; t ≥ x₂ + 3"], [["min t; t ≤ 2x₁; t ≤ x₂ + 3", "min t; t ≤ 2x₁; t ≤ x₂ + 3"], ["min 2x₁ + x₂ + 3", "min 2x₁ + x₂ + 3"], ["çevrilemez", "cannot be done"]], "t ikisinin de üstünde; küçülterek en büyüğe dayanır.", "t is above both; minimising pushes it down to the larger one."],
    ["max min(x₁; 3x₂)", "max min(x₁; 3x₂)", ["max t; t ≤ x₁; t ≤ 3x₂", "max t; t ≤ x₁; t ≤ 3x₂"], [["max t; t ≥ x₁; t ≥ 3x₂", "max t; t ≥ x₁; t ≥ 3x₂"], ["max x₁ + 3x₂", "max x₁ + 3x₂"], ["çevrilemez", "cannot be done"]], "t ikisinin de altında; büyüterek en küçüğe dayanır.", "t is below both; maximising pushes it up to the smaller one."],
    ["max max(x₁; 3x₂)", "max max(x₁; 3x₂)", ["çevrilemez", "cannot be done"], [["max t; t ≤ x₁; t ≤ 3x₂", "max t; t ≤ x₁; t ≤ 3x₂"], ["max t; t ≥ x₁; t ≥ 3x₂", "max t; t ≥ x₁; t ≥ 3x₂"], ["max x₁ + 3x₂", "max x₁ + 3x₂"]], "t ≥ … ile t sınırsız büyür; t ≤ … en küçüğü verir. (İki ayrı DP çözüp büyüğünü almak gerekir.)", "With t ≥ … t grows for ever; t ≤ … gives the minimum. (Solve two LPs and take the larger.)"],
    ["min |x₁ − 4|", "min |x₁ − 4|", ["min u + v; x₁ − 4 = u − v; u, v ≥ 0", "min u + v; x₁ − 4 = u − v; u, v ≥ 0"], [["min u − v; x₁ − 4 = u + v; u, v ≥ 0", "min u − v; x₁ − 4 = u + v; u, v ≥ 0"], ["min x₁ − 4; x₁ ≥ 4", "min x₁ − 4; x₁ ≥ 4"], ["çevrilemez", "cannot be done"]], "u fazlayı, v eksiği ölçer; küçültünce biri 0 olur.", "u measures the excess, v the shortfall; minimising makes one of them 0."],
    ["|x₁ − x₂| ≤ 5", "|x₁ − x₂| ≤ 5", ["x₁ − x₂ ≤ 5; x₁ − x₂ ≥ −5", "x₁ − x₂ ≤ 5; x₁ − x₂ ≥ −5"], [["x₁ − x₂ ≤ 5", "x₁ − x₂ ≤ 5"], ["x₁ − x₂ ≥ 5; x₂ − x₁ ≥ 5", "x₁ − x₂ ≥ 5; x₂ − x₁ ≥ 5"], ["çevrilemez", "cannot be done"]], "İki yöne de en çok 5 fark.", "The difference is at most 5 in either direction."],
    ["|x₁ − x₂| ≥ 5", "|x₁ − x₂| ≥ 5", ["çevrilemez", "cannot be done"], [["x₁ − x₂ ≥ 5", "x₁ − x₂ ≥ 5"], ["x₁ − x₂ ≥ 5; x₁ − x₂ ≤ −5", "x₁ − x₂ ≥ 5; x₁ − x₂ ≤ −5"], ["x₁ − x₂ ≤ 5; x₁ − x₂ ≥ −5", "x₁ − x₂ ≤ 5; x₁ − x₂ ≥ −5"]], "Bölge iki ayrı parçadır, dışbükey değildir.", "The region has two separate parts and is not convex."],
    ["x₁/(x₁ + x₂) ≤ 0.4 (x₁ + x₂ > 0)", "x₁/(x₁ + x₂) ≤ 0.4 (x₁ + x₂ > 0)", ["0.6x₁ − 0.4x₂ ≤ 0", "0.6x₁ − 0.4x₂ ≤ 0"], [["x₁ ≤ 0.4", "x₁ ≤ 0.4"], ["0.4x₁ − 0.6x₂ ≤ 0", "0.4x₁ − 0.6x₂ ≤ 0"], ["çevrilemez", "cannot be done"]], "Pozitif paydayla çarpın: x₁ ≤ 0.4x₁ + 0.4x₂.", "Multiply by the positive denominator: x₁ ≤ 0.4x₁ + 0.4x₂."],
  ], "– DP olarak?", "– as an LP?")),
  G("linearising", "En kötüyü iyileştirmek", "Improving the worst", (r) => {
    const a = r.num(1, 5, 1), b = r.num(1, 5, 1), N = r.num(2, 9, 1) * (a + b), x = new Frac(b * N, a + b);
    return value(t(`x₁ + x₂ = ${N}, x ≥ 0. min(${co(a, "x₁")}; ${co(b, "x₂")}) en çok kaç olabilir?`, `x₁ + x₂ = ${N}, x ≥ 0. How large can min(${co(a, "x₁")}; ${co(b, "x₂")}) be at most?`), undefined, x.times(a), [t("En iyide ikisi eşitlenir: biri büyükse ondan ötekine pay aktarılabilirdi.", "At the optimum they are equal: otherwise one could give some of its share to the other."), `${co(a, "x₁")} = ${co(b, "")}(${N} − x₁) → x₁ = ${say(x)}`], `${a}·${say(x)}`, () => solve(lp("max", [0, 0, 1], [[[1, 1], "=", N], [[a, 0, -1], ">=", 0], [[0, b, -1], ">=", 0]])).z.value);
  }),
  // ---- 8 graphical
  G("graphical", "İki değişkenli model", "Two variables", (r) => {
    const p = plan(r, { slack: r.pick([true, false]) });
    return value(T("En iyi z değeri?", "The optimal value z?"), show(p.m), p.z, [T("Köşeler ve değerleri:", "Corners and values:"), ...corners(p.m).map((c) => `${pt(c.x)} → ${say(valueAt(p.m, c.x))}`), t(`En iyi köşe ${pt(p.x)}, (1) ile (2)'nin kesişimi.`, `The best corner is ${pt(p.x)}, where (1) and (2) cross.`)], `${p.c[0]}·${p.x[0]} + ${p.c[1]}·${p.x[1]}`, () => solve(p.m).z.value);
  }),
  G("graphical", "En küçükleme", "Minimising", (r) => {
    const p = plan(r, { sense: "min" });
    return value(T("En küçük z?", "The smallest z?"), show(p.m), p.z, corners(p.m).map((c) => `${pt(c.x)} → ${say(valueAt(p.m, c.x))}`), `${p.c[0]}·${p.x[0]} + ${p.c[1]}·${p.x[1]}`, () => solve(p.m).z.value);
  }),
  // ---- 9 special cases
  G("special-cases", "Hangi durum?", "Which case?", (r) => {
    const o = [T("tek en iyi çözüm", "one optimal solution"), T("sonsuz çoklukta en iyi çözüm", "infinitely many optimal solutions"), T("sınırsız", "unbounded"), T("uygunsuz", "infeasible")], k = r.num(0, 3, 1), a = r.num(1, 4, 1), b = r.num(1, 4, 1), f = r.num(2, 4, 1), q = r.num(4, 12, 1);
    let m;
    if (k === 0) m = plan(r).m;
    else if (k === 1) m = lp("max", [a * f, b * f], [[[a, b], "<=", a * b * q], [[1, 0], "<=", b * q - r.num(1, 3, 1)]]);
    else if (k === 2) m = lp("max", [a, b], [[[1, -f], "<=", q], [[-1, 1], "<=", r.num(2, 6, 1)]]);
    else m = lp("max", [a, b], [[[1, 1], "<=", q], [[1, f], ">=", f * q + r.num(1, 5, 1)]]);
    const s = solve(m), got = s.status === "infeasible" ? 3 : s.status === "unbounded" ? 2 : s.many ? 1 : 0;
    const why = [T("Eş kâr doğrusu hiçbir bağlayan kısıta koşut değil; tek köşe.", "The isoprofit line is parallel to no binding constraint; one corner."), t(`Amaç, (1)'in sol yanının ${f} katı: eş kâr doğrusu (1)'e koşut.`, `The objective is ${f} times the left side of (1): the isoprofit line is parallel to (1).`), t(`(${f}; 1) yönünde iki kısıt da sağlanır ve z artar.`, `Along (${f}; 1) both constraints hold and z grows.`), t(`x₁ + ${f}x₂ ≤ ${f}(x₁ + x₂) ≤ ${f * q}: (2) sağlanamaz.`, `x₁ + ${f}x₂ ≤ ${f}(x₁ + x₂) ≤ ${f * q}: (2) cannot hold.`)][k];
    return choose(r, T("Bu modelin sonucu?", "The outcome of this model?"), show(m), o[k], o, [why], () => o[got]);
  }),
  // ---- 10 convexity
  G("convexity", "Doğru parçasında bir nokta", "A point of a segment", (r) => {
    const a = [r.num(0, 5, 1), r.num(0, 9, 1)], b = [a[0] + r.num(4, 12, 4), r.num(0, 9, 1)], w = r.pick([1, 2, 3]), x = F(b[0]).times(w).plus(a[0] * (4 - w)).over(4);
    return value(t(`P = ${pt(a)}, Q = ${pt(b)}. λP + (1 − λ)Q noktasının x₁'i, λ = ${n4((4 - w) / 4)} için?`, `P = ${pt(a)}, Q = ${pt(b)}. The x₁ of λP + (1 − λ)Q for λ = ${n4((4 - w) / 4)}?`), undefined, x, [t("Her bileşen ayrı ayrı ağırlıklı ortalamadır.", "Each component is a weighted mean by itself.")], `${n4((4 - w) / 4)}·${a[0]} + ${n4(w / 4)}·${b[0]}`, () => a[0] + (w / 4) * (b[0] - a[0]));
  }),
  G("convexity", "Dışbükeylik", "Convexity", claims([
    ["Bir DP'nin uygun bölgesi her zaman dışbükeydir.", "The feasible region of an LP is always convex.", true, "Yarı düzlemlerin kesişimidir; kesişim dışbükeyliği korur.", "It is an intersection of half-planes; intersections of convex sets are convex."],
    ["İki dışbükey kümenin birleşimi dışbükeydir.", "The union of two convex sets is convex.", false, "İki ayrı daireyi düşünün.", "Think of two separate discs."],
    ["İki dışbükey kümenin kesişimi dışbükeydir.", "The intersection of two convex sets is convex.", true, "Doğru parçası her iki kümede de kalır.", "The segment stays in both sets."],
    ["Bir çemberin kendisi (iç bölgesi olmadan) dışbükeydir.", "A circle itself (without its inside) is convex.", false, "Üstündeki iki noktayı birleştiren parça içeriden geçer.", "The segment between two of its points runs through the inside."],
    ["Bir uç nokta, kümenin iki farklı noktasının ortası olabilir.", "An extreme point can be the midpoint of two different points of the set.", false, "Uç nokta tam olarak bunun olamadığı noktadır.", "An extreme point is exactly one for which this is impossible."],
    ["İki en iyi çözümün orta noktası da en iyidir.", "The midpoint of two optimal solutions is optimal too.", true, "Uygundur (dışbükeylik) ve z doğrusal olduğundan aynıdır.", "It is feasible (convexity) and z is the same, as z is linear."],
    ["Sınırsız bir bölgede DP'nin en iyi çözümü olamaz.", "An LP with an unbounded region cannot have an optimum.", false, "Örneğin en küçükleme modellerinin çoğunda vardır.", "Most minimisation models have one, for example."],
  ])),
  // ---- 11 pyomo
  G("pyomo", "Eksik satır", "The missing piece", facts([
    ["Negatif olmayan sürekli bir değişken:", "A nonnegative continuous variable:", "pyo.Var(domain=pyo.NonNegativeReals)", ["pyo.Var(domain=pyo.Reals)", "pyo.Param(domain=pyo.NonNegativeReals)", "pyo.Var(domain=pyo.Binary)"], "domain belirtilmezse değişken serbesttir.", "Without a domain the variable is free."],
    ["En büyüklenen amaç:", "An objective to be maximised:", "pyo.Objective(expr=…, sense=pyo.maximize)", ["pyo.Objective(expr=…)", "pyo.Constraint(expr=…, sense=pyo.maximize)", "pyo.Objective(rule=pyo.maximize)"], "sense yazılmazsa en küçüklenir.", "Without sense it is minimised."],
    ["Çözümden sonra x'in değeri:", "The value of x after solving:", "pyo.value(m.x)", ["m.x", "m.x.solve()", "pyo.Var(m.x)"], "m.x bir değişken nesnesidir, sayı değil.", "m.x is a variable object, not a number."],
    ["Modelin sınırsız olduğunu öğrenmek için bakılan:", "Where you look to learn that the model is unbounded:", ["sonlanma koşulu", "the termination condition"], [["m.x'in domain'i", "the domain of m.x"], ["amacın adı", "the name of the objective"], ["değişken sayısı", "the number of variables"]], "Değerlere bakmadan önce sonlanma koşulunu okuyun.", "Read the termination condition before the values."],
    ["2x + y ≤ 10 kısıtı:", "The constraint 2x + y ≤ 10:", "pyo.Constraint(expr=2*m.x + m.y <= 10)", ["pyo.Constraint(expr=2*m.x + m.y < 10)", "pyo.Constraint(2*m.x + m.y, 10)", "pyo.Objective(expr=2*m.x + m.y <= 10)"], "Kesin eşitsizlik (<) kabul edilmez.", "Strict inequalities (<) are not accepted."],
    ["Gölge fiyatların okunabilmesi için modele eklenen:", "What you add to the model to read shadow prices:", "m.dual = pyo.Suffix(direction=pyo.Suffix.IMPORT)", ["m.dual = pyo.Var()", "m.dual = pyo.Constraint()", "m.dual = pyo.Param()"], "Suffix, çözücünün yan bilgilerini modele taşır.", "A Suffix brings extra information back from the solver."],
  ])),
  // ---- 12 pyomo indexed
  G("pyomo-indexed", "Kaç kısıt?", "How many constraints?", (r) => {
    const p = r.num(2, 9, 1), q = r.num(2, 9, 1), k = r.pick([0, 1, 2]), code = [`def rule(m, i):\n    return sum(m.x[i, j] for j in m.J) <= m.b[i]\nm.c = pyo.Constraint(m.I, rule=rule)`, `def rule(m, j):\n    return sum(m.x[i, j] for i in m.I) >= m.d[j]\nm.c = pyo.Constraint(m.J, rule=rule)`, `def rule(m, i, j):\n    return m.x[i, j] <= m.u[i, j]\nm.c = pyo.Constraint(m.I, m.J, rule=rule)`][k];
    return value(t(`I kümesinde ${p}, J kümesinde ${q} öğe var. Bu kod kaç kısıt üretir?`, `The set I has ${p} members and J has ${q}. How many constraints does this code make?`), code, [p, q, p * q][k], [T("Constraint'e verilen kümelerin her öğesi için kural bir kez çağrılır; sum içindeki indis kısıt üretmez.", "The rule is called once for each member of the sets given to Constraint; the index inside sum makes no constraints.")], ["|I|", "|J|", `|I|·|J| = ${p}·${q}`][k], () => { let n = 0; for (let i = 0; i < (k === 1 ? 1 : p); i++) for (let j = 0; j < (k === 0 ? 1 : q); j++) n++; return n; });
  }),
  // ---- 13 standard form
  G("standard-form", "Kaç sütun?", "How many columns?", (r) => {
    const c = [r.num(1, 3, 1), r.num(0, 3, 1), r.num(0, 2, 1)], v = [r.num(1, 4, 1), r.num(0, 2, 1), r.num(0, 2, 1)], x = v[0] + v[1] + 2 * v[2] + c[0] + c[1];
    return value(t(`${v[0]} negatif olmayan, ${v[1]} pozitif olmayan ve ${v[2]} serbest değişken; ${c[0]} tane ≤, ${c[1]} tane ≥, ${c[2]} tane = kısıtı var. Standart biçimde (yapaysız) kaç değişken olur? (Serbest değişken x = x′ − x″)`, `${v[0]} nonnegative, ${v[1]} nonpositive and ${v[2]} free variables; ${c[0]} constraints ≤, ${c[1]} constraints ≥ and ${c[2]} equations. How many variables are there in standard form (without artificial ones)? (Free variables: x = x′ − x″)`), undefined, x, [t(`Serbest olanlar ikiye ayrılır: ${v[0]} + ${v[1]} + 2·${v[2]} = ${v[0] + v[1] + 2 * v[2]}`, `Free ones are split in two: ${v[0]} + ${v[1]} + 2·${v[2]} = ${v[0] + v[1] + 2 * v[2]}`), t(`Her ≤ bir aylak, her ≥ bir artık ister: ${c[0]} + ${c[1]}`, `Each ≤ needs a slack, each ≥ an excess variable: ${c[0]} + ${c[1]}`)], `${v[0] + v[1] + 2 * v[2]} + ${c[0] + c[1]}`, () => [...Array(v[0]).fill(1), ...Array(v[1]).fill(1), ...Array(v[2]).fill(2), ...Array(c[0] + c[1]).fill(1)].reduce((a, b) => a + b, 0));
  }),
  G("standard-form", "Aylağın değeri", "The value of a slack", (r) => {
    const p = plan(r, { sense: r.pick(["max", "min"]), slack: true }), max = p.m.sense === "max", i = r.num(0, 2, 1), u = p.x.map((v) => (max ? Math.max(0, v - r.num(0, 2, 1)) : v + r.num(0, 2, 1))), row = p.m.rows[i], use = dot(row.a, u.map((v) => F(v))), s = max ? row.b.minus(use) : use.minus(row.b);
    return value(t(`x = ${pt(u)} için ${i + 1}. kısıtın ${max ? "aylak" : "artık"} değişkeninin değeri?`, `The value of the ${max ? "slack" : "excess"} variable of constraint ${i + 1} at x = ${pt(u)}?`), show(p.m), s, [t(`Sol yan: ${say(use)}`, `Left side: ${say(use)}`)], max ? `s = ${say(row.b)} − ${say(use)}` : `e = ${say(use)} − ${say(row.b)}`, () => Math.abs(row.a.reduce((a, v, j) => a + v.value * u[j], 0) - row.b.value));
  }),
  // ---- 14 basic solutions
  G("basic-solutions", "Temel çözüm", "A basic solution", (r) => {
    const p = plan(r), k = r.pick([0, 1]), i = r.pick([0, 1]), x = new Frac(p.b[i], p.A[i][k]), o = 1 - i, s = F(p.b[o]).minus(x.times(p.A[o][k]));
    return value(t(`Aylaklar s₁, s₂. Taban {x${sub(k + 1)}, s${sub(o + 1)}} ise s${sub(o + 1)}'${o ? "nin" : "in"} değeri? (Negatif çıkabilir.)`, `The slacks are s₁, s₂. With the basis {x${sub(k + 1)}, s${sub(o + 1)}}, what is the value of s${sub(o + 1)}? (It may be negative.)`), show(p.m), s, [t(`Taban dışı x${sub(2 - k)} = 0, s${sub(i + 1)} = 0`, `Nonbasic: x${sub(2 - k)} = 0, s${sub(i + 1)} = 0`), `(${i + 1}): ${co(p.A[i][k], `x${sub(k + 1)}`)} = ${p.b[i]} → x${sub(k + 1)} = ${say(x)}`, s.n < 0n ? T("Negatif: bu temel çözüm uygun değil.", "Negative: this basic solution is infeasible.") : T("Negatif değil: bölgenin bir köşesi.", "Not negative: a corner of the region.")], `s${sub(o + 1)} = ${p.b[o]} − ${p.A[o][k]}·${say(x)}`, () => p.b[o] - (p.A[o][k] * p.b[i]) / p.A[i][k]);
  }),
  G("basic-solutions", "En çok kaç taban?", "How many bases at most?", (r) => {
    const m = r.num(2, 5, 1), n = m + r.num(2, 5, 1), C = (a, b) => { let v = 1; for (let k = 1; k <= b; k++) v = (v * (a - b + k)) / k; return Math.round(v); };
    return value(t(`Standart biçimde ${m} denklem, ${n} değişken var. En çok kaç temel çözüm olabilir?`, `In standard form there are ${m} equations and ${n} variables. How many basic solutions can there be at most?`), undefined, C(n, m), [t(`Tabana ${n} değişkenden ${m} tanesi seçilir.`, `Choose ${m} of the ${n} variables for the basis.`)], `C(${n}, ${m})`, () => { const g = (from, left) => (left === 0 ? 1 : Array.from({ length: n - from }, (_, k) => g(from + k + 1, left - 1)).reduce((a, b) => a + b, 0)); return g(0, m); });
  }),
  // ---- 15 simplex
  G("simplex", "Giren ve çıkan", "Entering and leaving", (r) => {
    for (;;) {
      const { s } = wide(r), T0 = s.steps[r.num(0, 1, 1)].T, j = top(T0.z); if (j < 0) continue;
      const q = ratios(T0, j), list = q.map((x) => (x ? x.value : Infinity)), i = list.indexOf(Math.min(...list)); if (list.filter((x) => x === list[i]).length > 1) continue;
      const nm = (k) => s.std.cols[k].name, line = (a, b) => t(`${a} girer, ${b} çıkar`, `${a} enters, ${b} leaves`), out = T0.basis.map(nm), others = s.std.cols.map((c, k) => k).filter((k) => k !== j && !T0.basis.includes(k)), wrong = [line(nm(j), out[1 - i]), ...others.flatMap((k) => [line(nm(k), out[0]), line(nm(k), out[1])])];
      return choose(r, T("En büyükleme. En negatif kuralıyla bir sonraki pivot?", "Maximising. The next pivot by the most negative rule?"), tab(T0, s.std), line(nm(j), out[i]), wrong, [t(`0. satırda en negatif ${say(T0.z[j])}: ${nm(j)} girer.`, `Most negative in row 0: ${say(T0.z[j])}, so ${nm(j)} enters.`), ...q.map((x, k) => `${out[k]}: ${x ? `${say(T0.b[k])} ÷ ${say(T0.A[k][j])} = ${say(x)}` : t("katsayı pozitif değil, oran yok", "entry not positive, no ratio")}`)]);
    }
  }),
  G("simplex", "Pivottan sonra z", "z after the pivot", (r) => {
    const { s } = wide(r), k = r.num(0, s.steps.length - 2, 1), { T: T0, enter: j, leave: i } = s.steps[k], U = pivot(T0, i, j), q = T0.b[i].over(T0.A[i][j]);
    return value(t(`En büyükleme. ${s.std.cols[j].name} girer, ${s.std.cols[T0.basis[i]].name} çıkarsa yeni tabloda z kaç olur?`, `Maximising. If ${s.std.cols[j].name} enters and ${s.std.cols[T0.basis[i]].name} leaves, what is z in the new tableau?`), tab(T0, s.std), U.z0, [t(`Oran: ${say(T0.b[i])} ÷ ${say(T0.A[i][j])} = ${say(q)}; giren bu değeri alır.`, `Ratio: ${say(T0.b[i])} ÷ ${say(T0.A[i][j])} = ${say(q)}; the entering variable takes this value.`), t(`Her birimi z'yi ${say(neg(T0.z[j]))} artırır.`, `Each unit raises z by ${say(neg(T0.z[j]))}.`)], `${say(T0.z0)} + ${say(neg(T0.z[j]))}·${say(q)}`, () => T0.z0.value - (T0.z[j].value * T0.b[i].value) / T0.A[i][j].value);
  }),
  G("simplex", "Modelden sonuca", "From model to result", (r) => {
    const p = plan(r);
    return value(T("Simplex ile çözün. En iyi z?", "Solve with the simplex method. The optimal z?"), show(p.m), p.z, solve(p.m).steps.map((x, k) => t(`${k + 1}. tablo: ${x.T.basis.map((b, i) => `${["x₁", "x₂", "s₁", "s₂"][b]} = ${say(x.T.b[i])}`).join(", ")}; z = ${say(x.T.z0)}`, `Tableau ${k + 1}: ${x.T.basis.map((b, i) => `${["x₁", "x₂", "s₁", "s₂"][b]} = ${say(x.T.b[i])}`).join(", ")}; z = ${say(x.T.z0)}`)), "z", () => best(p.m));
  }),
  // ---- 16 tableau cases
  G("tableau-cases", "Tablo ne diyor?", "What does the tableau say?", (r) => {
    const k = r.num(0, 3, 1), v = () => r.num(1, 9, 1), o = [T("en iyi ve tek", "optimal and unique"), T("en iyi, seçenek çözüm var", "optimal, with alternatives"), T("sınırsız", "unbounded"), T("en iyi değil, pivot yapılmalı", "not optimal, pivot on")];
    const z = [[0, 0, v(), v()], [0, 0, 0, v()], [0, 0, -v(), v()], [0, 0, v(), -v()]][k], col = [[r.num(-3, 3, 1), r.num(1, 4, 1)], [v(), r.num(-3, 3, 1)], [-v(), -r.num(0, 4, 1)], [r.num(-3, 3, 1), r.num(-3, 3, 1)]][k], last = [r.num(-3, 3, 1), k === 3 ? r.num(1, 5, 1) : r.num(-3, 3, 1)], neat = (x) => String(x).replace("-", "−");
    const rows = [["z", ...z, r.num(20, 90, 1)], ["x₁", 1, 0, col[0], last[0], v()], ["x₂", 0, 1, col[1], last[1], v()]].map((x) => x.map(neat));
    const why = [T("0. satırda negatif yok, taban dışı katsayıların ikisi de pozitif.", "No negative in row 0, and both nonbasic entries are positive."), T("0. satırda negatif yok, ama taban dışı s₁'in katsayısı 0 ve sütununda pozitif sayı var.", "No negative in row 0, but nonbasic s₁ has 0 there and a positive entry in its column."), T("s₁ girmek istiyor, sütununda pozitif sayı yok.", "s₁ wants to enter, and its column has no positive entry."), T("s₂'nin katsayısı negatif ve sütununda pozitif sayı var.", "s₂ has a negative entry in row 0 and a positive one in its column.")][k];
    return choose(r, T("En büyükleme modelinin bir tablosu. Ne söylenir?", "A tableau of a maximisation model. What does it tell?"), grid(["", "x₁", "x₂", "s₁", "s₂", t("sağ", "rhs")], rows), o[k], o, [why]);
  }),
  G("tableau-cases", "Yozlaşma ve döngü", "Degeneracy and cycling", claims([
    ["Oran testinde eşitlik varsa sonraki tablo yozlaşmıştır.", "A tie in the ratio test makes the next tableau degenerate.", true, "Çıkmayan satırın sağ tarafı 0 olur.", "The row that does not leave gets right side 0."],
    ["Yozlaşmış bir tablo en iyi olamaz.", "A degenerate tableau cannot be optimal.", false, "Sağ taraftaki 0, uygunluğu bozmaz.", "A 0 on the right side does not harm feasibility."],
    ["Bland kuralı döngüyü önler.", "Bland's rule prevents cycling.", true, "En küçük indisli adayı seçmek, aynı tabana dönmeyi olanaksız kılar.", "Always taking the smallest subscript makes a return to a basis impossible."],
    ["Bir pivotta z hiç değişmeyebilir.", "z may not change at all in a pivot.", true, "En küçük oran 0 ise giren değişken 0 değerini alır.", "If the smallest ratio is 0, the entering variable takes the value 0."],
    ["En negatif katsayıyı seçmek her zaman en az pivotla bitirir.", "Taking the most negative coefficient always needs the fewest pivots.", false, "Birim başına kazanç büyük olsa da adım kısa olabilir.", "The gain per unit is large, but the step may be short."],
    ["Bir köşeden, değişken sayısından fazla sınır geçiyorsa köşe yozlaşmıştır.", "If more boundaries than variables pass through a corner, it is degenerate.", true, "Fazladan sınırın aylağı tabanda 0 değeriyle kalır.", "The slack of the extra boundary stays basic at 0."],
  ])),
  // ---- 17 big M
  G("big-m", "Hangi değişkenler eklenir?", "Which variables are added?", (r) => {
    const c = [r.num(0, 3, 1), r.num(0, 3, 1), r.num(0, 2, 1)]; if (!(c[1] + c[2])) c[1] = 1;
    const what = r.pick([0, 1]), x = what ? c[1] + c[2] : c[0] + 2 * c[1] + c[2];
    return value(t(`${c[0]} tane ≤, ${c[1]} tane ≥, ${c[2]} tane = kısıtı var (sağ taraflar pozitif). ${what ? "Kaç yapay değişken" : "Aylak, artık ve yapay olarak toplam kaç yeni değişken"} gerekir?`, `There are ${c[0]} constraints ≤, ${c[1]} constraints ≥ and ${c[2]} equations (positive right sides). ${what ? "How many artificial variables" : "How many new variables in all (slack, excess, artificial)"} are needed?`), undefined, x, [T("≤: 1 aylak; ≥: 1 artık + 1 yapay; =: 1 yapay.", "≤: 1 slack; ≥: 1 excess + 1 artificial; =: 1 artificial.")], what ? `${c[1]} + ${c[2]}` : `${c[0]} + 2·${c[1]} + ${c[2]}`, () => solve(lp("min", [1, 1], [...Array(c[0]).fill([[1, 0], "<=", 9]), ...Array(c[1]).fill([[1, 1], ">=", 2]), ...Array(c[2]).fill([[1, 1], "=", 3])])).std.cols.filter((k) => (what ? k.kind === "a" : k.kind !== "x")).length);
  }),
  G("big-m", "M'li 0. satır", "Row 0 with M", (r) => {
    const c = [r.num(2, 9, 1), r.num(2, 9, 1)], A = [[r.num(1, 5, 1), r.num(1, 5, 1)], [r.num(1, 5, 1), r.num(1, 5, 1)]], b = [r.num(6, 20, 1), r.num(6, 20, 1)], j = r.pick([0, 1]), s = A[0][j] + A[1][j], right = `${s}M − ${c[j]}`, m = lp("min", c, [[A[0], ">=", b[0]], [A[1], ">=", b[1]]]);
    const price = solve(m).steps[1].T;
    return choose(r, t(`Büyük M ile, 0. satır temizlendikten sonra x${sub(j + 1)}'${j ? "nin" : "in"} katsayısı?`, `With big M, after row 0 has been cleared, the coefficient of x${sub(j + 1)}?`), show(m), right, [`−${s}M − ${c[j]}`, `${s}M + ${c[j]}`, `${A[0][j]}M − ${c[j]}`, `−${c[j]}`, `${s}M`], [t("0. satır: z − c·x − Ma₁ − Ma₂ = 0. İki satırın M katını ekleyin.", "Row 0: z − c·x − Ma₁ − Ma₂ = 0. Add M times both rows."), `−${c[j]} + M(${A[0][j]} + ${A[1][j]})`], () => { const M = 1000, v = price.z[j].value + M * price.M[j].value; return v === s * M - c[j] ? right : `${v}`; });
  }),
  G("big-m", "En küçüklemeyi çözün", "Solve a minimum", (r) => {
    const p = plan(r, { sense: "min" });
    return value(T("Büyük M (ya da başka bir yol) ile çözün. x₁ + x₂ toplamı en iyide kaçtır?", "Solve with big M (or another way). What is x₁ + x₂ at the optimum?"), show(p.m), p.x[0] + p.x[1], [t(`İki kısıt da bağlar: x = ${pt(p.x)}, z = ${p.z}. Yapaylar 0.`, `Both constraints bind: x = ${pt(p.x)}, z = ${p.z}. The artificial variables are 0.`)], `${p.x[0]} + ${p.x[1]}`, () => solve(p.m).x.reduce((a, v) => a + v.value, 0));
  }),
  // ---- 18 two-phase
  G("two-phase", "1. aşamanın sonu", "The end of phase 1", (r) => {
    const bad = r.pick([true, false]), f = r.num(2, 4, 1), q = r.num(3, 9, 1), gap = r.num(1, 6, 1), b = bad ? f * q + gap : r.num(q, f * q, 1), m = lp("max", [r.num(1, 5, 1), r.num(1, 5, 1)], [[[1, 1], "<=", q], [[1, f], ">=", b]]);
    return value(T("1. aşamanın sonunda w (yapay değişkenlerin toplamı) kaçtır?", "What is w (the sum of the artificial variables) at the end of phase 1?"), show(m), bad ? gap : 0, bad ? [t(`x₁ + ${f}x₂ en çok ${f}·${q} = ${f * q} olabilir (0; ${q} noktasında).`, `x₁ + ${f}x₂ is at most ${f}·${q} = ${f * q} (at (0; ${q})).`), T("w > 0: model uygunsuz.", "w > 0: the model is infeasible.")] : [t(`(0; ${q}) noktası iki kısıtı da sağlar: ${f * q} ≥ ${b}. Uygun çözüm var.`, `The point (0; ${q}) satisfies both constraints: ${f * q} ≥ ${b}. A feasible solution exists.`)], bad ? `w = ${b} − ${f * q}` : "w", () => solve(m, { method: "twoPhase" }).w?.value ?? 0);
  }),
  G("two-phase", "İki aşama", "Two phases", claims([
    ["Özgün model en büyükleme olsa da 1. aşamada w küçültülür.", "Even if the original model is a maximisation, w is minimised in phase 1.", true, "w toplam eksiktir; sıfırlanmak istenir.", "w is the total shortfall; it should become zero."],
    ["w = 0 ile biten 1. aşama, özgün modelin en iyi çözümünü verir.", "Phase 1 ending with w = 0 gives the optimum of the original model.", false, "Yalnız uygun bir köşe verir; amaca bakılmadı.", "It gives only a feasible corner; the objective was ignored."],
    ["w > 0 ile biterse 2. aşamaya geçilmez.", "If it ends with w > 0 there is no phase 2.", true, "Model uygunsuzdur.", "The model is infeasible."],
    ["2. aşamada 0. satır, özgün amaçla yeniden yazılıp temizlenir.", "In phase 2 row 0 is written anew with the original objective and cleared.", true, "Taban değişkenlerinin katsayıları 0 olmalıdır.", "The entries of the basic variables must be 0."],
    ["Yalnız ≤ kısıtları (b ≥ 0) olan bir model de 1. aşama ister.", "A model with only ≤ constraints (b ≥ 0) needs phase 1 too.", false, "Aylaklar hazır, uygun bir tabandır.", "The slacks are a ready feasible basis."],
    ["Bir yapay değişken 1. aşamanın sonunda 0 değeriyle tabanda kalabilir.", "An artificial variable may stay basic at 0 at the end of phase 1.", true, "Yozlaşma ya da gereksiz bir eşitlikte olur.", "It happens with degeneracy or a redundant equation."],
  ])),
  // ---- 19 sensitivity on a graph
  G("sensitivity-graph", "Gölge fiyat", "Shadow price", (r) => {
    const p = plan(r, { slack: true }), i = r.num(0, 2, 1), max = p.m.rows[i], y = [...p.y, 0][i], up = { ...p.m, rows: p.m.rows.map((q, k) => (k === i ? { ...q, b: q.b.plus(new Frac(1, 100)) } : q)) };
    return value(t(`En iyi köşe ${pt(p.x)}. ${i + 1}. kısıtın gölge fiyatı?`, `The optimal corner is ${pt(p.x)}. The shadow price of constraint ${i + 1}?`), show(p.m), y, i === 2 ? [t(`Boşluk var: ${p.x[1]} < ${say(max.b)}. Bir birim fazlası işe yaramaz.`, `There is slack: ${p.x[1]} < ${say(max.b)}. One more unit does not help.`)] : [t(`${i + 1}. sağ tarafı 1 artırıp iki bağlayan denklemi yeniden çözün: x = ${pt(solveTwo(p, i))}`, `Raise right side ${i + 1} by 1 and solve the two binding equations again: x = ${pt(solveTwo(p, i))}`), t(`z, ${p.z} değerinden ${p.z + y} değerine çıkar.`, `z goes from ${p.z} to ${p.z + y}.`)], i === 2 ? "y₃" : `y${sub(i + 1)} = ${p.z + y} − ${p.z}`, () => (best(up) - best(p.m)) * 100);
  }),
  G("sensitivity-graph", "Kâr aralığı", "Range of a profit", (r) => {
    const p = plan(r), k = r.pick(["lo", "hi"]), q = [new Frac(p.A[0][0] * p.c[1], p.A[0][1]), new Frac(p.A[1][0] * p.c[1], p.A[1][1])].sort(cmp), x = q[k === "lo" ? 0 : 1];
    return value(t(`En iyi köşe ${pt(p.x)}, (1) ile (2)'nin kesişimi. Köşenin en iyi kaldığı ${k === "lo" ? "en küçük" : "en büyük"} c₁?`, `The optimal corner is ${pt(p.x)}, where (1) and (2) cross. The ${k === "lo" ? "smallest" : "largest"} c₁ for which it stays optimal?`), show(p.m), x, [t(`c₁/${p.c[1]} oranı, kısıtların a₁/a₂ oranları arasında kalmalı: ${p.A[0][0]}/${p.A[0][1]} ve ${p.A[1][0]}/${p.A[1][1]}`, `c₁/${p.c[1]} must lie between the ratios a₁/a₂ of the constraints: ${p.A[0][0]}/${p.A[0][1]} and ${p.A[1][0]}/${p.A[1][1]}`), `${say(q[0])} ≤ c₁ ≤ ${say(q[1])}`], "c₁", () => sensitivity(p.m).cost[0][k].value);
  }),
  // ---- 20 matrix form
  G("matrix-form", "c_B B⁻¹", "c_B B⁻¹", (r) => {
    const p = plan(r), k = r.pick([0, 1]), inv = sensitivity(p.m).inverse, order = solve(p.m).T.basis, M = order[0] === 0 ? inv : [inv[1], inv[0]], row = (a) => `(${a.map(say).join("; ")})`;
    return value(t(`Taban {x₁, x₂}, B⁻¹ = [ ${row(M[0])} ; ${row(M[1])} ] (satırlar). c_B B⁻¹'in ${k + 1}. elemanı?`, `The basis is {x₁, x₂}, B⁻¹ = [ ${row(M[0])} ; ${row(M[1])} ] (rows). Entry ${k + 1} of c_B B⁻¹?`), show(p.m), p.y[k], [t(`c_B = ${pt(p.c)} satırını B⁻¹'in ${k + 1}. sütunuyla çarpın.`, `Multiply the row c_B = ${pt(p.c)} by column ${k + 1} of B⁻¹.`)], `${p.c[0]}·(${say(M[0][k])}) + ${p.c[1]}·(${say(M[1][k])})`, () => sensitivity(p.m).y[k].value);
  }),
  G("matrix-form", "Bir sütunu yeniden kurmak", "Rebuilding a column", (r) => {
    const { m, s } = wide(r), S = sensitivity(m, s), idle = [0, 1, 2].filter((j) => !s.T.basis.includes(j)), j = r.pick(idle.length ? idle : [0]), a = m.rows.map((q) => q.a[j]), x = dot(S.y, a).minus(m.c[j]);
    return value(t(`En iyi tabloda c_B B⁻¹ = ${pt(S.y)}. x${sub(j + 1)}'in 0. satırdaki katsayısı?`, `In the optimal tableau c_B B⁻¹ = ${pt(S.y)}. The coefficient of x${sub(j + 1)} in row 0?`), show(m), x, [`a = ${pt(a)}, c = ${say(m.c[j])}`], `${S.y.map((y, i) => `${say(y)}·${say(a[i])}`).join(" + ")} − ${say(m.c[j])}`, () => s.T.z[j].value);
  }),
  // ---- 21 ranges
  G("ranges", "Sağ taraf aralığı", "Range of a right side", (r) => {
    for (;;) {
      const { m, s } = wide(r), S = sensitivity(m, s), i = r.pick([0, 1]), k = r.pick(["lo", "hi"]), x = S.rhs[i][k]; if (!x) continue;
      const col = S.inverse.map((a) => a[i]);
      return value(t(`En iyi tablo aşağıda (özgün b = ${pt(m.rows.map((q) => q.b))}). Tabanın kaldığı ${k === "lo" ? "en küçük" : "en büyük"} b${sub(i + 1)}?`, `The optimal tableau is below (original b = ${pt(m.rows.map((q) => q.b))}). The ${k === "lo" ? "smallest" : "largest"} b${sub(i + 1)} for which the basis stays?`), tab(s.T, s.std), x, [t(`B⁻¹'in ${i + 1}. sütunu, s${sub(i + 1)} sütunudur: ${pt(col)}`, `Column ${i + 1} of B⁻¹ is the column of s${sub(i + 1)}: ${pt(col)}`), ...s.T.b.map((b, q) => `${say(b)} + (${say(col[q])})Δ ≥ 0`), `Δ ${k === "lo" ? "≥" : "≤"} ${say(x.minus(m.rows[i].b))}`], `b${sub(i + 1)} = ${say(m.rows[i].b)} + (${say(x.minus(m.rows[i].b))})`, () => { const lim = s.T.b.map((b, q) => -b.value / col[q].value).filter((v) => Number.isFinite(v) && (k === "lo" ? v < 0 : v > 0)); return m.rows[i].b.value + (k === "lo" ? Math.max(...lim) : Math.min(...lim)); });
    }
  }),
  G("ranges", "Üretilmeyen ürün", "A product that is not made", (r) => {
    for (;;) {
      const { m, s } = wide(r), S = sensitivity(m, s), idle = [0, 1, 2].filter((j) => !s.T.basis.includes(j)); if (idle.length !== 1) continue;
      const j = idle[0], x = S.cost[j].hi;
      return value(t(`En iyi tablo aşağıda. x${sub(j + 1)} üretilmiyor, kârı ${say(m.c[j])}. Kârı en çok kaç olabilir ki yine üretilmesin?`, `The optimal tableau is below. x${sub(j + 1)} is not made; its profit is ${say(m.c[j])}. How high can its profit go before it is made?`), tab(s.T, s.std), x, [t(`İndirgenmiş maliyeti (0. satır) ${say(s.T.z[j])}.`, `Its reduced cost (row 0) is ${say(s.T.z[j])}.`)], `${say(m.c[j])} + ${say(s.T.z[j])}`, () => dot(S.y, m.rows.map((q) => q.a[j])).value);
    }
  }),
  G("ranges", "%100 kuralı", "The 100% rule", (r) => {
    const up = [r.num(4, 20, 2), r.num(4, 20, 2)], d = [r.num(1, up[0], 1), r.num(1, up[1], 1)], s = new Frac(d[0], up[0]).plus(new Frac(d[1], up[1])), ok = s.value <= 1, o = [T("taban kesin kalır", "the basis certainly stays"), T("taban kesin değişir", "the basis certainly changes"), T("kural karar veremez", "the rule cannot decide"), T("önce c aralıkları gerekir", "the ranges of c are needed first")];
    return choose(r, t(`b₁ ${d[0]}, b₂ ${d[1]} birlikte artıyor. İzin verilen artışlar ${up[0]} ve ${up[1]}. %100 kuralı ne der?`, `b₁ rises by ${d[0]} and b₂ by ${d[1]} at the same time. The allowable increases are ${up[0]} and ${up[1]}. What does the 100% rule say?`), undefined, ok ? o[0] : o[2], o, [`${d[0]}/${up[0]} + ${d[1]}/${up[1]} = ${say(s)} ${ok ? "≤" : ">"} 1`, ok ? "" : T("Toplam 1'i aşınca yalnız garanti kalkar.", "Above 1 only the guarantee is lost.")].filter(Boolean));
  }),
  // ---- 22 changes
  G("changes", "Yeni ürünü fiyatlandırın", "Price out a new product", (r) => {
    const y = [r.num(1, 9, 1), r.num(1, 9, 1), r.pick([0, r.num(1, 5, 1)])], a = [r.num(1, 6, 1), r.num(1, 6, 1), r.num(0, 4, 1)], x = y.reduce((s, v, i) => s + v * a[i], 0);
    return value(t(`Kaynakların gölge fiyatları ${pt(y)}. Yeni bir ürünün birimi kaynaklardan ${pt(a)} kullanıyor. Üretilmesi için birim kârı en az kaç olmalı?`, `The shadow prices of the resources are ${pt(y)}. A unit of a new product uses ${pt(a)} of them. What unit profit does it need at least to be worth making?`), undefined, x, [T("Vazgeçilen değer: kullanım × gölge fiyat.", "The value given up: use × shadow price.")], y.map((v, i) => `${v}·${a[i]}`).join(" + "), () => dot(y.map((v) => F(v)), a.map((v) => F(v))).value);
  }),
  G("changes", "Yeni kısıt", "A new constraint", (r) => {
    const p = plan(r), a = [r.num(1, 4, 1), r.num(1, 4, 1)], use = a[0] * p.x[0] + a[1] * p.x[1], b = use + r.pick([-3, -1, 0, 2, 5]), ok = use <= b, m = { ...p.m, rows: [...p.m.rows, lp("max", [1, 1], [[a, "<=", b]]).rows[0]] }, o = [T("aynı kalır", "stays the same"), T("azalır", "falls")];
    return { q: t(`En iyi çözüm ${pt(p.x)}, z = ${p.z}. ${co(a[0], "x₁")} + ${co(a[1], "x₂")} ≤ ${b} eklenirse z?`, `The optimum is ${pt(p.x)} with z = ${p.z}. If ${co(a[0], "x₁")} + ${co(a[1], "x₂")} ≤ ${b} is added, z …`), code: show(p.m), options: o, answer: ok ? 0 : 1, right: o[ok ? 0 : 1], steps: [`${a[0]}·${p.x[0]} + ${a[1]}·${p.x[1]} = ${use} ${ok ? "≤" : ">"} ${b}`, ok ? T("Plan uygun kaldı: bölge küçülse de en iyi nokta içinde.", "The plan stays feasible: the region shrinks, but the optimum is still inside.") : T("Plan bozuldu; en iyi köşe tekti, z azalır.", "The plan is upset; the optimal corner was unique, so z falls.")], check: () => o[best(m) < p.z ? 1 : 0] };
  }),
  // ---- 23 dual
  G("dual", "Dualin bir kısıtı", "A constraint of the dual", (r) => {
    const sense = r.pick(["max", "min"]), op = () => r.pick(["<=", ">=", "="]), m = lp(sense, [r.num(2, 9, 1), r.num(2, 9, 1)], [[[r.num(1, 5, 1), r.num(1, 5, 1)], op(), r.num(4, 20, 1)], [[r.num(1, 5, 1), -r.num(1, 5, 1)], op(), r.num(4, 20, 1)]], [r.pick(["+", "-", "u"]), r.pick(["+", "+", "u"])]), d = dual(m), j = r.pick([0, 1]), row = d.rows[j], line = (a, o, b) => `${linear(a, d.names, say)} ${relation(o)} ${say(b)}`, side = { "+": 0, "-": 1, u: 2 }[m.sign[j]];
    const other = m.rows[0].a[1 - j].eq(m.rows[1].a[j]) ? [] : [line(m.rows[j].a, row.op, row.b)];
    return choose(r, t(`Dualin x${sub(j + 1)}'${j ? "ye" : "e"} karşılık gelen kısıtı?`, `The dual constraint that belongs to x${sub(j + 1)}?`), show(m), line(row.a, row.op, row.b), [...["<=", ">=", "="].filter((o) => o !== row.op).map((o) => line(row.a, o, row.b)), ...other, line(row.a, row.op, m.rows[j].b), line(row.a, row.op, row.b.plus(1))].filter((w, k, l) => l.indexOf(w) === k), [t(`Katsayılar x${sub(j + 1)}'${j ? "nin" : "in"} sütunu, sağ taraf c${sub(j + 1)} = ${say(m.c[j])}. Dual ${d.sense}.`, `Coefficients: the column of x${sub(j + 1)}; right side c${sub(j + 1)} = ${say(m.c[j])}. The dual is a ${d.sense}.`), [t(`x${sub(j + 1)} ≥ 0 olağan → ${d.sense} için olağan yön ${sense === "max" ? "≥" : "≤"}`, `x${sub(j + 1)} ≥ 0 is normal → the normal direction for ${d.sense}: ${sense === "max" ? "≥" : "≤"}`), t(`x${sub(j + 1)} ≤ 0 ters → ters yön ${sense === "max" ? "≤" : "≥"}`, `x${sub(j + 1)} ≤ 0 is reversed → reversed direction ${sense === "max" ? "≤" : "≥"}`), t(`x${sub(j + 1)} serbest → eşitlik`, `x${sub(j + 1)} is free → an equation`)][side]]);
  }),
  G("dual", "Dual değişkenin işareti", "The sign of a dual variable", (r) => {
    const sense = r.pick(["max", "min"]), op = r.pick(["<=", ">=", "="]), a = r.num(1, 6, 1), b = r.num(1, 6, 1), d = dual(lp(sense, [1, 1], [[[a, b], op, 8]])).sign[0], o = { "+": "y ≥ 0", "-": "y ≤ 0", u: T("y serbest", "y free") };
    return choose(r, t(`${sense} modelinde ${co(a, "x₁")} ${pm(b, "x₂")} ${relation(op)} ${r.num(5, 30, 1)} kısıtının dual değişkeni?`, `In a ${sense} model, the dual variable of ${co(a, "x₁")} ${pm(b, "x₂")} ${relation(op)} ${r.num(5, 30, 1)}?`), undefined, o[d], [...Object.values(o), "y = 0"], [t(`${sense} için olağan yön ${sense === "max" ? "≤" : "≥"}. ${op === "=" ? "Eşitlik ↔ serbest." : d === "+" ? "Kısıt olağan ↔ y ≥ 0." : "Kısıt ters ↔ y ≤ 0."}`, `The normal direction for ${sense} is ${sense === "max" ? "≤" : "≥"}. ${op === "=" ? "Equation ↔ free." : d === "+" ? "Normal constraint ↔ y ≥ 0." : "Reversed constraint ↔ y ≤ 0."}`)]);
  }),
  // ---- 24 theorems
  G("duality-theorems", "Aradaki boşluk", "The gap", (r) => {
    for (;;) {
      const p = plan(r), x = [p.x[0] - r.num(0, 2, 1), p.x[1] - r.num(0, 2, 1)], y = [p.y[0] + r.num(0, 2, 1), p.y[1] + r.num(0, 2, 1)], low = p.c[0] * x[0] + p.c[1] * x[1], high = p.b[0] * y[0] + p.b[1] * y[1]; if (low === high) continue;
      return value(t(`x = ${pt(x)} primalde, y = ${pt(y)} dualde uygun. Yalnız bunlara bakarak x planı en iyiden en çok ne kadar kötü olabilir?`, `x = ${pt(x)} is feasible in the primal and y = ${pt(y)} in the dual. From these alone, by how much can the plan x at most fall short of the optimum?`), show(p.m), high - low, [`c·x = ${low}`, `b·y = ${high}`, `${low} ≤ z* ≤ ${high}`], `${high} − ${low}`, () => { const l = dot(p.m.c, x.map((v) => F(v))), h = dot(p.m.rows.map((q) => q.b), y.map((v) => F(v))), z = solve(p.m).z; return cmp(l, z) <= 0 && cmp(z, h) <= 0 ? h.minus(l).value : NaN; });
    }
  }),
  G("duality-theorems", "Ötekine ne olur?", "What about the other one?", facts([
    ["Primal sınırsız.", "The primal is unbounded.", ["uygunsuz", "infeasible"], [["sınırsız", "unbounded"], ["en iyisi var", "has an optimum"], ["bilinemez", "cannot be told"]], "Uygun bir dual çözüm bir tavan koyardı.", "A feasible dual solution would set a ceiling."],
    ["Primalin en iyisi var, z* = 40.", "The primal has an optimum, z* = 40.", ["en iyisi var, değeri 40", "has an optimum, value 40"], [["en iyisi var, değeri 40'tan büyük olabilir", "has an optimum, perhaps above 40"], ["sınırsız", "unbounded"], ["uygunsuz", "infeasible"]], "Güçlü dualite.", "Strong duality."],
    ["Primal uygunsuz.", "The primal is infeasible.", ["uygunsuz ya da sınırsız", "infeasible or unbounded"], [["kesin sınırsız", "certainly unbounded"], ["kesin uygunsuz", "certainly infeasible"], ["en iyisi var", "has an optimum"]], "İkisi birden uygunsuz olabilir; en iyisi olsaydı primalin de olurdu.", "Both may be infeasible; if it had an optimum, so would the primal."],
    ["Primal ile dualin ikisi de uygun.", "Primal and dual are both feasible.", ["ikisinin de en iyisi var", "both have an optimum"], [["ikisi de sınırsız", "both are unbounded"], ["yalnız birinin en iyisi var", "only one has an optimum"], ["bir şey söylenemez", "nothing can be said"]], "Her biri ötekini sınırlar; sınırlı ve uygun bir DP'nin en iyisi vardır.", "Each bounds the other; a bounded feasible LP has an optimum."],
    ["Dual uygun, ama sınırsız.", "The dual is feasible but unbounded.", ["primal uygunsuz", "the primal is infeasible"], [["primal sınırsız", "the primal is unbounded"], ["primalin en iyisi var", "the primal has an optimum"], ["primal de uygun", "the primal is feasible too"]], "Dualin duali primaldir: aynı kural.", "The dual of the dual is the primal: the same rule."],
    ["Uygun x ile uygun y aynı değeri veriyor.", "A feasible x and a feasible y give the same value.", ["ikisi de en iyi", "both are optimal"], [["yalnız x en iyi", "only x is optimal"], ["ikisi de yozlaşmış", "both are degenerate"], ["bir şey söylenemez", "nothing can be said"]], "Arada boşluk kalmadı.", "There is no gap left."],
  ], "Öteki için (ya da ikisi için) ne kesindir?", "What is certain of the other (or of both)?")),
  // ---- 25 slackness
  G("slackness", "Primalden duale", "From primal to dual", (r) => {
    const p = plan(r, { slack: true }), i = r.pick([0, 1]);
    return value(t(`En iyi çözüm x = ${pt(p.x)}. Tümler gevşeklikle y${sub(i + 1)}'${i ? "yi" : "i"} bulun.`, `The optimal solution is x = ${pt(p.x)}. Find y${sub(i + 1)} by complementary slackness.`), show(p.m), p.y[i], [t(`(3)'te boşluk var: y₃ = 0. x₁, x₂ > 0: iki dual kısıt eşitlik.`, `(3) has slack: y₃ = 0. x₁, x₂ > 0: both dual constraints are equations.`), `${co(p.A[0][0], "y₁")} + ${co(p.A[1][0], "y₂")} = ${p.c[0]}`, `${co(p.A[0][1], "y₁")} + ${co(p.A[1][1], "y₂")} = ${p.c[1]}`], `y${sub(i + 1)}`, () => sensitivity(p.m).y[i].value);
  }),
  G("slackness", "Çıkarım doğru mu?", "Is the conclusion right?", claims([
    ["Kısıtta boşluk varsa gölge fiyatı 0'dır.", "If a constraint has slack, its shadow price is 0.", true, "yᵢ · boşluk = 0.", "yᵢ · slack = 0."],
    ["Gölge fiyat 0 ise kısıtta boşluk vardır.", "If the shadow price is 0, the constraint has slack.", false, "İkisi birden 0 olabilir.", "Both may be 0."],
    ["x₂ > 0 ise dualin 2. kısıtı eşitliktir.", "If x₂ > 0, dual constraint 2 is an equation.", true, "x₂ · (dual boşluk) = 0.", "x₂ · (dual slack) = 0."],
    ["Dualin 1. kısıtında boşluk varsa x₁ = 0'dır.", "If dual constraint 1 has slack, x₁ = 0.", true, "Kaynaklarının değerini karşılamayan ürün üretilmez.", "A product that does not earn the value of its resources is not made."],
    ["Uygun olmayan bir x ile de tümler gevşeklik en iyiliği kanıtlar.", "Complementary slackness proves optimality for an infeasible x too.", false, "İki çözümün de uygun olması gerekir.", "Both solutions must be feasible."],
    ["y₁ > 0 ise 1. kaynağın tümü kullanılmıştır.", "If y₁ > 0, resource 1 is used up.", true, "Değerli olan kaynakta boşluk kalmaz.", "A valuable resource has no slack."],
  ])),
  // ---- 26 dual simplex
  G("dual-simplex", "Pivotu seçin", "Choose the pivot", (r) => {
    for (;;) {
      const z = [r.num(1, 9, 1), r.num(1, 9, 1), r.num(1, 9, 1)], A = [0, 1].map(() => [r.num(-4, 3, 1), r.num(-4, 3, 1), r.num(-4, 3, 1)]), b = [r.num(-9, 6, 1), r.num(-9, 6, 1)]; if (b[0] === b[1] || Math.min(...b) >= 0) continue;
      const i = b[0] < b[1] ? 0 : 1, q = z.map((v, j) => (A[i][j] < 0 ? v / -A[i][j] : Infinity)), lo = Math.min(...q); if (!Number.isFinite(lo) || q.filter((v) => v === lo).length > 1 || q.filter(Number.isFinite).length < 2) continue;
      const j = q.indexOf(lo), line = (k, l) => t(`s${sub(k + 1)} çıkar, x${sub(l + 1)} girer`, `s${sub(k + 1)} leaves, x${sub(l + 1)} enters`), neat = (v) => String(v).replace("-", "−"), all = [0, 1].flatMap((k) => [0, 1, 2].map((l) => line(k, l)));
      return choose(r, T("En büyükleme, dual simplex. Sıradaki pivot?", "Maximising, dual simplex. The next pivot?"), grid(["", "x₁", "x₂", "x₃", "s₁", "s₂", t("sağ", "rhs")], [["z", ...z, 0, 0, 0], ["s₁", ...A[0], 1, 0, b[0]], ["s₂", ...A[1], 0, 1, b[1]]].map((x) => x.map(neat))), line(i, j), all, [t(`En negatif sağ taraf ${neat(b[i])}: s${sub(i + 1)} çıkar.`, `Most negative right side ${neat(b[i])}: s${sub(i + 1)} leaves.`), z.map((v, k) => (A[i][k] < 0 ? `x${sub(k + 1)}: ${v}/${-A[i][k]} = ${n4(v / -A[i][k])}` : "")).filter(Boolean).join(", ")]);
    }
  }),
  G("dual-simplex", "Yeni kısıttan sonra", "After a new constraint", (r) => {
    for (;;) {
      const p = plan(r), lim = p.x[1] - 1, m = { ...p.m, rows: [...p.m.rows, lp("max", [1, 1], [[[0, 1], "<=", lim]]).rows[0]] }, s = solve(m); if (s.status !== "optimal" || s.z.value >= p.z || isZero(s.x[0])) continue;
      return value(t(`Modelin en iyisi ${pt(p.x)}, z = ${p.z}. Şimdi x₂ ≤ ${lim} ekleniyor. Yeni z?`, `The optimum of the model is ${pt(p.x)}, z = ${p.z}. Now x₂ ≤ ${lim} is added. The new z?`), show(p.m), s.z, [T("Kısıt bozuldu; dual simplex bir pivotla yeni köşeye gider: x₂ sınırda.", "The constraint is violated; the dual simplex method moves to the new corner: x₂ is at its limit."), t(`Yeni çözüm x = ${pt(s.x)}`, `New solution x = ${pt(s.x)}`)], `${p.c[0]}·${say(s.x[0])} + ${p.c[1]}·${say(s.x[1])}`, () => best(m));
    }
  }),
  // ---- 27 economics
  G("economics", "Teklif kabul edilir mi?", "Accept the offer?", (r) => {
    const y = r.num(5, 30, 1), up = r.num(10, 40, 5), n = r.num(2, up, 1), price = y + r.pick([-4, -3, -2, 2, 3, 4]), gain = n * (y - price);
    return value(t(`Bir kaynağın gölge fiyatı ${y} TL, izin verilen artış ${up} birim. Biri ${n} birimi tanesi ${price} TL'den satıyor (bu maliyet kârlarda yok). Hepsini alırsanız net kazancınız kaç TL? (Zarar negatif.)`, `The shadow price of a resource is ${y} TL and the allowable increase ${up} units. Someone sells ${n} units at ${price} TL each (this cost is not in the profits). What is your net gain in TL if you buy them all? (A loss is negative.)`), undefined, gain, [t(`${n} ≤ ${up}: gölge fiyat geçerli.`, `${n} ≤ ${up}: the shadow price is valid.`)], `${n}·(${y} − ${price})`, () => n * y - n * price, "TL");
  }),
  G("economics", "Dualin dili", "The language of the dual", facts([
    ["Üretim modelinde yᵢ'nin birimi?", "The unit of yᵢ in a production model?", ["TL / birim kaynak", "TL per unit of resource"], [["birim ürün / TL", "units of product per TL"], ["TL", "TL"], ["birim kaynak / birim ürün", "units of resource per unit of product"]], "Amacın birimi bölü kısıtın birimi.", "Unit of the objective over unit of the constraint."],
    ["Kaynakları satın almak isteyenin amacı?", "The objective of someone who wants to buy the resources?", ["toplam ödemeyi en küçüklemek", "minimise the total payment"], [["toplam ödemeyi en büyüklemek", "maximise the total payment"], ["üretimi en büyüklemek", "maximise production"], ["ürün fiyatını en küçüklemek", "minimise the product price"]], "min b·y.", "min b·y."],
    ["Alıcının önerdiği fiyatların sağlaması gereken?", "What must the prices offered by the buyer satisfy?", ["her ürünün kaynakları en az o ürünün kârını getirmeli", "the resources of each product must fetch at least its profit"], [["her kaynağın fiyatı eşit olmalı", "all resources must cost the same"], ["fiyatlar maliyetin altında kalmalı", "the prices must stay below cost"], ["toplam ödeme kârı aşmalı", "the payment must exceed the profit"]], "Yoksa satıcı kendi üretir: Aᵀy ≥ c.", "Otherwise the seller would produce: Aᵀy ≥ c."],
    ["Beslenme modelinin dualinde değişkenler?", "The variables in the dual of a diet model?", ["besin ögelerinin birim fiyatları", "unit prices of the nutrients"], [["yiyeceklerin miktarları", "amounts of the foods"], ["yiyeceklerin fiyatları", "prices of the foods"], ["kalorilerin toplamı", "the total of calories"]], "Her gereksinime bir fiyat.", "One price per requirement."],
    ["Bir kaynağın bir kısmı artıyor. Fiyatı?", "Some of a resource is left over. Its price?", "0", [["alış fiyatı", "its purchase price"], ["pozitif", "positive"], ["en büyük kâr kadar", "the largest profit"]], "Bol olanın değeri yok: tümler gevşeklik.", "What is plentiful has no value: complementary slackness."],
    ["Kısıt saat yerine dakikayla yazılırsa gölge fiyat?", "If a constraint is written in minutes instead of hours, its shadow price …", ["60'a bölünür", "is divided by 60"], [["60 ile çarpılır", "is multiplied by 60"], ["değişmez", "does not change"], ["işaret değiştirir", "changes sign"]], "Bir dakika, bir saatin altmışta biri değerindedir.", "A minute is worth one sixtieth of an hour."],
  ])),
];

/** The corner after right side i grows by 1 */
function solveTwo(p, i) { const b = p.b.map((v, k) => v + (k === i ? 1 : 0)); return [new Frac(b[0] * p.A[1][1] - p.A[0][1] * b[1], p.d), new Frac(p.A[0][0] * b[1] - b[0] * p.A[1][0], p.d)]; }
export const DRILLS = TYPES;
