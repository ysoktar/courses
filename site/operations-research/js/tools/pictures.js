// What the tools of this course share: numbers, a typed model, the plane, a tableau.
import { h, t, EN, fmt as sig, show } from "../../../shared/js/ui.js";
import { s } from "../../../shared/js/stats/plot.js";
import { isZero, lines, parse } from "../../../shared/js/lp/model.js";
import { meetings, polygon, window2 } from "../../../shared/js/lp/region.js";

const local = (x) => (EN ? x : x.replace(".", ",")).replace("-", "−");
/** A fraction for a tableau: 3/2, or a decimal when the denominator is long. */
export const num = (f) => (f.d <= 99n && String(f.n).length < 7 ? String(f) : sig(f.value, 4).replace(/([.,]\d*?)0+$/, "$1").replace(/[.,]$/, ""));
/** A fraction for running text: 1,5 when it ends early, 2/3 when not. */
export const dec = (f) => { for (let k = 0; k <= 3; k++) if ((f.n * 10n ** BigInt(k)) % f.d === 0n) return local(f.value.toFixed(k)); return num(f); };
export const point = (x) => `(${x.map(dec).join(EN ? ", " : "; ")})`;
export const COLORS = ["var(--s1)", "var(--s2)", "var(--good)", "var(--s8)", "#8a63d2", "#b08a00"];
/** A model as a block of text. mark(i): is row i to be stressed? */
export function modelBox(m, { z = "z", mark = () => false, notes = [] } = {}) {
  const L = lines(m, dec, z);
  return h("div", { class: "model", tabindex: 0 }, h("span", { class: "goal" }, L.goal), L.rows.map((r, i) => h("span", { class: `row${mark(i) ? " new" : ""}` }, r, notes[i] && h("i", {}, `  ${notes[i]}`))), h("span", { class: "sgn" }, L.signs.join(";  ")));
}
export const message = (e) => (e instanceof SyntaxError ? (e.message ? t(`Burayı okuyamadım: “${e.message}”`, `I could not read this: “${e.message}”`) : t("Bir amaç ve en az bir kısıt yazın.", "Type an objective and at least one constraint.")) : null);
/** A text area for a model. onChange(model) runs for every version that can be read. */
export function editor({ value, onChange, rows = 5, label = t("Model", "Model"), n }) {
  const err = h("p", { class: "say no", role: "status" }), area = h("textarea", { rows, spellcheck: "false", autocapitalize: "off", "aria-label": label }); area.value = value.replace(/\s*;\s*/g, "\n").replace(/ \| /g, "\n");
  if (!EN) area.value = area.value.replace(/(\d)\.(\d)/g, "$1,$2");
  const fit = () => { area.rows = Math.max(rows, area.value.split("\n").length); };
  fit();
  const read = () => { fit(); try { const m = parse(area.value); if (n && m.names.length !== n) throw new RangeError(t(`Bu araç ${n} değişkenli modelleri çizer.`, `This tool draws models with ${n} variables.`)); if (m.names.length > 9 || m.rows.length > 9) throw new RangeError(t("En çok 9 değişken ve 9 kısıt.", "At most 9 variables and 9 constraints.")); area.removeAttribute("aria-invalid"); err.textContent = ""; return m; } catch (e) { const text = message(e) ?? (e instanceof RangeError && e.message); if (!text) throw e; area.setAttribute("aria-invalid", ""); err.textContent = text; return null; } };
  area.addEventListener("input", () => { const m = read(); if (m) onChange(m); });
  return { el: h("div", { class: "ctl ctl-area" }, h("span", { class: "ctl-label" }, label), area, err), read, area, set value(v) { area.value = v; } };
}
export const LEGEND = t("Örnek: max 4x1 + 3x2, sonra her satıra bir kısıt: 2x1 + x2 <= 10. Yazılmayan işaret x ≥ 0 sayılır; “x1 <= 0” ya da “x1 urs” yazabilirsiniz.", "Example: max 4x1 + 3x2, then one constraint a line: 2x1 + x2 <= 10. Variables are taken as x ≥ 0 unless you write “x1 <= 0” or “x1 urs”.");

const nice = (span, n) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
/**
 * A two-variable model on the plane.
 * z: draw the iso-line of this value; now, best: points; path: points in order; dots: "corners"|"all"|"none"; view: window; onPick(meeting)
 */
export function plane(m, { z, now, best = [], path, dots = "corners", view = window2(m), onPick, height = 340, extra } = {}) {
  const W = 440, H = height, L = 36, B = 28, [x0, x1, y0, y1] = view, X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - 12), Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - B - 12), id = `p${Math.random().toString(36).slice(2, 8)}`;
  const across = (a, b, c) => { const pts = []; if (Math.abs(b) > 1e-12) for (const x of [x0, x1]) pts.push([x, (c - a * x) / b]); else for (const y of [y0, y1]) pts.push([c / a, y]); return pts; };
  const line = ([p, q], a) => s("line", { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), ...a }), P = polygon(m, view), all = meetings(m), ticks = (a, b, n) => { const d = nice(b - a, n), out = []; for (let v = Math.ceil(a / d) * d; v <= b + 1e-9; v += d) out.push(Math.abs(v) < 1e-9 ? 0 : v); return out; }, at = (x) => [X(x[0].value), Y(x[1].value)];
  const rows = m.rows.map((r, i) => { const [a, b] = r.a.map((v) => v.value); if (!a && !b) return null; const pts = across(a, b, r.b.value); return { i, pts, el: line(pts, { class: "pl-line", stroke: COLORS[i % COLORS.length] }) }; }).filter(Boolean);
  const label = ({ i, pts: [p, q] }) => { for (const f of [0.86, 0.14, 0.7, 0.3, 0.55, 0.95, 0.05]) { const x = p[0] + f * (q[0] - p[0]), y = p[1] + f * (q[1] - p[1]); if (x > x0 && x < x1 && y > y0 && y < y1) return s("text", { x: Math.min(X(x) + 6, W - 16), y: Math.max(Y(y) - 6, 14), class: "pl-n", fill: COLORS[i % COLORS.length] }, `(${i + 1})`); } return null; };
  const shown = dots === "none" ? [] : all.filter((o) => dots === "all" || o.ok);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: `chart-svg pl-svg${onPick ? " pick" : ""}`, role: "img", "aria-label": t("Uygun bölge", "Feasible region") },
    s("clipPath", { id }, s("rect", { x: L, y: 8, width: W - L - 12, height: H - B - 8 })),
    ticks(x0, x1, 7).map((v) => [s("line", { x1: X(v), x2: X(v), y1: 10, y2: H - B, class: "ch-grid" }), s("text", { x: X(v), y: H - B + 16, class: "ch-tick", "text-anchor": "middle" }, dec5(v))]), ticks(y0, y1, 6).map((v) => [s("line", { x1: L, x2: W - 12, y1: Y(v), y2: Y(v), class: "ch-grid" }), s("text", { x: L - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, dec5(v))]),
    s("g", { "clip-path": `url(#${id})` }, P.length > 1 && s("polygon", { points: P.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" "), class: "pl-region" }), line([[0, y0], [0, y1]], { class: "ch-axis" }), line([[x0, 0], [x1, 0]], { class: "ch-axis" }), rows.map((r) => r.el), z !== undefined && !(isZero(m.c[0]) && isZero(m.c[1])) && line(across(m.c[0].value, m.c[1].value, z), { class: "pl-iso" }), path?.length > 1 && s("polyline", { class: "pl-path", points: path.map((x) => at(x).map((v) => v.toFixed(1)).join(",")).join(" ") }), extra?.(X, Y)),
    rows.map(label), s("text", { x: W - 14, y: H - B - 6, class: "ch-label", "text-anchor": "end" }, m.names[0]), s("text", { x: X(Math.max(0, x0)) + 8, y: 20, class: "ch-label" }, m.names[1]),
    shown.map((o) => { const [cx, cy] = at(o.x); if (cx < L - 3 || cx > W || cy < 0 || cy > H - B + 3) return null; return s("circle", { cx, cy, r: 5, class: `pl-dot${o.ok ? "" : " bad"}`, onclick: onPick ? () => onPick(o) : null }, s("title", {}, point(o.x))); }),
    best.map((x) => { const [cx, cy] = at(x); return s("circle", { cx, cy, r: 6.5, class: "pl-dot best" }, s("title", {}, point(x))); }), now && (() => { const [cx, cy] = at(now); return s("circle", { cx, cy, r: 6.5, class: "pl-dot now" }); })());
  return h("div", {}, svg, h("ul", { class: "pl-key" }, rows.map(({ i }) => h("li", {}, h("b", { style: { color: COLORS[i % COLORS.length] } }, `(${i + 1})`), lines(m, dec).rows[i]))));
}
const dec5 = (v) => local(String(Number(v.toPrecision(6))));

const Mterm = (M, z) => { if (isZero(M)) return num(z); const k = num(M), a = `${k === "1" ? "" : k === "−1" ? "−" : k}M`; return isZero(z) ? a : `${a} ${z.n < 0n ? "−" : "+"} ${num(z).replace("−", "")}`; };
/**
 * A tableau. enter, leave: the pivot; ratios: the last column; across: dual ratios under the table; head(j), side(i): content in place of the names; row0: its name
 */
export function tableau(std, T, { enter, leave, ratios, across, head, side, row0 = "z", hide = () => false } = {}) {
  const cols = std.cols.map((_, j) => j).filter((j) => !hide(j)), low = ratios && ratios.filter(Boolean).reduce((a, x) => (a === null || x.value < a.value ? x : a), null), lowA = across && across.filter(Boolean).reduce((a, x) => (a === null || x.value < a.value ? x : a), null), cls = (j) => (j === enter ? "in" : null), phase1 = row0 === "w";
  return h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: "tab" }, h("thead", {}, h("tr", {}, h("th", {}, t("taban", "basis")), cols.map((j) => h("th", { class: cls(j) }, head?.(j) ?? std.cols[j].name)), h("th", { class: "rhs" }, t("sağ", "rhs")), ratios && h("th", { class: "ratio" }, t("oran", "ratio")))),
    h("tbody", {}, h("tr", { class: "r0" }, h("th", {}, row0), cols.map((j) => h("td", { class: cls(j) }, phase1 ? num(T.M[j]) : Mterm(T.M[j], T.z[j]))), h("td", { class: "rhs" }, phase1 ? num(T.M0) : Mterm(T.M0, T.z0)), ratios && h("td")),
      T.A.map((r, i) => h("tr", { class: i === leave ? "out" : null }, h("th", {}, side?.(i) ?? std.cols[T.basis[i]].name), cols.map((j) => h("td", { class: j === enter && i === leave ? "in piv" : cls(j) }, num(r[j]))), h("td", { class: `rhs${T.b[i].n < 0n ? " neg" : ""}` }, num(T.b[i])), ratios && h("td", { class: `ratio${ratios[i] && low.eq(ratios[i]) ? " least" : ""}` }, ratios[i] ? num(ratios[i]) : "–"))),
      across && h("tr", {}, h("th", { class: "ratio" }, t("oran", "ratio")), cols.map((j) => h("td", { class: `ratio${across[j] && lowA.eq(across[j]) ? " least" : ""}` }, across[j] ? num(across[j]) : "–")), h("td", { class: "rhs" })))));
}
export const matrix = (rows) => h("span", { class: "mat" }, h("table", {}, h("tbody", {}, rows.map((r) => h("tr", {}, r.map((x) => h("td", {}, typeof x === "string" ? x : num(x))))))));
export const STATUS = { optimal: t("en iyi çözüm bulundu", "optimal solution found"), unbounded: t("sınırsız", "unbounded"), infeasible: t("uygun çözüm yok", "infeasible"), limit: t("bitmiyor: tablolar yineleniyor", "never ends: the tableaus repeat") };
export { s, show };
