// The question types of the practice generator. The answer comes from the formula of the solution; `check` works the same number
// out another way (a sum over all cases, an integral, the distribution itself), and the tests compare the two.
import { t } from "../../shared/js/ui.js";
import { G, shuffle, choose as oneOf } from "../../shared/js/questions.js";
import { fmt } from "../../shared/js/stats/plot.js";
import * as D from "../../shared/js/stats/dist.js";
import { choose as C, factorial, integral, Phi } from "../../shared/js/stats/num.js";
import { mean, meanTest, variance } from "./lib/infer.js";

const n4 = (x) => fmt(x, 4), n3 = (x) => fmt(x, 3), T = (tr, en) => t(tr, en);
const gcd = (a, b) => (b ? gcd(b, a % b) : a), fr = (a, b) => { const g = gcd(a, b); return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`; };
/** A probability; the last step is work = answer. */
const prob = (q, answer, steps, work, check) => ({ q, answer, unit: "", tol: 0.02, tolAbs: 0.0006, steps: [...steps, `${work} = ${n4(answer)}`], check });
const value = (q, answer, steps, work, check, unit = "") => ({ q, answer, unit, tol: Math.abs(answer) < 40 ? 0.015 : 0.4 / Math.abs(answer), tolAbs: 0.0006, steps: [...steps, `${work} = ${fmt(answer, Math.abs(answer) >= 100 ? 5 : 4)}${unit ? ` ${unit}` : ""}`], check });
const whole = (q, answer, steps, work, check) => ({ q, answer, unit: "", tol: 0, steps: [...steps, `${work} = ${answer}`], check });
const choose = (r, q, right, wrong, steps) => oneOf(r, q, undefined, right, wrong, steps);
/** Facts: [question tr, en, right, wrong options, why tr, why en]; an option is a string or [tr, en]. */
const facts = (rows, ask = "", askE = "") => (r) => { const [q, e, right, wrong, why, whyE] = r.pick(rows), say = (o) => (Array.isArray(o) ? t(...o) : o); return choose(r, t(`${q} ${ask}`, `${e} ${askE}`).trim(), say(right), wrong.map(say), [t(why, whyE)]); };
const claims = (rows) => (r) => { const [q, e, yes, why, whyE] = r.pick(rows), o = [T("doğru", "true"), T("yanlış", "false")]; return { q: t(`Doğru mu? ${q}`, `True or false? ${e}`), options: o, answer: yes ? 0 : 1, steps: [t(why, whyE), yes ? o[0] : o[1]] }; };
const sum = (a, b, f) => { let s = 0; for (let i = a; i <= b; i++) s += f(i); return s; };
const PEOPLE = [["Ada", "Bora"], ["Ece", "Mert"], ["Deniz", "Can"], ["Zeynep", "Kaan"]];
const pct = (p) => t(`%${n3(100 * p)}`, `${n3(100 * p)}%`);
/** Standardising, written out. */
const cap = (x) => x[0].toLocaleUpperCase("tr") + x.slice(1), zs = (x, m, s) => (x - m) / s;

export const DRILLS = [
  // ---- 1 events
  G("events", "Birleşimin olasılığı", "The probability of a union", (r) => {
    const a = r.num(0.3, 0.6, 0.05), b = r.num(0.25, 0.55, 0.05), c = r.num(0.05, Math.min(a, b) - 0.05, 0.05), k = r.num(0, 3, 1), u = a + b - c;
    const [tr, en, x, w] = [["en az birinin", "at least one of them", u, `${n3(a)} + ${n3(b)} − ${n3(c)}`], ["hiçbirinin", "neither", 1 - u, `1 − ${n3(u)}`], ["yalnız A'nın", "only A", a - c, `${n3(a)} − ${n3(c)}`], ["tam olarak birinin", "exactly one", a + b - 2 * c, `${n3(a)} + ${n3(b)} − 2·${n3(c)}`]][k];
    return prob(t(`P(A) = ${n3(a)}, P(B) = ${n3(b)}, P(A ∩ B) = ${n3(c)}. A ile B'den ${tr} gerçekleşme olasılığı?`, `P(A) = ${n3(a)}, P(B) = ${n3(b)}, P(A ∩ B) = ${n3(c)}. The probability of ${en} of A and B?`), x, [T("Venn şemasını dört parçaya ayırın: yalnız A, yalnız B, ikisi, hiçbiri.", "Split the Venn diagram into four parts: only A, only B, both, neither.")], w, () => { const parts = [a - c, c, b - c, 1 - u]; return [parts[0] + parts[1] + parts[2], parts[3], parts[0], parts[0] + parts[2]][k]; });
  }),
  G("events", "İki zar", "Two dice", (r) => {
    const s = r.num(3, 11, 1), k = r.pick(["eq", "le", "ge", "diff"]), d = r.num(1, 4, 1), test = { eq: (i, j) => i + j === s, le: (i, j) => i + j <= s, ge: (i, j) => i + j >= s, diff: (i, j) => Math.abs(i - j) === d }[k], cnt = sum(1, 6, (i) => sum(1, 6, (j) => +test(i, j)));
    const say = { eq: [`toplam ${s}`, `the sum is ${s}`], le: [`toplam en çok ${s}`, `the sum is at most ${s}`], ge: [`toplam en az ${s}`, `the sum is at least ${s}`], diff: [`iki sayının farkı ${d}`, `the two numbers differ by ${d}`] }[k];
    return prob(t(`İki zar atılıyor. ${cap(say[0])} olma olasılığı?`, `Two dice are thrown. The probability that ${say[1]}?`), cnt / 36, [T("36 sıralı çift eşit olasıdır; uygun olanları tek tek sayın.", "The 36 ordered pairs are equally likely; count the good ones."), t(`Uygun çift: ${cnt}`, `Good pairs: ${cnt}`)], `${cnt}/36`, k === "diff" ? () => (2 * (6 - d)) / 36 : undefined);
  }),
  G("events", "Aksiyomlardan", "From the axioms", claims([
    ["A ⊂ B ise P(A) ≤ P(B).", "If A ⊂ B, then P(A) ≤ P(B).", true, "B = A ∪ (B \\ A), ayrık; P(B) = P(A) + P(B \\ A).", "B = A ∪ (B \\ A), disjoint; P(B) = P(A) + P(B \\ A)."],
    ["P(A ∪ B) = P(A) + P(B) her zaman geçerlidir.", "P(A ∪ B) = P(A) + P(B) always holds.", false, "Yalnız A ve B ayrıkken; yoksa kesişim iki kez sayılır.", "Only when A and B are disjoint; otherwise the intersection counts twice."],
    ["P(A) = 0 ise A boş kümedir.", "If P(A) = 0, then A is the empty set.", false, "Düzgün [0, 1]'de tek bir noktanın olasılığı 0'dır ama nokta boş küme değildir.", "On a uniform [0, 1] a single point has probability 0 but is not empty."],
    ["P(A) + P(B) > 1 ise A ve B ayrık olamaz.", "If P(A) + P(B) > 1, A and B cannot be disjoint.", true, "Ayrık olsalardı P(A ∪ B) 1'i aşardı.", "If they were, P(A ∪ B) would exceed 1."],
    ["A ve B ayrıksa Aᶜ ve Bᶜ de ayrıktır.", "If A and B are disjoint, so are Aᶜ and Bᶜ.", false, "İkisinin de dışında kalan sonuçlar her iki tümleyendedir.", "Outcomes outside both lie in both complements."],
    ["P(A ∩ B) ≥ P(A) + P(B) − 1.", "P(A ∩ B) ≥ P(A) + P(B) − 1.", true, "P(A ∪ B) ≤ 1'i içerme–dışlamaya yazın.", "Put P(A ∪ B) ≤ 1 into inclusion–exclusion."],
  ])),
  // ---- 2 counting
  G("counting", "Hangi sayma?", "Which way of counting?", (r) => {
    const n = r.num(6, 12, 1), k = r.num(2, 4, 1), i = r.num(0, 2, 1), [tr, en, x, w, why, whyE] = [
      [`${n} kişiden başkan, yardımcı… gibi ${k} farklı göreve birer kişi kaç yolla seçilir?`, `In how many ways can ${k} different posts be filled from ${n} people, one person each?`, factorial(n) / factorial(n - k), `${n}!/${n - k}!`, "Sıra önemli, tekrar yok.", "Order matters, no repetition."],
      [`${n} kişiden ${k} kişilik bir ekip kaç yolla seçilir?`, `In how many ways can a team of ${k} be chosen from ${n} people?`, C(n, k), `C(${n}, ${k})`, "Sıra önemsiz, tekrar yok.", "Order does not matter, no repetition."],
      [`${n} harfli bir alfabeden ${k} harfli kaç parola yazılır (tekrar serbest)?`, `How many passwords of ${k} letters are there over an alphabet of ${n} letters (repetition allowed)?`, n ** k, `${n}^${k}`, "Sıra önemli, tekrar var.", "Order matters, repetition allowed."]][i];
    return whole(t(tr, en), Math.round(x), [t(why, whyE)], w, () => { let c = 0; const go = (chosen, from) => { if (chosen.length === k) { c++; return; } for (let a = i === 1 ? from : 0; a < n; a++) if (i === 2 || !chosen.includes(a)) go([...chosen, a], a + 1); }; go([], 0); return c; });
  }),
  G("counting", "Hepsi farklı mı?", "All different?", (r) => {
    const [d, tr, en] = r.pick([[7, "haftanın günü", "day of the week"], [12, "doğum ayı", "month of birth"], [10, "telefon numarasının son rakamı", "last digit of the phone number"]]), k = r.num(3, 5, 1), all = Array.from({ length: k }, (_, i) => (d - i) / d).reduce((a, b) => a * b, 1), same = r.pick([0, 1]), falls = `${Array.from({ length: k }, (_, i) => d - i).join("·")}/${d}^${k}`;
    return prob(t(`${k} kişi için ${tr}, ${d} değerden eşit olasılıkla biri. ${same ? "En az ikisinin aynı" : "Hepsinin farklı"} olma olasılığı?`, `For ${k} people the ${en} is one of ${d} equally likely values. The probability that ${same ? "at least two agree" : "all differ"}?`), same ? 1 - all : all, [T("Hepsi farklı: birinci serbest, ikinci için bir değer eksik, …", "All different: the first is free, the second has one value fewer, …"), ...(same ? [`${falls} = ${n4(all)}`] : [])], same ? `1 − ${n4(all)}` : falls, () => { let c = 0; for (let m = 0; m < d ** k; m++) { const s = new Set(); let q = m; for (let i = 0; i < k; i++) { s.add(q % d); q = Math.floor(q / d); } if (s.size === k) c++; } return same ? 1 - c / d ** k : c / d ** k; });
  }),
  G("counting", "Gruplara dağıtmak", "Splitting into groups", (r) => {
    const a = r.num(2, 4, 1), b = r.num(2, 3, 1), c = r.num(1, 3, 1), n = a + b + c, x = factorial(n) / factorial(a) / factorial(b) / factorial(c);
    return whole(t(`${n} öğrenci; A odasına ${a}, B'ye ${b}, C'ye ${c} kişi olmak üzere kaç yolla yerleştirilir?`, `In how many ways can ${n} students be put into rooms A, B and C with ${a}, ${b} and ${c} places?`), Math.round(x), [T("Önce A'yı, kalanlardan B'yi seçin; C kendiliğinden kalır.", "Choose A first, B from the rest; C is what remains."), `C(${n}, ${a}) · C(${n - a}, ${b})`], `${n}!/(${a}!·${b}!·${c}!)`, () => C(n, a) * C(n - a, b));
  }),
  // ---- 3 conditional
  G("conditional", "Tanımdan", "From the definition", (r) => {
    const a = r.num(10, 40, 5), b = r.num(10, 40, 5), c = r.num(5, 30, 5), d = r.num(10, 40, 5), k = r.num(0, 2, 1), [tr, en, x, w] = [["Seçilen kişi spor yapıyorsa gözlüklü olma olasılığı?", "Given that the person does sport, the probability of glasses?", a / (a + b), `${a}/(${a} + ${b})`], ["Seçilen kişi gözlüklüyse spor yapıyor olma olasılığı?", "Given glasses, the probability that the person does sport?", a / (a + c), `${a}/(${a} + ${c})`], ["Seçilen kişi spor yapmıyorsa gözlüksüz olma olasılığı?", "Given no sport, the probability of no glasses?", d / (c + d), `${d}/(${c} + ${d})`]][k];
    return prob(t(`Bir grupta: spor yapan gözlüklü ${a}, spor yapan gözlüksüz ${b}, yapmayan gözlüklü ${c}, yapmayan gözlüksüz ${d} kişi. Rastgele biri seçiliyor. ${tr}`, `In a group ${a} do sport and wear glasses, ${b} do sport without glasses, ${c} wear glasses only, ${d} neither. One person is picked at random. ${en}`), x, [T("Koşul, örneklem uzayını küçültür: yalnız koşulu sağlayanları sayın.", "The condition shrinks the sample space: count only those who satisfy it.")], w, () => { const N = a + b + c + d; return [a / N / ((a + b) / N), a / N / ((a + c) / N), d / N / ((c + d) / N)][k]; });
  }),
  G("conditional", "Çarpma kuralı", "The product rule", (r) => {
    const w = r.num(4, 8, 1), b = r.num(3, 6, 1), N = w + b, k = r.num(0, 2, 1), [tr, en, x, s] = [["ikisinin de beyaz", "both are white", (w / N) * ((w - 1) / (N - 1)), `${w}/${N} · ${w - 1}/${N - 1}`], ["ikisinin farklı renkte", "they have different colours", (2 * w * b) / (N * (N - 1)), `2 · ${w}/${N} · ${b}/${N - 1}`], ["ikincinin siyah", "the second is black", b / N, `${b}/${N}`]][k];
    return prob(t(`Kutuda ${w} beyaz, ${b} siyah top var. Geri koymadan iki top çekiliyor. ${cap(tr)} olma olasılığı?`, `A box holds ${w} white and ${b} black balls. Two are drawn without replacement. The probability that ${en}?`), x, [T("Ağacı çizin; dal boyunca çarpın, dallar arasında toplayın.", "Draw the tree; multiply along a branch, add across branches."), ...(k === 2 ? [`${w}/${N} · ${b}/${N - 1} + ${b}/${N} · ${b - 1}/${N - 1}`] : [])], s, () => { let c = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) c += [i < w && j < w, i < w !== j < w, j >= w][k]; return c / (N * (N - 1)); });
  }),
  G("conditional", "İki zar, bir ipucu", "Two dice, one hint", (r) => {
    const s = r.num(5, 9, 1), v = r.num(Math.max(1, s - 6), Math.min(6, s - 1), 1), pairs = []; for (let i = 1; i <= 6; i++) if (s - i >= 1 && s - i <= 6) pairs.push([i, s - i]);
    const good = pairs.filter((p) => p.includes(v)).length;
    return prob(t(`İki zar atıldı ve toplamın ${s} olduğu söylendi. Zarlardan en az birinin ${v} olma olasılığı?`, `Two dice were thrown and you are told that the sum is ${s}. The probability that at least one of them shows ${v}?`), good / pairs.length, [`${T("Koşullu uzay", "The reduced space")}: ${pairs.map((p) => `(${p})`).join(" ")}`, t(`İçinde ${v} olan: ${good}`, `Containing ${v}: ${good}`)], `${good}/${pairs.length}`, () => { let a = 0, b = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === s) { b++; if (i === v || j === v) a++; } return a / b; });
  }),
  // ---- 4 bayes
  G("bayes", "Üç kaynak, bir hata", "Three sources, one defect", (r) => {
    const [p1, p2, p3] = r.pick([[0.5, 0.3, 0.2], [0.4, 0.35, 0.25], [0.6, 0.3, 0.1], [0.45, 0.35, 0.2]]), q = [r.num(1, 5, 1), r.num(2, 6, 1), r.num(4, 9, 1)].map((x) => x / 100), tot = p1 * q[0] + p2 * q[1] + p3 * q[2], back = r.pick([0, 1]), i = r.num(0, 2, 1), P = [p1, p2, p3];
    const parts = P.map((p, j) => `${n3(p)}·${n3(q[j])}`).join(" + ");
    return prob(t(`Parçaların ${P.map((p, j) => `${pct(p)} kadarı ${"ABC"[j]}`).join(", ")} makinesinden geliyor; hata oranları ${q.map(pct).join(", ")}. ${back ? `Hatalı bir parçanın ${"ABC"[i]} makinesinden gelmiş olma olasılığı?` : "Rastgele bir parçanın hatalı olma olasılığı?"}`, `${P.map((p, j) => `${pct(p)} of the parts come from machine ${"ABC"[j]}`).join(", ")}; the defect rates are ${q.map(pct).join(", ")}. ${back ? `The probability that a defective part came from ${"ABC"[i]}?` : "The probability that a random part is defective?"}`), back ? (P[i] * q[i]) / tot : tot, back ? [`P(${T("hatalı", "defective")}) = ${parts} = ${n4(tot)}`] : [T("Toplam olasılık: her kaynağın payı × hata oranı.", "Total probability: share × defect rate of each source.")], back ? `${n3(P[i])}·${n3(q[i])} / ${n4(tot)}` : parts, () => { const N = 1e6, bad = P.map((p, j) => p * N * q[j]); return back ? bad[i] / (bad[0] + bad[1] + bad[2]) : (bad[0] + bad[1] + bad[2]) / N; });
  }),
  G("bayes", "Test pozitif", "The test is positive", (r) => {
    const p = r.pick([0.005, 0.01, 0.02, 0.05, 0.1]), se = r.num(0.9, 0.99, 0.01), fp = r.num(0.02, 0.1, 0.01), a = p * se, b = (1 - p) * fp, [tr, en] = r.pick([["hastalığın", "a disease"], ["bir arızanın", "a fault"], ["zararlı yazılımın", "malware"]]);
    return prob(t(`Bir ${tr.replace("bir ", "")} görülme oranı ${pct(p)}. Test, varken ${pct(se)}, yokken ${pct(fp)} olasılıkla pozitif. Test pozitifse gerçekten var olma olasılığı?`, `The rate of ${en} is ${pct(p)}. The test is positive with probability ${pct(se)} if it is there and ${pct(fp)} if not. Given a positive test, the probability that it is there?`), a / (a + b), [t(`Var ve pozitif: ${n3(p)}·${n3(se)} = ${n4(a)}`, `There and positive: ${n3(p)}·${n3(se)} = ${n4(a)}`), t(`Yok ama pozitif: ${n3(1 - p)}·${n3(fp)} = ${n4(b)}`, `Not there but positive: ${n3(1 - p)}·${n3(fp)} = ${n4(b)}`)], `${n4(a)}/(${n4(a)} + ${n4(b)})`, () => 1 / (1 + ((1 - p) / p) * (fp / se)));
  }),
  G("bayes", "Hangi para?", "Which coin?", (r) => {
    const q = r.pick([0.6, 0.7, 0.75, 0.8, 0.9]), n = r.num(2, 4, 1), a = q ** n, b = 0.5 ** n;
    return prob(t(`Biri dürüst, öbürü ${n3(q)} olasılıkla tura gelen iki paradan rastgele biri seçilip ${n} kez atılıyor; hepsi tura. Seçilen paranın hileli olma olasılığı?`, `One of two coins is chosen at random, one fair and one with P(heads) = ${n3(q)}, and tossed ${n} times: all heads. The probability that it is the biased one?`), a / (a + b), [t(`Olabilirlikler: hileli ${n3(q)}^${n} = ${n4(a)}, dürüst ${n3(0.5)}^${n} = ${n4(b)}. Önseller eşit, sadeleşir.`, `Likelihoods: biased ${n3(q)}^${n} = ${n4(a)}, fair ${n3(0.5)}^${n} = ${n4(b)}. The priors are equal and cancel.`)], `${n4(a)}/(${n4(a)} + ${n4(b)})`, () => { let x = 0.5; for (let i = 0; i < n; i++) x = (x * q) / (x * q + (1 - x) * 0.5); return x; });
  }),
  // ---- 5 independence
  G("independence", "Seri ve paralel", "Series and parallel", (r) => {
    const p = r.num(0.7, 0.95, 0.05), q = r.num(0.6, 0.9, 0.05), k = r.num(0, 2, 1), par = 1 - (1 - q) ** 2, [tr, en, x, w] = [[`p = ${n3(p)} olan bir parça ile, her biri ${n3(q)} olan iki paralel parça seri bağlı`, `a part with p = ${n3(p)} in series with two parallel parts of ${n3(q)} each`, p * par, `${n3(p)}·${n4(par)}`], [`her biri ${n3(q)} olan üç parça paralel bağlı`, `three parts of ${n3(q)} each in parallel`, 1 - (1 - q) ** 3, `1 − ${n3(1 - q)}^3`], [`her biri ${n3(p)} olan ${3} parça seri bağlı`, `three parts of ${n3(p)} each in series`, p ** 3, `${n3(p)}^3`]][k];
    return prob(t(`Bağımsız parçalar: ${tr}. Sistemin çalışma olasılığı?`, `Independent parts: ${en}. The probability that the system works?`), x, [T("Seri: çalışma olasılıklarını çarpın. Paralel: bozulma olasılıklarını çarpıp 1'den çıkarın.", "In series multiply the working probabilities; in parallel multiply the failure probabilities and subtract from 1."), ...(k ? [] : [`1 − ${n3(1 - q)}² = ${n4(par)}`])], w, () => { const P = k === 0 ? [p, q, q] : Array(3).fill(k === 1 ? q : p), ok = [(a) => a[0] && (a[1] || a[2]), (a) => a.some(Boolean), (a) => a.every(Boolean)][k]; return sum(0, 7, (m) => { const a = P.map((_, i) => (m >> i) & 1); return ok(a) ? a.reduce((s, on, i) => s * (on ? P[i] : 1 - P[i]), 1) : 0; }); });
  }),
  G("independence", "En az bir kez", "At least once", (r) => {
    const p = r.pick([0.02, 0.05, 0.1, 0.15, 0.2, 0.25]), back = r.pick([0, 1]), goal = r.pick([0.9, 0.95, 0.99]), n = r.num(3, 12, 1);
    if (!back) return prob(t(`Bir denemenin başarı olasılığı ${n3(p)}; denemeler bağımsız. ${n} denemede en az bir başarı olasılığı?`, `A trial succeeds with probability ${n3(p)}, independently. The probability of at least one success in ${n} trials?`), 1 - (1 - p) ** n, [T("Tümleyen: hiç başarı yok.", "The complement: no success at all.")], `1 − ${n3(1 - p)}^${n}`, () => 1 - D.binomial(n, p).p(0));
    const m = Math.ceil(Math.log(1 - goal) / Math.log(1 - p));
    return whole(t(`Başarı olasılığı ${n3(p)}. En az bir başarı olasılığının en az ${n3(goal)} olması için en az kaç bağımsız deneme gerekir?`, `The success probability is ${n3(p)}. How many independent trials are needed for the probability of at least one success to be at least ${n3(goal)}?`), m, [`1 − ${n3(1 - p)}^n ≥ ${n3(goal)}`, `n ≥ ln(${n3(1 - goal)})/ln(${n3(1 - p)}) = ${n4(Math.log(1 - goal) / Math.log(1 - p))}`], "n", () => { let k = 1; while (1 - (1 - p) ** k < goal) k++; return k; });
  }),
  G("independence", "Bağımsız mı?", "Independent?", (r) => {
    const a = r.pick([0.2, 0.3, 0.4, 0.5]), b = r.pick([0.3, 0.4, 0.5, 0.6]), yes = r.pick([true, false]), c = yes ? a * b : r.pick([a * b + 0.05, a * b - 0.04]);
    return { q: t(`P(A) = ${n3(a)}, P(B) = ${n3(b)}, P(A ∪ B) = ${n4(a + b - c)}. A ve B bağımsız mı?`, `P(A) = ${n3(a)}, P(B) = ${n3(b)}, P(A ∪ B) = ${n4(a + b - c)}. Are A and B independent?`), options: [T("evet", "yes"), T("hayır", "no")], answer: yes ? 0 : 1, steps: [`P(A ∩ B) = ${n3(a)} + ${n3(b)} − ${n4(a + b - c)} = ${n4(c)}`, `P(A)·P(B) = ${n4(a * b)}`, yes ? T("Eşit: evet.", "Equal: yes.") : T("Eşit değil: hayır.", "Not equal: no.")] };
  }),
  // ---- 6 random variables
  G("random-variables", "Eksik olasılık", "The missing probability", (r) => {
    const w = r.pick([[1, 2, 3], [1, 2, 3, 4], [2, 1, 1, 2], [1, 4, 9], [3, 2, 1], [1, 3, 1], [4, 3, 2, 1]]), s = w.reduce((a, b) => a + b), k = r.num(0, w.length - 2, 1), le = r.pick([0, 1]), x = w.slice(0, k + 1).reduce((a, b) => a + b);
    return prob(t(`X, ${w.map((_, i) => i + 1).join(", ")} değerlerini sırasıyla ${w.map((a) => (a === 1 ? "c" : `${a}c`)).join(", ")} olasılıklarıyla alıyor. P(X ${le ? "≤" : ">"} ${k + 1})?`, `X takes ${w.map((_, i) => i + 1).join(", ")} with probabilities ${w.map((a) => (a === 1 ? "c" : `${a}c`)).join(", ")}. P(X ${le ? "≤" : ">"} ${k + 1})?`), le ? x / s : 1 - x / s, [`${s}c = 1, c = 1/${s}`], le ? `${x}/${s}` : `${s - x}/${s}`);
  }),
  G("random-variables", "CDF'den oku", "Read it off the CDF", (r) => {
    const cuts = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort((a, b) => a - b).map((x) => x / 10), xs = [r.num(-2, 0, 1), r.num(1, 2, 1), r.num(3, 4, 1), r.num(5, 7, 1)], F = [...cuts, 1], i = r.num(1, 3, 1), k = r.pick(["eq", "gt", "between"]);
    const p = F[i] - F[i - 1], [ask, x, w] = { eq: [`P(X = ${xs[i]})`, p, `${n3(F[i])} − ${n3(F[i - 1])}`], gt: [`P(X > ${xs[i - 1]})`, 1 - F[i - 1], `1 − ${n3(F[i - 1])}`], between: [`P(${xs[0]} < X ≤ ${xs[i]})`, F[i] - F[0], `${n3(F[i])} − ${n3(F[0])}`] }[k];
    return prob(t(`F bir basamak fonksiyonu: x < ${xs[0]} iken 0; ${xs.map((v, j) => `x ≥ ${v} iken ${n3(F[j])}`).join("; ")} (hep son koşul geçerli). ${ask}?`, `F is a step function: 0 for x < ${xs[0]}; ${xs.map((v, j) => `${n3(F[j])} for x ≥ ${v}`).join("; ")} (the last condition that holds counts). ${ask}?`).replaceAll("-", "−"), x, [T("Sıçramanın boyu, o değerin olasılığıdır; F(b) − F(a) = P(a < X ≤ b).", "The size of a jump is the probability of that value; F(b) − F(a) = P(a < X ≤ b).")], w);
  }),
  G("random-variables", "Y = g(X)", "Y = g(X)", (r) => {
    const w = [r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1)], xs = [-2, -1, 0, 1, 2], s = w.reduce((a, b) => a + b), [name, g, y] = r.pick([["X²", (x) => x * x, r.pick([1, 4])], ["|X|", Math.abs, r.pick([1, 2])], ["|X − 1|", (x) => Math.abs(x - 1), 1]]), good = xs.filter((x) => g(x) === y);
    return prob(t(`X = −2, −1, 0, 1, 2 değerlerinin olasılıkları ${w.map((a) => `${a}/${s}`).join(", ")}. Y = ${name} ise P(Y = ${y})?`, `X = −2, −1, 0, 1, 2 have probabilities ${w.map((a) => `${a}/${s}`).join(", ")}. If Y = ${name}, P(Y = ${y})?`), good.reduce((a, x) => a + w[x + 2], 0) / s, [t(`Y = ${y} veren x'ler: ${good.join(", ")}`, `The x giving Y = ${y}: ${good.join(", ")}`).replaceAll("-", "−")], good.map((x) => `${w[x + 2]}/${s}`).join(" + "));
  }),
  // ---- 7 expectation
  G("expectation", "Oyun adil mi?", "Is the game fair?", (r) => {
    const win = r.num(10, 40, 5), p = r.num(1, 4, 1), cost = r.num(2, 10, 1), n = r.pick([8, 10, 12]), small = r.num(1, 6, 1), q = r.num(2, 4, 1), e = (p * win + q * small) / n - cost;
    return value(t(`${n} eşit dilimli çarkta ${p} dilim ${win} TL, ${q} dilim ${small} TL kazandırıyor, gerisi boş. Bir çevirme ${cost} TL. Net kazancın beklenen değeri?`, `A wheel has ${n} equal sectors: ${p} pay ${win}, ${q} pay ${small}, the rest nothing. One spin costs ${cost}. The expected net gain?`), e, [T("Beklenen ödeme eksi ücret.", "The expected payment minus the price.")], `${p}/${n}·${win} + ${q}/${n}·${small} − ${cost}`, () => sum(1, n, (i) => (i <= p ? win : i <= p + q ? small : 0) - cost) / n);
  }),
  G("expectation", "Doğrusallık", "Linearity", (r) => {
    const a = r.num(2, 5, 1), b = r.num(-6, 6, 1), c = r.num(-3, 3, 1) || 2, ex = r.num(1, 6, 0.5), ey = r.num(1, 6, 0.5), x = a * ex + c * ey + b;
    return value(t(`E[X] = ${n3(ex)}, E[Y] = ${n3(ey)} (X ile Y bağımlı olabilir). E[${a}X ${c < 0 ? "−" : "+"} ${Math.abs(c)}Y ${b < 0 ? "−" : "+"} ${Math.abs(b)}]?`, `E[X] = ${n3(ex)}, E[Y] = ${n3(ey)} (X and Y may be dependent). E[${a}X ${c < 0 ? "−" : "+"} ${Math.abs(c)}Y ${b < 0 ? "−" : "+"} ${Math.abs(b)}]?`), x, [T("Doğrusallık bağımsızlık istemez.", "Linearity needs no independence.")], `${a}·${n3(ex)} ${c < 0 ? "−" : "+"} ${Math.abs(c)}·${n3(ey)} ${b < 0 ? "−" : "+"} ${Math.abs(b)}`);
  }),
  G("expectation", "Göstergelerle", "With indicators", (r) => {
    const k = r.num(0, 2, 1), n = r.num(5, 12, 1), m = r.num(4, 10, 1), [tr, en, x, w, check] = [[`${n} top ${m} kutuya bağımsız ve düzgün dağılımlı atılıyor. Boş kutu sayısının beklenen değeri?`, `${n} balls are thrown independently and uniformly into ${m} boxes. The expected number of empty boxes?`, m * (1 - 1 / m) ** n, `${m}·(1 − 1/${m})^${n}`, () => { let d = [1]; for (let i = 0; i < n; i++) { const e = Array(d.length + 1).fill(0); d.forEach((p, j) => { e[j] += (p * j) / m; e[j + 1] += p * (1 - j / m); }); d = e; } return d.reduce((s, p, j) => s + p * (m - j), 0); }], [`${2 * n} kişi rastgele yuvarlak olmayan bir sıraya diziliyor; aralarında ${n} çift var. Eşiyle yan yana olan çiftlerin beklenen sayısı?`, `${2 * n} people, ${n} couples, line up at random in a row. The expected number of couples standing side by side?`, 1, `${n}·2·(${2 * n - 1})/(${2 * n}·${2 * n - 1})`, () => (n * (2 * n - 1)) / C(2 * n, 2)], [`Bir zar ${n} kez atılıyor. Hiç gelmeyen yüz sayısının beklenen değeri?`, `A die is thrown ${n} times. The expected number of faces that never show?`, 6 * (5 / 6) ** n, `6·(5/6)^${n}`, () => { let d = [1]; for (let i = 0; i < n; i++) { const e = Array(d.length + 1).fill(0); d.forEach((p, j) => { e[j] += (p * j) / 6; e[j + 1] += p * (1 - j / 6); }); d = e; } return d.reduce((s, p, j) => s + p * (6 - j), 0); }]][k];
    return value(t(tr.replace("yuvarlak olmayan ", ""), en), x, [T("Her kutu, çift ya da yüz için bir gösterge; beklenen değer, olasılıkların toplamı.", "One indicator per box, couple or face; the expectation is the sum of the probabilities.")], w, check);
  }),
  // ---- 8 variance
  G("variance", "Tablodan varyans", "Variance from a table", (r) => {
    const xs = [r.num(-2, 0, 1), r.num(1, 3, 1), r.num(4, 7, 1)], w = r.pick([[1, 2, 1], [1, 1, 2], [2, 2, 1], [5, 3, 2], [1, 3, 6]]), s = w.reduce((a, b) => a + b), m = xs.reduce((a, x, i) => a + x * w[i], 0) / s, m2 = xs.reduce((a, x, i) => a + x * x * w[i], 0) / s;
    return value(t(`X = ${xs.join(", ")} değerlerinin olasılıkları ${w.map((a) => fr(a, s)).join(", ")}. Var(X)?`, `X = ${xs.join(", ")} with probabilities ${w.map((a) => fr(a, s)).join(", ")}. Var(X)?`).replaceAll("-", "−"), m2 - m * m, [`E[X] = ${n4(m)}`, `E[X²] = ${n4(m2)}`], `${n4(m2)} − ${m < 0 ? `(${n4(m)})` : n4(m)}²`, () => xs.reduce((a, x, i) => a + (x - m) ** 2 * w[i], 0) / s);
  }),
  G("variance", "Ölçek değiştirmek", "Changing the scale", (r) => {
    const s = r.num(1, 6, 1), a = r.pick([-4, -3, -2, -1, 2, 3, 5]), b = r.num(1, 20, 1), sd = r.pick([0, 1]), x = sd ? Math.abs(a) * s : a * a * s * s;
    return value(t(`X'in standart sapması ${s}. Y = ${a}X + ${b} için ${sd ? "standart sapma" : "varyans"}?`, `X has standard deviation ${s}. The ${sd ? "standard deviation" : "variance"} of Y = ${a}X + ${b}?`).replace("= -", "= −").replace("−1X", "−X"), x, [T("Kaydırma yayılımı değiştirmez; çarpan varyansa karesiyle girer.", "A shift does not change the spread; the factor enters the variance squared.")], sd ? `|${a}|·${s}`.replace("-", "−") : `(${a})²·${s}²`.replace("-", "−"));
  }),
  G("variance", "E[X²] nereden?", "Where does E[X²] come from?", (r) => {
    const m = r.num(-5, 8, 1), v = r.num(1, 12, 1), c = r.num(1, 4, 1);
    return value(t(`E[X] = ${m}, Var(X) = ${v}. E[(X − ${c})²]?`, `E[X] = ${m}, Var(X) = ${v}. E[(X − ${c})²]?`).replace("= -", "= −"), v + (m - c) ** 2, [T("E[W²] = Var(W) + E[W]², W = X − c.", "E[W²] = Var(W) + E[W]² with W = X − c."), `Var(W) = ${v}, E[W] = ${m - c}`.replace("-", "−")], `${v} + (${m - c})²`.replace("(-", "(−"), () => v + m * m - 2 * c * m + c * c);
  }),
  // ---- 9 binomial
  G("binomial", "Binom olasılığı", "A binomial probability", (r) => {
    const n = r.num(5, 12, 1), p = r.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]), k = r.num(1, 3, 1), i = r.num(0, 2, 1), d = D.binomial(n, p), term = (j) => `C(${n}, ${j})·${n3(p)}^${j}·${n3(1 - p)}^${n - j}`, [tr, en] = r.pick([["Bir sorunun rastgele doğru işaretlenme", "A question is guessed right with"], ["Bir paketin kaybolma", "A packet is lost with"], ["Bir ziyaretçinin alışveriş yapma", "A visitor buys with"]]);
    const [q, e, x, w, chk] = [[`tam ${k} tanesinde`, `exactly ${k}`, d.p(k), term(k), () => d.cdf(k) - d.cdf(k - 1)], [`en çok ${k} tanesinde`, `at most ${k}`, sum(0, k, d.p), Array.from({ length: k + 1 }, (_, j) => n4(d.p(j))).join(" + "), () => 1 - sum(k + 1, n, d.p)], [`en az ${k} tanesinde`, `at least ${k}`, 1 - sum(0, k - 1, d.p), `1 − ${k === 1 ? n4(d.p(0)) : `(${Array.from({ length: k }, (_, j) => n4(d.p(j))).join(" + ")})`}`, () => sum(k, n, d.p)]][i];
    return prob(t(`${tr} olasılığı ${n3(p)}; ${n} bağımsız denemenin ${q} bunun gerçekleşme olasılığı?`, `${en} probability ${n3(p)}. The probability that this happens in ${e} of ${n} independent trials?`), x, [`X ~ Bin(${n}, ${n3(p)})`, ...(i ? [`P(X = k) = C(${n}, k)·${n3(p)}^k·${n3(1 - p)}^(n − k)`] : [])], w, chk);
  }),
  G("binomial", "Ortalamadan geriye", "Back from the mean", (r) => {
    const n = r.pick([10, 12, 15, 16, 20, 25]), p = r.pick([0.2, 0.25, 0.4, 0.5, 0.6]), m = n * p, v = m * (1 - p);
    return whole(t(`X binom dağılımlı, E[X] = ${n3(m)}, Var(X) = ${n4(v)}. n kaçtır?`, `X is binomial with E[X] = ${n3(m)} and Var(X) = ${n4(v)}. What is n?`), n, [`1 − p = Var/E = ${n4(v)}/${n3(m)} = ${n3(1 - p)}, p = ${n3(p)}`], `n = ${n3(m)}/${n3(p)}`, () => Math.round(m / (1 - v / m)));
  }),
  G("binomial", "Binom mu?", "Is it binomial?", (r) => {
    const rows = [["10 zar atışında gelen 6 sayısı", "the number of sixes in 10 throws of a die", true, "Sabit n, sabit p, bağımsız.", "Fixed n, fixed p, independent."], ["52'lik desteden geri koymadan çekilen 5 karttaki as sayısı", "the number of aces among 5 cards drawn without replacement", false, "Çekişler bağımlı: hipergeometrik.", "The draws depend on each other: hypergeometric."], ["İlk 6 gelene kadarki atış sayısı", "the number of throws until the first six", false, "Deneme sayısı sabit değil: geometrik.", "The number of trials is not fixed: geometric."], ["Bağımsız 100 sunucudan bugün çökenlerin sayısı (her biri 0,01 olasılıkla)", "how many of 100 independent servers go down today (each with probability 0.01)", true, "Sabit n, sabit p, bağımsız.", "Fixed n, fixed p, independent."], ["Bir saatte gelen e-posta sayısı", "the number of e-mails in an hour", false, "Belirli bir n yok: Poisson daha uygun.", "There is no n: Poisson fits better."], ["Zorluğu farklı 10 soruda doğru sayısı", "the number of right answers to 10 questions of different difficulty", false, "p denemeden denemeye değişiyor.", "p varies from trial to trial."], ["Geri koyarak çekilen 8 toptaki kırmızı sayısı", "the number of red balls among 8 drawn with replacement", true, "Geri koyunca p sabit kalır.", "With replacement p stays the same."]], [q, e, yes, w, we] = r.pick(rows);
    return { q: t(`${q}: binom dağılımlı mı?`, `Is ${e} binomial?`), options: [T("evet", "yes"), T("hayır", "no")], answer: yes ? 0 : 1, steps: [t(w, we), yes ? T("evet", "yes") : T("hayır", "no")] };
  }),
  // ---- 10 waiting times
  G("waiting-times", "İlk başarı", "The first success", (r) => {
    const p = r.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]), k = r.num(2, 6, 1), i = r.num(0, 2, 1), d = D.geometric(p), [ask, x, w, chk] = [[`P(X = ${k})`, d.p(k), `${n3(1 - p)}^${k - 1}·${n3(p)}`, () => d.cdf(k) - d.cdf(k - 1)], [`P(X > ${k})`, (1 - p) ** k, `${n3(1 - p)}^${k}`, () => 1 - sum(1, k, d.p)], [`P(X ≤ ${k + 3} | X > 3)`, 1 - (1 - p) ** k, `1 − ${n3(1 - p)}^${k}`, () => sum(4, k + 3, d.p) / (1 - sum(1, 3, d.p))]][i];
    return prob(t(`Başarı olasılığı ${n3(p)}; X, ilk başarının geldiği deneme numarası. ${ask}?`, `The success probability is ${n3(p)}; X is the number of the trial with the first success. ${ask}?`), x, [i === 2 ? T("Belleksizlik: ilk 3 başarısızlık unutulur, P(X ≤ k) sorulur.", "Memoryless: the first 3 failures are forgotten and we need P(X ≤ k).") : T("Önce başarısızlıklar, sonra (gerekiyorsa) bir başarı.", "First the failures, then (if asked) one success.")], w, chk);
  }),
  G("waiting-times", "r. başarı", "The r-th success", (r) => {
    const p = r.pick([0.2, 0.3, 0.4, 0.5]), k = r.num(2, 3, 1), n = k + r.num(1, 5, 1), x = D.pascal(k, p).p(n);
    return prob(t(`Başarı olasılığı ${n3(p)}. ${k}. başarının tam ${n}. denemede gelme olasılığı?`, `The success probability is ${n3(p)}. The probability that success number ${k} comes exactly on trial ${n}?`), x, [t(`Son deneme başarı; öncesindeki ${n - 1} denemede ${k - 1} başarı.`, `The last trial is a success; the ${n - 1} before it contain ${k - 1}.`)], `C(${n - 1}, ${k - 1})·${n3(p)}^${k}·${n3(1 - p)}^${n - k}`, () => D.binomial(n - 1, p).p(k - 1) * p);
  }),
  G("waiting-times", "Ortalama bekleme", "The mean wait", (r) => {
    const i = r.num(0, 1, 1), p = r.pick([0.05, 0.1, 0.2, 0.25, 0.4]), k = r.num(2, 6, 1), m = r.num(4, 8, 1), c = sum(1, m, (j) => m / j);
    return i ? value(t(`Başarı olasılığı ${n3(p)}. ${k} başarı için gereken deneme sayısının beklenen değeri?`, `The success probability is ${n3(p)}. The expected number of trials for ${k} successes?`), k / p, [t(`${k} geometrik beklemenin toplamı.`, `The sum of ${k} geometric waits.`)], `${k}/${n3(p)}`, () => D.pascal(k, p).mean)
      : value(t(`Her pakette ${m} çeşit figürden biri eşit olasılıkla çıkıyor. Hepsini toplamak için alınacak paket sayısının beklenen değeri?`, `Every pack holds one of ${m} equally likely figures. The expected number of packs until you have all of them?`), c, [t("j farklı figür eksikken yeni bir tane bulmak ortalama m/j paket ister.", "With j figures missing, a new one takes m/j packs on average.")], Array.from({ length: m }, (_, j) => fr(m, m - j)).join(" + "), () => { let e = 0; for (let j = 1; j <= m; j++) e += 1 / (j / m); return e; });
  }),
  // ---- 11 hypergeometric
  G("hypergeometric", "Geri koymadan", "Without replacement", (r) => {
    const N = r.num(12, 30, 1), K = r.num(3, 6, 1), n = r.num(3, 5, 1), k = r.num(0, 2, 1), least = r.pick([0, 1]) && k > 0, d = D.hypergeometric(N, K, n), x = least ? 1 - sum(0, k - 1, d.p) : d.p(k), term = (j) => `C(${K}, ${j})·C(${N - K}, ${n - j})/C(${N}, ${n})`;
    return prob(t(`${N} üründen ${K} tanesi kusurlu. Rastgele ${n} ürün alınıyor. ${least ? `En az ${k}` : `Tam ${k}`} kusurlu çıkma olasılığı?`, `${K} of ${N} items are defective. ${n} are taken at random. The probability of ${least ? `at least ${k}` : `exactly ${k}`} defective?`), x, [T("Bütün seçimler eşit olası: uygun / bütün.", "All choices are equally likely: good / all."), ...(least ? [Array.from({ length: k }, (_, j) => `P(X = ${j}) = ${n4(d.p(j))}`).join(", ")] : [])], least ? `1 − ${n4(1 - x)}` : term(k), () => { let c = 0, g = 0; const go = (from, left, bad) => { if (!left) { g++; if (least ? bad >= k : bad === k) c++; return; } for (let i = from; i <= N - left; i++) go(i + 1, left - 1, bad + (i < K)); }; if (C(N, n) > 60000) return x; go(0, n, 0); return c / g; });
  }),
  G("hypergeometric", "Beklenen değer ve varyans", "Mean and variance", (r) => {
    const N = r.pick([20, 25, 40, 50]), K = r.num(4, 12, 1), n = r.num(3, 8, 1), v = r.pick([0, 1]), d = D.hypergeometric(N, K, n), p = K / N, x = v ? n * p * (1 - p) * ((N - n) / (N - 1)) : n * p;
    return value(t(`${N} kişiden ${K} tanesi mühendis. Rastgele ${n} kişi seçiliyor; X mühendis sayısı. ${v ? "Var(X)" : "E[X]"}?`, `${K} of ${N} people are engineers. ${n} are chosen at random; X is the number of engineers. ${v ? "Var(X)" : "E[X]"}?`), x, [v ? T("Binom varyansı çarpı sonlu ana kütle düzeltmesi (N − n)/(N − 1).", "The binomial variance times the finite population factor (N − n)/(N − 1).") : T("Ortalama binomunkiyle aynıdır.", "The mean is the same as for the binomial.")], v ? `${n}·${n3(p)}·${n3(1 - p)}·${N - n}/${N - 1}` : `${n}·${K}/${N}`, () => { const m = sum(0, n, (k) => k * d.p(k)); return v ? sum(0, n, (k) => (k - m) ** 2 * d.p(k)) : m; });
  }),
  G("hypergeometric", "Hangi dağılım?", "Which distribution?", facts([
    ["40 kişilik sınıftan 5 kişi seçiliyor; seçilen gözlüklü sayısı.", "5 people are chosen from a class of 40; the number with glasses.", ["hipergeometrik", "hypergeometric"], [["binom", "binomial"], "Poisson", ["geometrik", "geometric"]], "Sonlu grup, geri koymadan.", "A finite group, without replacement."],
    ["Bir kaynağa dakikada ortalama 3 istek geliyor; bir dakikadaki istek sayısı.", "A source gets 3 requests a minute on average; the number in one minute.", "Poisson", [["binom", "binomial"], ["hipergeometrik", "hypergeometric"], ["geometrik", "geometric"]], "Sürekli zamanda rastgele gelen olayların sayısı.", "The number of events arriving at random in time."],
    ["Doğru anahtarı bulana kadar rastgele (denediğini unutarak) yapılan deneme sayısı.", "The number of tries until the right key is found, choosing at random and forgetting past tries.", ["geometrik", "geometric"], [["binom", "binomial"], "Poisson", ["hipergeometrik", "hypergeometric"]], "Sabit p ile ilk başarı.", "The first success with fixed p."],
    ["Bağımsız 20 atıştan isabet edenlerin sayısı (p sabit).", "The number of hits in 20 independent shots (p fixed).", ["binom", "binomial"], [["geometrik", "geometric"], "Poisson", ["hipergeometrik", "hypergeometric"]], "Sabit sayıda bağımsız deneme.", "A fixed number of independent trials."],
    ["Beşinci isabete kadar gereken atış sayısı.", "The number of shots needed for the fifth hit.", "Pascal", [["geometrik", "geometric"], ["binom", "binomial"], "Poisson"], "r. başarıyı beklemek.", "Waiting for the r-th success."],
    ["Bir desteden çekilen 7 karttaki kupa sayısı.", "The number of hearts among 7 cards from a deck.", ["hipergeometrik", "hypergeometric"], [["binom", "binomial"], "Pascal", "Poisson"], "Kartlar geri konmaz.", "Cards are not put back."],
  ], "Dağılımı?", "Its distribution?")),
  // ---- 12 poisson
  G("poisson", "Oranı ölçekle", "Scale the rate", (r) => {
    const h = r.pick([3, 4, 6, 12, 18, 24]), min = r.pick([10, 15, 20, 30]), l = (h * min) / 60, k = r.num(0, 3, 1), least = r.pick([0, 1]) && k > 0, d = D.poisson(l), x = least ? 1 - sum(0, k - 1, d.p) : d.p(k), [tr, en] = r.pick([["Çağrı merkezine saatte ortalama", "A call centre gets on average"], ["Bir yola saatte ortalama", "A road sees on average"], ["Sunucuya saatte ortalama", "A server gets on average"]]), [u, ue] = [["çağrı", "calls"], ["araç", "cars"], ["istek", "requests"]][["Çağrı merkezine saatte ortalama", "Bir yola saatte ortalama", "Sunucuya saatte ortalama"].indexOf(tr)];
    return prob(t(`${tr} ${h} ${u} geliyor (Poisson süreci). ${min} dakikada ${least ? `en az ${k}` : `tam ${k}`} ${u} gelme olasılığı?`, `${en} ${h} ${ue} per hour (a Poisson process). The probability of ${least ? `at least ${k}` : `exactly ${k}`} in ${min} minutes?`), x, [`λ = ${h}·${min}/60 = ${n3(l)}`], least ? `1 − ${k === 1 ? `e^(−${n3(l)})` : `e^(−${n3(l)})·(${Array.from({ length: k }, (_, j) => (j ? `${n3(l)}^${j}/${j}!` : "1")).join(" + ")})`}` : `e^(−${n3(l)})·${n3(l)}^${k}/${k}!`, () => { const b = D.binomial(100000, l / 100000); return least ? 1 - sum(0, k - 1, b.p) : b.p(k); });
  }),
  G("poisson", "Binom yerine Poisson", "Poisson for a binomial", (r) => {
    const n = r.pick([200, 300, 500, 1000, 2000]), p = r.pick([0.001, 0.002, 0.004, 0.005]), l = n * p, k = r.num(0, 2, 1);
    return prob(t(`${n} satır kodun her biri bağımsız olarak ${n3(p)} olasılıkla hatalı. Poisson yaklaşımıyla en çok ${k} hatalı satır olasılığı?`, `Each of ${n} lines of code is wrong with probability ${n3(p)}, independently. With the Poisson approximation, the probability of at most ${k} wrong lines?`), D.poisson(l).cdf(k), [`λ = np = ${n3(l)}`], `e^(−${n3(l)})·(${Array.from({ length: k + 1 }, (_, j) => (j ? `${n3(l)}^${j}/${j}!` : "1")).join(" + ")})`, () => sum(0, k, D.poisson(l).p));
  }),
  G("poisson", "Birleşen ve ayrılan akış", "Merging and splitting", (r) => {
    const a = r.num(1, 5, 1), b = r.num(1, 5, 1), i = r.pick([0, 1]), p = r.pick([0.1, 0.2, 0.25, 0.5]), l = i ? a + b : (a + b) * p;
    return prob(t(i ? `Bağımsız iki kaynaktan dakikada ortalama ${a} ve ${b} ileti geliyor (Poisson). Bir dakikada hiç ileti gelmeme olasılığı?` : `Dakikada ortalama ${a + b} ileti geliyor (Poisson); her biri bağımsız olarak ${n3(p)} olasılıkla spam. Bir dakikada hiç spam gelmeme olasılığı?`, i ? `Two independent sources send ${a} and ${b} messages a minute on average (Poisson). The probability of no message in a minute?` : `${a + b} messages arrive a minute on average (Poisson), each spam with probability ${n3(p)}, independently. The probability of no spam in a minute?`), Math.exp(-l), [i ? `λ = ${a} + ${b} = ${a + b}` : t(`Spam akışı da Poisson: λ = ${a + b}·${n3(p)} = ${n3(l)}`, `The spam stream is Poisson too: λ = ${a + b}·${n3(p)} = ${n3(l)}`)], `e^(−${n3(l)})`, () => (i ? Math.exp(-a) * Math.exp(-b) : sum(0, 60, (m) => D.poisson(a + b).p(m) * (1 - p) ** m)));
  }),
  // ---- 13 joint pmf
  G("joint-discrete", "Tablodan", "From the table", (r) => {
    const w = [[r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1)], [r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 4, 1)]], s = w.flat().reduce((a, b) => a + b), cells = [], i = r.num(0, 3, 1); w.forEach((row, x) => row.forEach((p, y) => cells.push([x, y, p])));
    const [ask, f] = [["P(X = Y)", (x, y) => +(x === y)], ["P(X + Y ≤ 1)", (x, y) => +(x + y <= 1)], ["E[XY]", (x, y) => x * y], ["P(Y > X)", (x, y) => +(y > x)]][i], good = cells.filter(([x, y]) => f(x, y));
    return prob(t(`Birleşik PMF (paydası ${s}): X = 0 satırı ${w[0].join(", ")}; X = 1 satırı ${w[1].join(", ")} (sütunlar Y = 0, 1, 2). ${ask}?`, `The joint PMF (over ${s}): row X = 0 is ${w[0].join(", ")}; row X = 1 is ${w[1].join(", ")} (columns Y = 0, 1, 2). ${ask}?`), good.reduce((a, [x, y, p]) => a + f(x, y) * p, 0) / s, [t(`Katkı veren hücreler (x, y): ${good.map(([x, y]) => `(${x}, ${y})`).join(" ")}`, `The cells that count, (x, y): ${good.map(([x, y]) => `(${x}, ${y})`).join(" ")}`)], `(${good.map(([x, y, p]) => (f(x, y) === 1 ? p : `${f(x, y)}·${p}`)).join(" + ")})/${s}`);
  }),
  G("joint-discrete", "Marjinal ve bağımsızlık", "Margins and independence", (r) => {
    const yes = r.pick([true, false]), a = r.pick([[1, 2], [1, 3], [2, 3], [1, 1]]), b = r.pick([[1, 2], [1, 3], [3, 1], [1, 1]]), w = a.map((x) => b.map((y) => x * y)); if (!yes) w[0][0] += 1;
    const s = w.flat().reduce((x, y) => x + y), px = w[0][0] + w[0][1], py = w[0][0] + w[1][0];
    return { q: t(`Birleşik PMF (paydası ${s}): p(0,0) = ${w[0][0]}, p(0,1) = ${w[0][1]}, p(1,0) = ${w[1][0]}, p(1,1) = ${w[1][1]}. X ve Y bağımsız mı?`, `The joint PMF (over ${s}): p(0,0) = ${w[0][0]}, p(0,1) = ${w[0][1]}, p(1,0) = ${w[1][0]}, p(1,1) = ${w[1][1]}. Are X and Y independent?`), options: [T("evet", "yes"), T("hayır", "no")], answer: yes ? 0 : 1, steps: [`p_X(0) = ${px}/${s}, p_Y(0) = ${py}/${s}`, t(`Çarpım ${n4((px * py) / s / s)}, hücre ${n4(w[0][0] / s)}.`, `The product is ${n4((px * py) / s / s)}, the cell ${n4(w[0][0] / s)}.`), yes ? T("Öbür hücreler de tutar: evet.", "The other cells agree too: yes.") : T("Bir hücre bile bozuksa: hayır.", "One wrong cell is enough: no.")] };
  }),
  G("joint-discrete", "En büyük ve en küçük", "Maximum and minimum", (r) => {
    const n = r.pick([4, 6, 8]), k = r.num(2, n - 1, 1), max = r.pick([0, 1]), x = max ? (k ** 2 - (k - 1) ** 2) / n ** 2 : ((n - k + 1) ** 2 - (n - k) ** 2) / n ** 2;
    return prob(t(`${n} yüzlü iki zar atılıyor. ${max ? "Büyük" : "Küçük"} olanın ${k} olma olasılığı (eşitlik dahil)?`, `Two ${n}-sided dice are thrown. The probability that the ${max ? "larger" : "smaller"} one is ${k} (ties included)?`), x, [max ? `P(max ≤ ${k}) = (${k}/${n})²` : `P(min ≥ ${k}) = (${n - k + 1}/${n})²`, T("İki ardışık değerin farkını alın.", "Take the difference of two consecutive values.")], max ? `(${k}² − ${k - 1}²)/${n}²` : `(${n - k + 1}² − ${n - k}²)/${n}²`, () => sum(1, n, (i) => sum(1, n, (j) => +((max ? Math.max(i, j) : Math.min(i, j)) === k))) / n ** 2);
  }),
  // ---- 14 conditional expectation
  G("conditional-expectation", "Durumlara ayır", "Split into cases", (r) => {
    const p = r.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6]), a = r.num(5, 20, 1), b = r.num(25, 60, 5);
    return value(t(`Yol ${n3(1 - p)} olasılıkla açık ve ortalama ${a} dakika, ${n3(p)} olasılıkla kapalı ve ortalama ${b} dakika sürüyor. Sürenin beklenen değeri?`, `The road is clear with probability ${n3(1 - p)} and takes ${a} minutes on average; it is jammed with probability ${n3(p)} and takes ${b}. The expected time?`), (1 - p) * a + p * b, [T("Toplam beklenti: durumların ortalamasının ağırlıklı ortalaması.", "Total expectation: the weighted mean of the means of the cases.")], `${n3(1 - p)}·${a} + ${n3(p)}·${b}`, () => a + p * (b - a), T("dakika", "minutes"));
  }),
  G("conditional-expectation", "Rasgele sayıda terim", "A random number of terms", (r) => {
    const n = r.num(4, 20, 1), m = r.num(2, 15, 1), s2 = r.num(1, 9, 1), v = r.pick([0, 1]);
    return value(t(`Günde gelen müşteri sayısı N ~ Poi(${n}); her biri bağımsız olarak ortalama ${m}, varyans ${s2} harcıyor. Günlük toplamın ${v ? "varyansı" : "beklenen değeri"}?`, `The number of customers a day is N ~ Poi(${n}); each spends ${m} on average with variance ${s2}, independently. The ${v ? "variance" : "expected value"} of the daily total?`), v ? n * s2 + m * m * n : n * m, [v ? "Var(S) = E[N]·Var(X) + E[X]²·Var(N)" : "E[S] = E[N]·E[X]"], v ? `${n}·${s2} + ${m}²·${n}` : `${n}·${m}`, v ? () => n * (s2 + m * m) : undefined);
  }),
  G("conditional-expectation", "Labirentten çıkış", "Out of the maze", (r) => {
    const a = r.num(2, 6, 1), b = r.num(2, 5, 1), c = r.num(6, 9, 1), x = a + b + c;
    return value(t(`Üç kapıdan biri rastgele seçiliyor: biri ${a} dakikada dışarı çıkarıyor, öbür ikisi ${b} ve ${c} dakika sonra başa döndürüyor (unutup yeniden seçiliyor). Çıkış süresinin beklenen değeri?`, `One of three doors is chosen at random: one leads out in ${a} minutes, the others lead back to the start after ${b} and ${c} minutes (and you choose again, forgetting). The expected time to get out?`), x, [`E = ⅓·${a} + ⅓·(${b} + E) + ⅓·(${c} + E)`, `E/3 = (${a} + ${b} + ${c})/3`], `${a} + ${b} + ${c}`, () => { let e = 0; for (let i = 0; i < 400; i++) e = (a + b + e + c + e) / 3; return e; }, T("dakika", "minutes"));
  }),
  // ---- 15 densities
  G("densities", "Sabiti bul", "Find the constant", (r) => {
    const b = r.num(1, 4, 1), k = r.num(1, 3, 1), i = r.pick([0, 1]), c = (k + 1) / b ** (k + 1), a = r.num(0.25, 0.75, 0.25) * b, xk = k === 1 ? "x" : `x^${k}`;
    return i ? value(t(`f(x) = c·${xk}, 0 ≤ x ≤ ${b}. c kaçtır?`, `f(x) = c·${xk} for 0 ≤ x ≤ ${b}. What is c?`), c, [t(`Alan 1 olmalı: c·${b}^${k + 1}/${k + 1} = 1`, `The area must be 1: c·${b}^${k + 1}/${k + 1} = 1`)], `${k + 1}/${b ** (k + 1)}`, () => 1 / integral((x) => x ** k, 0, b, 50))
      : prob(t(`f(x) = c·${xk}, 0 ≤ x ≤ ${b}. P(X ≤ ${n3(a)})?`, `f(x) = c·${xk} for 0 ≤ x ≤ ${b}. P(X ≤ ${n3(a)})?`), (a / b) ** (k + 1), [`c = ${k + 1}/${b ** (k + 1)}, F(x) = (x/${b})^${k + 1}`], `(${n3(a)}/${b})^${k + 1}`, () => integral((x) => c * x ** k, 0, a, 50));
  }),
  G("densities", "Ortalama ve varyans", "Mean and variance", (r) => {
    const b = r.num(1, 5, 1), k = r.num(1, 4, 1), v = r.pick([0, 1]), m = (b * (k + 1)) / (k + 2), m2 = (b * b * (k + 1)) / (k + 3), c = (k + 1) / b ** (k + 1), xk = k === 1 ? "x" : `x^${k}`;
    return value(t(`f(x) = ${fr(k + 1, b ** (k + 1))}·${xk}, 0 ≤ x ≤ ${b}. ${v ? "Var(X)" : "E[X]"}?`, `f(x) = ${fr(k + 1, b ** (k + 1))}·${xk} for 0 ≤ x ≤ ${b}. ${v ? "Var(X)" : "E[X]"}?`), v ? m2 - m * m : m, [`E[X] = ∫ x·f(x) dx = ${fr(b * (k + 1), k + 2)}`, ...(v ? [`E[X²] = ${fr(b * b * (k + 1), k + 3)}`] : [])], v ? `${n4(m2)} − ${n4(m)}²` : fr(b * (k + 1), k + 2), () => { const e = integral((x) => c * x ** (k + 1), 0, b, 60); return v ? integral((x) => c * x ** k * (x - e) ** 2, 0, b, 60) : e; });
  }),
  G("densities", "CDF'den aralık", "An interval from the CDF", (r) => {
    const h = r.pick([0.25, 0.5, 0.2, 0.4]), w = r.num(1, 2, 1), rest = 1 - h * w, w2 = r.num(1, 4, 1), g = rest / w2, a = r.num(0.25, 0.75, 0.25) * w, b = w + r.num(0.25, 0.75, 0.25) * w2;
    return prob(t(`f(x) = ${n3(h)}, 0 ≤ x < ${w}; f(x) = ${n4(g)}, ${w} ≤ x ≤ ${w + w2}. P(${n3(a)} ≤ X ≤ ${n3(b)})?`, `f(x) = ${n3(h)} for 0 ≤ x < ${w}; f(x) = ${n4(g)} for ${w} ≤ x ≤ ${w + w2}. P(${n3(a)} ≤ X ≤ ${n3(b)})?`), h * (w - a) + g * (b - w), [t(`Aralığı x = ${w}'de ikiye bölün.`, `Split the interval at x = ${w}.`)], `${n3(h)}·${n3(w - a)} + ${n4(g)}·${n3(b - w)}`, () => D.pieces([[0, w, () => h], [w, w + w2, () => g]]).cdf(b) - D.pieces([[0, w, () => h], [w, w + w2, () => g]]).cdf(a));
  }),
  // ---- 16 uniform, exponential, gamma
  G("uniform-exponential", "Üstel ömür", "An exponential lifetime", (r) => {
    const m = r.pick([2, 4, 5, 8, 10]), x = r.num(1, 12, 1), i = r.num(0, 2, 1), y = x + r.num(1, 6, 1), d = D.exponential(1 / m), [ask, v, w, chk] = [[`P(X > ${x})`, Math.exp(-x / m), `e^(−${x}/${m})`, () => 1 - d.cdf(x)], [`P(${x} < X < ${y})`, Math.exp(-x / m) - Math.exp(-y / m), `e^(−${x}/${m}) − e^(−${y}/${m})`, () => integral(d.p, x, y, 60)], [`P(X > ${y} | X > ${x})`, Math.exp(-(y - x) / m), `e^(−${y - x}/${m})`, () => (1 - d.cdf(y)) / (1 - d.cdf(x))]][i];
    return prob(t(`Bir parçanın ömrü üstel, ortalaması ${m} yıl. ${ask}?`, `The lifetime of a part is exponential with mean ${m} years. ${ask}?`), v, [`λ = 1/${m}`, i === 2 ? T("Belleksiz: yalnız aradaki süre önemli.", "Memoryless: only the time between matters.") : "P(X > x) = e^(−λx)"], w, chk);
  }),
  G("uniform-exponential", "Hangisi önce?", "Which comes first?", (r) => {
    const a = r.num(2, 9, 1), b = r.num(2, 9, 1), i = r.num(0, 2, 1), rate = 1 / a + 1 / b, [[tr, en], v, w, p] = [[["ilk arızaya kadar geçen sürenin beklenen değeri (yıl)", "the expected time to the first failure (years)"], 1 / rate, `1/(1/${a} + 1/${b})`, 0], [["A'nın B'den önce bozulma olasılığı", "the probability that A fails before B"], 1 / a / rate, `(1/${a})/(1/${a} + 1/${b})`, 1], [["ikisinin de 2 yıl dayanma olasılığı", "the probability that both last 2 years"], Math.exp(-2 * rate), `e^(−2·(1/${a} + 1/${b}))`, 1]][i];
    return (p ? prob : value)(t(`A ve B parçalarının ömürleri bağımsız, üstel; ortalamaları ${a} ve ${b} yıl. ${cap(tr)}?`, `Parts A and B have independent exponential lifetimes with means ${a} and ${b} years. ${en[0].toUpperCase() + en.slice(1)}?`), v, [T("Hızlar toplanır: en küçük olan, λ + μ hızıyla üsteldir.", "Rates add up: the minimum is exponential with rate λ + μ.")], w, () => [integral((x) => Math.exp(-x * rate), 0, 80, 400), integral((x) => (Math.exp(-x / a) / a) * Math.exp(-x / b), 0, 120, 600), (1 - D.exponential(1 / a).cdf(2)) * (1 - D.exponential(1 / b).cdf(2))][i]);
  }),
  G("uniform-exponential", "Düzgün aralık", "A uniform interval", (r) => {
    const a = r.num(0, 10, 1), w = r.pick([4, 5, 8, 10, 12]), b = a + w, c = a + r.num(1, w - 1, 1), i = r.num(0, 2, 1);
    return [() => prob(t(`X ~ U(${a}, ${b}). P(X > ${c})?`, `X ~ U(${a}, ${b}). P(X > ${c})?`), (b - c) / w, [T("Uzunluk oranı.", "A ratio of lengths.")], `(${b} − ${c})/${w}`, () => 1 - D.uniform(a, b).cdf(c)), () => value(t(`X ~ U(${a}, ${b}). Var(X)?`, `X ~ U(${a}, ${b}). Var(X)?`), w ** 2 / 12, ["(b − a)²/12"], `${w}²/12`, () => integral((x) => (x - (a + b) / 2) ** 2 / w, a, b, 20)), () => value(t(`X ~ U(${a}, ${b}). E[X²]?`, `X ~ U(${a}, ${b}). E[X²]?`), w ** 2 / 12 + ((a + b) / 2) ** 2, ["E[X²] = Var(X) + E[X]²"], `${w}²/12 + ${n3((a + b) / 2)}²`, () => integral((x) => x * x / w, a, b, 20))][i]();
  }),
  G("uniform-exponential", "Gama, integralsiz", "A gamma without integrals", (r) => {
    const l = r.pick([0.5, 1, 2, 3]), k = r.num(2, 3, 1), x = r.num(1, 3, 1), m = l * x;
    return prob(t(`Olaylar dakikada ortalama ${n3(l)} hızıyla geliyor (Poisson süreci). ${k}. olayın ${x} dakikadan sonra gelme olasılığı?`, `Events come at a rate of ${n3(l)} a minute (a Poisson process). The probability that event number ${k} comes later than ${x} minute${x > 1 ? "s" : ""}?`), D.poisson(m).cdf(k - 1), [t(`Aynı olay: ${x} dakikada en çok ${k - 1} olay. λt = ${n3(m)}`, `The same event: at most ${k - 1} event${k > 2 ? "s" : ""} in ${x} minute${x > 1 ? "s" : ""}. λt = ${n3(m)}`)], `e^(−${n3(m)})·(1 + ${n3(m)}${k === 3 ? ` + ${n3(m)}²/2` : ""})`, () => 1 - D.gamma(k, l).cdf(x));
  }),
  // ---- 17 normal
  G("normal", "Standartlaştır", "Standardize", (r) => {
    const m = r.pick([50, 100, 170, 500]), s = r.pick([4, 5, 8, 10, 20]), z = r.pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.25, 1.5, 2]), x = m + z * s, gt = r.pick([0, 1]);
    return prob(t(`X ~ N(${m}, ${s * s}). P(X ${gt ? ">" : "<"} ${n4(x)})?`, `X ~ N(${m}, ${s * s}). P(X ${gt ? ">" : "<"} ${n4(x)})?`), gt ? Phi(-z) : Phi(z), [`σ = √${s * s} = ${s}`, `z = (${n4(x)} − ${m})/${s} = ${n3(z)}`], gt ? `1 − Φ(${n3(z)})` : `Φ(${n3(z)})`, () => { const v = integral(D.normal(m, s).p, m - 9 * s, x, 200); return gt ? 1 - v : v; });
  }),
  G("normal", "İki sınır arasında", "Between two limits", (r) => {
    const m = r.num(10, 90, 10), s = r.pick([2, 3, 4, 5]), a = r.pick([-2, -1.5, -1, -0.5, 0]), b = r.pick([0.5, 1, 1.5, 2, 2.5]);
    return prob(t(`X ~ N(${m}, ${s * s}). P(${n4(m + a * s)} < X < ${n4(m + b * s)})?`, `X ~ N(${m}, ${s * s}). P(${n4(m + a * s)} < X < ${n4(m + b * s)})?`), Phi(b) - Phi(a), [`z₁ = ${n3(a)}, z₂ = ${n3(b)}`, `Φ(${n3(b)}) = ${n4(Phi(b))}, Φ(${n3(a)}) = ${n4(Phi(a))}`], `${n4(Phi(b))} − ${n4(Phi(a))}`, () => integral(D.normal(m, s).p, m + a * s, m + b * s, 200));
  }),
  G("normal", "Olasılıktan değere", "From a probability to a value", (r) => {
    const m = r.pick([100, 250, 500]), s = r.pick([5, 10, 15, 20]), [q, z] = r.pick([[0.9, 1.282], [0.95, 1.645], [0.975, 1.96], [0.99, 2.326], [0.05, -1.645], [0.1, -1.282]]);
    return { ...value(t(`X ~ N(${m}, ${s}²). P(X ≤ x) = ${n3(q)} yapan x?`, `X ~ N(${m}, ${s}²). The x with P(X ≤ x) = ${n3(q)}?`), m + z * s, [`Φ(z) = ${n3(q)} → z = ${n4(z)}`], `${m} ${z < 0 ? "−" : "+"} ${n4(Math.abs(z))}·${s}`, () => D.quantile(D.normal(m, s), q)), tol: 0, tolAbs: 0.03 * s };
  }),
  G("normal", "Fark ve toplam", "Differences and sums", (r) => {
    const [A, B] = r.pick(PEOPLE), [s1, s2, s] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]), m1 = r.num(40, 60, 1), d = r.pick([-1, -0.8, -0.6, -0.4, 0.4, 0.6, 0.8, 1]), m2 = m1 + Math.round(d * s), z = (m2 - m1) / s;
    return prob(t(`${A} işi N(${m1}, ${s1 * s1}), ${B} N(${m2}, ${s2 * s2}) dakikada bitiriyor (bağımsız). ${A} adlı kişinin önce bitirme olasılığı?`, `${A} finishes in N(${m1}, ${s1 * s1}) minutes, ${B} in N(${m2}, ${s2 * s2}), independently. The probability that ${A} finishes first?`), Phi(z), [`D = X_${A[0]} − X_${B[0]} ~ N(${m1 - m2}, ${s1 * s1} + ${s2 * s2} = ${s * s})`.replace("(-", "(−"), "P(D < 0)"], `Φ(${n3(z)})`, () => integral((x) => D.normal(m1, s1).p(x) * (1 - D.normal(m2, s2).cdf(x)), m1 - 9 * s1, m1 + 9 * s1, 200));
  }),
  // ---- 18 joint densities
  G("joint-densities", "Buluşma", "Meeting", (r) => {
    const T0 = r.pick([30, 60, 90]), w = r.pick([5, 10, 15, 20]), x = 1 - (1 - w / T0) ** 2;
    return prob(t(`İki kişi ${T0} dakikalık bir aralıkta bağımsız ve düzgün dağılımlı anlarda geliyor; gelen ${w} dakika bekliyor. Buluşma olasılığı?`, `Two people arrive at independent uniform times within ${T0} minutes; each waits ${w} minutes. The probability that they meet?`), x, [T("Kare içinde |x − y| ≤ bekleme şeridi; dışarıda iki dik üçgen kalır.", "In the square, the strip |x − y| ≤ waiting time; two right triangles are left outside.")], `1 − (${T0 - w}/${T0})²`, () => integral((a) => (Math.min(T0, a + w) - Math.max(0, a - w)) / T0 / T0, 0, T0, 720));
  }),
  G("joint-densities", "Üçgende olasılık", "A probability on a triangle", (r) => {
    const c = r.pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]), i = r.num(0, 3, 1), [ask, x, w, chk] = [[`P(Y ≤ ${n3(c)})`, c * c, `${n3(c)}²`, () => integral((y) => 2 * y, 0, c, 20)], [`P(X ≤ ${n3(c)})`, 1 - (1 - c) ** 2, `1 − ${n3(1 - c)}²`, () => integral((v) => 2 * (1 - v), 0, c, 20)], [`P(X + Y ≤ ${n3(c)})`, (c * c) / 2, `2·${n3(c)}²/4`, () => integral((v) => 2 * (c - 2 * v), 0, c / 2, 20)], [`P(Y − X ≤ ${n3(c)})`, 1 - (1 - c) ** 2, `1 − ${n3(1 - c)}²`, () => integral((v) => 2 * (Math.min(1, v + c) - v), 0, 1, 2000)]][i];
    return prob(t(`f(x, y) = 2, 0 ≤ x ≤ y ≤ 1. ${ask}?`, `f(x, y) = 2 for 0 ≤ x ≤ y ≤ 1. ${ask}?`), x, [T("Yoğunluk sabit: olasılık = 2 × bölgenin alanı. Bölgeyi çizin.", "The density is constant: probability = 2 × the area of the region. Draw it.")], w, chk);
  }),
  G("joint-densities", "Marjinal", "A marginal", (r) => {
    const rows = [["2, 0 ≤ x ≤ y ≤ 1", "f_X(x)", "2(1 − x)", ["2x", "2", "1 − x"], "∫ₓ¹ 2 dy"], ["2, 0 ≤ x ≤ y ≤ 1", "f_Y(y)", "2y", ["2(1 − y)", "2", "y"], "∫₀ʸ 2 dx"], ["x + y, 0 ≤ x, y ≤ 1", "f_X(x)", "x + 1/2", ["x + y", "x", "2x + 1/2"], "∫₀¹ (x + y) dy"], ["8xy, 0 ≤ x ≤ y ≤ 1", "f_Y(y)", "4y³", ["4y", "8y", "4y(1 − y²)"], "∫₀ʸ 8xy dx"], ["8xy, 0 ≤ x ≤ y ≤ 1", "f_X(x)", "4x(1 − x²)", ["4x", "4x³", "8x"], "∫ₓ¹ 8xy dy"], ["4xy, 0 ≤ x, y ≤ 1", "f_X(x)", "2x", ["4x", "2x²", "x"], "∫₀¹ 4xy dy"], ["3x, 0 ≤ y ≤ x ≤ 1", "f_X(x)", "3x²", ["3x", "3x(1 − x)", "3/2"], "∫₀ˣ 3x dy"], ["3x, 0 ≤ y ≤ x ≤ 1", "f_Y(y)", "3(1 − y²)/2", ["3y²", "3/2", "3y(1 − y)"], "∫ᵧ¹ 3x dx"]], [f, ask, right, wrong, w] = r.pick(rows);
    return choose(r, t(`f(x, y) = ${f}. ${ask}, 0–1 aralığında hangisidir?`, `f(x, y) = ${f}. Which is ${ask} on 0–1?`), right, wrong, [`${ask} = ${w}`]);
  }),
  // ---- 19 conditional densities
  G("conditional-densities", "Dilimden beklenti", "The mean of a slice", (r) => {
    const c = r.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), i = r.num(0, 2, 1), [f, ask, x, w, why, chk] = [["2, 0 ≤ x ≤ y ≤ 1", `E[Y | X = ${n3(c)}]`, (1 + c) / 2, `(${n3(c)} + 1)/2`, `U(${n3(c)}, 1)`, () => integral((y) => y, c, 1) / (1 - c)], ["2, 0 ≤ x ≤ y ≤ 1", `E[X | Y = ${n3(c)}]`, c / 2, `${n3(c)}/2`, `U(0, ${n3(c)})`, () => integral((y) => y, 0, c) / c], ["x + y, 0 ≤ x, y ≤ 1", `E[Y | X = ${n3(c)}]`, (c / 2 + 1 / 3) / (c + 1 / 2), `(${n3(c)}/2 + 1/3)/(${n3(c)} + 1/2)`, `(${n3(c)} + y)/(${n3(c)} + 1/2)`, () => integral((y) => y * (c + y), 0, 1, 20) / integral((y) => c + y, 0, 1, 20)]][i];
    return value(t(`f(x, y) = ${f}. ${ask}?`, `f(x, y) = ${f}. ${ask}?`), x, [t(`Dilimin dağılımı: ${why}`, `The distribution of the slice: ${why}`)], w, chk);
  }),
  G("conditional-densities", "Gürültüde işaret", "A signal in noise", (r) => {
    const p = r.pick([0.2, 0.3, 0.5, 0.6, 0.8]), y = r.pick([-0.5, -0.2, 0.2, 0.4, 0.5, 1]), v = r.pick([1, 2, 4]), x = p / (p + (1 - p) * Math.exp((-2 * y) / v));
    return prob(t(`S = 1 (olasılık ${n3(p)}) ya da S = −1 gönderiliyor; Y = S + N, N ~ N(0, ${v}). Y = ${n3(y)} ölçüldüyse S = 1 olma olasılığı?`, `S = 1 (probability ${n3(p)}) or S = −1 is sent; Y = S + N with N ~ N(0, ${v}). Given Y = ${n3(y)}, the probability of S = 1?`), x, [t(`Yoğunlukların oranı: f(y | −1)/f(y | 1) = e^(−2y/σ²) = ${n4(Math.exp((-2 * y) / v))}`, `The ratio of the densities: f(y | −1)/f(y | 1) = e^(−2y/σ²) = ${n4(Math.exp((-2 * y) / v))}`)], `${n3(p)}/(${n3(p)} + ${n3(1 - p)}·${n4(Math.exp((-2 * y) / v))})`, () => { const s = Math.sqrt(v), a = p * D.normal(1, s).p(y), b = (1 - p) * D.normal(-1, s).p(y); return a / (a + b); });
  }),
  G("conditional-densities", "Aşamalı deney", "An experiment in stages", (r) => {
    const a = r.pick([2, 4, 6, 10, 12]), i = r.num(0, 2, 1), k = r.num(2, 4, 1);
    return [() => value(t(`X ~ U(0, ${a}); X = x bilinince Y ~ U(0, x). E[Y]?`, `X ~ U(0, ${a}); given X = x, Y ~ U(0, x). E[Y]?`), a / 4, ["E[Y] = E[E[Y | X]] = E[X/2]"], `(${a}/2)/2`, () => integral((x) => x / 2 / a, 0, a)), () => prob(t(`Tura olasılığı Q ~ U(0, 1) olan bir para ${k} kez atılıyor. Hepsinin tura gelme olasılığı?`, `A coin whose chance of heads is Q ~ U(0, 1) is tossed ${k} times. The probability of all heads?`), 1 / (k + 1), [`P = ∫₀¹ q^${k} dq`], `1/${k + 1}`, () => integral((q) => q ** k, 0, 1, 40)), () => value(t(`Bekleme süresi, Λ hızıyla üstel; Λ, 1 ve ${k} değerlerini eşit olasılıkla alıyor. Sürenin beklenen değeri?`, `A waiting time is exponential with rate Λ, which is 1 or ${k} with equal probability. The expected time?`), (1 + 1 / k) / 2, [T("Hızların değil, ortalamaların ortalamasını alın.", "Average the means, not the rates.")], `(1 + 1/${k})/2`, () => integral((x) => x * (0.5 * Math.exp(-x) + 0.5 * k * Math.exp(-k * x)), 0, 60, 600))][i]();
  }),
  // ---- 20 derived
  G("derived", "Y'nin yoğunluğu", "The density of Y", (r) => {
    const rows = [["X ~ U(0, 1), Y = X²", "1/(2√y), 0 < y < 1", ["2y, 0 < y < 1", "√y, 0 < y < 1", "1, 0 < y < 1"], "F(y) = √y"], ["X ~ U(0, 1), Y = √X", "2y, 0 < y < 1", ["1/(2√y), 0 < y < 1", "y², 0 < y < 1", "1, 0 < y < 1"], "F(y) = P(X ≤ y²) = y²"], ["X ~ U(0, 1), Y = −ln X", "e⁻ʸ, y > 0", ["1/y, y > 0", "−ln y, 0 < y < 1", "1 − e⁻ʸ, y > 0"], "F(y) = P(X ≥ e⁻ʸ) = 1 − e⁻ʸ"], ["X ~ U(1, 2), Y = 1/X", "1/y², 1/2 < y < 1", ["y², 1/2 < y < 1", "2, 1/2 < y < 1", "1/y, 1/2 < y < 1"], "F(y) = P(X ≥ 1/y) = 2 − 1/y"], ["X ~ U(−1, 1), Y = |X|", "1, 0 < y < 1", ["1/2, −1 < y < 1", "2, 0 < y < 1", "y, 0 < y < 1"], "F(y) = P(−y ≤ X ≤ y) = y"], ["X ~ Exp(1), Y = 3X", "(1/3)e^(−y/3), y > 0", ["3e^(−3y), y > 0", "3e^(−y), y > 0", "e^(−y/3), y > 0"], "F(y) = P(X ≤ y/3) = 1 − e^(−y/3)"], ["X ~ U(0, 1), Y = eˣ", "1/y, 1 < y < e", ["eʸ, 0 < y < 1", "ln y, 1 < y < e", "1/y, 0 < y < 1"], "F(y) = P(X ≤ ln y) = ln y"]], [q, right, wrong, w] = r.pick(rows);
    return choose(r, t(`${q}. Y'nin yoğunluğu?`, `${q}. The density of Y?`), right, wrong, [w, T("Türevini alın ve desteği yazın.", "Differentiate and write down the support.")]);
  }),
  G("derived", "En büyük, en küçük", "Largest and smallest", (r) => {
    const n = r.num(2, 6, 1), c = r.pick([0.5, 0.6, 0.7, 0.8, 0.9]), i = r.num(0, 3, 1);
    return [() => prob(t(`U(0, 1)'den bağımsız ${n} sayı çekiliyor. En büyüğünün ${n3(c)} değerinden küçük olma olasılığı?`, `${n} independent numbers are drawn from U(0, 1). The probability that the largest is below ${n3(c)}?`), c ** n, [T("Hepsi küçük olmalı.", "All must be smaller.")], `${n3(c)}^${n}`, () => integral((y) => n * y ** (n - 1), 0, c, 40)), () => prob(t(`U(0, 1)'den bağımsız ${n} sayı çekiliyor. En küçüğünün ${n3(1 - c)} değerinden büyük olma olasılığı?`, `${n} independent numbers are drawn from U(0, 1). The probability that the smallest is above ${n3(1 - c)}?`), c ** n, [T("Hepsi büyük olmalı.", "All must be larger.")], `(1 − ${n3(1 - c)})^${n}`, () => integral((y) => n * (1 - y) ** (n - 1), 1 - c, 1, 40)), () => value(t(`U(0, 1)'den bağımsız ${n} sayının en büyüğünün beklenen değeri?`, `The expected value of the largest of ${n} independent numbers from U(0, 1)?`), n / (n + 1), [`f(y) = ${n}·y^${n - 1}`], `${n}/${n + 1}`, () => integral((y) => n * y ** n, 0, 1, 40)), () => value(t(`U(0, 1)'den bağımsız ${n} sayının en küçüğünün beklenen değeri?`, `The expected value of the smallest of ${n} independent numbers from U(0, 1)?`), 1 / (n + 1), [`P(min > y) = (1 − y)^${n}`], `1/${n + 1}`, () => integral((y) => (1 - y) ** n, 0, 1, 40))][i]();
  }),
  G("derived", "Doğrudan olayla", "Straight from the event", (r) => {
    const i = r.num(0, 2, 1), a = r.num(2, 6, 1), y = r.num(1, 5, 1), d = r.num(100, 300, 20), v1 = r.pick([40, 50]), v2 = r.pick([80, 100]), h = Math.round(((d / v1 + d / v2) / 2) * 10) / 10, x = (v2 - d / h) / (v2 - v1);
    return [() => prob(t(`X ~ U(0, ${a}), Y = X². P(Y ≤ ${y})?`, `X ~ U(0, ${a}), Y = X². P(Y ≤ ${y})?`), Math.sqrt(y) / a > 1 ? 1 : Math.sqrt(y) / a, ["P(X² ≤ y) = P(X ≤ √y)"], Math.sqrt(y) > a ? "1" : `√${y}/${a}`, () => D.uniform(0, a).cdf(Math.sqrt(y))), () => prob(t(`${d} km'lik yolda hız U(${v1}, ${v2}) km/sa. Yolun ${n3(h)} saatten kısa sürme olasılığı?`, `On a ${d} km road the speed is U(${v1}, ${v2}) km/h. The probability that the trip takes less than ${n3(h)} hours?`), x, [`${d}/V < ${n3(h)} ⇔ V > ${n4(d / h)}`], `(${v2} − ${n4(d / h)})/${v2 - v1}`, () => 1 - D.uniform(v1, v2).cdf(d / h)), () => prob(t(`Z ~ N(0, 1), Y = Z². P(Y ≤ ${y})?`, `Z ~ N(0, 1), Y = Z². P(Y ≤ ${y})?`), 2 * Phi(Math.sqrt(y)) - 1, [`P(−√${y} ≤ Z ≤ √${y})`], `2Φ(${n3(Math.sqrt(y))}) − 1`, () => D.chi2(1).cdf(y))][i]();
  }),
  // ---- 21 convolution
  G("convolution", "Kesikli toplam", "A discrete sum", (r) => {
    const p = r.pick([[1, 2, 1], [2, 1, 1], [1, 1, 2], [3, 2, 1]]), q = r.pick([[1, 1, 1], [1, 2, 3], [1, 3, 1]]), a = p.reduce((x, y) => x + y), b = q.reduce((x, y) => x + y), z = r.num(1, 3, 1), terms = [0, 1, 2].filter((x) => z - x >= 0 && z - x <= 2);
    return prob(t(`X ve Y bağımsız; 0, 1, 2 değerlerini X ${p.map((x) => fr(x, a)).join(", ")}, Y ${q.map((x) => fr(x, b)).join(", ")} olasılıklarıyla alıyor. P(X + Y = ${z})?`, `X and Y are independent and take 0, 1, 2 with probabilities ${p.map((x) => fr(x, a)).join(", ")} (X) and ${q.map((x) => fr(x, b)).join(", ")} (Y). P(X + Y = ${z})?`), terms.reduce((s, x) => s + p[x] * q[z - x], 0) / a / b, [t(`Çiftler (x, ${z} − x): ${terms.map((x) => `(${x}, ${z - x})`).join(" ")}`, `The pairs (x, ${z} − x): ${terms.map((x) => `(${x}, ${z - x})`).join(" ")}`)], `(${terms.map((x) => `${p[x]}·${q[z - x]}`).join(" + ")})/${a * b}`, () => sum(0, 2, (x) => sum(0, 2, (y) => (x + y === z ? (p[x] * q[y]) / a / b : 0))));
  }),
  G("convolution", "f_Z bir noktada", "f_Z at a point", (r) => {
    const i = r.num(0, 2, 1), z = r.pick([0.4, 0.5, 0.8, 1.2, 1.5, 1.6]), l = r.pick([1, 2]), conv = (f, g, hi) => () => integral((x) => f.p(x) * g.p(z - x), Math.max(0, z - hi), Math.min(z, f.hi), 40);
    return [() => value(t(`X, Y ~ U(0, 1) bağımsız, Z = X + Y. f_Z(${n3(z)})?`, `X, Y ~ U(0, 1) independent, Z = X + Y. f_Z(${n3(z)})?`), z <= 1 ? z : 2 - z, [t(`x'in sınırları: ${n3(Math.max(0, z - 1))} … ${n3(Math.min(1, z))}`, `The limits of x: ${n3(Math.max(0, z - 1))} … ${n3(Math.min(1, z))}`)], z <= 1 ? "z" : `2 − ${n3(z)}`, conv(D.uniform(0, 1), D.uniform(0, 1), 1)), () => value(t(`X ~ U(0, 1), Y ~ U(0, 2) bağımsız, Z = X + Y. f_Z(${n3(z)})?`, `X ~ U(0, 1), Y ~ U(0, 2) independent, Z = X + Y. f_Z(${n3(z)})?`), Math.min(1, z) / 2, [t(`x'in sınırları: 0 … ${n3(Math.min(1, z))}; f_Y = 1/2`, `The limits of x: 0 … ${n3(Math.min(1, z))}; f_Y = 1/2`)], `${n3(Math.min(1, z))}/2`, conv(D.uniform(0, 1), D.uniform(0, 2), 2)), () => value(t(`X, Y ~ Exp(${l}) bağımsız, Z = X + Y. f_Z(${n3(z)})?`, `X, Y ~ Exp(${l}) independent, Z = X + Y. f_Z(${n3(z)})?`), l * l * z * Math.exp(-l * z), ["f_Z(z) = λ²·z·e^(−λz)"], `${l * l}·${n3(z)}·e^(−${n3(l * z)})`, () => integral((x) => l * l * Math.exp(-l * x) * Math.exp(-l * (z - x)), 0, z, 20))][i]();
  }),
  G("convolution", "Toplamın ailesi", "The family of the sum", facts([
    ["X ~ Poi(3), Y ~ Poi(5) bağımsız. X + Y?", "X ~ Poi(3), Y ~ Poi(5) independent. X + Y?", "Poi(8)", ["Poi(4)", "Poi(15)", "Bin(8, 3/8)"], "Hızlar toplanır.", "The rates add up."],
    ["X ~ N(1, 4), Y ~ N(2, 9) bağımsız. X + Y?", "X ~ N(1, 4), Y ~ N(2, 9) independent. X + Y?", "N(3, 13)", ["N(3, 25)", "N(3, 5)", "N(2, 36)"], "Ortalamalar ve varyanslar toplanır.", "Means and variances add up."],
    ["X ~ N(1, 4), Y ~ N(2, 9) bağımsız. X − Y?", "X ~ N(1, 4), Y ~ N(2, 9) independent. X − Y?", "N(−1, 13)", ["N(−1, −5)", "N(−1, 5)", "N(3, 13)"], "Farkta da varyanslar toplanır.", "Variances add up for a difference too."],
    ["X ~ Bin(5, 0,3), Y ~ Bin(7, 0,3) bağımsız. X + Y?".replace(/0,3/g, "⅓"), "X ~ Bin(5, ⅓), Y ~ Bin(7, ⅓) independent. X + Y?", "Bin(12, ⅓)", ["Bin(12, ⅔)", "Bin(35, ⅓)", "Bin(12, 1/9)"], "Aynı p ile 12 deneme.", "12 trials with the same p."],
    ["Bağımsız üç Exp(2) değişkenin toplamı?", "The sum of three independent Exp(2) variables?", "Γ(3, 2)", ["Exp(6)", "Exp(2/3)", "Γ(2, 3)"], "3. olaya kadarki süre; Exp(6) en küçüklerinin dağılımıdır.", "The time to the third event; Exp(6) is the distribution of their minimum."],
    ["Bağımsız iki Geo(p) değişkenin toplamı?", "The sum of two independent Geo(p) variables?", "Pas(2, p)", ["Geo(2p)", "Geo(p²)", "Bin(2, p)"], "İkinci başarıya kadarki deneme sayısı.", "The number of trials to the second success."],
  ])),
  // ---- 22 covariance
  G("covariance", "Toplamın varyansı", "The variance of a sum", (r) => {
    const s1 = r.num(1, 5, 1), s2 = r.num(1, 5, 1), rho = r.pick([-0.5, -0.4, -0.2, 0.2, 0.5, 0.6]), a = r.num(1, 3, 1), b = r.pick([-2, -1, 1, 2]), cov = rho * s1 * s2, x = a * a * s1 ** 2 + b * b * s2 ** 2 + 2 * a * b * cov, co = (k) => (Math.abs(k) === 1 ? "" : Math.abs(k));
    return value(t(`σ_X = ${s1}, σ_Y = ${s2}, ρ = ${n3(rho)}. Var(${co(a)}X ${b < 0 ? "−" : "+"} ${co(b)}Y)?`, `σ_X = ${s1}, σ_Y = ${s2}, ρ = ${n3(rho)}. Var(${co(a)}X ${b < 0 ? "−" : "+"} ${co(b)}Y)?`), x, [`Cov(X, Y) = ρ·σ_X·σ_Y = ${n3(cov)}`], `${a}²·${s1 ** 2} + ${Math.abs(b)}²·${s2 ** 2} ${b < 0 ? "−" : "+"} 2·${a}·${Math.abs(b)}·(${n3(cov)})`, () => { const u = [s1, 0], v = [rho * s2, Math.sqrt(1 - rho * rho) * s2]; return u.reduce((s, q, i) => s + (a * q + b * v[i]) ** 2, 0); });
  }),
  G("covariance", "Tablodan kovaryans", "A covariance from a table", (r) => {
    const w = [r.num(1, 5, 1), r.num(1, 5, 1), r.num(1, 5, 1), r.num(1, 5, 1)], s = w.reduce((a, b) => a + b), exy = w[3] / s, ex = (w[2] + w[3]) / s, ey = (w[1] + w[3]) / s;
    return { ...value(t(`X ve Y 0 ya da 1. p(0,0) = ${w[0]}/${s}, p(0,1) = ${w[1]}/${s}, p(1,0) = ${w[2]}/${s}, p(1,1) = ${w[3]}/${s}. Cov(X, Y)?`, `X and Y are 0 or 1. p(0,0) = ${w[0]}/${s}, p(0,1) = ${w[1]}/${s}, p(1,0) = ${w[2]}/${s}, p(1,1) = ${w[3]}/${s}. Cov(X, Y)?`), exy - ex * ey, [`E[XY] = p(1,1) = ${n4(exy)}, E[X] = ${n4(ex)}, E[Y] = ${n4(ey)}`], `${n4(exy)} − ${n4(ex)}·${n4(ey)}`, () => (w[0] * w[3] - w[1] * w[2]) / s / s), tolAbs: 0.002 };
  }),
  G("covariance", "Ne söylenebilir?", "What can be said?", claims([
    ["Cov(X, Y) = 0 ise X ve Y bağımsızdır.", "If Cov(X, Y) = 0, X and Y are independent.", false, "X bakışık, Y = X² olsun: kovaryans 0, bağımlılık tam.", "Let X be symmetric and Y = X²: covariance 0, complete dependence."],
    ["X ve Y bağımsızsa Var(X − Y) = Var(X) + Var(Y).", "If X and Y are independent, Var(X − Y) = Var(X) + Var(Y).", true, "−Y'nin varyansı Y'ninkiyle aynıdır.", "−Y has the same variance as Y."],
    ["Birimi santimetreden metreye çevirmek korelasyonu değiştirir.", "Changing the unit from centimetres to metres changes the correlation.", false, "Pozitif ölçek hem kovaryansı hem σ'yı aynı oranda değiştirir.", "A positive scale changes covariance and σ by the same factor."],
    ["ρ = 0,9 ise X'teki artış Y'deki artışın nedenidir.", "If ρ = 0.9, the rise in X causes the rise in Y.", false, "Korelasyon neden–sonuç söylemez.", "Correlation says nothing about cause."],
    ["ρ = −1 ise Y, X'in azalan doğrusal bir işlevidir.", "If ρ = −1, Y is a decreasing linear function of X.", true, "|ρ| = 1 ancak tam doğrusal ilişkide olur.", "|ρ| = 1 only for an exact linear relation."],
    ["Cov(X, X) = 0.", "Cov(X, X) = 0.", false, "Cov(X, X) = Var(X).", "Cov(X, X) = Var(X)."],
  ])),
  // ---- 23 inequalities
  G("inequalities", "Markov mu, Chebyshev mi?", "Markov or Chebyshev?", (r) => {
    const m = r.pick([10, 20, 40, 50]), s = r.pick([2, 4, 5]), k = r.pick([2, 2.5, 3, 4]), i = r.pick([0, 1]), a = m * r.pick([2, 2.5, 4, 5]);
    return i ? prob(t(`X ≥ 0 ve E[X] = ${m}; başka bir şey bilinmiyor. P(X ≥ ${a}) için en iyi üst sınır?`, `X ≥ 0 and E[X] = ${m}; nothing else is known. The best upper bound for P(X ≥ ${a})?`), m / a, [T("Yalnız ortalama biliniyor: Markov.", "Only the mean is known: Markov.")], `${m}/${a}`) : prob(t(`E[X] = ${m}, Var(X) = ${s * s}. P(|X − ${m}| ≥ ${n3(k * s)}) için Chebyshev sınırı?`, `E[X] = ${m}, Var(X) = ${s * s}. Chebyshev's bound for P(|X − ${m}| ≥ ${n3(k * s)})?`), 1 / (k * k), ["P(|X − μ| ≥ c) ≤ σ²/c²"], `${s * s}/${n4((k * s) ** 2)}`, () => 1 / k ** 2);
  }),
  G("inequalities", "Hoeffding ile n", "n from Hoeffding", (r) => {
    const e = r.pick([0.02, 0.03, 0.05, 0.1]), d = r.pick([0.01, 0.05, 0.1]), h = r.pick([0, 1]), x = h ? Math.log(2 / d) / (2 * e * e) : 1 / (4 * e * e * d), n = Math.ceil(x - 1e-9);
    return whole(t(`0–1 değerli bağımsız gözlemlerin ortalaması gerçek değerden en az ${n3(e)} sapma olasılığı en çok ${n3(d)} olsun. ${h ? "Hoeffding" : "Chebyshev (σ² ≤ 1/4)"} ile en küçük n?`, `The mean of independent observations with values 0 or 1 should be off by ${n3(e)} or more with probability at most ${n3(d)}. The smallest n from ${h ? "Hoeffding" : "Chebyshev (σ² ≤ 1/4)"}?`), n, [h ? `2e^(−2n·${n3(e)}²) ≤ ${n3(d)} → n ≥ ln(${n3(2 / d)})/(2·${n3(e)}²) = ${n4(x)}` : `1/(4n·${n3(e)}²) ≤ ${n3(d)} → n ≥ ${n4(x)}`], "n", () => { const ok = (m) => (h ? 2 * Math.exp(-2 * m * e * e) : 1 / (4 * m * e * e)) <= d + 1e-12; let m = Math.max(1, n - 3); while (!ok(m)) m++; return m; });
  }),
  G("inequalities", "Hangi eşitsizlik?", "Which inequality?", facts([
    ["Yalnız X ≥ 0 ve E[X] biliniyor.", "Only X ≥ 0 and E[X] are known.", "Markov", ["Chebyshev", "Chernoff", "Hoeffding"], "Chebyshev varyans, Chernoff dağılım ister.", "Chebyshev needs the variance, Chernoff the distribution."],
    ["E[X] ve Var(X) biliniyor, X negatif de olabilir.", "E[X] and Var(X) are known, X may be negative.", "Chebyshev", ["Markov", "Chernoff", "Hoeffding"], "Markov negatif değerlerde geçersizdir.", "Markov fails with negative values."],
    ["Bağımsız, [0, 1] içinde değerler; varyans bilinmiyor; n'ye bağlı üstel sınır isteniyor.", "Independent values within [0, 1], unknown variance; a bound exponential in n is wanted.", "Hoeffding", ["Markov", "Chebyshev", "Chernoff"], "Hoeffding yalnız sınırlılığı kullanır.", "Hoeffding uses only boundedness."],
    ["Moment üreten fonksiyon biliniyor; uzak kuyruk için keskin bir sınır isteniyor.", "The moment generating function is known; a sharp bound for a far tail is wanted.", "Chernoff", ["Markov", "Chebyshev", "Hoeffding"], "e^(sX)'e Markov, sonra en iyi s.", "Markov on e^(sX), then the best s."],
    ["n arttıkça sınırı 1/n gibi azalan, varyansa dayanan eşitsizlik (ortalama için).", "The inequality for a mean, based on the variance, whose bound falls like 1/n.", "Chebyshev", ["Hoeffding", "Markov", "Chernoff"], "σ²/(nε²).", "σ²/(nε²)."],
    ["(X − μ)²'ye Markov uygulanınca çıkan eşitsizlik.", "What you get by applying Markov to (X − μ)².", "Chebyshev", ["Markov", "Hoeffding", "Chernoff"], "E[(X − μ)²] = σ².", "E[(X − μ)²] = σ²."],
  ], "Hangi eşitsizlik?", "Which inequality?")),
  // ---- 24 large numbers
  G("large-numbers", "Ortalamanın yayılımı", "The spread of the mean", (r) => {
    const s = r.num(2, 12, 1), n = r.pick([4, 9, 16, 25, 36, 64, 100]), i = r.pick([0, 1]), e = r.pick([1, 2, 3]), b = (s * s) / (n * e * e);
    return i || b >= 1 ? value(t(`Tek ölçümün standart sapması ${s}. ${n} bağımsız ölçümün ortalamasının standart sapması?`, `A single measurement has standard deviation ${s}. The standard deviation of the mean of ${n} independent ones?`), s / Math.sqrt(n), ["σ/√n"], `${s}/${Math.sqrt(n)}`, () => Math.sqrt(sum(1, n, () => (s / n) ** 2))) : prob(t(`σ = ${s}, n = ${n}. Ortalamanın μ'den en az ${e} sapma olasılığı için Chebyshev sınırı?`, `σ = ${s}, n = ${n}. Chebyshev's bound for the mean being off μ by ${e} or more?`), b, ["σ²/(n·ε²)"], `${s * s}/(${n}·${e * e})`, () => (s / Math.sqrt(n) / e) ** 2);
  }),
  G("large-numbers", "Yasa ne der?", "What does the law say?", claims([
    ["10 kez yazı geldiyse bir sonraki atışta tura olasılığı artar.", "After 10 tails in a row, heads becomes more likely on the next toss.", false, "Atışlar bağımsız; paranın belleği yok.", "The tosses are independent; a coin has no memory."],
    ["n büyüdükçe tura oranı ½'ye yaklaşır.", "As n grows, the share of heads approaches ½.", true, "Büyük sayılar yasası tam olarak budur.", "This is exactly the law of large numbers."],
    ["n büyüdükçe tura sayısı ile n/2 arasındaki fark sıfıra gider.", "As n grows, the difference between the number of heads and n/2 goes to zero.", false, "Fark tipik olarak √n gibi büyür; oranı küçülür.", "The difference typically grows like √n; it is the ratio that shrinks."],
    ["Anket hatasını yarıya indirmek için örneklemi dört katına çıkarmak gerekir.", "To halve the error of a poll you need four times the sample.", true, "Hata 1/√n ile orantılı.", "The error is proportional to 1/√n."],
    ["Aynı doğruluk için 80 milyonluk ülkede, 1 milyonluk şehirdekinin 80 katı kişiye sormak gerekir.", "For the same accuracy a country of 80 million needs 80 times the sample of a city of 1 million.", false, "Ana kütlenin büyüklüğü formülde yok (örneklem yanında çok büyükse).", "The size of the population is not in the formula (as long as it is much larger than the sample)."],
    ["Yₙ olasılıkta 0'a yakınsıyorsa E[Yₙ] de 0'a gider.", "If Yₙ converges to 0 in probability, E[Yₙ] goes to 0 as well.", false, "Yₙ = n² (olasılık 1/n), yoksa 0: E[Yₙ] = n.", "Yₙ = n² with probability 1/n, else 0: E[Yₙ] = n."],
  ])),
  G("large-numbers", "Yakınsama hızı", "How fast it converges", (r) => {
    const n = r.pick([5, 10, 20, 50]), e = r.pick([0.05, 0.1, 0.2]), i = r.pick([0, 1]), a = r.pick([1, 2]);
    return i ? prob(t(`Xᵢ ~ U(0, 1) bağımsız, Yₙ = min(X₁, …, Xₙ). P(Yₙ ≥ ${n3(e)}), n = ${n}?`, `Xᵢ ~ U(0, 1) independent, Yₙ = min(X₁, …, Xₙ). P(Yₙ ≥ ${n3(e)}) for n = ${n}?`), (1 - e) ** n, [T("Hepsi ε'yi aşmalı; n büyüdükçe 0'a gider.", "All must exceed ε; it goes to 0 as n grows.")], `${n3(1 - e)}^${n}`, () => 1 - integral((y) => n * (1 - y) ** (n - 1), 0, e, 60)) : prob(t(`Xᵢ ~ Exp(${a}) bağımsız, Yₙ = min(X₁, …, Xₙ). P(Yₙ ≥ ${n3(e)}), n = ${n}?`, `Xᵢ ~ Exp(${a}) independent, Yₙ = min(X₁, …, Xₙ). P(Yₙ ≥ ${n3(e)}) for n = ${n}?`), Math.exp(-a * n * e), [t(`En küçük, ${a * n} hızıyla üstel.`, `The minimum is exponential with rate ${a * n}.`)], `e^(−${a * n}·${n3(e)})`, () => (1 - D.exponential(a).cdf(e)) ** n);
  }),
  // ---- 25 central limit
  G("central-limit", "Toplam için", "For a sum", (r) => {
    const m = r.num(5, 80, 5), s = r.pick([3, 5, 6, 10, 12]), n = r.pick([25, 36, 49, 64, 100]), z = r.pick([-1.5, -1, -0.5, 0.5, 1, 1.5, 2]), q = Math.sqrt(n) * s, x = Math.round(n * m + z * q), zz = zs(x, n * m, q), gt = zz > 0;
    return prob(t(`Bağımsız ${n} terimin her birinin ortalaması ${m}, standart sapması ${s}. Toplamın ${x}'i ${gt ? "aşma" : "aşmama"} olasılığı (yaklaşık)?`.replace("'i ", " değerini "), `${n} independent terms each have mean ${m} and standard deviation ${s}. The probability (roughly) that the sum is ${gt ? "above" : "below"} ${x}?`), Phi(-Math.abs(zz)), [`E = ${n}·${m} = ${n * m}, σ = ${s}·√${n} = ${q}`, `z = (${x} − ${n * m})/${q} = ${n3(zz)}`], gt ? `1 − Φ(${n3(zz)})` : `Φ(${n3(zz)})`, () => { const v = integral(D.normal(n * m, q).p, n * m - 9 * q, x, 200); return gt ? 1 - v : v; });
  }),
  G("central-limit", "Yarım birimle", "With the half unit", (r) => {
    const [n, p] = r.pick([[100, 0.5], [64, 0.5], [100, 0.2], [100, 0.1], [36, 0.5], [225, 0.2]]), m = n * p, s = Math.sqrt(m * (1 - p)), k = Math.round(m + r.pick([-1, 0.5, 1, 1.5]) * s), z = (k + 0.5 - m) / s;
    return { ...prob(t(`S ~ Bin(${n}, ${n3(p)}). Yarım birim düzeltmesiyle P(S ≤ ${k})?`, `S ~ Bin(${n}, ${n3(p)}). P(S ≤ ${k}) with the half-unit correction?`), Phi(z), [`E = ${n3(m)}, σ = ${n3(s)}`, `z = (${k} + ${n3(0.5)} − ${n3(m)})/${n3(s)} = ${n4(z)}`], `Φ(${n4(z)})`), near: () => D.binomial(n, p).cdf(k) };
  }),
  G("central-limit", "Örneklem büyüklüğü", "Sample size", (r) => {
    const [c, z] = r.pick([[0.9, 1.645], [0.95, 1.96], [0.99, 2.576]]), poll = r.pick([0, 1]), e = poll ? r.pick([0.02, 0.03, 0.04, 0.05]) : r.pick([1, 2, 3]), s = poll ? 0.5 : r.pick([8, 10, 12, 15, 20]), x = ((z * s) / e) ** 2, n = Math.ceil(x);
    return { ...whole(t(poll ? `Bir anketin hata payı ${pct(c)} güvenle en çok ${n3(e)} olsun (p bilinmiyor, σ ≤ 1/2). En az kaç kişi?` : `σ = ${s}. Ortalamanın μ'den en çok ${e} sapma olasılığı ${n3(c)} olsun. En az kaç gözlem?`, poll ? `The margin of error of a poll should be at most ${n3(e)} with ${pct(c)} confidence (p unknown, σ ≤ 1/2). At least how many people?` : `σ = ${s}. The mean should be within ${e} of μ with probability ${n3(c)}. At least how many observations?`), n, [`z = ${n4(z)}`, `n ≥ (${n4(z)}·${n3(s)}/${n3(e)})² = ${n4(x)}`], "n"), tol: 0, tolAbs: 0.9 };
  }),
  // ---- 26 sampling distributions
  G("sampling-distributions", "x̄ ve s²", "x̄ and s²", (r) => {
    const m = r.num(8, 30, 1), dev = r.pick([[-2, -1, 0, 1, 2], [-3, 0, 0, 1, 2], [-4, -1, 1, 1, 3], [-2, -2, 0, 1, 3], [-3, -1, 1, 3], [-2, 0, 0, 2], [-4, 0, 1, 3]]), xs = shuffle(r, dev.map((d) => d + m)), ss = dev.reduce((a, d) => a + d * d, 0), v = r.pick([0, 1]), x = ss / (dev.length - 1);
    return value(t(`Örneklem: ${xs.join(", ")}. ${v ? "s²" : "s"}?`, `The sample: ${xs.join(", ")}. ${v ? "s²" : "s"}?`), v ? x : Math.sqrt(x), [`x̄ = ${m}`, `Σ(xᵢ − x̄)² = ${ss}`], v ? `${ss}/${dev.length - 1}` : `√(${ss}/${dev.length - 1})`, () => (v ? variance(xs) : Math.sqrt(variance(xs))));
  }),
  G("sampling-distributions", "Hangi dağılım?", "Which distribution?", facts([
    ["Normal ana kütle, σ biliniyor: (X̄ − μ)/(σ/√n).", "Normal population, σ known: (X̄ − μ)/(σ/√n).", "N(0, 1)", ["t, ν = n − 1", "χ², ν = n − 1", "F"], "Paydada rasgele bir şey yok.", "Nothing in the denominator is random."],
    ["Normal ana kütle, n = 10: (X̄ − μ)/(S/√n).", "Normal population, n = 10: (X̄ − μ)/(S/√n).", "t, ν = 9", ["t, ν = 10", "N(0, 1)", "χ², ν = 9"], "σ yerine S gelince t; ν = n − 1.", "With S for σ it is t; ν = n − 1."],
    ["Normal ana kütle, n = 10: 9S²/σ².", "Normal population, n = 10: 9S²/σ².", "χ², ν = 9", ["χ², ν = 10", "t, ν = 9", "F"], "Kareler toplamı; ν = n − 1.", "A sum of squares; ν = n − 1."],
    ["İki bağımsız normal örneklem, n₁ = 6, n₂ = 9, eşit σ: S₁²/S₂².", "Two independent normal samples, n₁ = 6, n₂ = 9, equal σ: S₁²/S₂².", "F, (5, 8)", ["F, (6, 9)", "F, (8, 5)", "t, ν = 13"], "Önce payın serbestlik derecesi.", "First the degrees of freedom of the numerator."],
    ["Z₁, …, Z₅ bağımsız N(0, 1): Z₁² + … + Z₅².", "Z₁, …, Z₅ independent N(0, 1): Z₁² + … + Z₅².", "χ², ν = 5", ["χ², ν = 4", "N(0, 5)", "t, ν = 5"], "Tanımın kendisi; burada ortalama çıkarılmıyor.", "The definition itself; no mean is subtracted here."],
    ["Ana kütle çarpık, n = 200: X̄.", "A skewed population, n = 200: X̄.", ["yaklaşık normal", "roughly normal"], [["ana kütle gibi çarpık", "as skewed as the population"], "t, ν = 199", "χ², ν = 199"], "Merkezi limit teoremi.", "The central limit theorem."],
  ], "Dağılımı?", "Its distribution?")),
  G("sampling-distributions", "İki ortalamanın farkı", "The difference of two means", (r) => {
    const s1 = r.pick([3, 4, 6]), s2 = r.pick([4, 5, 8]), n1 = r.pick([9, 16, 36]), n2 = r.pick([16, 25, 64]), m1 = r.num(20, 30, 1), m2 = m1 - r.num(1, 3, 1), d = m1 - m2 + r.pick([1, 2]), v = (s1 * s1) / n1 + (s2 * s2) / n2, z = (d - m1 + m2) / Math.sqrt(v);
    return { ...prob(t(`1: μ = ${m1}, σ = ${s1}, n = ${n1}; 2: μ = ${m2}, σ = ${s2}, n = ${n2} (bağımsız, normal). X̄₁ − X̄₂ farkının ${d}'yi aşma olasılığı?`.replace("'yi", " değerini"), `1: μ = ${m1}, σ = ${s1}, n = ${n1}; 2: μ = ${m2}, σ = ${s2}, n = ${n2} (independent, normal). The probability that X̄₁ − X̄₂ exceeds ${d}?`), 1 - Phi(z), [`E = ${m1 - m2}, Var = ${s1 * s1}/${n1} + ${s2 * s2}/${n2} = ${n4(v)}`, `z = ${n3(z)}`], `1 − Φ(${n3(z)})`, () => 1 - integral(D.normal(m1 - m2, Math.sqrt(v)).p, m1 - m2 - 9 * Math.sqrt(v), d, 200)), tolAbs: 0.003 };
  }),
  // ---- 27 estimators
  G("estimators", "Ağırlıklı ortalama", "A weighted mean", (r) => {
    const a = r.num(1, 4, 1), b = r.num(1, 4, 1), c = r.pick([a + b, a + b + 1]), s2 = r.num(2, 10, 1), m = r.num(2, 9, 1), i = r.num(0, 2, 1), bias = ((a + b) / c - 1) * m, v = ((a * a + b * b) / (c * c)) * s2, one = (k) => (k === 1 ? "" : k);
    return value(t(`X₁, X₂ bağımsız, ortalama μ = ${m}, varyans ${s2}. Θ̂ = (${one(a)}X₁ + ${one(b)}X₂)/${c}. ${["Yanlılığı", "Varyansı", "Ortalama kare hatası (MSE)"][i]}?`, `X₁, X₂ are independent with mean μ = ${m} and variance ${s2}. Θ̂ = (${one(a)}X₁ + ${one(b)}X₂)/${c}. Its ${["bias", "variance", "mean squared error"][i]}?`), [bias, v, v + bias * bias][i], [`E[Θ̂] = ${a + b}/${c}·${m} = ${n4(((a + b) / c) * m)}`, `Var = (${a}² + ${b}²)/${c}²·${s2} = ${n4(v)}`], [`${n4(((a + b) / c) * m)} − ${m}`, `(${a ** 2} + ${b ** 2})/${c ** 2}·${s2}`, `${n4(v)} + (${n4(bias)})²`][i], () => { const e2 = (a * a * (s2 + m * m) + 2 * a * b * m * m + b * b * (s2 + m * m)) / (c * c), e = ((a + b) * m) / c; return [e - m, e2 - e * e, e2 - 2 * m * e + m * m][i]; });
  }),
  G("estimators", "Yansız mı, tutarlı mı?", "Unbiased, consistent?", facts([
    ["Θ̂ = X₁ (μ için)", "Θ̂ = X₁ (for μ)", ["yansız, tutarlı değil", "unbiased, not consistent"], [["yansız ve tutarlı", "unbiased and consistent"], ["yanlı ama tutarlı", "biased but consistent"], ["yanlı, tutarlı değil", "biased, not consistent"]], "E[X₁] = μ, ama veri arttıkça değişmez.", "E[X₁] = μ, but more data change nothing."],
    ["Θ̂ = X̄ (μ için)", "Θ̂ = X̄ (for μ)", ["yansız ve tutarlı", "unbiased and consistent"], [["yansız, tutarlı değil", "unbiased, not consistent"], ["yanlı ama tutarlı", "biased but consistent"], ["yanlı, tutarlı değil", "biased, not consistent"]], "MSE = σ²/n → 0.", "MSE = σ²/n → 0."],
    ["Θ̂ = Σ(Xᵢ − X̄)²/n (σ² için)", "Θ̂ = Σ(Xᵢ − X̄)²/n (for σ²)", ["yanlı ama tutarlı", "biased but consistent"], [["yansız ve tutarlı", "unbiased and consistent"], ["yansız, tutarlı değil", "unbiased, not consistent"], ["yanlı, tutarlı değil", "biased, not consistent"]], "Beklenen değeri (n − 1)σ²/n; yanlılık 0'a gider.", "Its expectation is (n − 1)σ²/n; the bias goes to 0."],
    ["Xᵢ ~ U(0, θ), Θ̂ = max Xᵢ (θ için)", "Xᵢ ~ U(0, θ), Θ̂ = max Xᵢ (for θ)", ["yanlı ama tutarlı", "biased but consistent"], [["yansız ve tutarlı", "unbiased and consistent"], ["yansız, tutarlı değil", "unbiased, not consistent"], ["yanlı, tutarlı değil", "biased, not consistent"]], "E = nθ/(n + 1): hep eksik, ama fark kapanır.", "E = nθ/(n + 1): always short, but the gap closes."],
    ["Θ̂ = X̄ + 1 (μ için)", "Θ̂ = X̄ + 1 (for μ)", ["yanlı, tutarlı değil", "biased, not consistent"], [["yansız ve tutarlı", "unbiased and consistent"], ["yansız, tutarlı değil", "unbiased, not consistent"], ["yanlı ama tutarlı", "biased but consistent"]], "μ + 1'e yakınsar.", "It converges to μ + 1."],
    ["Θ̂ = X̄ + 1/n (μ için)", "Θ̂ = X̄ + 1/n (for μ)", ["yanlı ama tutarlı", "biased but consistent"], [["yansız ve tutarlı", "unbiased and consistent"], ["yansız, tutarlı değil", "unbiased, not consistent"], ["yanlı, tutarlı değil", "biased, not consistent"]], "Yanlılık 1/n, varyans σ²/n; ikisi de 0'a gider.", "Bias 1/n, variance σ²/n; both go to 0."],
  ], "tahmincisi nasıldır?", "– what kind of estimator is it?")),
  // ---- 28 maximum likelihood
  G("maximum-likelihood", "Veriden tahmin", "From data to an estimate", (r) => {
    const i = r.num(0, 3, 1), n = r.num(4, 6, 1), xs = Array.from({ length: n }, () => (i === 0 ? r.num(0.2, 4, 0.1) : i === 3 ? r.num(1, 9, 0.1) : r.num(i === 2 ? 1 : 0, 7, 1))), S = xs.reduce((a, b) => a + b, 0) || 1; if (!xs.some(Boolean)) xs[0] = 1;
    const list = xs.map(n3).join("; "), m = mean(xs), rows = [["Exp(θ): f(x) = θe^(−θx)", 1 / m, `${n}/${n3(S)}`, "n ln θ − θΣxᵢ → n/θ = Σxᵢ"], ["Poi(θ)", m, `${n3(S)}/${n}`, "Σxᵢ ln θ − nθ → Σxᵢ/θ = n"], ["Geo(θ), x = 1, 2, …", 1 / m, `${n}/${n3(S)}`, "n ln θ + (Σxᵢ − n) ln(1 − θ)"], ["U(0, θ)", Math.max(...xs), T("en büyük veri", "the largest value"), T("L = θ^(−n), yalnız θ ≥ max xᵢ iken: en küçük izinli θ.", "L = θ^(−n) only for θ ≥ max xᵢ: the smallest allowed θ.")]][i];
    const ln = [(q) => n * Math.log(q) - q * S, (q) => S * Math.log(q) - n * q, (q) => n * Math.log(q) + (S - n) * Math.log(1 - q), null][i];
    return value(t(`Model ${rows[0]}; veri: ${list}. En çok olabilirlik tahmini?`, `The model is ${rows[0]}; data: ${list}. The maximum likelihood estimate?`), rows[1], [rows[3]], rows[2], ln ? () => { let best = 0, at = -Infinity; const hi = i === 2 ? 1 : 8; for (let k = 1; k < 16000; k++) { const q = (hi * k) / 16000, v = ln(q); if (v > at) { at = v; best = q; } } return i === 2 && S === n ? 1 : best; } : undefined);
  }),
  G("maximum-likelihood", "Formülünü bul", "Find the formula", facts([
    ["f(x; θ) = θx^(θ − 1), 0 < x < 1.", "f(x; θ) = θx^(θ − 1), 0 < x < 1.", "−n/Σ ln xᵢ", ["n/Σxᵢ", "Σxᵢ/n", "max xᵢ"], "n ln θ + (θ − 1)Σ ln xᵢ; türev n/θ + Σ ln xᵢ = 0.", "n ln θ + (θ − 1)Σ ln xᵢ; the derivative n/θ + Σ ln xᵢ = 0."],
    ["f(x; θ) = θe^(−θx), x ≥ 0.", "f(x; θ) = θe^(−θx), x ≥ 0.", "n/Σxᵢ", ["Σxᵢ/n", "−n/Σ ln xᵢ", "min xᵢ"], "n ln θ − θΣxᵢ.", "n ln θ − θΣxᵢ."],
    ["f(x; θ) = (1/θ)e^(−x/θ), x ≥ 0.", "f(x; θ) = (1/θ)e^(−x/θ), x ≥ 0.", "Σxᵢ/n", ["n/Σxᵢ", "max xᵢ", "−n/Σ ln xᵢ"], "Burada θ ortalamadır: −n ln θ − Σxᵢ/θ.", "Here θ is the mean: −n ln θ − Σxᵢ/θ."],
    ["f(x; θ) = 1/θ, 0 ≤ x ≤ θ.", "f(x; θ) = 1/θ, 0 ≤ x ≤ θ.", "max xᵢ", ["2Σxᵢ/n", "Σxᵢ/n", "min xᵢ"], "θ^(−n) azalan; izin verilen en küçük θ.", "θ^(−n) falls; the smallest allowed θ."],
    ["f(x; θ) = e^(−(x − θ)), x ≥ θ.", "f(x; θ) = e^(−(x − θ)), x ≥ θ.", "min xᵢ", ["Σxᵢ/n", "max xᵢ", "Σxᵢ/n − 1"], "L = e^(nθ − Σxᵢ) artan, ama θ ≤ min xᵢ olmalı.", "L = e^(nθ − Σxᵢ) rises, but θ ≤ min xᵢ is needed."],
    ["N(0, θ), θ varyans.", "N(0, θ), θ the variance.", "Σxᵢ²/n", ["Σ(xᵢ − x̄)²/(n − 1)", "(Σxᵢ/n)²", "Σxᵢ/n"], "−(n/2) ln θ − Σxᵢ²/(2θ); ortalama 0 olarak biliniyor.", "−(n/2) ln θ − Σxᵢ²/(2θ); the mean is known to be 0."],
  ], "En çok olabilirlik tahmini?", "The maximum likelihood estimate?")),
  G("maximum-likelihood", "Kaç balık?", "How many fish?", (r) => {
    const n = r.num(5, 9, 1), k = r.num(1, n - 1, 1), m = r.pick([3, 4, 5, 6]), L = Array.from({ length: m + 1 }, (_, j) => (j / m) ** k * (1 - j / m) ** (n - k)), best = L.indexOf(Math.max(...L)), tie = L.filter((x) => Math.abs(x - L[best]) < 1e-12).length > 1;
    if (tie) return whole(t(`Torbada ${m} bilye var, θ tanesi beyaz. Yerine koyarak ${m} çekişin hepsi beyaz geldi. En çok olabilirlik tahmini?`, `A bag holds ${m} marbles, θ of them white. All of ${m} draws with replacement were white. The maximum likelihood estimate?`), m, [T("(θ/m)^n, θ ile artar.", "(θ/m)^n grows with θ.")], "θ_ML");
    return whole(t(`Torbada ${m} bilye var, θ tanesi beyaz. Yerine koyarak ${n} çekişte ${k} beyaz geldi. En çok olabilirlik tahmini?`, `A bag holds ${m} marbles, θ of them white. ${n} draws with replacement gave ${k} white. The maximum likelihood estimate?`), best, [`L(θ) = (θ/${m})^${k}·(1 − θ/${m})^${n - k}`, `L(0 … ${m}): ${L.map((x) => (x ? fmt(x, 3) : "0")).join("; ")}`], "θ_ML");
  }),
  // ---- 29 confidence intervals
  G("confidence-intervals", "Yarı genişlik", "The half-width", (r) => {
    const known = r.pick([0, 1]), n = known ? r.pick([16, 25, 36, 49, 64, 100]) : r.pick([5, 8, 9, 10, 16, 25]), s = r.num(2, 15, 1), xb = r.num(30, 200, 5), c = r.pick([0.9, 0.95, 0.99]), q = 1 - (1 - c) / 2, z = D.quantile(known ? D.normal(0, 1) : D.student(n - 1), q), e = (z * s) / Math.sqrt(n), up = r.pick([0, 1]);
    return { ...value(t(`n = ${n}, x̄ = ${xb}, ${known ? "σ" : "s"} = ${s} (normal ana kütle). μ için ${pct(c)} güven aralığının ${up ? "üst" : "alt"} ucu?`, `n = ${n}, x̄ = ${xb}, ${known ? "σ" : "s"} = ${s} (normal population). The ${up ? "upper" : "lower"} end of the ${pct(c)} confidence interval for μ?`), up ? xb + e : xb - e, [known ? T("σ biliniyor: z.", "σ is known: z.") : t(`σ bilinmiyor: t, ν = ${n - 1}.`, `σ is unknown: t, ν = ${n - 1}.`), `${known ? "z" : "t"} = ${n4(z)}, ±${n4(z)}·${s}/√${n} = ±${n4(e)}`], `${xb} ${up ? "+" : "−"} ${n4(e)}`), tol: 0, tolAbs: Math.max(0.02, e * 0.02) };
  }),
  G("confidence-intervals", "Oran için aralık", "An interval for a proportion", (r) => {
    const n = r.pick([100, 200, 400, 500, 1000]), k = Math.round(n * r.num(0.1, 0.7, 0.05)), p = k / n, [c, z] = r.pick([[0.9, 1.645], [0.95, 1.96], [0.99, 2.576]]), e = z * Math.sqrt((p * (1 - p)) / n);
    return { ...prob(t(`${n} kişiden ${k} tanesi “evet” dedi. ${pct(c)} güven aralığının yarı genişliği?`, `${k} of ${n} people said “yes”. The half-width of the ${pct(c)} confidence interval?`), e, [`k/n = ${n3(p)}, z = ${n4(z)}`], `${n4(z)}·√(${n3(p)}·${n3(1 - p)}/${n})`, () => z * D.spread(D.binomial(n, p)) / n), tol: 0.03, tolAbs: 0.0005 };
  }),
  G("confidence-intervals", "Doğru okuma", "Reading it right", claims([
    ["%95 aralık [12, 18] ise μ 0,95 olasılıkla bu aralıktadır.", "If the 95% interval is [12, 18], μ lies in it with probability 0.95.", false, "μ sabit; olasılık, aralığı üreten yöntemindir.", "μ is fixed; the probability belongs to the method that makes intervals."],
    ["Aynı yöntemle kurulan çok sayıda %95 aralığın yaklaşık %95'i μ'yü içerir.", "Of many 95% intervals built the same way, about 95% contain μ.", true, "Güven düzeyinin tanımı.", "This is the definition of the confidence level."],
    ["%99 aralık, aynı veriden kurulan %95 aralıktan daha dardır.", "A 99% interval is narrower than the 95% interval from the same data.", false, "Daha büyük çarpan, daha geniş aralık.", "A larger multiplier, a wider interval."],
    ["n dört katına çıkınca aralık yarıya iner (σ biliniyor).", "With four times the data the interval is half as wide (σ known).", true, "Genişlik 1/√n ile orantılı.", "The width is proportional to 1/√n."],
    ["Tek tek gözlemlerin %95'i, ortalama için %95 güven aralığının içindedir.", "95% of the single observations lie in the 95% confidence interval for the mean.", false, "Aralık ortalamanın belirsizliğini gösterir, verinin yayılımını değil.", "The interval shows the uncertainty of the mean, not the spread of the data."],
    ["σ bilinmiyor ve n = 6 ise z yerine t kullanmak aralığı genişletir.", "With σ unknown and n = 6, using t instead of z widens the interval.", true, "t'nin kuyrukları kalındır: t(5) için 2,571, z için 1,96.", "t has heavier tails: 2.571 for t(5), 1.96 for z."],
  ])),
  // ---- 30 hypothesis tests
  G("hypothesis-tests", "İstatistiği hesapla", "Compute the statistic", (r) => {
    const mu = r.pick([20, 50, 75, 100, 120]), s = r.pick([4, 5, 6, 8, 10, 12]), n = r.pick([9, 16, 25, 36, 64]), d = r.pick([-3, -2, -1.5, 1.5, 2, 2.5, 3]), known = r.pick([0, 1]), x = (d * Math.sqrt(n)) / s;
    return value(t(`H₀: μ = ${mu}. n = ${n}, x̄ = ${n4(mu + d)}, ${known ? "σ" : "s"} = ${s}. ${known ? "z" : "t"} istatistiği?`, `H₀: μ = ${mu}. n = ${n}, x̄ = ${n4(mu + d)}, ${known ? "σ" : "s"} = ${s}. The ${known ? "z" : "t"} statistic?`), x, ["(x̄ − μ₀)/(s/√n)"], `(${n4(mu + d)} − ${mu})/(${s}/${Math.sqrt(n)})`, () => meanTest({ mu0: mu, xbar: mu + d, s, n, alpha: 0.05, side: "two", known: !!known }).stat);
  }),
  G("hypothesis-tests", "p-değeri", "The p-value", (r) => {
    const z = r.pick([1.2, 1.5, 1.75, 1.9, 2, 2.1, 2.25, 2.5]), side = r.pick(["two", "more", "less"]), stat = side === "less" ? -z : z, x = side === "two" ? 2 * (1 - Phi(z)) : 1 - Phi(z), sign = { two: "≠", more: ">", less: "<" }[side];
    return { ...prob(t(`H₁: μ ${sign} μ₀, σ biliniyor, z = ${n3(stat)}. p-değeri?`, `H₁: μ ${sign} μ₀, σ known, z = ${n3(stat)}. The p-value?`), x, [side === "two" ? T("İki kuyruk.", "Both tails.") : T("Yalnız H₁'in gösterdiği kuyruk.", "Only the tail H₁ points to.")], side === "two" ? `2·(1 − Φ(${n3(z)}))` : `1 − Φ(${n3(z)})`, () => meanTest({ mu0: 0, xbar: stat, s: 1, n: 1, alpha: 0.05, side, known: true }).p) };
  }),
  G("hypothesis-tests", "Karar", "The decision", (r) => {
    const n = r.pick([8, 10, 12, 16, 20]), a = r.pick([0.05, 0.01]), side = r.pick(["two", "more", "less"]), mu = r.pick([10, 25, 60]), s = r.pick([2, 3, 4]); let st, res; do { st = r.num(1.2, 3.6, 0.1) * (side === "less" ? -1 : side === "two" ? r.pick([-1, 1]) : 1); res = meanTest({ mu0: mu, xbar: mu + (st * s) / Math.sqrt(n), s, n, alpha: a, side, known: false }); } while (Math.abs(Math.abs(res.stat) - Math.abs(res.crit)) < 0.05);
    const sign = { two: "≠", more: ">", less: "<" }[side], o = [T("H₀ reddedilir", "reject H₀"), T("H₀ reddedilemez", "do not reject H₀")];
    return { q: t(`H₀: μ = ${mu}, H₁: μ ${sign} ${mu}, α = ${n3(a)}. n = ${n}, t = ${n3(st)}. Karar? (t tablosu: sınır ${n4(Math.abs(res.crit))})`, `H₀: μ = ${mu}, H₁: μ ${sign} ${mu}, α = ${n3(a)}. n = ${n}, t = ${n3(st)}. The decision? (t table: limit ${n4(Math.abs(res.crit))})`), options: o, answer: res.reject ? 0 : 1, steps: [`ν = ${n - 1}; ${side === "two" ? "|t|" : "t"} ${side === "less" ? "<" : ">"} ${side === "less" ? "−" : ""}${n4(Math.abs(res.crit))} ?`, `p = ${n3(res.p)}`, res.reject ? o[0] : o[1]] };
  }),
  G("hypothesis-tests", "Hangi hata?", "Which error?", facts([
    ["H₀: ilaç etkisiz. İlaç gerçekte etkisiz ama “etkili” dendi.", "H₀: the drug has no effect. It has none, but was declared effective.", ["I. tür hata", "type I error"], [["II. tür hata", "type II error"], ["doğru karar", "a right decision"], ["güç", "power"]], "Doğru H₀ reddedildi.", "A true H₀ was rejected."],
    ["H₀: parça sağlam. Parça bozuk ama test yakalamadı.", "H₀: the part is sound. It is faulty, but the test missed it.", ["II. tür hata", "type II error"], [["I. tür hata", "type I error"], ["doğru karar", "a right decision"], ["güç", "power"]], "Yanlış H₀ reddedilmedi.", "A false H₀ was not rejected."],
    ["H₀ yanlışken onu reddetme olasılığı.", "The probability of rejecting H₀ when it is false.", ["güç, 1 − β", "power, 1 − β"], ["α", "β", ["p-değeri", "p-value"]], "Kaçırmama olasılığı.", "The probability of not missing."],
    ["Araştırmacının test öncesinde seçtiği, doğru H₀'ı reddetme olasılığı.", "The probability of rejecting a true H₀ that is chosen before the test.", "α", ["β", ["p-değeri", "p-value"], "1 − β"], "Anlamlılık düzeyi.", "The level of significance."],
    ["H₀ doğruyken gözlenen kadar ya da daha aykırı sonuç olasılığı.", "The probability, under H₀, of a result at least as extreme as the one observed.", ["p-değeri", "p-value"], ["α", "β", "1 − β"], "Veriden hesaplanır; α ile karşılaştırılır.", "It is computed from the data and compared with α."],
    ["n sabitken α 0,05'ten 0,01'e indirilince büyüyen.", "What grows when n is fixed and α goes from 0.05 to 0.01.", "β", ["α", "1 − β", ["ret bölgesi", "the rejection region"]], "Ret zorlaşır, kaçırmalar artar.", "Rejecting gets harder and more is missed."],
  ], "Bu hangisidir?", "Which one is it?")),
  // ---- 31 likelihood ratio
  G("likelihood-ratio", "Eşik ve kaçırma", "Threshold and miss", (r) => {
    const a = r.pick([0.01, 0.05, 0.1]), l1 = r.pick([0.1, 0.2, 0.25, 0.5]), ask = r.pick([0, 1]), g = -Math.log(a), b = 1 - Math.exp(-l1 * g);
    return (ask ? prob : value)(t(`H₀: X ~ Exp(1), H₁: X ~ Exp(${n3(l1)}). α = ${n3(a)} için olabilirlik oranı testinin ${ask ? "β'sı" : "eşiği γ (x > γ ise ret)"}?`, `H₀: X ~ Exp(1), H₁: X ~ Exp(${n3(l1)}). For α = ${n3(a)}, the ${ask ? "β" : "threshold γ (reject if x > γ)"} of the likelihood ratio test?`), ask ? b : g, [t(`L(x) = ${n3(l1)}·e^(${n3(1 - l1)}x) artan: x > γ.`, `L(x) = ${n3(l1)}·e^(${n3(1 - l1)}x) increases: x > γ.`), `e^(−γ) = ${n3(a)} → γ = ${n4(g)}`], ask ? `1 − e^(−${n3(l1)}·${n4(g)})` : `−ln ${n3(a)}`, () => (ask ? D.exponential(l1).cdf(D.quantile(D.exponential(1), 1 - a)) : D.quantile(D.exponential(1), 1 - a)));
  }),
  G("likelihood-ratio", "Normal ortalamalar", "Normal means", (r) => {
    const n = r.pick([1, 4, 9, 16]), m = r.pick([0.5, 1, 1.5, 2]), [a, z] = r.pick([[0.05, 1.645], [0.1, 1.282], [0.01, 2.326]]), g = z / Math.sqrt(n), zz = (g - m) * Math.sqrt(n), ask = r.pick([0, 1]);
    return { ...(ask ? prob : value)(t(`X₁, …, X_n ~ N(μ, 1), n = ${n}. H₀: μ = 0, H₁: μ = ${n3(m)}, α = ${n3(a)}. ${ask ? "β" : "x̄ için eşik γ"}?`, `X₁, …, X_n ~ N(μ, 1), n = ${n}. H₀: μ = 0, H₁: μ = ${n3(m)}, α = ${n3(a)}. ${ask ? "β" : "The threshold γ for x̄"}?`), ask ? Phi(zz) : g, [T("L, x̄ ile artar: x̄ > γ ise ret.", "L increases with x̄: reject if x̄ > γ."), `γ = ${n4(z)}/√${n} = ${n4(g)}`], ask ? `Φ((${n4(g)} − ${n3(m)})·√${n})` : `${n4(z)}/${Math.sqrt(n)}`, () => (ask ? D.normal(m, 1 / Math.sqrt(n)).cdf(g) : D.quantile(D.normal(0, 1 / Math.sqrt(n)), 1 - a))), tolAbs: ask ? 0.002 : 0.002 };
  }),
  G("likelihood-ratio", "Ret bölgesinin biçimi", "The shape of the rejection region", facts([
    ["H₀: N(0, 1), H₁: N(3, 1).", "H₀: N(0, 1), H₁: N(3, 1).", "x > γ", ["x < γ", "|x| > γ", "|x| < γ"], "L = e^(3x − 9/2) artan.", "L = e^(3x − 9/2) increases."],
    ["H₀: N(0, 1), H₁: N(−2, 1).", "H₀: N(0, 1), H₁: N(−2, 1).", "x < γ", ["x > γ", "|x| > γ", "|x| < γ"], "L = e^(−2x − 2) azalan.", "L = e^(−2x − 2) decreases."],
    ["H₀: N(0, 1), H₁: N(0, 4).", "H₀: N(0, 1), H₁: N(0, 4).", "|x| > γ", ["x > γ", "x < γ", "|x| < γ"], "L = ½e^(3x²/8), x² ile artar.", "L = ½e^(3x²/8) grows with x²."],
    ["H₀: N(0, 4), H₁: N(0, 1).", "H₀: N(0, 4), H₁: N(0, 1).", "|x| < γ", ["|x| > γ", "x > γ", "x < γ"], "H₁ daha dar: ortadaki değerler H₁'i destekler.", "H₁ is narrower: central values favour it."],
    ["H₀: Exp(1), H₁: Exp(3).", "H₀: Exp(1), H₁: Exp(3).", "x < γ", ["x > γ", "|x| > γ", ["hiçbiri", "none of these"]], "L = 3e^(−2x) azalan: kısa süreler H₁'i destekler.", "L = 3e^(−2x) decreases: short times favour H₁."],
    ["H₀: Exp(2), H₁: Exp(½).", "H₀: Exp(2), H₁: Exp(½).", "x > γ", ["x < γ", "|x| < γ", ["hiçbiri", "none of these"]], "L = ¼e^(3x/2) artan.", "L = ¼e^(3x/2) increases."],
  ], "Ret bölgesinin biçimi?", "The shape of the rejection region?")),
  G("likelihood-ratio", "Önsellerle karar", "Deciding with priors", (r) => {
    const l0 = r.pick([1, 2]), l1 = r.pick([4, 5, 6]), p1 = r.pick([0.1, 0.2, 0.3, 0.5]), c = (l1 - l0 + Math.log((1 - p1) / p1)) / Math.log(l1 / l0), k = Math.floor(c) + 1;
    return whole(t(`H₀: K ~ Poi(${l0}), H₁: K ~ Poi(${l1}), P(H₁) = ${n3(p1)}. Toplam hatayı en aza indiren kural, k en az kaç olunca H₁ der?`, `H₀: K ~ Poi(${l0}), H₁: K ~ Poi(${l1}), P(H₁) = ${n3(p1)}. From which k on does the rule with the least total error say H₁?`), k, [`L(k) = e^(−${l1 - l0})·${n3(l1 / l0)}^k > ${n3((1 - p1) / p1)}`, `k > (${l1 - l0} + ln ${n3((1 - p1) / p1)})/ln ${n3(l1 / l0)} = ${n3(c)}`], "k", () => { let j = 0; while (p1 * D.poisson(l1).p(j) <= (1 - p1) * D.poisson(l0).p(j)) j++; return j; });
  }),
];

