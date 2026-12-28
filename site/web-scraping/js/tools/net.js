// Under the output of a Java program: the requests it sent, on a time line, whether it kept to the rules, and its databases.
import { h, t, fix } from "../../../shared/js/ui.js";
import { afterRun } from "../../../shared/java/tools/java.js";
import { databases, showValue } from "../../../shared/java/sql.js";
import { report } from "../lib/network.js";

export const secs = (ms) => `${fix(ms / 1000, ms < 9995 ? 2 : 1)} s`;
export const statusClass = (s) => (s === "timeout" || s === "DNS" || s === "✗" || s >= 500 ? "s5" : s >= 400 ? "s4" : s >= 300 ? "s3" : "s2");
const TEXT = {
  robots: (r) => (r.ok ? t("robots.txt kurallarına uydu", "kept to robots.txt") : t(`robots.txt'nin yasakladığı ${r.n} istek (${r.path})`, `${r.n} request${r.n > 1 ? "s" : ""} robots.txt forbids (${r.path})`)),
  gap: (r) => (r.ok ? t(`istekler arasında en az ${fix(r.delay, r.delay % 1 ? 1 : 0)} s bekledi`, `waited at least ${r.delay} s between requests`) : t(`istekler arası ${secs(r.gap)}; site ${fix(r.delay, r.delay % 1 ? 1 : 0)} s istiyor`, `${secs(r.gap)} between requests; the site asks for ${r.delay} s`)),
  agent: (r) => ({ full: t("kendini adı ve iletişim bilgisiyle tanıttı", "said who it is and how to reach its owner"), name: t("kendini adıyla tanıttı", "gave its name"), none: t("kendini tanıtmadı (User-Agent varsayılan)", "did not say who it is (default User-Agent)"), mask: t("kendini tarayıcı gibi gösterdi", "pretended to be a browser") }[r.state]),
};
export const manners = (rules, many) => h("ul", { class: "manners" }, rules.map((r) => h("li", { class: r.ok ? "ok" : "no" }, r.ok ? "✓ " : "⚠ ", many && r.host && h("b", {}, `${r.host}: `), TEXT[r.kind](r))));

/** The table of requests with a time line. */
export function requestTable(list, total) {
  const threads = new Set(list.map((r) => r.thread)).size > 1, hosts = new Set(list.map((r) => r.host)).size > 1;
  return h("div", { class: "table-wrap" }, h("table", { class: "net" }, h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, t("başlangıç", "start")), threads && h("th", {}, t("iş parçacığı", "thread")), h("th", {}, t("istek", "request")), h("th", {}, t("sonuç", "result")), h("th", { class: "net-time" }, t("zaman", "time")))),
    h("tbody", {}, list.slice(0, 120).map((r, i) => h("tr", {}, h("td", {}, String(i + 1)), h("td", {}, secs(r.at)), threads && h("td", {}, r.thread.replace(/^pool-(\d+)-thread-/, "$1/")), h("td", { class: "net-url" }, r.method !== "GET" && h("b", {}, `${r.method} `), hosts ? `${r.host}${r.path}` : r.path), h("td", {}, h("span", { class: `st ${statusClass(r.status)}` }, String(r.status))),
      h("td", { class: "net-time" }, h("i", { style: { left: `${(100 * r.at) / (total || 1)}%`, width: `${Math.max(0.8, (100 * r.ms) / (total || 1))}%` }, title: secs(r.ms) })))))));
}
function requestsOf(m) {
  const { list, total, hosts, rules } = report(m);
  if (!list.length) return null;
  return h("div", { class: "netbox" }, h("details", { open: list.length > 1 && list.length <= 6 }, h("summary", {}, h("b", {}, t(`${list.length} istek`, `${list.length} request${list.length > 1 ? "s" : ""}`)), ` · ${secs(Math.max(total, m.clock))} · ${hosts.length > 1 ? t(`${hosts.length} site`, `${hosts.length} sites`) : hosts[0]}`), requestTable(list, total)), manners(rules, hosts.length > 1));
}
export const grid = (cols, rows, max = 30) => h("div", { class: "table-wrap" }, h("table", { class: "simple db" }, h("thead", {}, h("tr", {}, cols.map((c) => h("th", {}, c)))), h("tbody", {}, rows.slice(0, max).map((r) => h("tr", {}, r.map((v) => h("td", { class: v === null ? "null" : typeof v === "string" ? null : "num" }, v === null ? "NULL" : showValue(v)))))), rows.length > max && h("tfoot", {}, h("tr", {}, h("td", { colspan: cols.length }, t(`… ve ${rows.length - max} satır daha`, `… and ${rows.length - max} more rows`))))));
const tablesOf = (m) => [...databases(m)].flatMap(([file, db]) => [...db.tables.values()].map((x) => h("details", { class: "dbbox", open: x.rows.length > 0 && x.rows.length <= 8 }, h("summary", {}, h("b", {}, x.name), ` · ${file} · ${t(`${x.rows.length} satır`, `${x.rows.length} row${x.rows.length === 1 ? "" : "s"}`)}`), grid(x.cols.map((c) => c.n), x.rows.map((r) => r.v)))));
afterRun.push(requestsOf, tablesOf);
