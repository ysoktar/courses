// Pseudocode the reader writes: counting lines, exercises with tests, and a free workshop with the tree of calls.
import { h, t, button, field, fmt, show, slider, stats, tool } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { said } from "../../../shared/stage/player.js";
import { stage } from "../../../shared/stage/stage.js";
import { RATES, check, measure, rate } from "../lib/count.js";
import { callTree } from "../lib/calls.js";
import { write } from "../lang/run.js";
import { codeBlock, codeLines, whole } from "./player.js";


/** A text field over its coloured copy; gutter: a column of numbers beside the lines. */
export function editor(value, { onChange, onRun, gutter = false } = {}) {
  const area = h("textarea", { spellcheck: "false", autocapitalize: "off", autocomplete: "off", wrap: "off", "aria-label": t("Sözde kod", "Pseudocode"), rows: 1 }), back = h("code", { "aria-hidden": "true" }), side = h("div", { class: "al-gutter", "aria-hidden": "true" }), box = h("div", { class: "jedit" }, h("pre", { class: "jcode numbered" }, back), area), el = h("div", { class: gutter ? "al-counted" : "" }, box, gutter && side);
  const paint = () => { back.replaceChildren(...codeLines(area.value)); area.style.width = "100%"; area.style.width = `${Math.max(area.scrollWidth, box.clientWidth - 2)}px`; };
  area.value = value;
  area.addEventListener("input", () => { paint(); onChange?.(area.value); });
  area.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); return; }
    if (e.key === "Enter" && !e.shiftKey) { const line = /[^\n]*$/.exec(area.value.slice(0, area.selectionStart))[0], ind = /^\s*/.exec(line)[0] + (/^\s*(for|while|if|else|repeat)\b(?!.*\breturn\b)|^[A-Za-z]\w*\(.*\)\s*\{?\s*$/.test(line) && !/^\s+\w+\(/.test(line) ? "  " : ""); if (ind) { e.preventDefault(); area.setRangeText(`\n${ind}`, area.selectionStart, area.selectionEnd, "end"); paint(); onChange?.(area.value); } }
    if (e.key === "Backspace" && area.selectionStart === area.selectionEnd) { const line = /[^\n]*$/.exec(area.value.slice(0, area.selectionStart))[0]; if (/^ +$/.test(line) && line.length % 2 === 0) { e.preventDefault(); area.setRangeText("", area.selectionStart - 2, area.selectionStart, "end"); paint(); onChange?.(area.value); } }
  });
  new ResizeObserver(paint).observe(box);
  paint();
  return { el, area, side, paint, get value() { return area.value; }, set value(v) { area.value = v; paint(); }, bad(line) { for (const x of back.children) x.classList.remove("bad"); if (line) back.children[line - 1]?.classList.add("bad"); }, numbers(m) { side.hidden = !m; show(side, area.value.split("\n").map((_, i) => h("span", {}, m?.has(i + 1) ? String(m.get(i + 1)) : "\u200b"))); } };
}
const problem = (e, ed) => { if (e.line === undefined) throw e; const own = e.line <= ed.value.split("\n").length; ed.bad(own ? e.line : 0); return h("p", { class: "say no" }, own ? t(`${e.line}. satır: `, `Line ${e.line}: `) : "", e.message); };
const start = (host) => { const pre = host.querySelector("pre"); pre.remove(); return said(pre.textContent.replace(/^\n+|\s+$/g, "")); };

/** How often each line runs: <div data-widget="count" data-call="F(n)" data-n="8" data-max="40"><pre>…</pre></div> */
export function count(host) {
  const code = start(host), { call = "F(n)", n = "8", max = "32", rate: shown } = host.dataset, out = h("div", {}), ed = editor(code, { gutter: true, onChange: () => draw() });
  const draw = () => {
    ed.bad(0);
    try {
      const v = N.value, m = measure(ed.value, call, { n: v }); ed.numbers(m.counts);
      const grow = []; for (const k of [32, 64, 128, 256]) { try { grow.push([k, measure(ed.value, call, { n: k, limit: 6e5 }).steps]); } catch (e) { if (e.line === undefined) throw e; break; } }
      const r = grow.length > 2 ? rate(grow) : null;
      show(out, stats([[t("Toplam satır çalışması", "Lines run in all"), whole(m.steps), `n = ${v}`, true], ...grow.slice(-3).map(([k, s]) => [`n = ${k}`, whole(s), r && `÷ ${r.name} = ${fmt(s / rateOf(r.name)(k), 3)}`])]), shown !== "no" && r && h("p", { class: "small muted" }, t(`n iki katına çıkarken en az değişen oran ${r.name}: ölçüm Θ(${r.name}) büyümesine uyuyor. (Ölçüm ispat değildir.)`, `As n doubles, the quotient that changes least is the one with ${r.name}: the measurements fit Θ(${r.name}). (Measuring is not a proof.)`)));
    } catch (e) { ed.numbers(null); show(out, problem(e, ed)); }
  };
  const N = slider({ label: "n", min: 1, max: Number(max), step: 1, value: Number(n), format: String, onInput: draw });
  tool(host, { title: host.dataset.title ?? t("Hangi satır kaç kez çalışır?", "How often does each line run?"), sub: t("Sağdaki sayılar sayılarak bulunur. n'yi değiştirin, kodu değiştirin.", "The numbers on the right are counted. Change n, change the code."), controls: [N.el, button(t("İlk hâli", "Reset"), () => { ed.value = code; draw(); }, "small")], body: [ed.el, out] });
  draw();
}
const rateOf = (name) => RATES.find((x) => x[0] === name)[1];

/** An exercise: <pre class="start">, <pre class="tests">, <pre class="solution">. */
export function pseudo(host) {
  const get = (c) => said(host.querySelector(`.${c}`).textContent.replace(/^\n+|\s+$/g, "")), first = get("start"), tests = get("tests"), solution = get("solution"), key = `alg-ex-${host.dataset.name}`, title = /^\w+(?=\()/m.exec(first)[0], total = tests.split("\n").filter((x) => x.trim()).length;
  const state = h("p", { class: "fig-title" }), out = h("div", { class: "jresult" }), sol = h("div", {}), mark = () => { state.textContent = store.get(`${key}-done`, false) ? t(`✓ ${title}: tamamlandı`, `✓ ${title}: done`) : t(`${title}: sözde kodla yazın · ${total} test`, `${title}: write it in pseudocode · ${total} tests`); };
  const run = () => {
    ed.bad(0);
    let list; try { list = check(ed.value, tests); } catch (e) { show(out, problem(e, ed)); return; }
    const good = list.filter((x) => x.ok).length, all = good === list.length, line = list.find((x) => x.line)?.line; if (line) ed.bad(line);
    if (all) store.set(`${key}-done`, true); mark();
    show(out, h("p", { class: `say ${all ? "ok" : "no"}`, role: "status" }, all ? t(`✓ ${good} testin hepsi geçti.`, `✓ All ${good} tests pass.`) : t(`${good} / ${list.length} test geçti.`, `${good} of ${list.length} tests pass.`)),
      h("ul", { class: "jtests" }, list.map((x) => h("li", { class: x.ok ? "ok" : "no" }, x.ok ? "✓ " : "✗ ", h("code", {}, x.name), x.limit && h("span", { class: "small muted" }, x.ok ? t(` · ${whole(x.steps)} adım (sınır ${whole(x.limit)})`, ` · ${whole(x.steps)} steps (limit ${whole(x.limit)})`) : ""), !x.ok && h("div", {}, x.slow ? h("span", {}, t(`Çok yavaş: ${whole(x.limit)} adımda bitmedi. Büyüme hızı istenenden yüksek.`, `Too slow: not finished after ${whole(x.limit)} steps. It grows faster than asked.`)) : x.line !== undefined ? h("span", {}, x.line ? t(`${x.line}. satır: `, `Line ${x.line}: `) : "", x.got) : [h("span", {}, t("beklenen: ", "expected: "), h("code", {}, x.want)), h("span", {}, t("sizinki: ", "yours: "), h("code", {}, x.got))])))));
  };
  const ed = editor(store.get(key, first), { onChange: (v) => store.set(key, v), onRun: run });
  const showSolution = button(t("Çözüm", "Solution"), () => { if (sol.firstChild) sol.replaceChildren(); else sol.append(h("p", { class: "small muted" }, t("Bir çözüm (tek doğru yol değil):", "One solution (not the only right way):")), codeBlock(solution)); }, "small");
  delete host.dataset.widget; host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": t("Alıştırma", "Exercise") }, h("div", { class: "jbar" }, state, h("span", { class: "jspace" }), button(t("İlk hâli", "Reset"), () => { ed.value = first; store.set(key, first); show(out); }, "small"), showSolution, button(t("▶ Testleri çalıştır", "▶ Run the tests"), run, "small primary")), h("div", { class: "tool-body" }, ed.el, out, sol)));
  mark();
}

/** The tree of calls of a recursive algorithm: <div data-widget="calls" data-call="Fib(5)"><pre>…</pre></div>; data-edit: with a free call */
export function calls(host) {
  const code = start(host), out = h("div", {}), st = stage(t("Çağrı ağacı", "Tree of calls")), ed = editor(code, {});
  const go = () => {
    ed.bad(0);
    try {
      const r = callTree(ed.value, call.value, { memo: host.dataset.memo });
      st.fit([r.scene]); st.draw(r.scene, false);
      show(out, stats([[t("Çağrı", "Calls"), String(r.calls), r.cut ? t("resimde ilk 120'si", "the first 120 in the picture") : ""], [t("Farklı alt problem", "Different subproblems"), String(r.distinct), "", true], [t("Tekrar", "Repeats"), String(r.calls - r.distinct)], [t("Derinlik", "Depth"), String(r.depth)], [t("Sonuç", "Result"), r.value]]));
    } catch (e) { show(out, problem(e, ed)); }
  };
  const call = field({ label: t("Çağrı", "Call"), value: host.dataset.call, width: 14 });
  call.input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  tool(host, { title: host.dataset.title ?? t("Çağrı ağacı", "Tree of calls"), sub: t("Turuncu düğüm, daha önce de sorulmuş bir alt problemdir.", "An orange node is a subproblem that was asked before."), controls: [call.el, button(t("Çiz", "Draw"), go, "small primary")], body: [h("details", { class: "small", open: host.dataset.open !== undefined }, h("summary", {}, t("Sözde kod (düzenlenebilir)", "Pseudocode (you can edit it)")), ed.el), st.el, out] });
  go();
}

/** The workshop: any pseudocode, any call. */
export function lab(host) {
  const LIB = [...host.querySelectorAll("pre")].map((p) => ({ name: p.dataset.name, call: p.dataset.call, code: said(p.textContent.replace(/^\n+|\s+$/g, "")) })), key = "alg-lab", saved = store.get(key, null) ?? LIB[0];
  host.replaceChildren();
  const out = h("div", {}), run = () => {
    ed.bad(0); ed.numbers(null);
    try {
      const m = measure(ed.value, call.value); ed.numbers(m.counts);
      show(out, m.printed.length > 0 && h("pre", { class: "jout", role: "status" }, m.printed.join("\n")), h("p", { class: "say ok" }, t("Sonuç: ", "Result: "), h("code", {}, m.value === undefined ? t("(değer döndürmedi)", "(no value returned)") : write(m.value)), t(` · ${whole(m.steps)} satır çalıştı`, ` · ${whole(m.steps)} lines run`)));
    } catch (e) { show(out, problem(e, ed)); }
  };
  const keep = () => store.set(key, { code: ed.value, call: call.value });
  const ed = editor(saved.code, { gutter: true, onRun: run, onChange: () => { ed.numbers(null); keep(); } }), call = field({ label: t("Çağrı", "Call"), value: saved.call, width: 24, onInput: keep });
  call.input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
  tool(host, { title: t("Sözde kod atölyesi", "Pseudocode workshop"), sub: t("Sınavdaki gibi yazın; burada gerçekten çalışır. Sağdaki sayılar, her satırın kaç kez çalıştığı.", "Write as in the exam; here it really runs. The numbers on the right say how often each line ran."), controls: [h("div", { class: "btn-row" }, LIB.map((l) => button(l.name, () => { ed.value = l.code; call.value = l.call; keep(); show(out); ed.numbers(null); }, "small")))], body: [ed.el, h("div", { class: "fig-controls al-inputs" }, call.el, button(t("▶ Çalıştır", "▶ Run"), run, "small primary")), out] });
}
