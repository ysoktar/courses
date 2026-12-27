// The home page of a lecture course: where the reader left off, how many topics are ticked, and the topics by part.
import { h, $ } from "./dom.js";
import { t, tx } from "./i18n.js";
import { store } from "./store.js";
import { lastPlace } from "./progress.js";

/** @param {{ id: string, nav: object[], marks: string }} o  marks: the storage prefix of the "studied" ticks */
export function homePage({ id: course, nav: NAV, marks: prefix }) {
  const href = (id) => `${id}${t("", ".en")}.html`, studied = (id) => store.get(prefix + id, false);
  const pages = NAV.flatMap((p) => p.items), topics = pages.filter((p) => p.num);

  const last = lastPlace(course), at = last && last.page !== "index" && pages.find((p) => p.id === last.page), n = topics.filter((p) => studied(p.id)).length, next = topics.find((p) => !studied(p.id));
  $("#resume").append(h("div", { class: "btn-row" },
    at ? h("a", { class: "btn primary", href: href(at.id) + (last.hash ? `#${last.hash}` : "") }, t(`Devam: ${tx(at, "title")}`, `Continue: ${tx(at, "title")}`)) : h("a", { class: "btn primary", href: href(topics[0].id) }, t("1. konudan başla", "Start with topic 1")),
    next && next !== at && at && h("a", { class: "btn", href: href(next.id) }, t(`Sıradaki: ${tx(next, "title")}`, `Next: ${tx(next, "title")}`)),
    !at && h("a", { class: "btn", href: href("drill") }, t("Soru çöz", "Solve questions"))));
  if (n) $("#resume").append(h("p", { class: "small muted" }, t(`${topics.length} konunun ${n} tanesini çalıştınız.`, `You have studied ${n} of the ${topics.length} topics.`)));

  $("#parts").append(...NAV.map((p) => h("section", { class: "home-part" }, h("h3", {}, tx(p, "part"), p.short && h("span", {}, p.short)),
    h("ul", { class: "topic-list" }, p.items.filter((x) => x.id !== "index").map((x) => h("li", {}, h("a", { href: href(x.id) }, h("span", { class: "n" }, x.num ?? "·"), h("span", {}, tx(x, "title"), h("small", {}, tx(x, "desc"))), h("span", { class: "tick", "aria-label": studied(x.id) ? t("çalışıldı", "studied") : null }, studied(x.id) ? "✓" : ""))))))));
}
