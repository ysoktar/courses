// Plans made by hand next to the best one: shifts, production with stock, shipping. And a point that is close to all the others.
import { h, t, EN, tool, slider, choice, stats, button, chart, sample, fmt } from "../../../shared/js/ui.js";
import { lp } from "../../../shared/js/lp/model.js";
import { solve } from "../../../shared/js/lp/simplex.js";
import { dec, s, show } from "../../../shared/js/lp/pictures.js";

const list = (x) => x.split(" ").map(Number), money = (x) => fmt(x, 6).replace(/([.,]\d*?)0+$/, "$1").replace(/[.,]$/, "");
const neat = (v) => String(v).replace("-", "−");
const numberIn = (label, value, onInput) => { const el = h("input", { type: "number", min: 0, step: 1, value, inputmode: "numeric", "aria-label": label, style: { width: "4.6em" }, oninput: () => onInput(Math.max(0, Number(el.value) || 0)) }); return el; };
const verdict = (bad, cost, best, unit) => h("p", { class: `say ${bad ? "no" : Math.abs(cost - best) < 1e-6 ? "ok" : ""}` }, bad || (Math.abs(cost - best) < 1e-6 ? t(`Uygun ve en iyi: ${money(cost)} ${unit}.`, `Feasible and optimal: ${money(cost)} ${unit}.`) : t(`Uygun ama daha iyisi var: ${money(cost)} ${unit}, en iyi ${money(best)}.`, `Feasible, but there is a better plan: ${money(cost)} ${unit}, the best is ${money(best)}.`)));
/** Bars for each period with a line at what is needed. */
function columns(names, bars, need, { height = 210, two } = {}) {
  const W = 560, H = height, L = 36, B = 30, top = Math.max(1, ...bars.map((b) => b[0] + (b[1] ?? 0)), ...need) * 1.12, w = (W - L - 8) / names.length, Y = (v) => H - B - (v / top) * (H - B - 10);
  return h("div", {}, two && h("div", { class: "pl-legend" }, h("span", {}, h("i", { style: { background: "var(--s1)" } }), two[0]), two[1] && h("span", {}, h("i", { style: { background: "var(--s2)" } }), two[1]), h("span", {}, h("i", { class: "l" }), two[2])),
    s("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": t("Plan ve gereken", "Plan and need") }, s("line", { x1: L, x2: W - 8, y1: Y(0), y2: Y(0), class: "ch-axis" }), names.map((n, i) => { const x = L + i * w, [a, b = 0] = bars[i], v = a + b; return [s("rect", { x: x + w * 0.18, width: w * 0.64, y: Y(a), height: Math.max(0, Y(0) - Y(a)), class: `pb${v < need[i] - 1e-9 ? " off" : ""}` }), b > 0 && s("rect", { x: x + w * 0.18, width: w * 0.64, y: Y(v), height: Y(a) - Y(v) - 1, class: "pb two" }), s("line", { x1: x + w * 0.08, x2: x + w * 0.92, y1: Y(need[i]), y2: Y(need[i]), class: "need" }), s("text", { x: x + w / 2, y: H - 10, class: "ch-tick", "text-anchor": "middle" }, n), s("text", { x: x + w / 2, y: Y(Math.max(v, need[i])) - 6, class: "ch-note", "text-anchor": "middle" }, `${money(v)} / ${need[i]}`)]; })));
}
const DAYS = EN ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const KINDS = {
  /** data-need: people needed on each day; data-run: days in a row; data-pay: cost by starting day */
  shift(host) {
    const need = list(host.dataset.need), n = need.length, run = Number(host.dataset.run ?? 5), pay = host.dataset.pay ? list(host.dataset.pay) : need.map(() => 1), names = n === 7 ? DAYS : need.map((_, i) => `${i + 1}.`), on = (i, d) => (d - i + n) % n < run, best = solve(lp("min", pay, need.map((b, d) => [need.map((_, i) => (on(i, d) ? 1 : 0)), ">=", b])), { method: "twoPhase" });
    let x = need.map(() => Math.ceil(Math.max(...need) / run)); const out = h("div"), row = h("div", { class: "scroll-x" });
    const paint = () => { const have = need.map((_, d) => x.reduce((a, v, i) => a + (on(i, d) ? v : 0), 0)), short = names.filter((_, d) => have[d] < need[d]), cost = x.reduce((a, v, i) => a + v * pay[i], 0); show(out, columns(names, have.map((v) => [v]), need, { two: [t("çalışan", "working"), null, t("gereken", "needed")] }), verdict(short.length ? t(`Eksik gün: ${short.join(", ")}.`, `Too few people on: ${short.join(", ")}.`) : "", cost, best.z.value, host.dataset.pay ? "TL" : t("kişi", "people")), best.x.some((v) => v.d !== 1n) ? h("p", { class: "small muted" }, t(`Doğrusal modelin en iyisi kesirli: ${best.x.map(dec).join("; ")}. Tam sayı isterseniz toplam en az ${Math.ceil(best.z.value - 1e-9)}.`, `The linear model has a fractional optimum: ${best.x.map(dec).join(", ")}. With whole people the total is at least ${Math.ceil(best.z.value - 1e-9)}.`)) : null); };
    const fill = () => show(row, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}, t("başlama", "start")), names.map((d) => h("th", {}, d)))), h("tbody", {}, h("tr", {}, h("th", {}, t("kişi", "people")), x.map((v, i) => h("td", {}, numberIn(`${names[i]}`, v, (q) => { x[i] = q; paint(); })))))));
    fill(); paint();
    return { title: t("Çizelgeyi siz yapın", "Make the schedule yourself"), sub: t(`Herkes ${run} dönem üst üste çalışır. Her gün kaç kişi başlasın?`, `Everybody works ${run} periods in a row. How many start each day?`), body: [row, out], solve: best.x.every((v) => v.d === 1n) && (() => { x = best.x.map((v) => v.value); fill(); paint(); }) };
  },
  /** data-need, data-cap, data-cost, data-hold; data-start: opening stock */
  stock(host) {
    const need = list(host.dataset.need), n = need.length, cap = Number(host.dataset.cap), cost = list(host.dataset.cost), hold = Number(host.dataset.hold), s0 = Number(host.dataset.start ?? 0), names = need.map((_, i) => t(`${i + 1}. ay`, `month ${i + 1}`));
    const best = solve(lp("min", [...cost, ...need.map(() => hold)], [...need.map((d, i) => [Array.from({ length: 2 * n }, (_, k) => (k === i ? 1 : k === n + i ? -1 : k === n + i - 1 && i > 0 ? 1 : 0)), "=", i ? d : d - s0]), ...need.map((_, i) => [Array.from({ length: i + 1 }, (_, k) => (k === i ? 1 : 0)), "<=", cap])]), { method: "twoPhase" });
    let x = need.map((d) => Math.min(cap, d)); const out = h("div"), row = h("div", { class: "scroll-x" });
    const paint = () => {
      let stock = s0; const from = [], end = x.map((v, i) => { from.push(stock); stock += v - need[i]; return stock; }), first = end.findIndex((v) => v < 0), over = x.findIndex((v) => v > cap), total = x.reduce((a, v, i) => a + v * cost[i] + Math.max(0, end[i]) * hold, 0);
      show(out, columns(names, x.map((v, i) => [v, Math.max(0, from[i])]), need, { two: [t("üretim", "production"), t("ay başı stoku", "opening stock"), t("talep", "demand")] }), h("p", { class: "small muted" }, t("Ay sonu stoku: ", "Closing stock: "), end.map((v, i) => `${neat(from[i])} + ${x[i]} − ${need[i]} = ${neat(v)}`).join("  |  ")),
        verdict(over >= 0 ? t(`${names[over]}: kapasite ${cap} aşıldı.`, `${names[over]}: over the capacity of ${cap}.`) : first >= 0 ? t(`${names[first]}: talep karşılanmıyor.`, `${names[first]}: demand is not met.`) : "", total, best.z.value, "TL"));
    };
    const fill = () => show(row, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}), names.map((d) => h("th", {}, d)))), h("tbody", {}, h("tr", {}, h("th", {}, t("üretim maliyeti", "unit cost")), cost.map((c) => h("td", {}, money(c)))), h("tr", {}, h("th", {}, t("üretim", "production")), x.map((v, i) => h("td", {}, numberIn(names[i], v, (q) => { x[i] = q; paint(); })))))));
    fill(); paint();
    return { title: t("Üretim ve stok", "Production and stock"), sub: t(`Ayda en çok ${cap} birim. Ay sonunda kalan her birim ${money(hold)} TL.`, `At most ${cap} units a month. Each unit left at the end of a month costs ${money(hold)} TL.`), body: [row, out], solve: () => { x = best.x.slice(0, n).map((v) => v.value); fill(); paint(); } };
  },
  /** data-supply, data-demand; data-cost: rows separated by | ; data-from, data-to: names separated by | */
  ship(host) {
    const a = list(host.dataset.supply), b = list(host.dataset.demand), c = host.dataset.cost.split("|").map((r) => list(r.trim())), F = host.dataset.from.split("|"), G = host.dataset.to.split("|"), k = b.length, all = c.flat();
    const best = solve(lp("min", all, [...a.map((v, i) => [all.map((_, q) => (Math.floor(q / k) === i ? 1 : 0)), "<=", v]), ...b.map((v, j) => [all.map((_, q) => (q % k === j ? 1 : 0)), ">=", v])]), { method: "twoPhase" });
    let x = c.map((r) => r.map(() => 0)); const box = h("div", { class: "scroll-x" }), out = h("div");
    const paint = () => { const up = a.findIndex((v, i) => x[i].reduce((p, q) => p + q, 0) > v), low = b.findIndex((v, j) => x.reduce((p, r) => p + r[j], 0) < v), cost = x.reduce((p, r, i) => p + r.reduce((q, v, j) => q + v * c[i][j], 0), 0); box.querySelectorAll("[data-row]").forEach((e, i) => { e.textContent = `${x[i].reduce((p, q) => p + q, 0)} / ${a[i]}`; }); box.querySelectorAll("[data-col]").forEach((e, j) => { e.textContent = `${x.reduce((p, r) => p + r[j], 0)} / ${b[j]}`; }); show(out, verdict(up >= 0 ? t(`${F[up]} elindekinden fazlasını gönderiyor.`, `${F[up]} ships more than it has.`) : low >= 0 ? t(`${G[low]} beklediğini alamıyor.`, `${G[low]} does not get what it expects.`) : "", cost, best.z.value, "TL")); };
    const fill = () => show(box, h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}), G.map((g) => h("th", {}, g)), h("th", {}, t("giden / var", "sent / held")))), h("tbody", {}, x.map((r, i) => h("tr", {}, h("th", {}, F[i]), r.map((v, j) => h("td", {}, numberIn(`${F[i]} → ${G[j]}`, v, (q) => { x[i][j] = q; paint(); }), h("div", { class: "small muted" }, `${c[i][j]} TL`))), h("td", { "data-row": i }))), h("tr", {}, h("th", {}, t("gelen / beklenen", "received / expected")), G.map((_, j) => h("td", { "data-col": j })), h("td")))));
    fill(); paint();
    return { title: t("Taşıma planını siz yapın", "Make the shipping plan yourself"), sub: t("Her kutuya gönderilecek miktarı yazın; altında birim taşıma maliyeti var.", "Type the amount for each route; the cost per unit is under it."), body: [box, out], solve: () => { x = c.map((r, i) => r.map((_, j) => best.x[i * k + j].value)); fill(); paint(); } };
  },
};
/** data-kind: shift | stock | ship */
export function plan(host) { const o = KINDS[host.dataset.kind](host); tool(host, { ...o, controls: o.solve ? [button(t("En iyi planı göster", "Show the best plan"), o.solve)] : [] }); }
/** Where to put a point on a road: the sum of distances or the largest distance. data-at: places; data-weights */
export function location(host) {
  const at = list(host.dataset.at), out = h("div"), lo = Math.min(...at) - 1, hi = Math.max(...at) + 1, sum = (x) => at.reduce((a, v) => a + Math.abs(x - v), 0), far = (x) => Math.max(...at.map((v) => Math.abs(x - v)));
  const n = at.length, model = () => (kind.value === "sum" ? solve(lp("min", [0, ...at.map(() => 1)], at.flatMap((v, i) => { const e = at.map((_, k) => (k === i ? 1 : 0)); return [[[-1, ...e], ">=", -v], [[1, ...e], ">=", v]]; })), { method: "twoPhase" }) : solve(lp("min", [0, 1], at.flatMap((v) => [[[-1, 1], ">=", -v], [[1, 1], ">=", v]])), { method: "twoPhase" }));
  const paint = () => {
    const f = kind.value === "sum" ? sum : far, x = bar.value, r = model(), top = Math.max(f(lo), f(hi)), W = 560, X = (v) => 62 + ((v - lo) / (hi - lo)) * (W - 78);
    show(out, s("svg", { viewBox: `0 0 ${W} 92`, class: "chart-svg", role: "img", "aria-label": t("Yol", "The road") }, s("line", { x1: X(lo), x2: X(hi), y1: 60, y2: 60, class: "ch-axis" }), at.map((v, i) => [s("line", { x1: X(x), x2: X(v), y1: 48 - i * (30 / n), y2: 48 - i * (30 / n), stroke: "var(--s2)", "stroke-width": kind.value === "far" && Math.abs(x - v) >= far(x) - 1e-9 ? 4 : 1.6 }), s("circle", { cx: X(v), cy: 60, r: 6, class: "pl-dot" }), s("text", { x: X(v), y: 82, class: "ch-tick", "text-anchor": "middle" }, money(v))]), s("circle", { cx: X(x), cy: 60, r: 7, class: "pl-dot now" })),
      chart({ x: { label: "x", min: lo, max: hi }, y: { label: kind.value === "sum" ? t("uzaklıklar toplamı", "sum of distances") : t("en büyük uzaklık", "largest distance"), min: 0, max: top * 1.08 }, series: [{ name: "f", color: "var(--s1)", points: sample(f, lo, hi, 240) }], marks: [{ x, y: f(x) }], height: 230 }), stats([[t("bu x'te", "at this x"), money(Math.round(f(x) * 100) / 100)], [t("en küçük değer", "smallest value"), dec(r.z), t(`örneğin x = ${dec(r.x[0])}`, `for instance x = ${dec(r.x[0])}`), true]]));
  };
  const bar = slider({ label: t("durak x", "stop x"), min: lo, max: hi, step: 0.1, value: lo + 2, format: (v) => fmt(v, 3), onInput: paint }), kind = choice({ label: t("Ölçüt", "Goal"), options: [["sum", t("toplam", "sum")], ["far", t("en uzaktaki", "farthest")]], value: host.dataset.kind ?? "sum", onChange: paint });
  tool(host, { title: t("Durak nereye?", "Where should the stop be?"), sub: t("İki eğri de parça parça doğrusal: en küçük değerleri doğrusal programla bulunur.", "Both curves are piecewise linear: a linear program finds their minimum."), controls: [kind.el, bar.el], body: [out] }); paint();
}
