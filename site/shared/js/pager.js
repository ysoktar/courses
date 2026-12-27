import { h } from "./dom.js";
import { t } from "./i18n.js";

/** Links to the previous and the next page; the table of contents shows them too. */
export function pager(site, cls = "pager") {
  const link = (p, dir, label) => p && h("a", { class: dir, href: site.href(p.id) }, h("span", { class: "dir" }, label), h("span", {}, p.title));
  const prev = link(site.prev, "prev", t("← Önceki", "← Previous")), next = link(site.next, "next", t("Sonraki →", "Next →"));
  return h("nav", { class: cls, "aria-label": t("Önceki ve sonraki sayfa", "Previous and next page") }, prev || (cls === "pager" ? h("span") : null), next);
}
