// Home page: part cards and the lecture list, built from the site map.
import { site } from "./layout.js";
import { h, $ } from "./lib/ui.js";
import { tx } from "../../shared/js/i18n.js";

const parts = $("#parts");
for (const p of site.nav.slice(1).filter((p) => !p.lecture)) {
  parts.append(h("div", { class: "card" },
    h("div", { class: "card-kicker" }, p.part + (p.short ? ` · ${tx(p, "short")}` : "")),
    h("ol", {}, ...p.items.map((it) => h("li", {}, h("a", { href: `${it.id}.html` }, it.title), h("div", { class: "small muted" }, it.desc))))));
}

const lec = $("#lectures");
if (lec) for (const p of site.nav.filter((p) => p.lecture)) {
  lec.append(h("li", { class: "lec-card" }, h("a", { class: "lec-card-title", href: `${p.items[0].id}.html` }, p.part),
    h("ul", {}, ...p.items.map((it) => h("li", {}, h("a", { href: `${it.id}.html` }, h("span", { class: "lec-step-num" }, it.num), " ", it.title))))));
}
