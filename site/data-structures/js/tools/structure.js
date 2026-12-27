// A structure to operate: <div data-widget="structure" data-kind="heap"></div>. Every operation plays as steps beside its Java code.
//   data-ops="add,find"      only these operations         data-start="5,9,7"   the first items instead of the usual ones ("" for none)
//   data-set="step=double"   an option of the structure    data-choose          the reader picks the structure
import { h, t, button, choice, select, show, tool } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { codeLines } from "../../../shared/java/tools/java.js";
import { Recorder, plain } from "../lib/record.js";
import { STRUCTURES, codeOf } from "../lib/structures.js";
import { stage } from "./stage.js";

const said = (s) => s.replace(/‹([^¦›]*)¦([^›]*)›/g, (_, tr, en) => t(tr, en));
const COUNTS = { compares: ["karşılaştırma", "comparisons"], moves: ["kaydırma / adım", "moves"], links: ["değişen bağ", "links changed"], copies: ["kopyalama", "copies"], writes: ["yazma", "writes"], swaps: ["yer değiştirme", "swaps"], rotations: ["dönüş", "rotations"], recolorings: ["boyama", "recolourings"], checks: ["denge denetimi", "balance checks"], probes: ["yoklama", "probes"], nodes: ["düğüm", "nodes"], splits: ["bölünme", "splits"], fusions: ["birleşme", "fusions"], transfers: ["aktarma", "transfers"], letters: ["harf", "letters"], calls: ["çağrı", "calls"], depth: ["en çok çerçeve", "most frames"], edges: ["bakılan kenar", "edges looked at"] };
const LABELS = { e: ["değer", "value"], k: ["anahtar", "key"], i: ["sıra", "index"], y: ["y", "y"], w: ["sözcük", "word"] };
const two = (pair) => t(...pair);

/** Code beside a picture: shows a program part and marks a line of it. */
export function codePanel() {
  const pre = h("pre", { class: "jcode ds-code", tabindex: "0", "aria-label": t("Java kodu", "Java code") }), code = h("code", {});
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
 * @returns {{ el, play(frames, code?): void, say: HTMLElement, stage }}
 */
export function player(label, { code = codePanel(), idle = "", tries = true } = {}) {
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

const fields = (def, op) => def.ops[op].args.map((a, i) => { const input = h("input", { type: "text", class: "ds-in", value: def.ops[op].hint?.[i] ?? "", "aria-label": two(LABELS[a]), placeholder: two(LABELS[a]), autocomplete: "off", spellcheck: "false", autocapitalize: "off" }); return { a, input }; });

export function structure(host) {
  const { kind, ops, start, set, choose, code: withCode } = host.dataset, opt = Object.fromEntries((set ?? "").split(",").filter(Boolean).map((x) => x.split("=")));
  const body = h("div", { class: "ds" }), names = Object.keys(STRUCTURES);
  let name = kind ?? new URLSearchParams(location.hash.slice(1)).get("kind") ?? names[0];
  if (!STRUCTURES[name]) name = names[0];
  const build = () => {
    const def = STRUCTURES[name], list = ops && !choose ? ops.split(",") : Object.keys(def.ops), show1 = list.find((o) => o === "add" || o === "push" || o === "enqueue" || o === "addFirst") ?? list[0];
    let model;
    const say = h("p", { class: "say no", "aria-live": "polite" }), view = player(two(def.name), { idle: t("Bir işlem seçin.", "Choose an operation.") });
    const quiet = (op, args) => { const r = new Recorder(model.view); model.run(op, args, r); };
    const reset = (items) => { model = def.make(opt); for (const [op, ...args] of items ?? def.start) quiet(op, args); view.still(model.view({})); view.code.set(codeOf(def, show1)); view.note.textContent = t("Bir işlem seçin.", "Choose an operation."); say.textContent = ""; };
    const read = ({ a, input }) => { const s = input.value.trim().toLocaleLowerCase("en"); if (a === "w") return /^[a-z]{1,8}$/.test(s) ? s : null; return /^-?\d{1,3}$/.test(s) && Number(s) >= 0 ? Number(s) : null; };
    const act = (op, inputs) => {
      const args = inputs.map(read);
      if (args.includes(null)) { say.textContent = inputs.some((x) => x.a === "w") ? t("Küçük harflerle bir sözcük yazın (en çok 8 harf).", "Type a word in small letters (at most 8).") : t("0 ile 999 arasında bir tam sayı yazın.", "Type a whole number from 0 to 999."); return; }
      if (["add", "addFirst", "addLast"].includes(op) && model.values().length >= 24) { say.textContent = t("Resim için bu kadar öğe yeter; önce birkaçını silin.", "That is enough for one picture; remove a few first."); return; }
      say.textContent = "";
      const before = model.view({}), rec = new Recorder(model.view);
      model.run(op, args, rec);
      view.code.set(codeOf(def, op));
      if (!rec.frames.length) return;
      view.play(rec.frames, before);
    };
    const share = new Map();
    const rows = list.map((op) => { const key = def.ops[op].args.join(); let f = share.get(key); if (!f) { f = fields(def, key === def.ops[show1].args.join() ? show1 : op); share.set(key, f); } return [op, f]; });
    const groups = [...share.values()].map((f) => { const mine = rows.filter(([, g]) => g === f).map(([op]) => op); const run = (op) => act(op, f); f.forEach(({ input }) => input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(mine[0]); })); return h("div", { class: "ds-group" }, f.map((x) => x.input), mine.map((op, i) => button(two(def.ops[op].name), () => run(op), op === show1 ? "small primary" : "small"))); });
    const options = Object.entries(def.options ?? {}).map(([k, vs]) => choice({ label: "", options: vs.map(([v, n]) => [v, two(n)]), value: opt[k] ?? vs[0][0], onChange: (v) => { opt[k] = v; reset(first); } }).el);
    const first = start == null || choose ? undefined : start.split(",").filter(Boolean).map((x) => [show1, ...(/^\d+$/.test(x) ? [Number(x)] : [x])]);
    const random = button(t("Rastgele 8", "Random 8"), () => { const set8 = new Set(); while (set8.size < 8) set8.add(1 + Math.floor(Math.random() * 98)); reset([...set8].map((k) => ["add", k])); }, "small"), clear = button(t("Boşalt", "Empty"), () => reset([]), "small"), again = button(t("İlk hâli", "Reset"), () => reset(first), "small");
    const whole = h("details", { class: "small" }, h("summary", {}, t("Sınıfın tamamı", "The whole class")), h("pre", { class: "jcode" }, h("code", {}, codeLines(said(plain(def.java))))));
    show(body, options, h("div", { class: "ds-ops" }, groups, h("div", { class: "ds-group end" }, def.ops.add?.args.join() === "k" && random, clear, again)), say, view.el, withCode !== "no" && whole);
    reset(first);
  };
  const pick = choose != null && select({ label: t("Yapı", "Structure"), options: names.map((n) => [n, two(STRUCTURES[n].name)]), value: name, onChange: (v) => { name = v; build(); } });
  tool(host, { title: host.dataset.title ?? (choose != null ? t("Yapı atölyesi", "Structure workshop") : two(STRUCTURES[name].name)), sub: t("Bir işlem çalıştırın, adım adım izleyin; sonra “Kendim yapayım” ile sıradaki yeri siz gösterin.", "Run an operation and follow its steps; then tick “Let me do it” and point to each next place yourself."), controls: pick ? [pick.el] : [], body: [body] });
  build();
}
