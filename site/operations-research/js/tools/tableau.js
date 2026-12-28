// Standard form, basic solutions and the simplex method: walked through step by step, done by hand, and in matrices.
import { h, t, tool, choice, select, stats, button } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { dot, isZero, linear, parse } from "../../../shared/js/lp/model.js";
import { basicSolutions, original, pivot, ratios, solve, standard, values } from "../../../shared/js/lp/simplex.js";
import { dec, editor, LEGEND, matrix, modelBox, num, plane, point, show, STATUS, tableau } from "../../../shared/js/lp/pictures.js";

const METHODS = [["bigM", t("büyük M", "big M")], ["twoPhase", t("iki aşamalı", "two-phase")], ["dual", t("dual simplex", "dual simplex")]];
/** What happens at a step, in words. */
function tell(m, r, k) {
  const { T, enter, leave, note, tie, phase, dual, ratios: q } = r.steps[k], { std } = r, n = (j) => std.cols[j].name, out = (i) => n(T.basis[i]), max = m.sense === "max", w = phase === 1;
  if (note === "price") return w ? t("Amaç w = yapay değişkenlerin toplamı, en küçüklenecek. Taban değişkenlerinin 0. satırdaki katsayısı 0 olmalı: yapay değişkenlerin satırlarını 0. satıra ekleyin.", "The goal is w, the sum of the artificial variables, to be minimised. Basic variables must have 0 in row 0: add the rows of the artificial variables to it.") : t("Yapay değişkenler tabanda ama 0. satırda katsayıları M. Önce onları sıfırlayın: " + (max ? "0. satırdan yapay satırların M katını çıkarın." : "0. satıra yapay satırların M katını ekleyin."), `The artificial variables are basic but have M in row 0. Clear that first: ${max ? "subtract" : "add"} M times their rows.`);
  if (note === "drive") return t(`w = 0 ama ${out(leave)} hâlâ 0 değeriyle tabanda. Yerine ${n(enter)} girer; çözüm değişmez.`, `w = 0 but ${out(leave)} is still basic at 0. ${n(enter)} takes its place; the solution does not change.`);
  if (note === "phase1") return isZero(T.M0) ? t("w = 0: uygun bir köşe bulundu. Yapay sütunları atın, gerçek amaçla 2. aşamaya geçin.", "w = 0: a feasible corner is found. Drop the artificial columns and go to phase 2 with the real objective.") : t(`w en küçük ama ${num(T.M0)} > 0: modelin uygun çözümü yok.`, `w is as small as possible but ${num(T.M0)} > 0: the model has no feasible solution.`);
  if (dual) return note === "optimal" ? t("Sağ tarafta negatif kalmadı: çözüm hem uygun hem en iyi.", "No negative right side is left: the solution is feasible and optimal.") : note === "infeasible" ? t(`${out(leave)} satırında sağ taraf negatif ama hiçbir katsayı negatif değil: uygun çözüm yok.`, `The right side of row ${out(leave)} is negative but no coefficient is: there is no feasible solution.`) : t(`Önce çıkan: en negatif sağ taraf ${num(T.b[leave])}, ${out(leave)} çıkar. Sonra giren: o satırdaki negatif katsayılara bölünen 0. satırda en küçük oran ${n(enter)}.`, `First who leaves: the most negative right side is ${num(T.b[leave])}, so ${out(leave)} leaves. Then who enters: among the negative coefficients of that row the smallest ratio with row 0 is at ${n(enter)}.`);
  if (note === "optimal") return r.status === "infeasible" ? t("0. satır en iyi diyor ama bir yapay değişken hâlâ pozitif: modelin uygun çözümü yok.", "Row 0 says optimal, but an artificial variable is still positive: the model has no feasible solution.") : t(`0. satırda ${max ? "negatif" : "pozitif"} katsayı yok: en iyi çözüm.`, `No ${max ? "negative" : "positive"} coefficient in row 0: optimal.`) + (r.many ? t(" Taban dışı bir değişkenin katsayısı 0: başka en iyi çözümler de var.", " A nonbasic variable has coefficient 0: there are other optimal solutions.") : "") + (r.degenerate ? t(" Sağ tarafta 0 var: çözüm yozlaşmış.", " There is a 0 on the right: the solution is degenerate.") : "");
  if (note === "unbounded") return t(`${n(enter)} girmek istiyor ama sütununda pozitif katsayı yok: hiçbir satır onu durdurmaz, z sınırsız ${max ? "artar" : "azalır"}.`, `${n(enter)} wants to enter but its column has no positive entry: no row stops it and z ${max ? "grows" : "falls"} without limit.`);
  return t(`Giren ${n(enter)}: 0. satırda en ${w || !max ? "pozitif" : "negatif"} katsayı. Çıkan ${out(leave)}: en küçük oran ${num(q[leave])}.`, `${n(enter)} enters: the most ${w || !max ? "positive" : "negative"} coefficient in row 0. ${out(leave)} leaves: the smallest ratio is ${num(q[leave])}.`) + (tie ? t(" Oranlar eşit: sonraki tabloda yozlaşma olacak.", " The ratios tie: the next tableau will be degenerate.") : "");
}
/** data-lp; data-method: bigM|twoPhase|dual; data-rule: largest|bland|cycle; data-edit="no": the model cannot be changed */
export function simplex(host) {
  const out = h("div"), box = h("div"); let m, r;
  const step = stepper((k) => {
    const st = r.steps[k], { T } = st, flat = m.names.length === 2, x = original(r.std, values(T, r.std.cols.length)), hide = st.phase === 2 ? (j) => r.std.cols[j].kind === "a" : undefined, path = flat ? r.steps.slice(0, k + 1).map((q) => original(r.std, values(q.T, r.std.cols.length))) : null;
    const tab = h("div", {}, st.phase ? h("p", { class: "small muted" }, t(`${st.phase}. aşama`, `Phase ${st.phase}`)) : null, tableau(r.std, T, { ...st, row0: st.phase === 1 ? "w" : "z", hide }), h("p", { class: `say${st.note === "optimal" && r.status === "optimal" ? " ok" : ""}` }, tell(m, r, k)), h("p", { class: "small muted" }, `${m.names.join(", ")} = ${point(x)}`));
    show(out, flat ? h("div", {}, tab, h("div", { class: "side" }, plane(m, { now: x, path, dots: "all", height: 280 }), summary())) : [tab, summary()]);
  }, { speed: 1600 });
  const summary = () => stats([[t("sonuç", "result"), STATUS[r.status] ?? "–", `${r.steps.length - 1} ${t("pivot ya da hazırlık adımı", "pivots and preparations")}`], r.status === "optimal" && ["z*", dec(r.z), `${m.names.join(", ")} = ${point(r.x)}`, true]]);
  const load = (M) => {
    m = M; let method = how.value;
    if (method === "dual" && m.rows.some((q) => q.op === "=")) { show(box, h("p", { class: "say no" }, t("Dual simplex başlangıcı için eşitlikleri iki eşitsizlik olarak yazın.", "For a dual simplex start write each equation as two inequalities."))); method = "bigM"; } else show(box);
    r = solve(m, { method, rule: host.dataset.rule }); if (r.status === "limit") r.steps.length = 13; // twice round
    if (r.status === "notDualFeasible") { show(box, h("p", { class: "say no" }, t("0. satır başlangıçta en iyi görünmüyor: dual simplex bu tabandan başlayamaz. Büyük M ile çözüldü.", "Row 0 does not look optimal at the start, so the dual simplex method cannot begin here. Solved with big M instead."))); r = solve(m); }
    step.load(r.steps.length);
  };
  const how = choice({ label: t("Yöntem", "Method"), options: METHODS, value: host.dataset.method ?? "bigM", onChange: () => { const M = ed.read(); if (M) load(M); } }), ed = editor({ value: host.dataset.lp, onChange: load }), fixed = host.dataset.edit === "no";
  if (host.dataset.rule) how.el.hidden = true;
  tool(host, { title: host.dataset.title ?? t("Simplex adım adım", "The simplex method step by step"), sub: t("Oklarla ilerleyin. Renkli sütun girer, renkli satır çıkar, çerçeveli sayı pivottur.", "Go on with the arrows. The coloured column enters, the coloured row leaves, the framed number is the pivot."), controls: fixed ? [how.el] : [ed.el, how.el], body: [fixed && modelBox(parse(host.dataset.lp)), box, step.el, out], note: fixed ? undefined : LEGEND });
  load(ed.read());
}
/** The reader chooses the entering column and the leaving row. data-lp: ≤ constraints with b ≥ 0 */
export function pivoting(host) {
  const LPS = (host.dataset.lp ?? "").split(" || "), out = h("div"); let which = 0, m, std, T, j = null, i = null, count = 0, say = null;
  const good = (k) => (m.sense === "max" ? T.z[k].n < 0n : T.z[k].n > 0n), done = () => !T.z.some((_, k) => good(k)), least = () => solve(m).steps.length - 1;
  const start = () => { m = parse(LPS[which]); const r = solve(m); std = r.std; T = r.steps[0].T; j = i = null; count = 0; say = null; paint(); };
  const go = () => {
    if (j === null || i === null) { say = [t("Bir sütun ve bir satır seçin.", "Choose a column and a row."), "no"]; return paint(); }
    const a = T.A[i][j], q = ratios(T, j), low = q.filter(Boolean).reduce((x, y) => (x === null || y.value < x.value ? y : x), null), n = std.cols[j].name;
    if (T.basis.includes(j)) say = [t(`${n} zaten tabanda.`, `${n} is basic already.`), "no"];
    else if (a.n <= 0n) say = [t("Pivot pozitif olmalı: bu satır girenin artmasını durdurmaz.", "The pivot must be positive: this row does not stop the entering variable."), "no"];
    else if (!q[i].eq(low)) say = [t(`Bu satırın oranı ${num(q[i])}, en küçüğü ${num(low)}. Bu pivotla ${std.cols[T.basis[q.findIndex((x) => x?.eq(low))]].name} negatif olurdu: bölgenin dışına çıkardınız.`, `The ratio of this row is ${num(q[i])}, the smallest is ${num(low)}. With this pivot ${std.cols[T.basis[q.findIndex((x) => x?.eq(low))]].name} would turn negative: you would leave the region.`), "no"];
    else { const up = good(j), before = T.z0; T = pivot(T, i, j); count++; say = up ? [t(`Doğru: z, ${num(before)} değerinden ${num(T.z0)} değerine geldi.`, `Right: z went from ${num(before)} to ${num(T.z0)}.`), "ok"] : [t(`Uygun bir köşe ama z kötüleşti ya da aynı kaldı (${num(before)} → ${num(T.z0)}): 0. satırdaki işarete bakın.`, `A feasible corner, but z got worse or stayed (${num(before)} → ${num(T.z0)}): look at the sign in row 0.`), ""]; j = i = null; }
    paint();
  };
  const paint = () => { const end = done(); show(out, tableau(std, T, { enter: j ?? undefined, leave: i ?? undefined, head: (k) => h("button", { type: "button", "aria-pressed": String(j === k), onclick: () => { j = k; paint(); } }, std.cols[k].name), side: (k) => h("button", { type: "button", "aria-pressed": String(i === k), onclick: () => { i = k; paint(); } }, std.cols[T.basis[k]].name) }), say && h("p", { class: `say ${say[1]}` }, say[0]), end ? h("p", { class: "say ok" }, t(`En iyi tablo: z = ${num(T.z0)}, ${count} pivot. En negatif kuralı ${least()} pivotla bitirir.`, `The optimal tableau: z = ${num(T.z0)}, ${count} pivots. The usual rule needs ${least()}.`)) : null); };
  tool(host, { title: t("Pivotu siz seçin", "You choose the pivot"), sub: t("Üstten girecek değişkeni, soldan çıkacak değişkeni seçip pivot yapın.", "Choose the entering variable at the top and the leaving one at the left, then pivot."), controls: [button(t("Pivot yap", "Pivot"), go, "primary"), button(t("Baştan", "Start over"), start), LPS.length > 1 && button(t("Başka soru", "Another one"), () => { which = (which + 1) % LPS.length; start(); })].filter(Boolean), body: [out] }); start();
}
/** From a model to its standard form, each change explained. data-lp */
export function standardForm(host) {
  const out = h("div"), load = (m) => {
    const std = standard(m), names = std.cols.map((c) => c.name), notes = [], why = [];
    m.sign.forEach((s, j) => { const x = m.names[j]; if (s === "-") why.push(t(`${x} ≤ 0: ${x} = −${x}′, ${x}′ ≥ 0 koyun; katsayılarının işareti değişir.`, `${x} ≤ 0: put ${x} = −${x}′ with ${x}′ ≥ 0; its coefficients change sign.`)); if (s === "u") why.push(t(`${x} işareti serbest: ${x} = ${x}′ − ${x}″, ikisi de ≥ 0.`, `${x} is unrestricted in sign: ${x} = ${x}′ − ${x}″, both ≥ 0.`)); });
    m.rows.forEach((r, i) => { const f = std.flipped[i], op = std.ops[i]; if (f) why.push(t(`${i + 1}. kısıtın sağ tarafı negatif: iki yanı −1 ile çarpın, eşitsizlik yön değiştirir.`, `The right side of constraint ${i + 1} is negative: multiply by −1, the inequality turns round.`)); notes[i] = op === "=" ? t("zaten eşitlik", "already an equation") : op === "<=" ? t("aylak değişken eklendi", "slack variable added") : t("artık değişken çıkarıldı", "excess variable subtracted"); });
    const real = std.cols.map((_, j) => j).filter((j) => std.cols[j].kind !== "a"), pick = (a) => real.map((j) => a[j]), nm = real.map((j) => names[j]);
    show(out, h("div", { class: "side" }, h("div", {}, h("p", { class: "small muted" }, t("Model", "Model")), modelBox(m)), h("div", {}, h("p", { class: "small muted" }, t("Standart biçim", "Standard form")), h("div", { class: "model", tabindex: 0 }, h("span", { class: "goal" }, `${m.sense} z = ${linear(pick(std.c), nm, dec)}`), std.A.map((a, i) => h("span", { class: "row" }, `${linear(pick(a), nm, dec)} = ${dec(std.b[i])}`)), h("span", { class: "sgn" }, t("bütün değişkenler ≥ 0", "all variables ≥ 0"))))),
      why.length ? h("ul", { class: "steps-out" }, why.map((x) => h("li", {}, x))) : null, h("p", { class: "small muted" }, notes.map((x, i) => `(${i + 1}) ${x}`).join(" · ")), h("p", { class: "say" }, std.cols.some((c) => c.kind === "a") ? t(`Simplex'e başlamak için ${std.cols.filter((c) => c.kind === "a").map((c) => c.name).join(", ")} yapay değişkenleri de gerekir: o satırlarda hazır birim sütun yok.`, `To start the simplex method ${std.cols.filter((c) => c.kind === "a").map((c) => c.name).join(", ")} is needed as well: those rows have no ready-made unit column.`) : t("Aylak değişkenler hazır bir başlangıç tabanı verir.", "The slack variables give a ready starting basis.")));
  };
  const ed = editor({ value: host.dataset.lp, onChange: load });
  tool(host, { title: t("Standart biçime çevirin", "Convert to standard form"), sub: t("Her değişiklik altında nedeniyle yazar.", "Every change is explained below."), controls: [ed.el], body: [out], note: LEGEND }); load(ed.read());
}
export { standardForm as standard };
/** All basic solutions beside the plane. data-lp */
export function bases(host) {
  const out = h("div"); let m, B, k = 0;
  const paint = () => {
    const { std, list } = B, name = (b) => b.basis.map((j) => std.cols[j].name).join(", "), b = list[k], idle = std.cols.map((_, j) => j).filter((j) => std.cols[j].kind !== "a" && !b.basis.includes(j)).map((j) => std.cols[j].name);
    show(out, h("div", { class: "side" }, m.names.length === 2 ? plane(m, { dots: "all", now: b.x, onPick: (o) => { const at = list.findIndex((q) => q.x && q.x.every((v, j) => v.eq(o.x[j]))); if (at >= 0) { k = at; paint(); } } }) : null,
      h("div", {}, h("div", { class: "scroll-x" }, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, [t("taban", "basis"), ...std.cols.filter((c) => c.kind !== "a").map((c) => c.name), ""].map((x) => h("th", {}, x)))), h("tbody", {}, list.map((q, i) => h("tr", { class: i === k ? "hit" : null, onclick: () => { k = i; paint(); } }, h("th", {}, h("button", { type: "button", class: "btn small", onclick: () => { k = i; paint(); } }, name(q))), q.singular ? h("td", { colspan: std.cols.filter((c) => c.kind !== "a").length }, t("çözülemez", "no solution")) : q.v.filter((_, j) => std.cols[j].kind !== "a").map((v) => h("td", {}, num(v))), h("td", {}, q.singular ? "" : q.feasible ? t("uygun", "feasible") : t("uygun değil", "infeasible"))))))),
        h("p", { class: "say" }, b.singular ? t("Bu sütunlar bağımlı: taban olamaz.", "These columns are dependent: no basis.") : t(`${idle.join(" = ")} = 0 alındı, gerisi çözüldü. ${b.feasible ? "Hiçbiri negatif değil: bir köşe." : "Negatif değer var: iki sınır kesişiyor ama bölgenin dışında."}`, `Set ${idle.join(" = ")} = 0 and solve for the rest. ${b.feasible ? "None is negative: a corner." : "Something is negative: two boundaries cross, but outside the region."}`)))));
  };
  const load = (M) => { if (M.names.length + M.rows.length > 7) return; m = M; B = basicSolutions(m); k = Math.max(0, B.list.findIndex((b) => b.feasible)); paint(); }, ed = editor({ value: host.dataset.lp, onChange: load, rows: 4 });
  tool(host, { title: t("Bütün temel çözümler", "All basic solutions"), sub: t("Bir satıra ya da grafikte bir kesişime dokunun.", "Tap a row, or a crossing in the picture."), controls: [ed.el], body: [out] }); load(ed.read());
}
/** The final tableau from B⁻¹. data-lp */
export function matrices(host) {
  const out = h("div"); let r, at;
  const paint = () => {
    const { std, T } = r, col = std.A.map((a) => a[at]), real = std.cols.map((_, j) => j).filter((j) => std.cols[j].kind !== "a"), cB = T.basis.map((j) => std.c[j]), inv = T.A.map((row) => std.id.map((j) => row[j])), y = std.id.map((_, i) => dot(cB, inv.map((q) => q[i]))), x = std.cols[at].name;
    show(out, h("div", { class: "eqs" }, h("p", {}, t("Taban: ", "Basis: "), T.basis.map((j) => std.cols[j].name).join(", "), ".  B = ", matrix(std.A.map((a) => T.basis.map((j) => a[j]))), "  B⁻¹ = ", matrix(inv)),
      h("p", {}, "B⁻¹b = ", matrix(inv), matrix(std.b.map((v) => [v])), " = ", matrix(T.b.map((v) => [v])), t("   sağ taraf", "   right side")), h("p", {}, "c", h("sub", {}, "B"), "B⁻¹ = ", matrix([cB]), matrix(inv), " = ", matrix([y]), t("   gölge fiyatlar", "   shadow prices")),
      h("p", {}, "z = c", h("sub", {}, "B"), `B⁻¹b = ${dec(dot(y, std.b))}`), h("p", {}, `${x}: B⁻¹a = `, matrix(inv), matrix(col.map((v) => [v])), " = ", matrix(inv.map((q) => [dot(q, col)]))), h("p", {}, t(`${x} için 0. satır: `, `row 0 for ${x}: `), "c", h("sub", {}, "B"), `B⁻¹a − c = ${dec(dot(y, col))} − ${std.c[at].n < 0n ? `(${dec(std.c[at])})` : dec(std.c[at])} = ${dec(dot(y, col).minus(std.c[at]))}`)),
    h("p", { class: "small muted" }, t("Karşılaştırın: simplex'in son tablosu", "Compare: the final simplex tableau")), tableau(std, T, { enter: at, hide: (j) => !real.includes(j) }));
  };
  const load = (M) => { const q = solve(M); if (q.status !== "optimal") { show(out, h("p", { class: "say no" }, `${t("Bu modelin en iyi çözümü yok:", "This model has no optimum:")} ${STATUS[q.status]}`)); return; } r = q; at = 0; const names = r.std.cols.map((c, j) => [String(j), c.name]).filter(([j]) => r.std.cols[j].kind !== "a"), pick = select({ label: t("Sütun", "Column"), options: names, value: "0", onChange: (v) => { at = Number(v); paint(); } }); show(holder, pick.el); paint(); };
  const holder = h("div", { class: "fig-controls" }), ed = editor({ value: host.dataset.lp, onChange: load, rows: 4 });
  tool(host, { title: t("Son tablo B⁻¹'den doğar", "The final tableau comes from B⁻¹"), sub: t("Bütün pivotların toplam etkisi tek bir matristir.", "The effect of all pivots together is one matrix."), controls: [ed.el], body: [holder, out] }); load(ed.read());
}
