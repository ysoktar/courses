// What several tools of this course draw: trees, small tables, lines to say, text fields that grow.
import { h, t } from "../../../shared/js/ui.js";
export { fmt } from "../../../shared/js/stats/plot.js";
export const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
export const say = (text, ok) => h("p", { class: `say${ok === true ? " ok" : ok === false ? " no" : ""}`, role: "status" }, text);
export const check = (label, on, fn) => { const input = h("input", { type: "checkbox", checked: on, onchange: () => fn(input.checked) }); return { el: h("label", { class: "ctl check" }, input, h("span", {}, label)), get value() { return input.checked; }, set value(v) { input.checked = v; } }; };
export const area = (value, onInput, { label, rows = value.split("\n").length } = {}) => h("textarea", { class: "type", rows, spellcheck: false, autocapitalize: "off", "aria-label": label, oninput: (e) => onInput(e.target.value) }, value);
/** head: [texts], rows: [[cells]]; a cell may be [content, class] */
export const table = (head, rows, cls = "") => h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: `tab ${cls}`.trim() }, head && h("thead", {}, h("tr", {}, head.map((x) => (Array.isArray(x) ? h("th", { class: x[1] }, x[0]) : h("th", {}, x))))), h("tbody", {}, rows.map((r) => h("tr", {}, r.map((c) => (Array.isArray(c) ? h("td", { class: c[1] }, c[0]) : h("td", {}, c))))))));
export const chips = (label, list, cls = "") => h("ul", { class: "chips" }, h("li", { class: "lab" }, label), list.length ? list.map((x, i) => h("li", { class: i === 0 ? cls : "" }, x)) : h("li", { class: "lab" }, t("boş", "empty")));
/**
 * A tree. nodes: [{ id, parent, label, sub?, edge?, cls?, shape? "up" | "down" | "round" | "box", edgeCls?, onPick? }], parents first. Children stand in the order given.
 */
export function treeSvg(nodes, { gapX = 58, gapY = 74, r = 17, label = t("Ağaç", "Tree") } = {}) {
  const kids = new Map(nodes.map((n) => [n.id, []])), at = new Map(), by = new Map(nodes.map((n) => [n.id, n])); nodes.forEach((n) => kids.get(n.parent)?.push(n.id));
  let leaf = 0, deep = 0;
  const place = (id, d) => { deep = Math.max(deep, d); const xs = kids.get(id).map((k) => place(k, d + 1)), x = xs.length ? (xs[0] + xs.at(-1)) / 2 : leaf++; at.set(id, [x, d]); return x; };
  place(nodes[0].id, 0); const W = Math.max(leaf, 1) * gapX + 16, H = deep * gapY + 2 * r + 30, X = (x) => x * gapX + gapX / 2 + 8, Y = (d) => d * gapY + r + 4;
  const wide = (n) => Math.max(r, n.label.length * 4.3 + 5), body = (n, x, y) => (n.shape === "up" ? s("path", { d: `M${x} ${y - r}l${r * 1.15} ${r * 1.9}h${-r * 2.3}z` }) : n.shape === "down" ? s("path", { d: `M${x} ${y + r}l${r * 1.15} ${-r * 1.9}h${-r * 2.3}z` }) : n.shape === "box" ? s("rect", { x: x - wide(n), y: y - r, width: 2 * wide(n), height: 2 * r, rx: 5 }) : s("circle", { cx: x, cy: y, r }));
  return h("div", { class: "scroll-x", tabindex: 0 }, s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "tree", role: "img", "aria-label": label },
    nodes.filter((n) => at.has(n.parent)).map((n) => { const [x, d] = at.get(n.id), [u, e] = at.get(n.parent), dx = X(x) - X(u), up = by.get(n.parent).shape === "up" ? r * 0.9 : r, len = Math.hypot(dx, gapY); return [s("line", { x1: X(u) + (dx * up) / len, y1: Y(e) + (gapY * up) / len, x2: X(x) - (dx * r) / len, y2: Y(d) - (gapY * r) / len, class: `t-edge ${n.edgeCls ?? ""}` }), n.edge !== undefined && s("text", { x: X(u) + dx * 0.55, y: Y(e) + gapY * 0.55 + 4, "text-anchor": "middle", class: "t-lab" }, n.edge)]; }),
    nodes.filter((n) => at.has(n.id)).map((n) => { const [x, d] = at.get(n.id), off = n.shape === "up" ? 7 : n.shape === "down" ? 1 : 5, pick = n.onPick && { onclick: n.onPick, role: "button", tabindex: 0, "aria-label": n.label, onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.onPick(); } } }; return s("g", { class: `t-node ${n.cls ?? ""}${n.onPick ? " pick" : ""}`, ...pick }, body(n, X(x), Y(d)), s("text", { x: X(x), y: Y(d) + off, "text-anchor": "middle" }, n.label), n.sub && s("text", { x: X(x), y: Y(d) + r + 14, "text-anchor": "middle", class: "sub" }, n.sub)); })));
}
