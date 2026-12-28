// The z, t, chi-squared and F tables as a tool.
import { h, t, fix, tool, slider, select, field, stats, show } from "../ui.js";
import * as D from "./dist.js";
import { Phi } from "./num.js";
import { fmt, pr } from "./plot.js";

/** The printed tables, both ways round. data-table: z, t, chi2 or f */
export function tables(host) {
  const out = h("div", { class: "tool-body" });
  const DIST = { z: [t("standart normal", "standard normal"), () => D.normal(0, 1)], t: ["t", (a) => D.student(a)], chi2: [t("ki-kare", "chi-squared"), (a) => D.chi2(a)], f: ["F", (a, b) => D.fisher(a, b)] };
  const paint = () => {
    const k = which.value, d = DIST[k][1](a.value, b.value), x = X.value, q = Q.value; a.el.hidden = k === "z"; b.el.hidden = k !== "f";
    const printed = () => {
      if (k === "z") { const row = Math.floor(Math.min(3.49, Math.abs(x) || 0) * 10 + 1e-9) / 10, col = Math.round((Math.min(3.49, Math.abs(x) || 0) - row) * 100), from = Math.max(0, Math.min(3, row - 0.2)); return h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}, "z"), Array.from({ length: 10 }, (_, i) => h("th", { class: i === col ? "sel" : "" }, `,0${i}`.replace(",", t(",", ".")))))), h("tbody", {}, [0, 1, 2, 3, 4].map((j) => { const r = Math.round((from + j / 10) * 10) / 10; return h("tr", { class: r === row ? "sel" : "" }, h("th", {}, fix(r, 1)), Array.from({ length: 10 }, (_, i) => h("td", { class: r === row && i === col ? "hit" : "" }, fix(Phi(r + i / 100), 4)))); }))); }
      const cols = k === "f" ? [0.05, 0.01] : [0.1, 0.05, 0.025, 0.01, 0.005], near = [...new Set([a.value - 2, a.value - 1, a.value, a.value + 1, a.value + 2].filter((v) => v >= 1))]; return h("table", { class: "simple nums" }, h("thead", {}, h("tr", {}, h("th", {}, k === "f" ? "ν₁" : "ν"), cols.map((c) => h("th", {}, `α = ${fmt(c, 2)}`)))), h("tbody", {}, near.map((v) => h("tr", { class: v === a.value ? "sel" : "" }, h("th", {}, v), cols.map((c) => h("td", {}, fix(D.quantile(DIST[k][1](v, b.value), 1 - c), 3)))))));
    };
    show(out, stats([Number.isFinite(x) && [`P(${k === "z" ? "Z" : k === "t" ? "T" : "X"} ≤ ${fmt(x, 4)})`, pr(d.cdf(x)), t(`sağında ${pr(1 - d.cdf(x))}`, `to its right ${pr(1 - d.cdf(x))}`), true], q > 0 && q < 1 && [t(`sağında ${fmt(q, 3)} bırakan değer`, `value with ${fmt(q, 3)} to its right`), fix(D.quantile(d, 1 - q), 3), { z: "z_α", t: "t_α", chi2: "χ²_α", f: "F_α" }[k].replace("_", " "), true]]), h("div", { class: "scroll-x" }, printed()), h("p", { class: "small muted" }, k === "z" ? t("Kitaptaki tablo: satır z'nin ilk ondalığı, sütun ikinci ondalığı; hücre solda kalan alan. Negatif z için 1'den çıkarın.", "The printed table: the row has the first decimal of z, the column the second; the cell is the area to the left. For a negative z subtract from 1.") : t("Kitaptaki tablo: hücre, sağında α kadar alan bırakan değer.", "The printed table: a cell is the value with the area α to its right.")));
  };
  const which = select({ label: t("Tablo", "Table"), options: Object.entries(DIST).map(([k, v]) => [k, v[0]]), value: host.dataset.table ?? "z", onChange: () => { X.value = { z: t("1,96", "1.96"), t: "2", chi2: "9", f: "3" }[which.value]; paint(); } }), a = slider({ label: t("serbestlik ν (F'de ν₁)", "degrees of freedom ν (ν₁ for F)"), min: 1, max: 60, step: 1, value: Number(host.dataset.df ?? 9), format: String, onInput: paint }), b = slider({ label: "ν₂", min: 1, max: 60, step: 1, value: 10, format: String, onInput: paint }), X = field({ label: t("değer", "value"), number: true, value: 1.96, width: 6, onInput: paint }), Q = field({ label: t("sağdaki alan α", "area to the right α"), number: true, value: 0.05, width: 6, onInput: paint });
  tool(host, { title: host.dataset.title ?? t("Tabloyu iki yönde okuyun", "Read the table both ways"), sub: t("Değerden alana ya da alandan değere.", "From a value to an area, or from an area to a value."), controls: [which.el, a.el, b.el, X.el, Q.el], body: [out] }); paint();
}
