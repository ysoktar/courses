// C++ in the page: <div data-widget="cpp"><pre>…</pre>…</div> becomes an editor with the real g++ behind it. What g++ said and
// what the program printed was recorded when the page was made (courses/cpp/scripts/record.mjs) and stands there from the start.
//   data-steps      the memory line by line, recorded with gdb   data-predict="3"  asks for the output first
//   data-stdin="1 2|3"   what is typed, editable     data-std="c++23"    data-flags="-fsanitize=address"
//   “--- name.h” in the text begins a further file
import { h, t, button, show, tool } from "../../../shared/js/ui.js";
import { choices } from "../../../shared/js/choices.js";
import { codeBlock, editor } from "../../../shared/js/code/editor.js";
import { cpp as highlight } from "../../../shared/js/code/highlight.js";
import { COMPILERS, compileAndRun, places } from "../../../shared/js/code/compiler.js";
import { FLAGS, lines, parts } from "../lib/program.js";
import { meaning, runtime } from "../explain.js";
import { stepView } from "./steps.js";

export const consoleBox = (out, err = "") => h("pre", { class: "jout", role: "status" }, out || (err ? null : h("span", { class: "muted" }, t("(çıktı yok)", "(no output)"))), err && h("span", { class: "je" }, `${out && !out.endsWith("\n") ? "\n" : ""}${err}`));
/** What the compiler said, word for word, and what it means. */
export function messages(text, goto) {
  if (!text) return null;
  const seen = new Set(), list = places(text).filter((d) => { const k = `${d.line}${d.text}`; if (d.kind === "note" || seen.has(k)) return false; seen.add(k); return true; }).map((d) => [d, meaning(d.text)]).filter((x) => x[1]).slice(0, 4), link = meaning(/undefined reference|multiple definition/.exec(text)?.[0] ?? "");
  const at = (d) => t(`${d.line}. satır`, `line ${d.line}`);
  return h("div", { class: "g-box" }, h("pre", { class: "jout g-text", tabindex: "0" }, text.split("\n").map((l, i, a) => [/: (fatal )?error: |^collect2|undefined reference/.test(l) ? h("span", { class: "je" }, l) : /: warning: /.test(l) ? h("span", { class: "jw" }, l) : l, i < a.length - 1 && "\n"])),
    (list.length > 0 || link) && h("ul", { class: "jerr" }, link && h("li", {}, h("p", {}, link)), list.map(([d, why]) => h("li", { class: d.kind === "warning" ? "w" : null }, goto ? h("button", { type: "button", class: "linkish", onclick: () => goto(d.line, d.file) }, at(d)) : h("b", {}, at(d)), `: ${why}`))));
}
const SIGNAL = { 134: "SIGABRT", 136: "SIGFPE", 139: "SIGSEGV" };
/** How it ended: only said when something is to be said. */
function ending(r) {
  if (r.timedOut) return h("p", { class: "say no" }, t("Program çok uzun sürdü ve durduruldu: sonsuz döngü olabilir.", "The program ran too long and was stopped: maybe an endless loop."));
  const why = runtime(`${r.err ?? ""}\n${r.code}`);
  return [r.code > 0 && h("p", { class: "small muted" }, t("Çıkış kodu: ", "Exit code: "), String(r.code), SIGNAL[r.code] && ` (${SIGNAL[r.code]})`), why && h("ul", { class: "jerr" }, h("li", {}, h("p", {}, why)))];
}
const result = (r, goto) => (r.ok ? [messages(r.text, goto), consoleBox(r.out, r.err), ending(r)] : [h("p", { class: "say no" }, t("Derlenmedi.", "Does not compile.")), messages(r.text, goto)]);
/** Waits for the real compiler; what goes wrong on the way is said in the page. */
export async function ask(out, files, o, alive) {
  show(out, h("p", { class: "small muted", role: "status" }, t(`${COMPILERS.cpp.name} derliyor ve çalıştırıyor…`, `${COMPILERS.cpp.name} compiles and runs it…`)));
  try { const r = await compileAndRun("cpp", files, o); return alive() ? r : null; } catch (e) { if (alive()) show(out, h("p", { class: "say no" }, e.message), h("p", { class: "small muted" }, t("Kendi bilgisayarınızda: ", "On your own computer: "), h("code", {}, `g++ ${o.flags} ${files.map(([n]) => n).filter((n) => n.endsWith(".cpp")).join(" ")} && ./a.out`))); return null; }
}

export function cpp(host) {
  const d = host.dataset, get = (c) => host.querySelector(`pre.${c}`), source = host.querySelector("pre:not([class])").textContent.replace(/\s+$/, ""), files = parts(source), texts = files.map(([n, s]) => [n, s.trimEnd()]);
  const old = get("said") && !get("out") ? { ok: false, text: get("said").textContent } : get("out") ? { ok: true, text: get("said")?.textContent ?? "", out: get("out").textContent, err: get("err")?.textContent ?? "", code: Number(get("out").dataset.code ?? 0) } : null, key = get("key")?.textContent;
  let which = 0, turn = 0; const out = h("div", { class: "jresult" }), std = d.std ?? "c++20", flags = [`-std=${std}`, FLAGS, d.flags].filter(Boolean).join(" "), same = () => texts.every(([, s], i) => s === files[i][1].trimEnd());
  const ed = editor({ value: texts[0][1], highlight, label: t("C++ kodu", "C++ code"), run: () => doRun(), change: (v) => { texts[which][1] = v; reset.hidden = same(); } });
  const tabs = files.length > 1 && h("div", { class: "seg g-tabs", role: "group", "aria-label": t("Dosyalar", "Files") }, files.map(([n], i) => h("button", { type: "button", "aria-pressed": String(!i), onclick: () => tab(i) }, n)));
  const tab = (i) => { which = i; ed.value = texts[i][1]; if (tabs) [...tabs.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); };
  const stdin = d.stdin != null && h("textarea", { class: "jstdin", rows: Math.min(6, d.stdin.split("|").length), spellcheck: "false", "aria-label": t("Klavyeden girilen", "Typed at the keyboard") }, d.stdin.split("|").join("\n"));
  const goto = (line, file) => { toEdit(false); if (file && file !== texts[which][0]) { const i = texts.findIndex(([n]) => n === file); if (i >= 0) tab(i); } ed.goto(line); };
  const paint = (r) => { ed.mark(places(r.text ?? "").filter((x) => x.kind === "error" && x.file === texts[which][0]).map((x) => x.line)); show(out, result(r, goto)); };
  const doRun = async () => {
    const mine = ++turn; toEdit(false); ed.mark([]);
    const r = await ask(out, texts.map(([n, s]) => [n, `${s}\n`]), { flags, stdin: stdin ? stdin.value.replace(/\n?$/, stdin.value ? "\n" : "") : "", args: (d.args ?? "").split(" ").filter(Boolean) }, () => mine === turn); if (r) paint(r); return r;
  };
  const doStep = async () => {
    const mine = ++turn; show(out, h("p", { class: "small muted" }, t("Yükleniyor…", "Loading…")));
    const r = await (await fetch(new URL(`../../steps/${key}.json`, import.meta.url))).json(); if (mine !== turn) return;
    ed.el.hidden = true; edit.hidden = false; const v = stepView(source.split(/^--- /m)[0], r); show(out, v.el); v.start(fullest(r.steps));
  };
  const toEdit = (clear = true) => { ed.el.hidden = false; edit.hidden = true; if (clear) { turn++; show(out, old && same() && result(old, goto)); } };
  const edit = button(t("Düzenle", "Edit"), () => toEdit(), "small"), reset = button(t("İlk hâli", "Reset"), () => { files.forEach(([, s], i) => { texts[i][1] = s.trimEnd(); }); tab(which); reset.hidden = true; toEdit(); }, "small"); edit.hidden = true; reset.hidden = true;
  const step = key && button(t("Adım adım", "Step through"), () => { if (!same()) { files.forEach(([, s], i) => { texts[i][1] = s.trimEnd(); }); tab(0); reset.hidden = true; } doStep(); }, "small");
  const bar = h("div", { class: "jbar" }, d.title && h("p", { class: "fig-title" }, d.title), tabs, h("span", { class: "jspace" }), reset, edit, step, button(t("▶ Çalıştır", "▶ Run"), doRun, "small primary"));
  const body = h("div", { class: "tool-body" }, ed.el, stdin && h("label", { class: "small muted" }, t("Klavyeden (stdin)", "Keyboard (stdin)"), stdin), out, d.flags && h("p", { class: "small muted" }, t("Derleme: ", "Compiled with: "), h("code", {}, d.flags)));
  delete d.widget; host.classList.add("tool", "jtool"); host.replaceChildren(h("section", { class: "fig", "aria-label": d.title || t("C++ programı", "C++ program") }, bar, body));
  if (d.predict != null && old?.ok) {
    const guess = h("textarea", { class: "jstdin", rows: Math.max(2, Math.min(8, Number(d.predict) || 3)), spellcheck: "false", placeholder: t("Sizce ne yazdırır?", "What do you think it prints?"), "aria-label": t("Tahmininiz", "Your guess") }), verdict = h("div", {}), norm = (s) => s.split("\n").map((l) => l.trimEnd()).join("\n").trim();
    const check = () => { const real = norm(old.out), mine = norm(guess.value), a = real.split("\n"), b = mine.split("\n"), bad = a.findIndex((l, i) => l !== (b[i] ?? "")); paint(old);
      verdict.replaceChildren(real === mine ? h("p", { class: "say ok" }, t("✓ Birebir aynı.", "✓ Exactly the same.")) : h("p", { class: "say no" }, bad < 0 ? t("✗ Fazladan satır yazdınız.", "✗ You wrote more lines than there are.") : t(`✗ İlk fark ${bad + 1}. satırda.`, `✗ The first difference is in line ${bad + 1}.`), step && t(" Adım adım izleyip nedenini bulun.", " Step through it to see why."))); };
    body.insertBefore(h("div", { class: "jguess" }, guess, h("div", { class: "btn-row" }, button(t("Tahminimi denetle", "Check my guess"), check, "small primary")), verdict), out);
  } else if (d.open === "steps" && key) doStep(); else if (old) paint(old);
}

/** Where the picture shows most: the first step with the most live blocks, variables and calls. */
function fullest(steps) {
  const full = (s) => 3 * s.heap.filter((b) => !b.freed).length + s.frames.reduce((n, f) => n + 1 + f.v.length, 0);
  return steps.reduce((best, s, i) => (full(s) > full(steps[best]) ? i : best), 0);
}
/** A program with choices in it: the result of every combination was recorded with g++. */
export function vary(host) {
  const results = JSON.parse(host.querySelector("script").textContent), { list, pick, lines: rows, source, el } = choices(host.querySelector("pre").textContent.replace(/\s+$/, ""), () => go(), highlight), { title, sub, note } = host.dataset, out = h("div", { class: "jresult" }), say = h("p", { class: "say", role: "status" });
  const go = () => {
    let i = 0, m = 1; list.forEach((l, k) => { i += pick[k] * m; m *= l.length; }); source();
    const x = results[i], r = { ok: Boolean(x.ok), text: x.text ?? "", out: x.out ?? "", err: x.err ?? "", code: x.code ?? 0 }; for (const l of rows) l.classList.remove("bad");
    // “--- name” begins a file, and its lines are counted from there
    for (const q of places(r.text)) if (q.kind === "error") { const at = rows.findIndex((l) => l.textContent.trim() === `--- ${q.file}`); if (at >= 0 || q.file === "main.cpp") rows[at + q.line]?.classList.add("bad"); }
    say.className = `say ${r.ok ? "ok" : "no"}`; say.textContent = !r.ok ? t("✗ Derlenmez", "✗ Does not compile") : r.text ? t("✓ Derlenir, uyarıyla", "✓ Compiles, with a warning") : t("✓ Derlenir", "✓ Compiles");
    show(out, messages(r.text), r.ok && [consoleBox(r.out, r.err), ending(r)]);
  };
  for (const l of rows) if (/^--- \S+\s*$/.test(l.textContent)) l.classList.add("file");
  host.replaceChildren();
  tool(host, { title: title || t("Seçimleri değiştirin", "Change the choices"), sub: sub || t(`${results.length} birleşimin her biri gerçek g++ ile denendi. Önce tahmin edin.`, `Each of the ${results.length} combinations was tried with the real g++. Predict first.`), body: [el, h("div", { class: "btn-row" }, say, h("span", { class: "jspace" }), button(t("Rastgele", "Random"), () => { const was = pick.join(); do list.forEach((l, k) => { pick[k] = Math.floor(Math.random() * l.length); }); while (pick.join() === was); go(); }, "small")), out], note });
  go();
}
export { codeBlock, highlight, lines };
