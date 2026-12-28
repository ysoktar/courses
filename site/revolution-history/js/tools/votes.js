// Elections: how votes became seats in 1950–1957, and why the same votes can give other seats.
import { h, t, tool, choice, slider, show } from "../../../shared/js/ui.js";
import { fmt } from "../../../shared/js/stats/plot.js";
import { dHondt, ELECTIONS, national, winnerTakesAll } from "../lib/seats.js";

const NAME = { DP: "DP", CHP: "CHP", MP: "MP", CMP: "CMP", HP: t("HP", "HP"), other: t("diğer", "other") }, CLS = { DP: "a", CHP: "b" };
const strip = (label, parts) => h("div", { class: "vs" }, h("span", { class: "vs-l" }, label), h("div", { class: "vs-bar", role: "img", "aria-label": `${label}: ${parts.map((p) => `${p.name} ${p.text}`).join(", ")}` }, parts.filter((p) => p.w > 0).map((p) => h("span", { class: `v-${p.cls}`, style: { flexGrow: p.w } }, p.w > 12 ? `${p.name} ${p.text}` : ""))));
const pct = (x) => t(`%${fmt(x, 2)}`, `${fmt(x, 2)}%`);

export function election(host) {
  const out = h("div", { "aria-live": "polite" });
  const paint = (y) => {
    const e = ELECTIONS[y], prop = dHondt(e.rows.map((r) => r[1]), e.seats), row = (f, text) => e.rows.map((r, i) => ({ name: NAME[r[0]], cls: CLS[r[0]] ?? "c", w: f(r, i), text: text(r, i) }));
    show(out, strip(t("Oy", "Votes"), row((r) => r[1], (r) => pct(r[1]))), strip(t("Sandalye", "Seats"), row((r) => (r[2] / e.seats) * 100, (r) => r[2])), strip(t("Nispi olsaydı", "If proportional"), row((r, i) => (prop[i] / e.seats) * 100, (r, i) => prop[i])),
      h("div", { class: "scroll-x", tabindex: 0 }, h("table", { class: "tab" }, h("thead", {}, h("tr", {}, [t("Parti", "Party"), t("Oy", "Votes"), t("Sandalye", "Seats"), t("Sandalyelerin payı", "Share of seats"), t("Nispi temsille", "In proportion")].map((x) => h("th", {}, x)))), h("tbody", {}, e.rows.map((r, i) => h("tr", {}, h("th", {}, NAME[r[0]]), h("td", {}, pct(r[1])), h("td", {}, r[2]), h("td", {}, pct((r[2] / e.seats) * 100)), h("td", {}, prop[i])))))));
  };
  const first = Number(host.dataset.year ?? 1950);
  tool(host, { title: t("Oydan sandalyeye", "From votes to seats"), sub: t("Çoğunluk sisteminde bir ilde en çok oyu alan parti o ilin bütün milletvekillerini kazanır.", "Under the majority system the party with most votes in a province wins all its members of parliament."), controls: [choice({ label: t("Seçim", "Election"), options: Object.keys(ELECTIONS).map((y) => [Number(y), y]), value: first, onChange: paint }).el], body: [out], note: t("Oranlar yuvarlaktır; kaynaklar bir iki puan ve birkaç sandalye oynar. Son satır ülkeyi tek bölge sayan bir hesaptır.", "The shares are rounded; sources differ by a point or two and by a few seats. The last bar treats the country as one district.") });
  paint(first);
}

export function districts(host) {
  const out = h("div", { "aria-live": "polite" }); let rule = "all";
  const paint = () => {
    const { rows, total } = national(share.value, rule === "all" ? winnerTakesAll : dHondt), all = total[0] + total[1];
    show(out, h("div", { class: "prov" }, rows.map((r, i) => h("div", { class: "prov-one" }, h("p", { class: "small" }, h("b", {}, t(`${i + 1}. il`, `Province ${i + 1}`)), ` · A ${pct(r.a)}`), h("div", { class: "seats" }, Array.from({ length: r.seats }, (_, k) => h("i", { class: k < r.got[0] ? "v-a" : "v-b" }))))), h("p", { class: "sr-only" }, "")),
      strip(t("Oy", "Votes"), [{ name: "A", cls: "a", w: share.value, text: pct(share.value) }, { name: "B", cls: "b", w: 100 - share.value, text: pct(100 - share.value) }]), strip(t("Sandalye", "Seats"), [{ name: "A", cls: "a", w: (100 * total[0]) / all, text: total[0] }, { name: "B", cls: "b", w: (100 * total[1]) / all, text: total[1] }]),
      h("p", { class: "say" }, t(`A partisi oyların ${pct(share.value)} kadarıyla sandalyelerin ${pct((100 * total[0]) / all)} kadarını aldı.`, `Party A won ${pct((100 * total[0]) / all)} of the seats with ${pct(share.value)} of the votes.`)));
  };
  const share = slider({ label: t("A partisinin ülkedeki oyu", "Party A's share in the country"), min: 35, max: 65, step: 1, value: 53, format: pct, onInput: paint });
  tool(host, { title: t("Sekiz illik bir ülke", "A country of eight provinces"), sub: t("Uydurma bir ülke. Oyu bir iki puan oynatın, sonra seçim kuralını değiştirin.", "An invented country. Move the votes by a point or two, then change the rule."), controls: [share.el, choice({ label: t("Kural", "Rule"), options: [["all", t("çoğunluk", "majority")], ["prop", t("nispi", "proportional")]], value: rule, onChange: (v) => { rule = v; paint(); } }).el], body: [out] });
  paint();
}
