// The proof workshop: write a natural-deduction proof line by line; every line is checked as you type.
import { h, t, tool, field, button, show } from "../../../shared/js/ui.js";
import { EN, tx } from "../../../shared/js/i18n.js";
import { store } from "../../../shared/js/store.js";
import { NAV } from "../nav.js";
import { PROOFS, proofOf } from "../proofs.js";
import { parseSequent, signs, entails, showSequent, LogicError } from "../lib/logic.js";
import { checkProof, RULES } from "../lib/proof.js";
import { proofHtml, sequentText, ruleText } from "../lib/proof-html.js";
import { lineText, syntaxText } from "../lib/messages.js";

const DONE = "comb-proofs", KEYS = ["¬", "∧", "∨", "→", "⊥", "∀", "∃", "(", ")", "x₀", "y₀"];
const LAB = PROOFS.filter((p) => p.lab), title = (id) => tx(NAV.flatMap((p) => p.items).find((x) => x.id === id), "title");

/** <div data-widget="prooflab"></div>: every exercise and a sequent of your own; data-proof="id" keeps to one. */
export function prooflab(host) {
  const only = host.dataset.proof, solved = () => store.get(DONE, {}), out = h("div", { class: "tool-body" }), rules = `rules-${Math.random().toString(36).slice(2, 7)}`;
  let problem, rows, boxes, last;

  const load = (p) => {
    problem = p; boxes = 0;
    const { premises } = parseSequent(p.sequent);
    rows = premises.map((f) => ({ f: showSequent({ premises: [], goal: f }).slice(2), r: t("öncül", "premise"), path: [] }));
    paint();
  };
  const here = () => rows.at(-1)?.path ?? [];
  const add = (row) => { rows.push(row); paint(row); };
  const openBox = (v) => {
    const names = new Set(rows.flatMap((x) => [...x.f.matchAll(/[xyz][₀-₉]/g)].map((m) => m[0]).concat(x.path.map((b) => b.v && b.v.replace("0", "₀"))))), name = v && (["x0", "y0", "z0"].find((n) => !names.has(n.replace("0", "₀"))) ?? "x1");
    add({ f: "", r: t("varsayım", "assumption"), path: [...here(), { id: ++boxes, v: name || null }] });
  };
  const closeBox = () => { const x = rows.at(-1); if (!x.f.trim() && rows.filter((y) => y.path.some((b) => b.id === x.path.at(-1).id)).length > 1) rows.pop(); add({ f: "", r: "", path: x.path.slice(0, -1) }); };

  function paint(focus) {
    const say = h("p", { class: "say", role: "status" }), list = h("div", { class: "proof edit" }), marks = [], extra = h("div", {});
    const refresh = () => {
      const { lines, done } = checkProof(problem.sequent, rows, { ban: problem.ban });
      lines.forEach((l, i) => {
        const quiet = !rows[i].f.trim() && !rows[i].touched;
        marks[i].mark.textContent = l.ok ? "✓" : quiet ? "" : "✗"; marks[i].line.classList.toggle("bad", !l.ok && !quiet); marks[i].line.classList.toggle("good", l.ok);
        marks[i].msg.textContent = quiet ? "" : lineText(l);
      });
      say.className = `say ${done ? "ok" : ""}`;
      say.textContent = done ? t("✓ Kanıt tamam. Her satır doğru ve son satır hedef.", "✓ The proof is complete. Every line holds and the last one is the goal.") : "";
      if (done && problem.id && !solved()[problem.id]) { store.set(DONE, { ...solved(), [problem.id]: true }); refreshMenu(); }
    };
    let path = [], at = [list];
    rows.forEach((row, i) => {
      while (path.length && !row.path.some((b) => b.id === path.at(-1).id)) { path = path.slice(0, -1); at.pop(); }
      for (const b of row.path.slice(path.length)) { const box = h("div", { class: "pbox" }, b.v && h("em", {}, b.v.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]))); at.at(-1).append(box); at.push(box); path = [...path, b]; }
      const type = (key, label, attrs) => {
        const input = h("input", { type: "text", value: row[key], "aria-label": `${i + 1}. ${label}`, autocomplete: "off", autocapitalize: "off", spellcheck: "false", ...attrs });
        input.addEventListener("input", () => { const v = input.value, w = v.replace(/->|=>|\/\\|\\\/|~|&|(?<!\|)\|(?!-)|_\|_/g, signs); if (w !== v) { const c = input.selectionStart + w.length - v.length; input.value = w; input.setSelectionRange(c, c); } row[key] = input.value; row.touched = true; refresh(); });
        input.addEventListener("focus", () => { last = input; });
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); if (key === "f" && !row.r) line.querySelectorAll("input")[1].focus(); else if (i === rows.length - 1) add({ f: "", r: "", path: row.path }); } });
        return input;
      };
      const mark = h("span", { class: "pm", "aria-hidden": "true" }), msg = h("small", { class: "pmsg" });
      const line = h("div", { class: "pl" }, h("i", {}, i + 1), type("f", t("satırın formülü", "line, formula"), { placeholder: t("formül", "formula") }), type("r", t("satırın kuralı", "line, rule"), { placeholder: t("kural ve satırlar", "rule and lines"), list: rules }), mark, msg);
      marks[i] = { mark, msg, line };
      at.at(-1).append(line);
    });
    const undo = button(t("Son satırı sil", "Delete last line"), () => { rows.pop(); paint(); }, "small"); undo.disabled = !rows.length;
    const close = button(t("Kutuyu kapat", "Close the box"), closeBox, "small"); close.disabled = !here().length;
    const type = (k) => button(k, () => { const el = last?.isConnected ? last : list.querySelector("input"); if (!el) return; el.setRangeText(k, el.selectionStart, el.selectionEnd, "end"); el.focus(); el.dispatchEvent(new Event("input")); }, "small key");
    show(out, h("p", { class: "goal" }, sequentText(problem.sequent)), problem.ban?.length > 0 && h("p", { class: "small" }, t(`Yasak kural: ${problem.ban.join(", ")}`, `Not allowed: ${problem.ban.join(", ")}`)), h("div", { class: "btn-row keys" }, KEYS.map(type)), list,
      h("div", { class: "btn-row" }, button(t("+ Satır", "+ Line"), () => add({ f: "", r: "", path: here() }), "small primary"), button(t("Kutu aç: varsayım", "Open a box: assumption"), () => openBox(false), "small"), (!only || problem.page === "quantifier-proofs") && button(t("Kutu aç: x₀", "Open a box: x₀"), () => openBox(true), "small"), close, undo),
      say, h("div", { class: "btn-row" }, problem.lab && button(t("İpucu", "Hint"), () => show(extra, h("p", { class: "small" }, problem.lab[EN ? 2 : 1])), "small"), problem.text && button(t("Çözümü göster", "Show a solution"), () => show(extra, h("div", { html: proofHtml(problem.text, EN, { title: false }) })), "small"), button(t("Baştan başla", "Start over"), () => load(problem), "small")), extra);
    refresh();
    if (focus) marks[rows.indexOf(focus)].line.querySelector("input").focus();
  }

  const names = (p) => `${solved()[p.id] ? "✓ " : ""}${"●".repeat(p.lab[0])}${"○".repeat(3 - p.lab[0])} ${sequentText(p.sequent)}`;
  const menu = only ? null : h("select", { onchange: () => { own.el.hidden = menu.value !== "own"; if (menu.value === "own") readOwn(); else load(proofOf(menu.value)); } });
  const refreshMenu = () => { if (!menu) return; const v = menu.value; menu.replaceChildren(...[...new Set(LAB.map((p) => p.page))].map((pg) => h("optgroup", { label: title(pg) }, LAB.filter((p) => p.page === pg).map((p) => h("option", { value: p.id }, names(p))))), h("option", { value: "own" }, t("Kendi dizinizi yazın…", "Type your own sequent…"))); if (v) menu.value = v; tally.textContent = t(`${LAB.filter((p) => solved()[p.id]).length} / ${LAB.length} çözüldü`, `${LAB.filter((p) => solved()[p.id]).length} of ${LAB.length} solved`); };
  const tally = h("span", { class: "small muted" }), note = h("p", { class: "say no" });
  const readOwn = () => {
    note.textContent = "";
    try {
      const q = parseSequent(own.value);
      load({ sequent: showSequent(q), ban: [] });
      try { const { holds, counter } = entails(q.premises, q.goal); if (!holds) note.textContent = t("Bu dizi geçersiz, kanıtı yoktur. Karşı örnek: ", "This sequent is not valid, so it has no proof. Counterexample: ") + Object.entries(counter).map(([k, v]) => `${k} = ${v ? t("D", "T") : t("Y", "F")}`).join(", "); } catch (e) { if (!(e instanceof LogicError)) throw e; }
      out.prepend(note);
    } catch (e) { if (!(e instanceof LogicError)) throw e; note.textContent = syntaxText(e); show(out, note); }
  };
  const own = field({ label: t("Kendi diziniz", "Your own sequent"), value: "p → q, ¬q ⊢ ¬p", width: 22, onInput: readOwn });
  own.el.hidden = true;
  tool(host, { title: only ? t("Bu kanıtı siz yazın", "Write this proof yourself") : t("Kanıt atölyesi", "Proof workshop"), sub: t("Satırı yazın, yanına kuralı ve kullandığı satırları: →e 1,2 · ∨e 1,2-3,4-5. Her satır anında denetlenir.", "Write a line and next to it the rule with the lines it uses: →e 1,2 · ∨e 1,2-3,4-5. Every line is checked at once."),
    controls: only ? [] : [h("label", { class: "ctl wide lab-pick" }, h("span", { class: "ctl-label" }, t("Alıştırma", "Exercise"), tally), menu), own.el], body: [out, h("datalist", { id: rules }, Object.keys(RULES).map((r) => h("option", { value: ["premise", "assumption", "copy"].includes(r) ? ruleText(r, EN) : r })))] });
  refreshMenu();
  const asked = !only && LAB.find((p) => `proof-${p.id}` === location.hash.slice(1));
  if (asked) menu.value = asked.id;
  load(only ? proofOf(only) : asked || LAB[0]);
}
