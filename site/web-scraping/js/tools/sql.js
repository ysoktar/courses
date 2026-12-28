// A database in the page: <div data-widget="sql" data-q="0"></div>
import { h, t, tool, button, show, EN } from "../../../shared/js/ui.js";
import { Database, SqlError } from "../../../shared/java/sql.js";
import { catalogue, hosts } from "../world.js";
import { grid } from "./net.js";
import { SETUP, SAMPLES } from "../lib/tables.js";

export function sql(host) {
  let db;
  const reset = () => { db = new Database(); for (const s of SETUP(catalogue(EN), hosts(EN), EN)) db.run(s); }, area = h("textarea", { class: "raw-in", rows: 5, spellcheck: "false", "aria-label": "SQL" }), out = h("div", {});
  const go = () => {
    try { const r = db.run(area.value); show(out, r.cols ? [h("p", { class: "small muted" }, t(`${r.rows.length} satır`, `${r.rows.length} row${r.rows.length === 1 ? "" : "s"}`)), grid(r.cols, r.rows, 15)] : h("p", { class: "say ok" }, t(`Tamam: ${r.changes} satır etkilendi.`, `Done: ${r.changes} row${r.changes === 1 ? "" : "s"} affected.`))); } catch (e) { if (!(e instanceof SqlError)) throw e; show(out, h("p", { class: "say no" }, `${t("Hata: ", "Error: ")}${e.message}`)); }
  };
  area.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
  const list = SAMPLES(EN), put = (i) => { area.value = list[i][1]; go(); };
  tool(host, { title: t("SQL tezgâhı", "SQL bench"), sub: t("Kitaplar ve üç günlük fiyatları iki tabloda. Sorguyu değiştirip çalıştırın.", "Books and their prices on three days, in two tables. Change the query and run it."), body: [h("div", { class: "btn-row" }, list.map(([n], i) => button(n, () => put(i), "small"))), area, h("div", { class: "btn-row" }, button(t("▶ Çalıştır", "▶ Run"), go, "primary small"), button(t("Tabloları baştan kur", "Set the tables up again"), () => { reset(); go(); }, "small")), out] });
  reset(); put(Number(host.dataset.q ?? 0));
}
