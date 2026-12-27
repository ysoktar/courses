// The periodic table: families in colour, one element in detail.
import { h, t, fmt, fix, tool, choice, stats, show } from "../lib/ui.js";
import { ELEMENTS, configuration } from "../lib/elements.js";
import { orbitalBoxes, configText } from "./atom.js";

const KINDS = { alkali: ["alkali metal", "alkali metal"], alkaline: ["toprak alkali metal", "alkaline earth metal"], transition: ["geçiş metali", "transition metal"], inner: ["lantanit / aktinit", "lanthanide / actinide"], post: ["öteki metal", "other metal"], metalloid: ["yarı metal", "metalloid"], nonmetal: ["ametal", "non-metal"], halogen: ["halojen", "halogen"], noble: ["soygaz", "noble gas"] };
const STATES = { gas: new Set([1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86]), liquid: new Set([35, 80]) };
export function ptable(host) {
  const info = h("div", { class: "tool-body", "aria-live": "polite" }), cells = new Map();
  let at = 8;
  const groupName = (e) => (e.block === "f" ? "–" : `${e.group}`), old = (e) => (e.group == null ? "" : ["", "1A", "2A", "3B", "4B", "5B", "6B", "7B", "8B", "8B", "8B", "1B", "2B", "3A", "4A", "5A", "6A", "7A", "8A"][e.group]);
  const paint = () => {
    const e = ELEMENTS[at - 1], list = configuration(at);
    for (const [z, b] of cells) b.setAttribute("aria-pressed", String(z === at));
    show(info, h("p", { class: "bigline" }, h("b", {}, `${e.symbol}  ${t(e.tr, e.en)}`), ` · ${t(...KINDS[e.kind])}`), stats([[t("Atom numarası", "Atomic number"), String(e.z), null, true], [t("Atom kütlesi", "Atomic mass"), e.z > 83 && Number.isInteger(e.mass) ? `(${e.mass})` : `${fix(e.mass, e.mass > 100 ? 2 : 3)} u`], [t("Yeri", "Place"), t(`${e.period}. periyot`, `period ${e.period}`), t(`${groupName(e)}. grup (${old(e) || "f bloğu"})`, `group ${groupName(e)} (${old(e) || "f block"})`)], [t("Elektronegatiflik", "Electronegativity"), e.chi ? fix(e.chi, 2) : "–"]]), h("p", { class: "say" }, configText(list)), at <= 57 || (at > 71 && at <= 86) ? orbitalBoxes(list.slice(-4)) : null);
  };
  const mode = choice({ label: t("Vurgula", "Highlight"), options: [["all", t("aileler", "families")], ["s", "s"], ["p", "p"], ["d", "d"], ["f", "f"], ["gas", t("gazlar", "gases")], ["liquid", t("sıvılar", "liquids")]], value: "all", onChange: (m) => { for (const [z, b] of cells) b.classList.toggle("dim", m !== "all" && !(STATES[m]?.has(z) ?? ELEMENTS[z - 1].block === m)); } });
  const grid = h("div", { class: "pt" }, ELEMENTS.map((e) => {
    const f = e.block === "f", row = f ? e.period + 3 : e.period, col = f ? e.z - (e.period === 6 ? 57 : 89) + 4 : e.group;
    const b = h("button", { type: "button", style: { gridRow: String(row), gridColumn: String(col), background: `var(--k-${e.kind})` }, title: t(e.tr, e.en), "aria-label": `${e.z} ${t(e.tr, e.en)}`, "aria-pressed": "false", onclick: () => { at = e.z; paint(); } }, h("small", {}, String(e.z)), h("b", {}, e.symbol), h("small", {}, e.z > 83 && Number.isInteger(e.mass) ? `(${e.mass})` : fmt(e.mass, 4)));
    cells.set(e.z, b);
    return b;
  }), h("div", { class: "gap", style: { gridRow: "8" } }));
  tool(host, { title: t("Periyodik tablo", "Periodic table"), sub: t("Bir elemente dokunun.", "Tap an element."), controls: [mode.el], body: [h("div", { class: "pt-scroll", tabindex: "0", role: "group", "aria-label": t("Periyodik tablo", "Periodic table") }, grid), h("div", { class: "pt-key" }, Object.entries(KINDS).map(([k, x]) => h("span", {}, h("i", { style: { background: `var(--k-${k})` } }), t(...x)))), info] });
  paint();
}
