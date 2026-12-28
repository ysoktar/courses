// Boxes written in the pages as plain markup: callouts, hints, tables.
//   <div class="callout key">…</div>     gets its label and icon (data-label replaces the text)
//   <div class="hint">…</div>            is folded behind a button (data-label names it)
import { h, $$ } from "./dom.js";
import { t } from "./i18n.js";
import { CALLOUT_ICONS } from "./icons.js";

const LABELS = {
  look: ["Dikkat edin", "Look closely"], discuss: ["Düşünün", "Think about it"], key: ["Ana fikir", "Key idea"], gotcha: ["Tuzak", "Pitfall"],
  try: ["Deneyin", "Try it"], note: ["Not", "Note"], why: ["Neden önemli", "Why it matters"], connect: ["Bağlantılar", "Connections"],
  example: ["Çözümlü örnek", "Worked example"], goals: ["Bu sayfanın sonunda yapabilmeniz gerekenler", "By the end of this page you should be able to"],
  fix: ["Düzeltme", "Correction"], beyond: ["Kapsam dışı", "Out of scope"], class: ["Derste anlatıldı (slaytlarda yok)", "From class (not in the slides)"],
};

export function calloutLabel(kind, text) {
  const lab = h("div", { class: "callout-label" });
  lab.innerHTML = CALLOUT_ICONS[kind] || "";
  lab.append(h("span", {}, text));
  return lab;
}

/** @param {{labels?: Record<string, string>, hint?: string}} opts  the course's own wording */
export function enhanceCallouts(root, { labels = {}, hint = t("İpucunu göster", "Show the hint") } = {}) {
  const kinds = Object.keys({ ...LABELS, ...labels });
  for (const c of $$(".callout", root)) {
    if (c.querySelector(".callout-label")) continue;
    const kind = kinds.find((k) => c.classList.contains(k)) || "note";
    c.prepend(calloutLabel(kind, c.dataset.label || labels[kind] || t(...LABELS[kind])));
  }
  for (const box of $$(".hint", root)) {
    if (box.previousElementSibling?.classList.contains("hint-toggle")) continue;
    box.hidden = true;
    const label = box.dataset.label || hint;
    const b = h("button", { type: "button", class: "btn small hint-toggle", "aria-expanded": "false" }, label);
    b.addEventListener("click", () => {
      box.hidden = !box.hidden;
      b.setAttribute("aria-expanded", String(!box.hidden));
      b.textContent = box.hidden ? label : t("Gizle", "Hide");
    });
    box.before(b);
  }
}

/** On phones, tables become stacked cards: every cell carries its column name (CSS shows it); class="wide" keeps a long table with short cells as it is. */
export function labelTables(root) {
  for (const table of $$("table.simple:not(.wide)", root)) {
    const cells = $$("thead th", table), heads = cells.map((th) => (th.querySelector(".katex") ? "" : th.textContent.trim()));
    if (!cells.length) continue;
    table.classList.add("stack");
    for (const tr of $$("tbody tr", table)) $$("td", tr).forEach((td, i) => {
      if (heads[i]) td.dataset.label = heads[i];
      else if (i && cells[i]?.querySelector(".katex")) td.prepend(h("span", { class: "cell-label", "aria-hidden": "true" }, [...cells[i].childNodes].map((n) => n.cloneNode(true)))); // a formula cannot go into an attribute
    });
  }
}
