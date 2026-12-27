// Arrows from every [data-to] to the element with that [data-id] inside a scrolling box: pointers in a picture of memory.
import { h } from "./dom.js";

let count = 0;
/** Draws them anew. from(el) → true for an arrow in the accent colour. */
export function arrows(box, { from = () => false } = {}) {
  box.querySelector(":scope > svg.arrows")?.remove();
  const at = box.getBoundingClientRect(), W = box.scrollWidth, H = box.scrollHeight, id = `arrow${++count}`, paths = [];
  for (const r of box.querySelectorAll("[data-to]")) {
    const to = box.querySelector(`[data-id="${CSS.escape(r.dataset.to)}"]`);
    if (!to) continue;
    const a = r.getBoundingClientRect(), b = to.getBoundingClientRect(), sx = box.scrollLeft - at.left, sy = box.scrollTop - at.top, x0 = a.left + a.width / 2 + sx, y0 = a.top + a.height / 2 + sy, dy = Math.min(14, b.height / 2);
    // into the left side when the target lies to the right, else into its right side
    const right = b.left > a.left + 8, x1 = (right ? b.left - 2 : b.right + 2) + sx, y1 = b.top + dy + sy, d = right ? Math.max(18, (x1 - x0) / 2) : 26;
    const cell = !right && to.closest(".jcells") && Math.abs(y0 - b.top - sy) > b.height, up = b.top > a.top, xc = b.left + b.width / 2 + sx, yc = (up ? b.top - 1 : b.bottom + 1) + sy; // a cell of an array to the left: from above or below, not across its neighbours
    paths.push(h("svg:path", { d: cell ? `M${x0} ${y0}C${x0} ${(y0 + yc) / 2} ${xc} ${(y0 + yc) / 2 + (up ? -8 : 8)} ${xc} ${yc}` : `M${x0} ${y0}C${x0 + d} ${y0} ${right ? x1 - d : x1 + d} ${y1} ${x1} ${y1}`, "marker-end": `url(#${id})`, class: from(r) ? "from-stack" : "" }));
  }
  box.append(h("svg:svg", { class: "arrows", width: W, height: H, "aria-hidden": "true" }, h("svg:defs", {}, h("svg:marker", { id, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto" }, h("svg:path", { d: "M0 0L8 4L0 8z" }))), paths));
}
