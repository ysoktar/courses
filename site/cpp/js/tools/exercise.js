// An exercise checked by the real g++: the reader's text gets a main() with every test and is compiled with the sanitizers on, so
// that a leak or an access out of bounds counts as a mistake too. What the tests should print was recorded from the solution.
//   <pre class="start"> · <pre class="tests"> “=== name” and statements · <pre class="solution"> · <pre class="expected">
import { h, t, button, show } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { codeBlock, editor } from "../../../shared/js/code/editor.js";
import { FLAGS, answers, cases, harness } from "../lib/program.js";
import { runtime } from "../explain.js";
import { ask, consoleBox, highlight, messages } from "./program.js";
import { places } from "../../../shared/js/code/compiler.js";

export function exercise(host) {
  const get = (c) => host.querySelector(`.${c}`).textContent.replace(/^\n/, ""), d = host.dataset, start = get("start").trimEnd(), tests = get("tests"), list = cases(tests), want = answers(get("expected")), solution = get("solution").trimEnd(), key = `cpp-ex-${d.name}`, out = h("div", { class: "jresult" }), state = h("p", { class: "fig-title" }), sol = h("div", {}); let run = 0;
  const ed = editor({ value: store.get(key, start), highlight, label: t("C++ kodu", "C++ code"), run: () => check(), change: (v) => store.set(key, v) });
  const mark = () => { state.textContent = store.get(`${key}-done`, false) ? t("✓ Tamamlandı", "✓ Done") : t(`${list.length} test`, `${list.length} test${list.length > 1 ? "s" : ""}`); };
  const check = async () => {
    const mine = ++run, src = ed.value, size = src.trimEnd().split("\n").length; ed.mark([]);
    const r = await ask(out, [["main.cpp", harness(src, tests)]], { flags: `-std=${d.std ?? "c++20"} ${FLAGS} -fsanitize=address,undefined` }, () => mine === run); if (!r) return;
    if (!r.ok) { const own = places(r.text).filter((x) => x.kind === "error" && x.line <= size); ed.mark(own.map((x) => x.line)); show(out, h("p", { class: "say no" }, own.length ? t("Derlenmedi.", "Does not compile.") : t("Testlerin çağırdığı bir şey eksik ya da imzası farklı.", "Something the tests call is missing or has another signature.")), messages(r.text, ed.goto)); return; }
    const got = answers(r.out), bad = r.timedOut ? t("Program çok uzun sürdü: sonsuz döngü olabilir.", "The program ran too long: maybe an endless loop.") : runtime(r.err) || (r.code ? t(`Program ${r.code} koduyla bitti.`, `The program ended with code ${r.code}.`) : ""), good = list.filter((_, i) => got[i] === want[i]).length, all = good === list.length && !bad; if (all) store.set(`${key}-done`, true); mark();
    const box = (name, s) => h("div", {}, h("small", {}, name), h("pre", {}, s == null ? h("em", {}, t("(buraya gelinmedi)", "(not reached)")) : s || h("em", {}, t("(boş)", "(empty)"))));
    show(out, h("p", { class: `say ${all ? "ok" : "no"}`, role: "status" }, all ? t(`✓ ${good} testin hepsi geçti.`, `✓ All ${good} tests pass.`) : t(`${good} / ${list.length} test geçti.`, `${good} of ${list.length} tests pass.`)), bad && h("p", { class: "say no" }, bad), h("ul", { class: "jtests" }, list.map((k, i) => { const ok = got[i] === want[i]; return h("li", { class: ok ? "ok" : "no" }, ok ? "✓ " : "✗ ", k.name, !ok && h("div", { class: "x-pair" }, box(t("beklenen", "expected"), want[i]), box(t("sizinki", "yours"), got[i])), !ok && h("details", {}, h("summary", { class: "small" }, t("Test kodu", "Code of the test")), codeBlock(k.body.replace(/^ {2}/gm, ""), highlight))); })), r.err && consoleBox("", r.err.split("\n").slice(0, 8).join("\n")));
  };
  const showSolution = button(t("Çözüm", "Solution"), () => { if (sol.firstChild) sol.replaceChildren(); else sol.append(h("p", { class: "small muted" }, t("Bir çözüm (tek doğru yol değil):", "One solution (not the only right way):")), codeBlock(solution, highlight)); }, "small");
  delete d.widget; host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": t("Alıştırma", "Exercise") }, h("div", { class: "jbar" }, state, h("span", { class: "jspace" }), button(t("İlk hâli", "Reset"), () => { ed.value = start; store.set(key, start); show(out); }, "small"), showSolution, button(t("▶ Testleri çalıştır", "▶ Run the tests"), check, "small primary")), h("div", { class: "tool-body" }, ed.el, out, sol)));
  mark();
}
