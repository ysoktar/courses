// "I have studied this page": a tick under the title and again at the end of the page, and a mark in the menu. All of them
// change together; the browser remembers them under `prefix` + page id (progress.js counts them for the hub).
import { h, $$ } from "./dom.js";
import { t } from "./i18n.js";
import { store } from "./store.js";

export function studied(prefix) {
  const key = (id) => prefix + id;
  return {
    done: (id) => store.get(key(id), false) === true,
    box(id) {
      const box = h("input", { type: "checkbox", class: "studied-in", checked: store.get(key(id), false) });
      box.addEventListener("change", () => {
        store.set(key(id), box.checked);
        for (const x of $$(".studied-in")) x.checked = box.checked;
        for (const x of $$(`[data-check="${id}"]`)) x.hidden = !box.checked;
      });
      return h("label", { class: "studied" }, box, t("Bu sayfayı çalıştım", "I have studied this page"));
    },
    mark({ id }) {
      const label = t("Çalıştım olarak işaretlendi", "Marked as studied");
      return h("span", { class: "ic ic-check nav-check", role: "img", hidden: !store.get(key(id), false), "data-check": id, "aria-label": label, title: label });
    },
  };
}
