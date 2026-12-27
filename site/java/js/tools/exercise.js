// A programming exercise checked by tests: <pre class="start">, <pre class="tests">, <pre class="solution">. The reader's
// classes come first and the tests after them, so line numbers in messages are those of the reader's text.
import { h, t, button, show } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { compile } from "../lib/java/index.js";
import { codeBlock, codeLines, consoleBox, execute, problems } from "./java.js";

/** The frame around the tests of an exercise: T.check(name, expected, () -> value) and T.fails(name, exception, () -> …). */
export const FRAME = (tests) => `
public class Main {
  interface Q { Object get() throws Throwable; }
  interface R { void run() throws Throwable; }
  static void line(boolean ok, String name, String text) { System.out.println("\\u0001" + (ok ? "+" : "-") + name + "\\u0002" + text.replace("\\n", "\\u0003")); }
  static String str(Object o) { return o instanceof int[] ? java.util.Arrays.toString((int[]) o) : o instanceof Object[] ? java.util.Arrays.toString((Object[]) o) : String.valueOf(o); }
  static void check(String name, Object want, Q q) {
    try { String a = str(want), b = str(q.get()); line(a.equals(b), name, a.equals(b) ? "" : a + "\\u0004" + b); }
    catch (Throwable e) { line(false, name, str(want) + "\\u0004" + e); }
  }
  static void fails(String name, Class<?> want, R r) {
    try { r.run(); line(false, name, want.getSimpleName() + "\\u0004–"); }
    catch (Throwable e) { line(want.isInstance(e), name, want.getSimpleName() + "\\u0004" + e); }
  }
  public static void main(String[] args) throws Exception {
${tests}
  }
}`;
/** What the tests printed → [{ ok, name, want, got }] and the reader's own output. */
export function results(text) {
  const list = [], own = [];
  for (const l of text.split("\n")) { const at = l.indexOf("\u0001"); if (at < 0) { own.push(l); continue; } if (at) own.push(l.slice(0, at)); const [name, rest] = l.slice(at + 2).split("\u0002"), [want, got] = rest.replace(/\u0003/g, "\n").split("\u0004"); list.push({ ok: l[at + 1] === "+", name, want, got }); }
  return { list, own: own.join("\n").trimEnd() };
}
export function exercise(host) {
  const get = (c) => host.querySelector(`.${c}`).textContent.replace(/\s+$/, ""), start = get("start"), tests = get("tests"), solution = get("solution"), key = `java-ex-${host.dataset.name}`, total = (tests.match(/^\s*(check|fails)\(/gm) ?? []).length;
  const area = h("textarea", { spellcheck: "false", autocapitalize: "off", autocomplete: "off", wrap: "off", "aria-label": t("Java kodu", "Java code"), rows: 1 }), back = h("code", { "aria-hidden": "true" }), editor = h("div", { class: "jedit" }, h("pre", { class: "jcode numbered" }, back), area), out = h("div", { class: "jresult" }), state = h("p", { class: "fig-title" });
  const paint = () => { back.replaceChildren(...codeLines(area.value)); area.style.width = "100%"; area.style.width = `${Math.max(area.scrollWidth, editor.clientWidth - 2)}px`; };
  const mark = () => { state.textContent = store.get(`${key}-done`, false) ? t("✓ Tamamlandı", "✓ Done") : t(`${total} test`, `${total} tests`); };
  let run = 0;
  const goto = (line) => { back.children[line - 1]?.classList.add("bad"); area.focus(); };
  const check = async () => {
    const mine = ++run, { errors, program } = compile(area.value + FRAME(tests)), size = area.value.split("\n").length;
    if (errors.length) {
      const own = errors.filter((e) => e.line <= size);
      for (const x of back.children) x.classList.remove("bad");
      for (const e of own) back.children[e.line - 1]?.classList.add("bad");
      show(out, h("p", { class: "say no" }, own.length ? t("Derlenmedi.", "Does not compile.") : t("Kodunuz testlerle uyuşmuyor: istenen bir ad, tür ya da imza eksik.", "Your code does not fit the tests: a name, type or signature they need is missing.")), problems(own.length ? own : errors.map((e) => ({ ...e, line: size })), own.length ? goto : undefined));
      return;
    }
    show(out, h("p", { class: "small muted" }, t("Çalışıyor…", "Running…")));
    const m = await execute(program, {}, { alive: () => mine === run });
    if (mine !== run) return;
    const { list, own } = results(m.stdout), good = list.filter((x) => x.ok).length, all = good === list.length && list.length >= total && m.status === "done";
    if (all) store.set(`${key}-done`, true);
    mark();
    show(out, h("p", { class: `say ${all ? "ok" : "no"}`, role: "status" }, all ? t(`✓ ${good} testin hepsi geçti.`, `✓ All ${good} tests pass.`) : t(`${good} / ${Math.max(total, list.length)} test geçti.`, `${good} of ${Math.max(total, list.length)} tests pass.`)),
      h("ul", { class: "jtests" }, list.map((x) => h("li", { class: x.ok ? "ok" : "no" }, x.ok ? "✓ " : "✗ ", x.name, !x.ok && h("div", {}, h("span", {}, t("beklenen: ", "expected: "), h("code", {}, x.want)), h("span", {}, t("sizinki: ", "yours: "), h("code", {}, x.got)))))),
      m.status === "limit" && h("p", { class: "say no" }, t("Program çok uzun sürdü: sonsuz döngü olabilir.", "The program ran too long: maybe an endless loop.")), (own || m.stderr) && consoleBox([{ fd: 1, s: own }, { fd: 2, s: m.stderr }]));
  };
  const sol = h("div", {}), body = h("div", { class: "tool-body" }, editor, out, sol);
  area.addEventListener("input", () => { paint(); store.set(key, area.value); });
  area.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); check(); } else if (e.key === "Enter" && !e.shiftKey) { const s = area.value.slice(0, area.selectionStart), ind = /[^\n]*$/.exec(s)[0].match(/^\s*/)[0] + (/\{\s*$/.test(s) ? "  " : ""); if (ind) { e.preventDefault(); area.setRangeText(`\n${ind}`, area.selectionStart, area.selectionEnd, "end"); paint(); store.set(key, area.value); } } });
  area.value = store.get(key, start);
  const showSolution = button(t("Çözüm", "Solution"), () => { if (sol.firstChild) sol.replaceChildren(); else sol.append(h("p", { class: "small muted" }, t("Bir çözüm (tek doğru yol değil):", "One solution (not the only right way):")), codeBlock(solution)); }, "small");
  delete host.dataset.widget;
  host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": t("Alıştırma", "Exercise") }, h("div", { class: "jbar" }, state, h("span", { class: "jspace" }), button(t("İlk hâli", "Reset"), () => { area.value = start; store.set(key, start); show(out); paint(); }, "small"), showSolution, button(t("▶ Testleri çalıştır", "▶ Run the tests"), check, "small primary")), body));
  new ResizeObserver(paint).observe(host);
  mark(); paint();
}
