// A program with choices in it: <pre>… ⟪int¦long⟫ x …</pre>. Every choice compiles and runs the program again, so the reader
// sees which combinations compile, and what they print. ⟪1⟫ repeats the first choice.
import { h, t, button, show, tool } from "../../../shared/js/ui.js";
import { compile } from "../lib/java/index.js";
import { Machine } from "../lib/java/run.js";
import { highlight } from "../lib/java/highlight.js";
import { consoleBox, execute, problems } from "./java.js";
import { windows } from "./window.js";

const SLOT = /⟪([^⟫]*)⟫/g;
/** The choices of a program and the program with some of them made. */
export function slots(src) {
  const list = [], parts = [];
  let at = 0;
  for (const m of src.matchAll(SLOT)) { parts.push(src.slice(at, m.index)); at = m.index + m[0].length; if (/^\d$/.test(m[1])) parts.push(Number(m[1]) - 1); else { parts.push(list.length); list.push(m[1].split("¦")); } }
  parts.push(src.slice(at));
  return { list, fill: (pick) => parts.map((p) => (typeof p === "number" ? list[p][pick[p]] : p)).join(""), parts };
}
/** The program as code with a menu at every choice. */
export function choices(src, changed) {
  const { list, fill, parts } = slots(src), pick = list.map(() => 0), selects = [], seen = new Set();
  const marked = parts.map((p) => (typeof p === "number" ? String.fromCharCode(0xe000 + p) : p)).join("");
  const lines = highlight(marked).map((l) => h("span", { class: "jl" }, l.length ? l.flatMap(([c, s]) => s.split(/([\ue000-\ue0ff])/).filter(Boolean).map((x) => {
    const k = x.charCodeAt(0) - 0xe000;
    if (k < 0 || k > 255 || x.length > 1) return c ? h("i", { class: `j-${c}` }, x) : x;
    if (seen.has(k)) { const echo = h("b", { class: "jecho" }); (selects[k].echo ??= []).push(echo); return echo; }
    seen.add(k);
    const el = h("select", { class: "jslot", "aria-label": t(`Seçim ${k + 1}`, `Choice ${k + 1}`), onchange: () => { pick[k] = el.selectedIndex; changed(); } }, list[k].map((o) => h("option", {}, o || t("(boş)", "(nothing)"))));
    selects[k] = el;
    return el;
  })) : "\u200b"));
  /** Shows the picks and returns the program they make. */
  const source = () => { selects.forEach((s, k) => { s.selectedIndex = pick[k]; for (const e of s.echo ?? []) e.textContent = list[k][pick[k]]; }); return fill(pick); };
  return { list, pick, lines, source, el: h("pre", { class: "jcode numbered" }, h("code", {}, lines)) };
}
export function vary(host) {
  const { list, pick, lines, source, el } = choices(host.querySelector("pre").textContent.replace(/\s+$/, ""), () => go()), { title, sub, note } = host.dataset, out = h("div", { class: "jresult" }), say = h("p", { class: "say", role: "status" });
  let turn = 0, desk = null;
  const go = async () => {
    const mine = ++turn;
    desk?.stop();
    for (const l of lines) l.classList.remove("bad");
    const { errors, program } = compile(source());
    if (errors.length) { say.className = "say no"; say.textContent = t("✗ Derlenmez", "✗ Does not compile"); for (const e of errors) lines[e.line - 1]?.classList.add("bad"); show(out, problems(errors)); return; }
    say.className = "say ok"; say.textContent = t("✓ Derlenir", "✓ Compiles");
    if (program.lib.tops.has("JFrame")) {
      const m = new Machine(program, { realtime: true }), text = h("div", {}), paint = () => { show(text, m.out.length > 0 && consoleBox(m.out)); };
      desk = windows(m, { changed: paint, over: paint });
      show(out, desk.el, text); desk.start();
      return;
    }
    const m = await execute(program, {}, { alive: () => mine === turn });
    if (mine === turn) show(out, consoleBox(m.out));
  };
  const all = list.reduce((n, l) => n * l.length, 1);
  host.replaceChildren();
  tool(host, { title: title || t("Seçimleri değiştirin", "Change the choices"), sub: sub || t(`${all} birleşimin her biri derlenip çalıştırılır. Önce tahmin edin.`, `Each of the ${all} combinations is compiled and run. Predict first.`), body: [el, h("div", { class: "btn-row" }, say, h("span", { class: "jspace" }), button(t("Rastgele", "Random"), () => { const was = pick.join(); do list.forEach((l, k) => { pick[k] = Math.floor(Math.random() * l.length); }); while (pick.join() === was); go(); }, "small")), out], note });
  go();
}
