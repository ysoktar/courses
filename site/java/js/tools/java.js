// Java in the page: <div data-widget="java"><pre>…</pre></div> becomes an editor with a compiler, a console and a step-by-step view.
//   data-open="step"   starts with the steps instead of the editor; "run" runs it at once        data-strings   shows String objects as objects
//   data-stdin="…"     the program's input, editable                      data-files="a.txt=line 1|line 2"   files on its disk
//   data-predict       asks for the output before running it              data-seed="7"  a mixed-up thread schedule
import { h, t, button, show } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { compile } from "../lib/java/index.js";
import { explain } from "../lib/java/explain.js";
import { highlight } from "../lib/java/highlight.js";
import { Machine } from "../lib/java/run.js";
import { windows } from "./window.js";
import { trace } from "../lib/java/trace.js";

/** Coloured lines of code. */
export const codeLines = (src) => highlight(src).map((l) => h("span", { class: "jl" }, l.length ? l.map(([c, s]) => (c ? h("i", { class: `j-${c}` }, s) : s)) : "\u200b"));
export const codeBlock = (src, cls = "") => h("pre", { class: `jcode ${cls}`.trim(), tabindex: "0" }, h("code", {}, codeLines(src.replace(/\s+$/, ""))));

/** The compiler's messages with an explanation of each. */
export function problems(errors, goto) {
  return h("ul", { class: "jerr" }, errors.slice(0, 6).map((e) => { const [first, ...more] = e.message.split("\n"); return h("li", {}, goto ? h("button", { type: "button", class: "linkish", onclick: () => goto(e.line) }, t(`${e.line}. satır`, `line ${e.line}`)) : h("b", {}, t(`${e.line}. satır`, `line ${e.line}`)), ": ", h("code", {}, first), more.length > 0 && h("pre", {}, more.join("\n")), h("p", {}, explain(e.key))); }));
}
export const consoleBox = (out) => h("pre", { class: "jout", role: "status" }, out.length ? out.map((o) => (o.fd === 2 ? h("span", { class: "je" }, o.s) : o.s)) : h("span", { class: "muted" }, t("(çıktı yok)", "(no output)")));
const ENDS = {
  limit: ["Program çok uzun sürdü ve durduruldu: sonsuz döngü olabilir.", "The program ran too long and was stopped: it may contain an endless loop."],
  deadlock: ["Kilitlenme: bitmemiş bütün iş parçacıkları birbirini bekliyor. Gerçek Java'da program burada asılı kalır.", "Deadlock: every unfinished thread is waiting for another. In real Java the program would hang here."],
};
/** Runs a program in pieces so that the page stays alive. */
export async function execute(program, opts = {}, { total = 6e6, alive = () => true } = {}) {
  const m = new Machine(program, opts);
  for (let n = 150000; ; n += 150000) {
    if (m.run(n) !== "limit" || n >= total || !alive()) return m;
    await new Promise((r) => { setTimeout(r); });
  }
}
const readFiles = (s) => Object.fromEntries((s ?? "").split(";;").filter(Boolean).map((f) => [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1).split("|").join("\n")]));
export function filesBox(m, before = {}) {
  const list = [...m.files].filter(([n, s]) => before[n] !== s);
  return list.length > 0 && h("div", { class: "jfiles" }, list.map(([n, s]) => { const bin = /[\0-\x08\x0e-\x1f\x80-\x9f\xff]/.test(s); return h("div", {}, h("p", { class: "small" }, h("b", {}, n), ` · ${s.length} ${t("bayt", "bytes")}`), h("pre", { class: bin ? "hex" : "" }, bin ? [...s.slice(0, 160)].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join(" ") + (s.length > 160 ? " …" : "") : s || t("(boş)", "(empty)"))); }));
}

/** Code on the left, call stack and objects on the right, one line at a time. */
export function stepView(program, src, opts = {}) {
  const { steps, machine, cut } = trace(program, opts), code = codeBlock(src, "numbered"), lines = [...code.querySelectorAll(".jl")], state = h("div", { class: "jstate" }), out = h("div", {}), note = h("p", { class: "small", role: "status" });
  let last = null;
  const val = (v) => (v.ref ? h("span", { class: "jref", "data-to": v.ref }, "●") : h("span", { class: `jv-${v.kind}` }, v.text));
  const row = (name, v, from) => h("tr", {}, h("th", {}, name, from && h("small", {}, ` ${from}`)), h("td", {}, val(v)));
  const card = (o) => h("div", { class: `jobj ${o.kind}`, "data-id": o.id }, h("p", {}, o.title, h("small", {}, ` #${o.id}`)),
    o.kind === "map" ? h("table", {}, h("tbody", {}, o.rows.map(([k, v]) => h("tr", {}, h("td", {}, val(k)), h("td", {}, val(v)))))) : o.rows?.length > 0 && h("table", {}, h("tbody", {}, o.rows.map(([n, v, f]) => row(n, v, f)))),
    o.cells && h("div", { class: "jcells" }, o.cells.map((c, i) => h("span", { "data-i": i }, val(c))), o.more ? `+${o.more}` : ""));
  const arrows = () => {
    state.querySelector("svg")?.remove();
    const box = state.getBoundingClientRect(), W = state.scrollWidth, H = state.scrollHeight, paths = [];
    for (const r of state.querySelectorAll(".jref")) {
      const to = state.querySelector(`[data-id="${r.dataset.to}"]`);
      if (!to) continue;
      const a = r.getBoundingClientRect(), b = to.getBoundingClientRect(), x0 = a.left + a.width / 2 - box.left + state.scrollLeft, y0 = a.top + a.height / 2 - box.top, right = b.left > a.left + 8, x1 = (right ? b.left : b.right) - box.left + state.scrollLeft + (right ? -2 : 2), y1 = Math.min(b.top + 14, b.bottom - 6) - box.top, d = right ? Math.max(18, (x1 - x0) / 2) : 26;
      paths.push(h("svg:path", { d: `M${x0} ${y0}C${x0 + d} ${y0} ${right ? x1 - d : x1 + d} ${y1} ${x1} ${y1}`, "marker-end": "url(#jarrow)", class: r.closest(".jframe") ? "from-stack" : "" }));
    }
    state.append(h("svg:svg", { width: W, height: H, "aria-hidden": "true" }, h("svg:defs", {}, h("svg:marker", { id: "jarrow", viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto" }, h("svg:path", { d: "M0 0L8 4L0 8z" }))), paths));
  };
  const draw = (i) => {
    const s = steps[i];
    if (last != null) lines[last - 1]?.classList.remove("on");
    last = s.line || null;
    for (const l of lines) l.classList.remove("wait");
    for (const f of s.frames.slice(0, -1)) lines[f.line - 1]?.classList.add("wait");
    const at = lines[s.line - 1];
    if (at) { at.classList.remove("wait"); at.classList.add("on"); const top = at.offsetTop - code.offsetTop; if (top < code.scrollTop + 30 || top > code.scrollTop + code.clientHeight - 50) code.scrollTop = top - code.clientHeight / 2; }
    // objects in columns: what the stack points to first, then what those point to
    const depth = new Map(), refs = (vs) => vs.filter((v) => v?.ref).map((v) => v.ref), heap = new Map(s.heap.map((o) => [o.id, o]));
    let level = [...s.statics.map((x) => x[1]), ...s.frames.flatMap((f) => f.vars.map((x) => x[1]))].filter((v) => v.ref).map((v) => v.ref);
    for (let d = 0; level.length && d < 30; d++) { const next = []; for (const id of level) if (!depth.has(id)) { depth.set(id, Math.min(d, 5)); const o = heap.get(id); if (o) next.push(...refs([...(o.rows ?? []).flat(), ...(o.cells ?? [])])); } level = next; }
    const cols = []; for (const o of s.heap) (cols[depth.get(o.id) ?? 0] ??= []).push(card(o));
    show(state, h("div", { class: "jstack" }, h("p", { class: "jhead" }, t("Çağrı yığını", "Call stack"), s.thread !== "main" && ` · ${s.thread}`),
      [...s.frames].reverse().map((f, k) => h("div", { class: `jframe${k ? "" : " on"}` }, h("p", {}, f.name, h("small", {}, t(` ${f.line}. satır`, ` line ${f.line}`))), f.vars.length > 0 && h("table", {}, h("tbody", {}, f.vars.map(([n, v]) => row(n, v)))))),
      s.statics.length > 0 && h("div", { class: "jframe static" }, h("p", {}, "static"), h("table", {}, h("tbody", {}, s.statics.map(([n, v]) => row(n, v)))))),
    h("div", { class: "jheap" }, h("p", { class: "jhead" }, t("Nesneler (heap)", "Objects (heap)")), h("div", { class: "jcols" }, cols.filter(Boolean).map((c) => h("div", {}, c)))));
    show(out, consoleBox(s.out));
    note.replaceChildren(...[s.end ? (ENDS[machine.status] ? t(...ENDS[machine.status]) : t("Program bitti.", "The program has ended.")) : [t("Sıradaki satır: ", "Next line: "), h("b", {}, String(s.line)), s.ret && [" · ", h("code", {}, `${s.ret.name}(…)`), " → ", val(s.ret.value).textContent === "●" ? `#${s.ret.value.ref}` : val(s.ret.value)], cut && i === steps.length - 1 && t(" · İzleme burada kesildi.", " · The trace is cut off here.")]].flat(3).filter(Boolean));
    arrows();
  };
  const st = stepper(draw, { speed: 900 }), el = h("div", { class: "jsteps" }, st.el, note, h("div", { class: "jgrid" }, h("div", {}, code, out), state));
  new ResizeObserver(() => arrows()).observe(state);
  return { el, start: () => st.load(steps.length) };
}

const COUNT = { n: 0 };
export function java(host) {
  const source = host.querySelector("pre").textContent.replace(/\s+$/, ""), { open, stdin, predict, strings, seed, title } = host.dataset, id = `java${++COUNT.n}`, files = readFiles(host.dataset.files);
  const area = h("textarea", { spellcheck: "false", autocapitalize: "off", autocomplete: "off", wrap: "off", "aria-label": t("Java kodu", "Java code"), rows: 1 }), back = h("code", { "aria-hidden": "true" }), editor = h("div", { class: "jedit" }, h("pre", { class: "jcode numbered" }, back), area), out = h("div", { class: "jresult" });
  const paint = () => { back.replaceChildren(...codeLines(area.value)); area.style.width = "100%"; area.style.width = `${Math.max(area.scrollWidth, editor.clientWidth - 2)}px`; reset.hidden = area.value === source; };
  const input = stdin != null && h("textarea", { class: "jstdin", rows: Math.min(6, stdin.split("|").length), spellcheck: "false", "aria-label": t("Programın girdisi", "Input of the program") }, stdin.split("|").join("\n"));
  let run = 0;
  const goto = (line) => { const l = back.children[line - 1]; for (const x of back.children) x.classList.remove("bad"); l?.classList.add("bad"); area.focus(); const at = area.value.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0); area.setSelectionRange(at, at); };
  const options = () => ({ stdin: input ? input.value : "", files, ...(seed ? { seed: Number(seed) } : {}) });
  const build = () => {
    const r = compile(area.value);
    for (const x of back.children) x.classList.remove("bad");
    if (!r.errors.length && !r.program.main) r.errors.push({ line: 1, message: t("main metodu yok: public static void main(String[] args)", "there is no main method: public static void main(String[] args)"), key: "" });
    if (r.errors.length) { for (const e of r.errors) back.children[e.line - 1]?.classList.add("bad"); show(out, h("p", { class: "say no" }, t(`Derlenmedi: ${r.errors.length} hata`, `Does not compile: ${r.errors.length} error${r.errors.length > 1 ? "s" : ""}`)), problems(r.errors, goto)); return null; }
    return r.program;
  };
  const doRun = async () => {
    const mine = ++run, program = build();
    if (!program) return null;
    editor.hidden = false;
    if (program.lib.tops.has("JFrame")) return gui(program);
    show(out, h("p", { class: "small muted" }, t("Çalışıyor…", "Running…")));
    const m = await execute(program, options(), { alive: () => mine === run });
    if (mine !== run) return null;
    show(out, consoleBox(m.out), ENDS[m.status] && h("p", { class: "say no" }, t(...ENDS[m.status])), m.status === "exit" && m.exitCode !== 0 && h("p", { class: "small muted" }, `exit code ${m.exitCode}`), filesBox(m, files));
    return m;
  };
  let desk = null;
  const gui = (program) => {
    desk?.stop();
    const m = new Machine(program, { ...options(), realtime: true }), text = h("div", {}), end = h("p", { class: "small muted", role: "status" }), w = desk = windows(m, {
      changed: () => { show(text, m.out.length > 0 && consoleBox(m.out)); },
      over: (s) => { show(text, m.out.length > 0 && consoleBox(m.out)); end.textContent = ENDS[s] ? t(...ENDS[s]) : s === "closed" ? "" : t("Program bitti.", "The program has ended."); },
    });
    show(out, w.el, text, end);
    w.start();
    return m;
  };
  const doStep = () => { run++; desk?.stop(); const program = build(); if (!program) return; const v = stepView(program, area.value, { ...options(), strings: strings != null }); editor.hidden = true; edit.hidden = false; show(out, v.el); v.start(); };
  const toEdit = () => { run++; desk?.stop(); editor.hidden = false; edit.hidden = true; show(out); paint(); };
  const edit = button(t("Düzenle", "Edit"), toEdit, "small"), reset = button(t("İlk hâli", "Reset"), () => { area.value = source; toEdit(); }, "small"), runB = button(t("▶ Çalıştır", "▶ Run"), () => { edit.hidden = true; doRun(); }, "small primary"), stepB = button(t("Adım adım", "Step through"), doStep, "small");
  edit.hidden = true;
  if (/^import (javax\.swing|java\.awt)/m.test(source)) stepB.hidden = true;
  area.value = source;
  area.addEventListener("input", () => { paint(); });
  area.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doRun(); return; }
    if (e.key === "Enter" && !e.shiftKey) { const s = area.value.slice(0, area.selectionStart), ind = /[^\n]*$/.exec(s)[0].match(/^\s*/)[0] + (/\{\s*$/.test(s) ? "  " : ""); if (ind) { e.preventDefault(); area.setRangeText(`\n${ind}`, area.selectionStart, area.selectionEnd, "end"); paint(); } }
  });
  delete host.dataset.widget;
  host.classList.add("tool", "jtool");
  const bar = h("div", { class: "jbar" }, title && h("p", { class: "fig-title" }, title), h("span", { class: "jspace" }), reset, edit, stepB, runB), body = h("div", { class: "tool-body" }, editor, input && h("label", { class: "small muted" }, t("Girdi (System.in)", "Input (System.in)"), input), out);
  host.replaceChildren(h("section", { class: "fig", "aria-label": title || t("Java programı", "Java program"), id }, bar, body));
  if (predict != null) {
    const guess = h("textarea", { class: "jstdin", rows: Math.max(2, Math.min(8, Number(predict) || 3)), spellcheck: "false", placeholder: t("Sizce ne yazdırır?", "What do you think it prints?"), "aria-label": t("Tahmininiz", "Your guess") }), verdict = h("div", {}), norm = (s) => s.split("\n").map((l) => l.trimEnd()).join("\n").trim();
    const box = h("div", { class: "jguess" }, guess, h("div", { class: "btn-row" }, button(t("Tahminimi denetle", "Check my guess"), async () => {
      const m = await doRun();
      if (!m) return;
      const real = norm(m.out.map((o) => o.s).join("")), mine = norm(guess.value), a = real.split("\n"), b = mine.split("\n"), bad = a.findIndex((l, i) => l !== (b[i] ?? ""));
      verdict.replaceChildren(real === mine ? h("p", { class: "say ok" }, t("✓ Birebir aynı.", "✓ Exactly the same.")) : h("p", { class: "say no" }, bad < 0 ? t("✗ Fazladan satır yazdınız.", "✗ You wrote more lines than there are.") : t(`✗ İlk fark ${bad + 1}. satırda. Adım adım izleyip nedenini bulun.`, `✗ The first difference is in line ${bad + 1}. Step through it to see why.`)));
    }, "small primary")), verdict);
    body.insertBefore(box, out);
  }
  new ResizeObserver(() => { if (!editor.hidden) paint(); }).observe(host);
  paint();
  if (open === "step") doStep();
  if (open === "run") doRun();
}
