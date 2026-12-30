// Python in the page: <div data-widget="python" data-title="…"><pre>…</pre><pre class="out">…</pre></div> becomes an editor with the real
// Python behind it. The output in the page was recorded with CPython and scikit-learn; nothing is loaded before the reader presses Run.
import { h, t, button, show } from "../ui.js";
import { editor } from "./editor.js";
import { python as highlight } from "./highlight.js";

const LIMIT = 60000;
let worker = null, busy = null;
const stopWorker = () => { worker?.terminate(); worker = null; };
/** A traceback without the lines of Pyodide itself. */
export const traceback = (s) => { const l = s.trimEnd().split("\n"), i = l.findIndex((x) => x.includes('File "main.py"')); return i < 0 ? l.slice(-1).join("\n") : ["Traceback (most recent call last):", ...l.slice(i)].join("\n"); };
const lineOf = (s) => { const m = [...s.matchAll(/File "main\.py", line (\d+)/g)].at(-1); return m ? Number(m[1]) : null; };
/** The errors a beginner meets most, in one sentence. */
const WHY = [
  [/^ModuleNotFoundError/m, "Bu paket tarayıcıdaki Python'da yok ya da adı yanlış yazılmış.", "This package is not in the Python of the browser, or its name is misspelt."],
  [/^IndentationError|^TabError/m, "Girinti bozuk: aynı bloğun satırları aynı sütunda başlamalı.", "The indentation is off: the lines of one block must start in the same column."],
  [/^SyntaxError/m, "Satır Python kurallarına uymuyor. Kapanmamış ayraç ya da unutulmuş iki nokta olabilir; hata bazen bir önceki satırdadır.", "The line does not follow the rules of Python: maybe a bracket was not closed or a colon forgotten. Sometimes the mistake is in the line before."],
  [/^NameError/m, "Bu ad tanımlanmadan kullanıldı; yazımına ve sırasına bakın.", "This name is used before it is defined; check its spelling and the order."],
  [/^ValueError: .*(shape|broadcast|dimension|matmul)/ms, "Dizilerin boyutları uyuşmuyor. İkisinin de shape'ini yazdırın.", "The shapes of the arrays do not match. Print the shape of both."],
  [/^IndexError/m, "Dizinin dışındaki bir konum istendi; sayma 0'dan başlar.", "A place outside the array was asked for; counting starts at 0."],
  [/^ZeroDivisionError/m, "Sıfıra bölme.", "A division by zero."],
];

/** Runs code; tell(state, out, err) is called as it goes on. → { state: "done" | "failed" | "unreachable" | "stopped" | "late", out, err } */
export function runPython(code, tell = () => {}) {
  busy?.("stopped");
  worker ??= new Worker(new URL("./python-worker.js", import.meta.url), { type: "module" });
  const mine = worker; let out = "", err = "", timer = null;
  return new Promise((done) => {
    const end = (state, kill = true) => { clearTimeout(timer); busy = null; mine.onmessage = mine.onerror = null; if (kill) stopWorker(); done({ state, out, err }); };
    busy = end; tell("loading", out, err);
    mine.onerror = () => end("unreachable");
    mine.onmessage = ({ data: { kind, text } }) => {
      if (kind === "out" || kind === "err") { if (kind === "out") out += text; else err += text; if (out.length > 200000) end("late"); else tell("running", out, err); }
      else if (kind === "status") { if (text === "running") timer = setTimeout(() => end("late"), LIMIT); tell(text, out, err); }
      else if (kind === "failed") { err += text; end("failed", false); } else end(kind, kind === "unreachable");
    };
    mine.postMessage({ code });
  });
}
export const stopPython = () => busy?.("stopped");

export function python(host) {
  const d = host.dataset, source = host.querySelector("pre:not([class])").textContent.replace(/\s+$/, ""), old = host.querySelector("pre.out")?.textContent, out = h("div", { class: "jresult" });
  const printed = (o, e) => h("pre", { class: "jout keep", tabindex: "0" }, o || (e ? null : h("span", { class: "muted" }, t("(çıktı yok)", "(no output)"))), e && h("span", { class: "je" }, `${o && !o.endsWith("\n") ? "\n" : ""}${e}`));
  const ed = editor({ value: source, highlight, indent: 4, opens: /:\s*$/, label: t("Python kodu", "Python code"), run: () => go(), change: (v) => { reset.hidden = v === source; } });
  const states = { loading: t("Python yükleniyor (ilk seferde yaklaşık 10 MB, bir kez)…", "Loading Python (about 10 MB the first time, once)…"), packages: t("Paketler yükleniyor (scikit-learn ilk seferde 20 MB kadar)…", "Loading the packages (about 20 MB the first time for scikit-learn)…"), running: t("Çalışıyor…", "Running…") };
  const go = async () => {
    ed.mark([]); runB.hidden = true; stopB.hidden = false; const say = h("p", { class: "small muted", role: "status" }), text = h("div", {}); show(out, say, text);
    let last = ""; const r = await runPython(ed.value, (state, o) => { say.textContent = states[state] ?? states.running; if (o !== last) { last = o; show(text, printed(o, "")); } });
    if (!out.contains(say)) return; // Reset was pressed
    runB.hidden = false; stopB.hidden = true;
    if (r.state === "unreachable") { show(out, h("p", { class: "say no" }, t("Python yüklenemedi. İnternet bağlantınızı denetleyin.", "Python could not be loaded. Check your connection.")), h("p", { class: "small muted" }, t("Kendi bilgisayarınızda: ", "On your own computer: "), h("code", {}, "pip install numpy scikit-learn && python main.py"))); return; }
    const e = r.state === "failed" ? traceback(r.err) : r.err, why = r.state === "failed" && WHY.find(([re]) => re.test(e)), line = r.state === "failed" && lineOf(e); if (line) ed.mark([line]);
    show(out, printed(r.out, e), r.state === "late" && h("p", { class: "say no" }, t("Program çok uzun sürdü ve durduruldu.", "The program ran too long and was stopped.")), r.state === "stopped" && h("p", { class: "small muted" }, t("Durduruldu.", "Stopped.")),
      why && h("ul", { class: "jerr" }, h("li", {}, line && [h("button", { type: "button", class: "linkish", onclick: () => ed.goto(line) }, t(`${line}. satır`, `line ${line}`)), ": "], t(why[1], why[2]))));
  };
  const first = () => show(out, old != null && printed(old, ""));
  const runB = button(t("▶ Çalıştır", "▶ Run"), go, "small primary"), stopB = button(t("■ Durdur", "■ Stop"), () => stopPython(), "small"), reset = button(t("İlk hâli", "Reset"), () => { stopPython(); ed.value = source; reset.hidden = true; ed.mark([]); runB.hidden = false; stopB.hidden = true; first(); }, "small");
  stopB.hidden = reset.hidden = true;
  delete d.widget; host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": d.title || t("Python programı", "Python program") }, h("div", { class: "jbar" }, h("p", { class: "fig-title" }, d.title || "main.py"), h("span", { class: "jspace" }), reset, stopB, runB), h("div", { class: "tool-body" }, ed.el, out)));
  first();
}
