// Plays frames on a stage beside the code that makes them.
import { h, t } from "../js/ui.js";
import { stepper } from "../js/stepper.js";
import { stage } from "./stage.js";

const two = (pair) => t(...pair);
export const said = (s) => s.replace(/‹([^¦›]*)¦([^›]*)›/g, (_, tr, en) => t(tr, en));

/** Code beside a picture: shows a program part and marks a line of it. codeLines: the text as coloured lines (elements). */
export function codePanel(codeLines, label) {
  const pre = h("pre", { class: "jcode ds-code", tabindex: "0", "aria-label": label }), code = h("code", {});
  pre.append(code);
  let now = "", lines = new Map();
  return {
    el: pre,
    set(c) { if (c.text !== now) { now = c.text; code.replaceChildren(...codeLines(said(c.text))); } lines = c.lines; },
    mark(label) {
      for (const x of code.querySelectorAll(".on")) x.classList.remove("on");
      const at = code.children[(lines.get(label) ?? 0) - 1];
      if (!at) return;
      at.classList.add("on");
      const top = at.offsetTop - code.offsetTop; if (top < pre.scrollTop + 10 || top > pre.scrollTop + pre.clientHeight - 40) pre.scrollTop = top - pre.clientHeight / 2;
    },
  };
}

/**
 * Plays frames on a stage; "I do it" lets the reader click the next place instead.
 * counts: the names of what is counted, key → [tr, en]
 * @returns {{ el, play(frames, code?): void, say: HTMLElement, stage }}
 */
export function player(label, { code, idle = "", tries = true, counts: COUNTS = {} } = {}) {
  const st = stage(label), note = h("p", { class: "ds-note", "aria-live": "polite" }), counts = h("p", { class: "ds-counts small muted" });
  let frames = [], self = false, at = 0, wrong = 0, clicks = 0, waiting = null, timer = 0;
  const draw = (i) => { at = i; const f = frames[i]; st.draw(f.scene, true); note.textContent = f.note; code?.mark(f.line); counts.textContent = Object.entries(f.counts).map(([k, n]) => `${n} ${two(COUNTS[k])}`).join(" · "); };
  const steps = stepper(draw, { speed: 1100 });
  const ask = () => {
    clearTimeout(timer);
    // the next step that looks at another place the reader can see now
    const here = frames[at], next = frames[at + 1];
    if (!next) { waiting = null; st.el.classList.remove("asks"); note.textContent = `${here.note} ${clicks ? t(`— ${clicks} seçim, ${wrong} yanlış.`, `— ${clicks} choices, ${wrong} wrong.`) : ""}`; return; }
    if (next.focus && next.focus !== here.focus && here.scene.nodes.some((n) => n.id === next.focus)) { waiting = next.focus; st.el.classList.add("asks"); note.textContent = `${at ? `${here.note} ` : ""}${t("Şimdi nereye bakılır? Tıklayın.", "Which place is looked at now? Click it.")}`; return; }
    waiting = null; st.el.classList.remove("asks");
    timer = setTimeout(() => { if (st.el.isConnected) { draw(at + 1); ask(); } }, at ? 1200 : 300);
  };
  st.onPick = (id) => {
    if (!waiting) return;
    clicks++;
    if (id === waiting || id === `a${waiting}`) { draw(at + 1); ask(); } else { wrong++; note.textContent = t("Orası değil. Kuralı düşünün: ne ile ne karşılaştırılıyor?", "Not there. Think of the rule: what is compared with what?"); st.el.classList.remove("shake"); void st.el.offsetWidth; st.el.classList.add("shake"); }
  };
  const mode = h("input", { type: "checkbox", onchange: () => { self = mode.checked; if (frames.length) start(); } });
  const start = () => { clearTimeout(timer); steps.stop(); steps.el.hidden = self; wrong = clicks = 0; if (self) { draw(0); ask(); } else { waiting = null; st.el.classList.remove("asks"); steps.load(frames.length); steps.play(); } };
  const el = h("div", { class: "ds-player" }, h("div", { class: "ds-left" }, st.el, note, h("div", { class: "ds-bar" }, steps.el, tries && h("label", { class: "ds-self small" }, mode, " ", t("Kendim yapayım", "Let me do it"))), counts), code?.el);
  steps.el.hidden = true; note.textContent = idle;
  return { el, stage: st, code, note, still(scene) { clearTimeout(timer); steps.stop(); frames = []; steps.el.hidden = true; waiting = null; st.el.classList.remove("asks"); counts.textContent = ""; st.fit([scene]); st.draw(scene, true); }, play(list, before) { frames = list; st.fit([...(before ? [before] : []), ...list.map((f) => f.scene)]); start(); } };
}
