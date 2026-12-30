// C in the page: <div data-widget="c"><pre>…</pre></div> becomes an editor with gcc, a console, the memory step by step and the timeline of the processes.
//   data-open="step" | "run" | "timeline" | "orders"  what is shown at once    data-stdin="1 2|3"   what is typed at the keyboard, editable
//   data-args="a b"   the command line, editable     data-files="a.txt=line 1|line 2"    files in its directory
//   data-predict="3"  asks for the output first      data-seed="7"   another order of turns      “--- name.h” in the text begins a further file
import { h, t, button, show, tool } from "../../../shared/js/ui.js";
import { choices } from "../../../shared/js/choices.js";
import { realButton } from "../../../shared/js/code/real.js";
import { compile, launch, lines as text, orders, parts, readFiles, tree, words } from "./run.js";
import { codeBlock, editor } from "./editor.js";
import { consoleBox, ending, stepView } from "./memory.js";
import { timeline } from "./timeline.js";
import { SIGNALS, found, gcc } from "../explain.js";
import { c as highlight } from "../highlight.js";
export { codeBlock };

/** What the compiler said, word for word, and what it means. */
export function messages(r, goto) {
  if (!r.text) return null;
  const seen = new Set(), list = r.list.filter((d) => { const k = `${d.line}${d.text}`; if (seen.has(k) || d.kind === "note") return false; seen.add(k); return true; }).slice(0, 5), link = !list.length && gcc(r.text);
  return h("div", { class: "g-box" }, h("pre", { class: "jout g-text", tabindex: "0" }, r.text.split("\n").map((l, i, a) => [/: (fatal )?error: |^collect2/.test(l) ? h("span", { class: "je" }, l) : /: warning: /.test(l) ? h("span", { class: "jw" }, l) : l, i < a.length - 1 && "\n"])),
    (list.length > 0 || link) && h("ul", { class: "jerr" }, link && h("li", {}, h("p", {}, link)), list.map((d) => { const why = gcc(d.text); return why && h("li", { class: d.kind === "warning" ? "w" : null }, goto ? h("button", { type: "button", class: "linkish", onclick: () => goto(d.line, d.file) }, t(`${d.line}. satır`, `line ${d.line}`)) : h("b", {}, t(`${d.line}. satır`, `line ${d.line}`)), `: ${why}`); })));
}
/** What went wrong while it ran. */
export function findings(r, goto) {
  const { notes = [], machine: m } = r, left = r.limit || r.sig ? [] : m?.left ?? [], open = r.limit || r.sig ? [] : m?.unclosed ?? [], list = notes.map((n) => [n, found(n)]).filter(([, s]) => s), at = (l) => (goto ? h("button", { type: "button", class: "linkish", onclick: () => goto(l) }, t(`${l}. satır`, `line ${l}`)) : h("b", {}, t(`${l}. satır`, `line ${l}`)));
  if (!list.length && !left.length && !open.length) return null;
  return h("ul", { class: "jerr" }, list.map(([n, s]) => h("li", { class: n.fatal ? null : "w" }, at(n.line), `: ${s}`, n.times > 1 && ` (×${n.times})`)),
    left.length > 0 && h("li", { class: "w" }, at(left[0].line), t(`: ${left.length} blok (${left.reduce((s, b) => s + b.size, 0)} bayt) geri verilmedi: bellek sızıntısı.`, `: ${left.length} block${left.length > 1 ? "s" : ""} (${left.reduce((s, b) => s + b.size, 0)} bytes) never given back: a memory leak.`)),
    open.length > 0 && h("li", { class: "w" }, t(`${open.length} dosya kapatılmadı (fclose).`, `${open.length} file${open.length > 1 ? "s were" : " was"} not closed (fclose).`)));
}
/** Files that are new or changed after the program. */
export function filesBox(fs, before) {
  const list = [...tree(fs)].filter(([n, x]) => x.type === "file" && !x.node.exe && before[n] !== x.text);
  return list.length > 0 && h("div", { class: "jfiles" }, list.map(([n, x]) => { const bin = /[^\x09-\x0d\x20-\x7e\u00a0-\uffff]/.test(x.text) || x.node.data.includes("\0"); return h("div", {}, h("p", { class: "small" }, h("b", {}, n), ` · ${x.node.data.length} ${t("bayt", "bytes")}`), h("pre", { class: bin ? "hex" : "" }, bin ? [...x.node.data.slice(0, 160)].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join(" ") + (x.node.data.length > 160 ? " …" : "") : x.text || t("(boş)", "(empty)"))); }));
}
export function outcome(r) {
  const end = r.limit ? t("Program çok uzun sürdü ve durduruldu: sonsuz döngü olabilir.", "The program ran too long and was stopped: maybe an endless loop.") : r.status === "stuck" ? t("Kilitlendi: bütün süreçler sonsuza dek bekliyor.", "Stuck: every process waits for ever.") : null;
  return [end && h("p", { class: "say no" }, end), r.sig > 0 && h("p", { class: "say no" }, SIGNALS[r.sig] ?? `signal ${r.sig}`), !r.sig && !end && h("p", { class: "small muted" }, t("Çıkış kodu: ", "Exit code: "), String(r.code))];
}
const FORKS = /\b(fork|pthread_create)\s*\(/;

export function c(host) {
  const pres = [...host.querySelectorAll("pre")], d = host.dataset, files = pres.flatMap((p) => parts(p.textContent.replace(/\s+$/, ""), p.dataset.name)), disk = readFiles(d.files), first = files[0][1].trimEnd();
  let which = 0, turn = 0; const texts = files.map(([n, s]) => [n, s.trimEnd()]), out = h("div", { class: "jresult" });
  const ed = editor({ value: first, label: t("C kodu", "C code"), run: () => doRun(), change: (v) => { texts[which][1] = v; reset.hidden = same(); } }), same = () => texts.every(([, s], i) => s === files[i][1].trimEnd());
  const tabs = files.length > 1 && h("div", { class: "seg g-tabs", role: "group", "aria-label": t("Dosyalar", "Files") }, files.map(([n], i) => h("button", { type: "button", "aria-pressed": String(!i), onclick: () => tab(i) }, n)));
  const tab = (i) => { which = i; ed.value = texts[i][1]; if (tabs) [...tabs.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); };
  const box = (value, rows, label) => h("textarea", { class: "jstdin", rows, spellcheck: "false", "aria-label": label }, value), stdin = d.stdin != null && box(d.stdin.split("|").join("\n"), Math.min(6, d.stdin.split("|").length), t("Klavyeden girilen", "Typed at the keyboard")), argv = d.args != null && h("input", { type: "text", class: "jstdin", value: d.args, spellcheck: "false", autocomplete: "off", autocapitalize: "off", "aria-label": t("Komut satırı argümanları", "Command-line arguments") });
  const all = () => texts.map(([n, s]) => [n, `${s}\n`]), options = () => ({ input: stdin ? stdin.value.replace(/\n?$/, stdin.value ? "\n" : "") : "", args: argv ? words(argv.value) : [], files: disk, seed: Number(d.seed ?? 0), wall: true }), goto = (line, file) => { toEdit(false); if (file && file !== texts[which][0]) { const i = texts.findIndex(([n]) => n === file); if (i >= 0) tab(i); } ed.goto(line); };
  const wait = () => show(out, h("p", { class: "small muted" }, t("Çalışıyor…", "Running…")));
  const failed = (r) => { ed.mark(r.list.filter((x) => x.kind === "error" && x.file === texts[which][0]).map((x) => x.line)); show(out, h("p", { class: "say no" }, t("Derlenmedi.", "Does not compile.")), messages(r, goto)); };
  const doRun = async () => {
    const mine = ++turn; toEdit(false); ed.mark([]); wait(); const r = await launch(all(), options(), { alive: () => mine === turn }); if (mine !== turn) return null;
    if (!r.ok) { failed(r); return null; }
    ed.mark(r.notes.filter((n) => n.fatal && (n.file ?? texts[0][0]) === texts[which][0]).map((n) => n.line));
    show(out, messages(r, goto), consoleBox(r.screen), outcome(r), findings(r, goto), filesBox(r.kernel.fs, { ...disk, ...Object.fromEntries(all()) })); return r;
  };
  const doStep = () => {
    turn++; const [main, ...more] = all(), v = stepView(main[1], { ...options(), name: main[0], more: more.filter(([n]) => n.endsWith(".c")), files: { ...disk, ...Object.fromEntries(more) }, max: Number(d.max ?? 500) }); if (!v.ok) { toEdit(); failed(v); return; }
    ed.el.hidden = true; edit.hidden = false; show(out, v.el); v.start(Number(d.at ?? 0));
  };
  const doLine = async () => { const mine = ++turn; toEdit(false); wait(); const r = await launch(all(), options(), { alive: () => mine === turn }); if (mine !== turn) return; if (!r.ok) { failed(r); return; } show(out, consoleBox(r.screen), timeline(r.kernel, r.p.pid, { threads: /pthread_create/.test(first) }), outcome(r)); };
  const doOrders = async () => {
    const mine = ++turn; toEdit(false); wait(); const check = compile(all().filter(([n]) => n.endsWith(".c")), { open: (n) => texts.find(([x]) => x === n)?.[1] ?? null }); if (!check.ok) { failed(check); return; }
    const runs = 60, draw = (n, seen) => { if (mine !== turn) return; const l = [...seen].sort((a, b) => b[1] - a[1]); show(out, h("p", { class: "small", role: "status" }, t(`${n} çalıştırmada ${l.length} farklı çıktı. İşletim sistemi hangisini isterse onu verebilir.`, `${l.length} different output${l.length > 1 ? "s" : ""} in ${n} runs. The operating system may give you any of them.`)), h("div", { class: "g-orders" }, l.slice(0, 12).map(([s, k]) => h("div", {}, h("p", { class: "small muted" }, `×${k}`, s.endsWith("\u0001") && t(" · kilitlendi", " · stuck")), h("pre", { class: "jout" }, s.replace("\u0001", "") || t("(çıktı yok)", "(no output)"))))), l.length > 12 && h("p", { class: "small muted" }, t(`… ve ${l.length - 12} çıktı daha`, `… and ${l.length - 12} more`))); };
    await orders(all(), options(), { runs, alive: () => mine === turn, step: (n, seen) => { if (n % 10 === 0) draw(n, seen); } });
  };
  const toEdit = (clear = true) => { turn += clear ? 1 : 0; ed.el.hidden = false; edit.hidden = true; if (clear) show(out); };
  const edit = button(t("Düzenle", "Edit"), () => toEdit(), "small"), reset = button(t("İlk hâli", "Reset"), () => { files.forEach(([, s], i) => { texts[i][1] = s.trimEnd(); }); tab(which); reset.hidden = true; toEdit(); }, "small"); edit.hidden = true; reset.hidden = true;
  const real = realButton("c", { out, begin: () => { toEdit(false); ed.mark([]); const mine = ++turn; return () => mine === turn; }, explain: (r) => { ed.mark(r.list.filter((x) => x.kind === "error" && x.file === texts[which][0]).map((x) => x.line)); return messages(r, goto); },
    program: () => ({ files: [...all(), ...Object.entries(disk)], flags: "-Wall -Wextra -g -pthread", stdin: options().input, args: options().args }),
    checks: { [t("Bellek denetimiyle", "Check the memory")]: "-fsanitize=address,undefined", ...(/pthread_create/.test(first) ? { [t("Yarış denetimiyle", "Check for races")]: "-fsanitize=thread" } : {}) } });
  const many = FORKS.test(files.map((f) => f[1]).join("")), bar = h("div", { class: "jbar" }, d.title && h("p", { class: "fig-title" }, d.title), tabs, h("span", { class: "jspace" }), reset, edit, many && button(t("Başka sıralar", "Other orders"), doOrders, "small"), many && button(t("Zaman çizgisi", "Timeline"), doLine, "small"), button(t("Adım adım", "Step through"), doStep, "small"), real, button(t("▶ Çalıştır", "▶ Run"), doRun, "small primary"));
  const body = h("div", { class: "tool-body" }, argv && h("label", { class: "small muted g-args" }, h("code", {}, "$ ./a.out "), argv), ed.el, stdin && h("label", { class: "small muted" }, t("Klavyeden (stdin)", "Keyboard (stdin)"), stdin), out);
  delete d.widget; host.classList.add("tool", "jtool"); host.replaceChildren(h("section", { class: "fig", "aria-label": d.title || t("C programı", "C program") }, bar, body));
  if (d.predict != null) {
    const guess = h("textarea", { class: "jstdin", rows: Math.max(2, Math.min(8, Number(d.predict) || 3)), spellcheck: "false", placeholder: t("Sizce ne yazdırır?", "What do you think it prints?"), "aria-label": t("Tahmininiz", "Your guess") }), verdict = h("div", {}), norm = (s) => s.split("\n").map((l) => l.trimEnd()).join("\n").trim();
    body.insertBefore(h("div", { class: "jguess" }, guess, h("div", { class: "btn-row" }, button(t("Tahminimi denetle", "Check my guess"), async () => {
      const r = await doRun(); if (!r) return; const real = norm(r.out), mine = norm(guess.value), a = real.split("\n"), b = mine.split("\n"), bad = a.findIndex((l, i) => l !== (b[i] ?? ""));
      verdict.replaceChildren(real === mine ? h("p", { class: "say ok" }, t("✓ Birebir aynı.", "✓ Exactly the same.")) : h("p", { class: "say no" }, bad < 0 ? t("✗ Fazladan satır yazdınız.", "✗ You wrote more lines than there are.") : t(`✗ İlk fark ${bad + 1}. satırda. Adım adım izleyip nedenini bulun.`, `✗ The first difference is in line ${bad + 1}. Step through it to see why.`)));
    }, "small primary")), verdict), out);
  }
  ({ step: doStep, run: doRun, timeline: doLine, orders: doOrders })[d.open]?.();
}

/** A program with choices in it, compiled and run again at every change. */
export function vary(host) {
  const { list, pick, lines, source, el } = choices(host.querySelector("pre").textContent.replace(/\s+$/, ""), () => go(), highlight), { title, sub, note, stdin, files } = host.dataset, out = h("div", { class: "jresult" }), say = h("p", { class: "say", role: "status" }), total = list.reduce((n, l) => n * l.length, 1); let turn = 0;
  const go = async () => {
    const mine = ++turn, src = source(); for (const l of lines) l.classList.remove("bad");
    const r = await launch([["main.c", `${src}\n`]], { wall: true, input: text(stdin), files: readFiles(files), seed: Number(host.dataset.seed) || 0 }, { alive: () => mine === turn }); if (mine !== turn) return;
    say.className = `say ${r.ok ? "ok" : "no"}`; say.textContent = !r.ok ? t("✗ Derlenmez", "✗ Does not compile") : r.text ? t("✓ Derlenir, uyarıyla", "✓ Compiles, with a warning") : t("✓ Derlenir", "✓ Compiles");
    for (const d of r.list.filter((x) => x.kind === "error")) lines[d.line - 1]?.classList.add("bad");
    show(out, messages(r), r.ok && [consoleBox(r.screen), r.sig > 0 && h("p", { class: "say no" }, `${SIGNALS[r.sig]} (${ending(r.sig)})`), (r.limit || r.status === "stuck") && outcome(r), findings(r)]);
  };
  host.replaceChildren();
  tool(host, { title: title || t("Seçimleri değiştirin", "Change the choices"), sub: sub || t(`${total} birleşimin her biri derlenip çalıştırılır. Önce tahmin edin.`, `Each of the ${total} combinations is compiled and run. Predict first.`), body: [el, h("div", { class: "btn-row" }, say, h("span", { class: "jspace" }), button(t("Rastgele", "Random"), () => { const was = pick.join(); do list.forEach((l, k) => { pick[k] = Math.floor(Math.random() * l.length); }); while (pick.join() === was); go(); }, "small")), out], note });
  go();
}
