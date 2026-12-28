// What several tools of this course draw: whole points on a plane, a search tree, small tables.
import { h, t } from "../../../shared/js/ui.js";
import { s } from "../../../shared/js/stats/plot.js";
import { linear, relation } from "../../../shared/js/lp/model.js";
import { dec, plane, point } from "../../../shared/js/lp/pictures.js";
import { points } from "../../../shared/js/lp/integer.js";

/** The region of a two-variable model with its whole points. ok: points that count as plans (default: the model's own) */
export function lattice(m, o = {}) {
  const hi = Math.min(40, Math.ceil(Math.max(...(o.view ?? [0, 12, 0, 12])))), list = o.points ?? points(m, hi);
  return plane(m, { ...o, dots: o.dots ?? "none", extra: (X, Y) => [list.map((p) => s("circle", { cx: X(p[0].value), cy: Y(p[1].value), r: 3.2, class: "lat" }, s("title", {}, point(p)))), o.extra?.(X, Y)] });
}
export const CLOSE = { infeasible: t("uygunsuz", "infeasible"), bound: t("sınırla budandı", "pruned by bound"), whole: t("tam sayılı", "whole") };
export const stepText = (m, [j, op, b]) => `${m.names[j]} ${relation(op)} ${typeof b === "number" ? b : dec(b)}`;
/**
 * A search tree. nodes: [{ id, parent, edge: text, lines: [text], kind: "open"|"whole"|"bound"|"infeasible"|"split"|"now" }]; onPick(id)
 */
export function treeSvg(nodes, { onPick, gapX = 104, gapY = 84 } = {}) {
  const kids = new Map(nodes.map((n) => [n.id, []])); nodes.forEach((n) => { if (n.parent !== null) kids.get(n.parent)?.push(n.id); });
  const at = new Map(); let leaf = 0, deep = 0;
  const place = (id, d) => { deep = Math.max(deep, d); const k = kids.get(id).toSorted((a, b) => (nodes.find((n) => n.id === a).side ?? a) - (nodes.find((n) => n.id === b).side ?? b)); if (!k.length) { at.set(id, [leaf++, d]); return leaf - 1; } const xs = k.map((q) => place(q, d + 1)), x = (xs[0] + xs.at(-1)) / 2; at.set(id, [x, d]); return x; };
  place(nodes[0].id, 0);
  const W = Math.max(1, leaf) * gapX + 8, H = deep * gapY + 58, X = (x) => x * gapX + gapX / 2 + 4, Y = (d) => d * gapY + 4;
  return h("div", { class: "scroll-x tree-box", tabindex: 0 }, s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "tree", role: "img", "aria-label": t("Arama ağacı", "Search tree") },
    nodes.filter((n) => n.parent !== null).map((n) => { const [x, d] = at.get(n.id), [u, e] = at.get(n.parent), mx = (X(x) + X(u)) / 2; return [s("line", { x1: X(u), y1: Y(e) + 46, x2: X(x), y2: Y(d), class: "tr-edge" }), s("text", { x: mx + (x < u ? -5 : 5), y: (Y(e) + 46 + Y(d)) / 2 + 4, class: "tr-lab", "text-anchor": x < u ? "end" : x > u ? "start" : "middle" }, n.edge)]; }),
    nodes.map((n) => { const [x, d] = at.get(n.id); return s("g", { class: `tr-node ${n.kind}${n.now ? " now" : ""}`, onclick: onPick ? () => onPick(n.id) : null }, s("rect", { x: X(x) - 46, y: Y(d), width: 92, height: 46, rx: 8 }), n.lines.map((l, i) => s("text", { x: X(x), y: Y(d) + (n.lines.length === 1 ? 28 : 19 + 17 * i), "text-anchor": "middle", class: i ? "tr-sub" : "tr-main" }, l)), s("text", { x: X(x) - 42, y: Y(d) - 3 + 14, class: "tr-n" }, n.label ?? n.id + 1)); })));
}
export const treeKey = () => h("ul", { class: "tr-key" }, [["now", t("şimdiki düğüm", "current node")], ["whole", t("tam sayılı çözüm", "whole solution")], ["bound", t("sınırla budandı", "pruned by bound")], ["infeasible", t("uygunsuz", "infeasible")], ["open", t("bekliyor", "waiting")]].map(([k, w]) => h("li", {}, h("i", { class: `tr-dot ${k}` }), w)));
/** A plain small table: head: [texts], rows: [[cells]], a cell may be [content, class] */
export const table = (head, rows, cls = "") => h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: `tab ${cls}`.trim() }, head && h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((r) => h("tr", {}, r.map((c, i) => { const [x, k] = Array.isArray(c) ? c : [c]; return h(i ? "td" : "th", { class: k }, x); }))))));
export const cutText = (m, c) => `${linear(c.a, m.names, dec)} ${relation(c.op)} ${dec(c.b)}`;
