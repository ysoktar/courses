// An exercise checked by running it: the reader's text and the solution get the same tests, and what they print and leave in the files is compared.
//   data-kind="c"    <pre class="tests"> holds cases “=== name | arguments | typed text” with a main() each; without a body the text has its own main
//   data-kind="sh"   a script: the body of a case is run before it (it makes files); the arguments go to the script
//   data-kind="cmd"  commands typed into a shell in which the body of the case (and data-setup) was run before
//   data-limit="vars:0 loops:1 ban:strlen,strcpy recursion clean"  what a C solution may not do; any-order   the order of lines does not count
import { h, t, button, show } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { compile, launch, lines, script, tree, words } from "./run.js";
import { codeBlock, editor } from "./editor.js";
import { consoleBox } from "./memory.js";
import { found, SIGNALS } from "../explain.js";
import { messages } from "./c.js";
import { SETUPS } from "../setups.js";

/** The cases of an exercise: [{ name, args, input, body }] */
export function cases(text) {
  const list = text.trim() ? text.split(/^===/m).slice(1).map((s) => { const at = s.indexOf("\n"), [name, args = "", input = ""] = (at < 0 ? s : s.slice(0, at)).split("|").map((x) => x.trim()); return { name, args: words(args), input: lines(input.replace(/¶/g, "|")), body: at < 0 ? "" : s.slice(at + 1).trimEnd() }; }) : [];
  return list.length ? list : [{ name: "", args: [], input: "", body: "" }];
}
/** What a C solution does that it should not. → [[text of the rule, …]] */
export function broken(limit, src) {
  const out = [], c = compile([["main.c", src]], { open: () => null, link: false }); if (!c.ok || !limit) return out;
  const toks = [...src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, " ").replace(/"(?:\\.|[^"\\])*"/g, '""').matchAll(/\w+/g)].map((m) => m[0]), funcs = c.units[0].funcs.filter((f) => f.name !== "main");
  for (const r of limit.split(/\s+/)) {
    const [k, v] = r.split(":");
    if (k === "vars") { const worst = funcs.map((f) => [f.name, f.vars.filter((x) => !x.param && !x.hidden && !x.name.startsWith("<")).length - (f.params?.length ?? 0) * Number(f.vars.some((x) => f.params?.some((p) => p.name === x.name && !x.param)))]).find(([, n]) => n > Number(v)); if (worst) out.push(t(`${worst[0]}: en çok ${v} yerel değişken tanımlayabilirsiniz (${worst[1]} var).`, `${worst[0]}: at most ${v} local variables may be defined (there are ${worst[1]}).`)); }
    if (k === "loops") { const n = toks.filter((x) => x === "for" || x === "while").length; if (n > Number(v)) out.push(t(`En çok ${v} döngü kullanabilirsiniz (${n} var).`, `At most ${v} loop${v === "1" ? "" : "s"} may be used (there are ${n}).`)); }
    if (k === "ban") for (const f of v.split(",")) if (toks.includes(f)) out.push(t(`${f} kullanılmamalı.`, `${f} may not be used.`));
    if (k === "need") for (const f of v.split(",")) if (!toks.includes(f)) out.push(t(`${f} kullanılmalı.`, `${f} has to be used.`));
  }
  return out;
}
const sorted = (s) => s.split("\n").sort().join("\n");
/** One case for one text → { out, err, files, bad (what went wrong), compile } */
export async function attempt(kind, src, k, { setup = "", loose = false, clean = false, alive } = {}) {
  if (kind === "c") {
    const files = Object.fromEntries([...k.body.matchAll(/^\/\/ file (\S+): (.*)$/gm)].map((m) => [m[1], lines(m[2])])), r = await launch([["main.c", `${src}\n${k.body}\n`]], { args: k.args, input: k.input, files, wall: true }, { alive });
    if (!r.ok) return { compile: r };
    const left = tree(r.kernel.fs), fresh = [...left].filter(([n, x]) => x.type === "file" && !x.node.exe && files[n] !== x.text).map(([n, x]) => [n, x.node.data.includes("\0") ? [...x.node.data].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join(" ") : x.text]);
    const bad = [r.limit && t("Program çok uzun sürdü: sonsuz döngü olabilir.", "The program ran too long: maybe an endless loop."), r.sig && SIGNALS[r.sig], ...r.notes.map((n) => { const s = found(n); return s && `${t(`${n.line}. satır`, `line ${n.line}`)}: ${s}`; }), clean && !r.sig && r.machine.left?.length && t(`${r.machine.left.length} blok geri verilmedi: bellek sızıntısı.`, `${r.machine.left.length} blocks were never given back: a memory leak.`), clean && !r.sig && r.machine.unclosed?.length && t("Açılan dosya kapatılmadı.", "An open file was not closed.")].filter(Boolean);
    return { out: r.out, code: r.code, files: new Map(fresh), bad, screen: r.screen };
  }
  const before = `${setup}\n${k.body}\n`, mark = "\u0001";
  // the shell of the test makes the files; then a script gets a process of its own, commands go on in the same shell
  const text = kind === "sh" ? `${before}cat > /tmp/script.sh <<'${mark}'\n${src}\n${mark}\nprintf '${mark}'; bash /tmp/script.sh ${k.args.map((a) => `'${a}'`).join(" ")}; code=$?; rm /tmp/script.sh; exit $code` : `${before}printf '${mark}'\n${src}\n`;
  const r = await script(text, { input: k.input, name: "bash" }, { alive }), from = (s) => { const i = s.indexOf(mark); return i < 0 ? s : s.slice(i + 1); }, whole = r.screen, at = whole.findIndex((o) => o.s.includes(mark)), own = whole.slice(Math.max(0, at)).map((o, i) => (i ? o : { ...o, s: from(o.s) })), out = own.filter((o) => o.fd !== 2).map((o) => o.s).join(""), err = own.filter((o) => o.fd === 2).map((o) => o.s).join("");
  const files = new Map([...tree(r.fs)].map(([n, x]) => [n, x.type === "dir" ? "/" : loose ? sorted(x.text) : x.text]));
  return { out: loose ? sorted(out) : out, err, code: r.code, files, bad: r.limit ? [t("Çok uzun sürdü: sonsuz döngü ya da bekleyen bir komut olabilir.", "It ran too long: maybe an endless loop or a command that waits.")] : [], screen: own };
}
/** Compares two results → [{ what, want, got }] */
export function differences(a, b) {
  const out = []; if (a.out !== b.out) out.push({ what: t("Çıktı", "Output"), want: a.out, got: b.out });
  for (const n of new Set([...a.files.keys(), ...b.files.keys()])) { const x = a.files.get(n), y = b.files.get(n); if (x !== y) out.push({ what: n, want: x === undefined ? null : x, got: y === undefined ? null : y }); }
  return out;
}
const shown = (s) => (s === null ? h("em", {}, t("(yok)", "(none)")) : s === "/" ? h("em", {}, t("(dizin)", "(directory)")) : s === "" ? h("em", {}, t("(boş)", "(empty)")) : s.length > 400 ? `${s.slice(0, 400)}…` : s);

export function exercise(host) {
  const get = (c) => host.querySelector(`.${c}`)?.textContent.replace(/\s+$/, "") ?? "", d = host.dataset, kind = d.kind ?? "c", start = get("start"), tests = cases(get("tests")), solution = get("solution"), key = `c-ex-${d.name}`, clean = /\bclean\b/.test(d.limit ?? ""), lang = kind === "c" ? "c" : "sh";
  const opts = { setup: SETUPS[d.setup] ?? "", loose: d.anyOrder != null, clean }, out = h("div", { class: "jresult" }), state = h("p", { class: "fig-title" }), sol = h("div", {});
  const ed = editor({ value: store.get(key, start), lang, label: kind === "c" ? t("C kodu", "C code") : t("Kabuk komutları", "Shell commands"), run: () => check(), change: (v) => store.set(key, v) });
  const mark = () => { state.textContent = store.get(`${key}-done`, false) ? t("✓ Tamamlandı", "✓ Done") : t(`${tests.length} test`, `${tests.length} test${tests.length > 1 ? "s" : ""}`); };
  let run = 0;
  const check = async () => {
    const mine = ++run, src = ed.value, size = src.split("\n").length, alive = () => mine === run, cards = []; let good = 0; ed.mark([]);
    show(out, h("p", { class: "small muted" }, t("Çalışıyor…", "Running…")));
    for (const [i, k] of tests.entries()) {
      const b = await attempt(kind, src, k, { ...opts, alive }), a = b.compile ? null : await attempt(kind, solution, k, { ...opts, alive }); if (!alive()) return;
      if (b.compile) { const own = b.compile.list.filter((x) => x.kind === "error" && x.line <= size); ed.mark(own.map((x) => x.line)); show(out, h("p", { class: "say no" }, own.length || !b.compile.linker ? t("Derlenmedi.", "Does not compile.") : t("Bağlanamadı: istenen fonksiyon eksik.", "Does not link: a function the tests call is missing.")), messages(b.compile, ed.goto)); return; }
      const diff = differences(a, b), ok = !diff.length && !b.bad.length; if (ok) good++;
      cards.push(h("li", { class: ok ? "ok" : "no" }, ok ? "✓ " : "✗ ", k.name || t(`test ${i + 1}`, `test ${i + 1}`), !ok && [b.bad.map((s) => h("p", { class: "small" }, s)), diff.slice(0, 4).map((x) => h("div", {}, h("p", { class: "small muted" }, x.what), h("div", { class: "x-pair" }, h("div", {}, h("small", {}, t("beklenen", "expected")), h("pre", {}, shown(x.want))), h("div", {}, h("small", {}, t("sizinki", "yours")), h("pre", {}, shown(x.got)))))), diff.length > 4 && h("p", { class: "small muted" }, t(`… ve ${diff.length - 4} fark daha`, `… and ${diff.length - 4} more differences`)), b.err && consoleBox([{ fd: 2, s: b.err }])]));
    }
    const rules = kind === "c" ? broken(d.limit, src) : [], all = good === tests.length && !rules.length; if (all) store.set(`${key}-done`, true); mark();
    show(out, h("p", { class: `say ${all ? "ok" : "no"}`, role: "status" }, all ? t(`✓ ${good} testin hepsi geçti.`, `✓ All ${good} tests pass.`) : t(`${good} / ${tests.length} test geçti.`, `${good} of ${tests.length} tests pass.`)), rules.map((s) => h("p", { class: "say no" }, s)), h("ul", { class: "jtests" }, cards));
  };
  const showSolution = button(t("Çözüm", "Solution"), () => { if (sol.firstChild) sol.replaceChildren(); else sol.append(h("p", { class: "small muted" }, t("Bir çözüm (tek doğru yol değil):", "One solution (not the only right way):")), codeBlock(solution, lang)); }, "small");
  delete d.widget; host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": t("Alıştırma", "Exercise") }, h("div", { class: "jbar" }, state, h("span", { class: "jspace" }), button(t("İlk hâli", "Reset"), () => { ed.value = start; store.set(key, start); show(out); }, "small"), showSolution, button(t("▶ Testleri çalıştır", "▶ Run the tests"), check, "small primary")), h("div", { class: "tool-body" }, ed.el, out, sol)));
  mark();
}
