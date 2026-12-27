// Events, counting, conditional probability, Bayes, the three doors, networks, and experiments repeated many times.
import { h, t, fix, tool, slider, select, choice, field, button, stats, show, chart } from "../../../shared/js/ui.js";
import { Frac, F, binom, total } from "../../../shared/js/stats/num.js";
import { EXPERIMENTS } from "../lib/experiments.js";
import { NETWORKS, reliability, works } from "../lib/networks.js";
import { fmt, pr, s } from "../../../shared/js/stats/plot.js";

const PAIRS = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1]);
export const EVENTS = {
  seven: [t("toplam 7", "sum is 7"), (a, b) => a + b === 7], high: [t("toplam en az 9", "sum is at least 9"), (a, b) => a + b >= 9], even: [t("toplam çift", "sum is even"), (a, b) => (a + b) % 2 === 0], first3: [t("ilk zar 3", "first die shows 3"), (a) => a === 3],
  firsteven: [t("ilk zar çift", "first die is even"), (a) => a % 2 === 0], double: [t("iki zar aynı", "both dice equal"), (a, b) => a === b], six: [t("en az bir 6", "at least one 6"), (a, b) => a === 6 || b === 6], max4: [t("büyüğü en çok 4", "the larger is at most 4"), (a, b) => Math.max(a, b) <= 4], more: [t("ilk zar daha büyük", "first die is larger"), (a, b) => a > b],
};
/** Two events in the 36 outcomes of two dice. data-a, data-b: names in EVENTS; data-view: union, given or independent */
export function events(host) {
  const view = host.dataset.view ?? "union", out = h("div", { class: "tool-body" }), sets = [new Set(), new Set()];
  const load = (i, k) => { sets[i] = new Set(PAIRS.flatMap(([a, b], j) => (EVENTS[k][1](a, b) ? [j] : []))); };
  const options = Object.entries(EVENTS).map(([k, v]) => [k, v[0]]), pick = [0, 1].map((i) => select({ label: "AB"[i], options: [...options, ["own", t("kendim seçeceğim", "my own choice")]], value: host.dataset["ab"[i]] ?? ["seven", "six"][i], onChange: (k) => { if (k !== "own") load(i, k); paint(); } }));
  const brush = choice({ label: t("Kutulara tıklayınca", "Clicking a box changes"), options: [["0", "A"], ["1", "B"]], value: "0" });
  const paint = () => {
    const [A, B] = sets, both = [...A].filter((x) => B.has(x)).length, f = (n, d = 36) => (d ? h("span", {}, `${n}/${d}`, h("small", { class: "muted" }, ` = ${fix(n / d, 3)}`)) : "–"), given = view === "given";
    const grid = h("div", { class: "dice", role: "group", "aria-label": t("36 sonuç", "36 outcomes") }, h("i", {}), [1, 2, 3, 4, 5, 6].map((b) => h("i", {}, `·${b}`)), PAIRS.map(([a, b], j) => [b === 1 && h("i", {}, `${a}·`), h("button", { type: "button", class: `${A.has(j) ? "a" : ""} ${B.has(j) ? "b" : ""} ${given && !B.has(j) ? "dim" : ""}`, "aria-label": `${a}, ${b}`, "aria-pressed": String(sets[+brush.value].has(j)), onclick: () => { const S = sets[+brush.value]; if (S.has(j)) S.delete(j); else S.add(j); pick[+brush.value].value = "own"; paint(); } }, `${a}${b}`)]));
    const rows = view === "union" ? [["P(A)", f(A.size)], ["P(B)", f(B.size)], ["P(A ∩ B)", f(both)], ["P(A ∪ B)", f(A.size + B.size - both), `${A.size} + ${B.size} − ${both} = ${A.size + B.size - both}`, true]]
      : given ? [["P(A)", f(A.size)], ["P(A ∩ B)", f(both)], ["P(A | B)", f(both, B.size), t("yalnız B'nin kutuları kaldı", "only the boxes of B are left"), true], ["P(B | A)", f(both, A.size)]]
        : [["P(A) · P(B)", f(A.size * B.size, 1296)], ["P(A ∩ B)", f(both)], [t("bağımsız mı?", "independent?"), both * 36 === A.size * B.size ? t("evet", "yes") : t("hayır", "no"), `P(A | B) = ${B.size ? `${both}/${B.size}` : "–"}, P(A) = ${A.size}/36`, true]];
    show(out, h("div", { class: "tool-row" }, h("div", {}, grid, h("p", { class: "small muted" }, h("span", { class: "ev a" }, "A"), h("span", { class: "ev b" }, "B"), h("span", { class: "ev a b" }, t("ikisi", "both")))), stats(rows)));
  };
  tool(host, { title: host.dataset.title ?? t("İki zar, 36 eşit olası sonuç", "Two dice, 36 equally likely outcomes"), sub: t("Olayları listeden seçin ya da kutulara tıklayarak kendiniz kurun.", "Choose the events, or build them by clicking boxes."), controls: [pick[0].el, pick[1].el, brush.el], body: [out] });
  pick.forEach((p, i) => load(i, p.value)); paint();
}

/** Four ways to count: order and repetition. */
export function counting(host) {
  const out = h("div", { class: "tool-body" }), LET = "ABCDEFGHIJKL";
  const paint = () => {
    const n = N.value, k = K.value, o = order.value === "yes", r = rep.value === "yes", impossible = !r && k > n;
    const value = impossible ? 0n : o ? (r ? BigInt(n) ** BigInt(k) : binom(n, k) * [...Array(k)].reduce((p, _, i) => p * BigInt(i + 1), 1n)) : r ? binom(n + k - 1, k) : binom(n, k);
    const formula = o ? (r ? `n^k = ${n}^${k}` : `n!/(n−k)! = ${Array.from({ length: k }, (_, i) => n - i).join("·") || 1}`) : r ? `C(n+k−1, k) = C(${n + k - 1}, ${k})` : `C(n, k) = n!/(k!(n−k)!) = C(${n}, ${k})`;
    const list = []; const go = (w) => { if (list.length >= 60) return; if (w.length === k) { list.push(w.map((i) => LET[i]).join("")); return; } for (let i = o ? 0 : w.length ? w.at(-1) + (r ? 0 : 1) : 0; i < n; i++) if (r || !w.includes(i)) go([...w, i]); }; go([]);
    show(out, stats([[t("Kaç tane?", "How many?"), String(value).replace(/\B(?=(\d{3})+$)/g, "\u202f"), formula, true]]), h("p", { class: "words" }, impossible ? t("n şeyden n'den çoğu tekrarsız seçilemez.", "You cannot choose more than n different things.") : [list.map((w) => h("code", {}, w)), BigInt(list.length) < value && " …"]));
  };
  const yn = [["yes", t("evet", "yes")], ["no", t("hayır", "no")]], N = slider({ label: "n", min: 1, max: 12, step: 1, value: Number(host.dataset.n ?? 5), format: String, onInput: paint }), K = slider({ label: "k", min: 1, max: 6, step: 1, value: Number(host.dataset.k ?? 3), format: String, onInput: paint });
  const order = choice({ label: t("Sıra önemli mi?", "Does order matter?"), options: yn, value: host.dataset.order ?? "yes", onChange: paint }), rep = choice({ label: t("Tekrar var mı?", "Repetition allowed?"), options: yn, value: host.dataset.repeat ?? "no", onChange: paint });
  tool(host, { title: t("n şeyden k tanesi", "k out of n things"), sub: t("İki soruyu yanıtlayın; formül ve liste değişir.", "Answer the two questions; the formula and the list change."), controls: [N.el, K.el, order.el, rep.el], body: [out] });
  paint();
}

/** Causes with prior probabilities and the probability of the evidence under each. data-rows="name:prior:likelihood; …", data-evidence */
export function bayes(host) {
  const E = host.dataset.evidence ?? "B", out = h("div", { class: "tool-body" });
  const rows = (host.dataset.rows ?? "A₁:0.5:0.2; A₂:0.5:0.6").split(";").map((r) => { const [n, p, l] = r.trim().split(":"); return { name: n, p, l }; });
  const fields = rows.map((r, i) => ({ p: i < rows.length - 1 ? field({ label: `P(${r.name})`, value: t(r.p.replace(".", ","), r.p), width: 6, onInput: () => paint() }) : null, l: field({ label: `P(${E} | ${r.name})`, value: t(r.l.replace(".", ","), r.l), width: 6, onInput: () => paint() }) }));
  const paint = () => {
    let p, l; try { p = fields.slice(0, -1).map((f) => F(f.p.value)); p.push(new Frac(1).minus(total(p))); l = fields.map((f) => F(f.l.value)); if ([...p, ...l].some((x) => x.value < 0 || x.value > 1)) throw new RangeError(); } catch { show(out, h("p", { class: "say no" }, t("Olasılıklar 0 ile 1 arasında olmalı ve ilk sütunun toplamı 1'i geçmemeli. Örnek: 0,3 ya da 1/3", "Probabilities lie between 0 and 1 and the first column must not exceed 1. Example: 0.3 or 1/3"))); return; }
    const j = p.map((x, i) => x.times(l[i])), all = total(j), post = j.map((x) => (all.value ? x.value / all.value : NaN)), n = rows.length, H = 70 * n, W = 560;
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg ptree", role: "img", "aria-label": t("olasılık ağacı", "probability tree") }, rows.map((r, i) => { const y = 35 + 70 * i; return [
      s("path", { d: `M20 ${H / 2}L170 ${y}`, class: "ln", style: { strokeWidth: 1 + 7 * p[i].value } }), s("path", { d: `M178 ${y}L360 ${y - 14}`, class: "ln hot", style: { strokeWidth: 1 + 7 * l[i].value } }), s("path", { d: `M178 ${y}L360 ${y + 18}`, class: "ln thin" }),
      s("circle", { cx: 172, cy: y, r: 5, class: "b1" }), s("text", { x: 92, y: (H / 2 + y) / 2 + (y <= H / 2 ? -9 : 20), "text-anchor": "middle" }, fmt(p[i].value, 3)), s("text", { x: 176, y: y - 13, "text-anchor": "middle", class: "nm" }, r.name), s("text", { x: 275, y: y - 15, "text-anchor": "middle" }, fmt(l[i].value, 3)),
      s("text", { x: 368, y: y - 10 }, `${fmt(p[i].value, 3)} × ${fmt(l[i].value, 3)} = ${fmt(j[i].value, 3)}`), s("text", { x: 368, y: y + 22, class: "mut" }, t(`${E} yok`, `not ${E}`))]; }), s("circle", { cx: 20, cy: H / 2, r: 5, class: "b1" }));
    const people = j.map((x) => Math.round(x.value * 1000)), none = p.map((x, i) => Math.round(x.value * 1000) - people[i]), dots = [...people.flatMap((k, i) => Array(k).fill(`g${i} on`)), ...none.flatMap((k, i) => Array(Math.max(0, k)).fill(`g${i}`))].slice(0, 1000);
    show(out, h("div", { class: "scroll-x" }, svg), stats([[`P(${E})`, pr(all.value), j.map((x) => fmt(x.value, 3)).join(" + ")], ...rows.map((r, i) => [`P(${r.name} | ${E})`, pr(post[i]), `${fmt(j[i].value, 3)} / ${fmt(all.value, 3)}`, i === 0])]),
      h("div", {}, h("div", { class: "folk", role: "img", "aria-label": t(`1000 kişide ${people.join(" + ")}`, `of 1000: ${people.join(" + ")}`) }, dots.map((c) => h("i", { class: c }))), h("p", { class: "small muted" }, t(`1000 denemede: ${E} görülen ${people.reduce((a, b) => a + b, 0)} (dolu noktalar); bunların ${people[0]} tanesi ${rows[0].name}.`, `Out of 1000: ${people.reduce((a, b) => a + b, 0)} show ${E} (filled dots); of these ${people[0]} are ${rows[0].name}.`))));
  };
  tool(host, { title: host.dataset.title ?? t("Ağaç, toplam ve ters çevirme", "Tree, total and turning around"), sub: t("Sayıları değiştirin (0,3 ya da 1/3 biçiminde). Son satırın olasılığı 1'e tamamlar.", "Change the numbers (0.3 or 1/3). The last row fills up to 1."), controls: fields.flatMap((f) => [f.p?.el, f.l.el]).filter(Boolean), body: [out] });
  paint();
}

/** The game with three doors, by hand and a thousand times. */
export function doors(host) {
  const out = h("div", { class: "tool-body" }), say = h("p", { class: "say", role: "status" }), tally = { stay: [0, 0], swap: [0, 0] };
  let car, first, open, final;
  const deal = () => { car = Math.floor(Math.random() * 3); first = open = final = null; say.textContent = t("Bir kapı seçin.", "Choose a door."); paint(); };
  const press = (i) => {
    if (first == null) { first = i; const free = [0, 1, 2].filter((d) => d !== i && d !== car); open = free[Math.floor(Math.random() * free.length)]; say.textContent = t(`Sunucu ${open + 1}. kapıyı açtı: boş. Kalacak mısınız, değiştirecek misiniz? Seçtiğiniz kapıya tıklayın.`, `The host opened door ${open + 1}: empty. Stay or switch? Click the door you want.`); } else if (final == null && i !== open) { final = i; const k = tally[i === first ? "stay" : "swap"]; k[1]++; if (i === car) k[0]++; say.textContent = i === car ? t("Kazandınız.", "You won.") : t("Boş çıktı.", "Empty."); }
    paint();
  };
  const many = () => { for (let n = 0; n < 1000; n++) { const c = Math.floor(Math.random() * 3), f = Math.floor(Math.random() * 3); tally.stay[1]++; tally.swap[1]++; if (c === f) tally.stay[0]++; else tally.swap[0]++; } paint(); };
  const paint = () => { const share = ([a, n]) => (n ? `${fix((100 * a) / n, 1)}%` : "–"); show(out, h("div", { class: "doors" }, [0, 1, 2].map((i) => h("button", { type: "button", class: `${i === open || final != null ? "open" : ""} ${i === first ? "mine" : ""}`, disabled: i === open || final != null, onclick: () => press(i) }, h("b", {}, i + 1), h("span", {}, final != null || i === open ? (i === car ? "🚗" : "–") : "")))), say, h("div", { class: "btn-row" }, button(t("Yeni oyun", "New game"), deal, "small"), button(t("1000 oyun oynat", "Play 1000 games"), many, "small")), stats([[t("Kalınca kazanma", "Winning by staying"), share(tally.stay), t(`${tally.stay[1]} oyun`, `${tally.stay[1]} games`)], [t("Değiştirince kazanma", "Winning by switching"), share(tally.swap), t(`${tally.swap[1]} oyun`, `${tally.swap[1]} games`), true]])); };
  tool(host, { title: t("Üç kapı", "Three doors"), sub: t("Ödül bir kapının arkasında. Sunucu ödülün yerini bilir ve hep boş bir kapı açar.", "The prize is behind one door. The host knows where, and always opens an empty one."), body: [out] });
  deal();
}

/** A network of parts that fail independently. data-net: a name in NETWORKS */
export function network(host) {
  const out = h("div", { class: "tool-body" }); let up = {};
  const paint = () => {
    const net = NETWORKS[which.value], p = P.value, ok = works(net, (e) => up[e] !== false), r = reliability(net, p);
    const svg = s("svg", { viewBox: `0 0 ${net.w} ${net.h}`, class: "tool-svg net", role: "group", style: { maxWidth: `${net.w * 1.25}px` } }, net.wires.map((d) => s("path", { d, class: "ln" })), Object.entries(net.parts).map(([e, [x, y]]) => { const flip = () => { up[e] = up[e] === false; paint(); }; return s("g", { class: `part ${up[e] === false ? "down" : ""}`, tabindex: 0, role: "button", "aria-pressed": String(up[e] !== false), "aria-label": e, onclick: flip, onkeydown: (k) => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); flip(); } } }, s("rect", { x: x - 24, y: y - 15, width: 48, height: 30, rx: 6 }), s("text", { x, y: y + 5, "text-anchor": "middle" }, e)); }));
    show(out, svg, h("p", { class: `say ${ok ? "ok" : "no"}` }, ok ? t("✓ Akım geçiyor.", "✓ Current flows.") : t("✗ Yol kesildi.", "✗ The path is cut.")), stats([[t("Sistemin çalışma olasılığı", "The system works with probability"), pr(r), net.formula[t(0, 1)], true], [t("Tek parça", "One part"), fix(p, 2)]]));
  };
  const which = choice({ label: t("Ağ", "Network"), options: Object.entries(NETWORKS).map(([k, v]) => [k, t(...v.name)]), value: host.dataset.net ?? "series", onChange: () => { up = {}; paint(); } }), P = slider({ label: t("parçanın çalışma olasılığı p", "a part works with probability p"), min: 0, max: 1, step: 0.01, value: 0.9, format: (v) => fix(v, 2), onInput: paint });
  tool(host, { title: t("Bağımsız parçalardan bir sistem", "A system of independent parts"), sub: t("Parçalara tıklayıp bozun; olasılık p'den hesaplanır.", "Click parts to break them; the probability is worked out from p."), controls: [which.el, P.el], body: [out] });
  paint();
}

/** An experiment repeated again and again: the relative frequency settles. data-kinds: names in EXPERIMENTS */
export function repeat(host) {
  const names = (host.dataset.kinds ?? Object.keys(EXPERIMENTS).join()).split(","), out = h("div", { class: "tool-body" });
  let exp, n, hits, path, last;
  const reset = () => { exp = EXPERIMENTS[pick?.value ?? names[0]]; n = hits = 0; path = []; last = null; if (exp.param) { par.el.hidden = false; } else par.el.hidden = true; paint(); };
  const run = (k) => { for (let i = 0; i < k; i++) { last = exp.run(Math.random, par.value); n++; if (last.hit) hits++; if (n < 50 || n % Math.ceil(n / 400) === 0) path.push([n, hits / n]); } if (path.at(-1)?.[0] !== n) path.push([n, hits / n]); if (path.length > 900) path = path.filter((_, i) => i % 2 === 0 || i > 800); paint(); };
  const paint = () => {
    const p = exp.exact(par.value);
    show(out, h("p", {}, t(...exp.ask(par.value))), h("div", { class: "btn-row" }, button(t("1 deneme", "1 trial"), () => run(1), "small"), button(t("100 deneme", "100 trials"), () => run(100), "small primary"), button("10 000", () => run(10000), "small"), button(t("Sıfırla", "Reset"), reset, "small")), last && h("p", { class: "small muted" }, t("Son deneme: ", "Last trial: "), t(...last.text), last.hit ? " ✓" : ""),
      n > 0 && chart({ x: { label: t("deneme sayısı", "number of trials"), min: 0, max: Math.max(20, n) }, y: { label: t("görülme sıklığı", "relative frequency"), min: 0, max: Math.min(1, Math.max(0.05, p * 2, hits / n + 0.1)) }, height: 230, guides: [{ y: p, label: t("kesin değer", "exact value") }], series: [{ name: t("sıklık", "frequency"), color: "var(--s1)", points: path.length > 1 ? path : [[0, 0], ...path] }] }),
      stats([[t("Sıklık", "Frequency"), n ? pr(hits / n) : "–", `${hits} / ${n}`], [t("Kesin olasılık", "Exact probability"), n || open ? pr(p) : "?", n || open ? t(...exp.why(par.value)) : t("önce tahmin edin, sonra deneyin", "guess first, then try"), true]]));
  };
  const open = host.dataset.open != null, pick = names.length > 1 ? select({ label: t("Deney", "Experiment"), options: names.map((k) => [k, t(...EXPERIMENTS[k].name)]), value: names[0], onChange: () => { const e = EXPERIMENTS[pick.value]; if (e.param) setParam(e); reset(); } }) : null;
  const par = { el: h("div", {}), value: 0 }, setParam = (e) => { const c = slider({ label: t(...e.param.label), min: e.param.min, max: e.param.max, step: 1, value: e.param.value, format: String, onInput: (v) => { par.value = v; reset(); } }); par.value = e.param.value; par.el.replaceChildren(c.el); };
  if (EXPERIMENTS[names[0]].param) setParam(EXPERIMENTS[names[0]]);
  tool(host, { title: host.dataset.title ?? t("Çok kez deneyin", "Try it many times"), sub: t("Yanıtı önce kendiniz tahmin edin.", "Guess the answer first."), controls: [pick?.el, par.el].filter(Boolean), body: [out] });
  reset();
}
