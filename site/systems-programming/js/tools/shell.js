// The shell in the page: a terminal with a file tree and an editor, and a view of what a line becomes before a command runs.
//   <div data-widget="terminal" data-setup="lab" data-try="ls -l;;cat f"><pre data-file="hello.c">…</pre></div>
//   data-side="tree" | "inodes" | "none"     data-keep="name"   the files stay in this browser      data-rows="12"
import { h, t, button, field, show, tool } from "../../../shared/js/ui.js";
import { store } from "../../../shared/js/store.js";
import { decode, encode } from "../sys/fs.js";
import { HOME, Terminal, runScript, system } from "../sys/machine.js";
import { expand as expandLine } from "../sys/expand.js";
import { UTILS } from "../sys/commands.js";
import { BUILTINS } from "../sys/builtins.js";
import { SETUPS } from "../setups.js";
import { readFiles, tree } from "./run.js";
import { editor } from "./editor.js";
import { consoleBox } from "./memory.js";
import "../c/compile.js";

const EDIT = /^\s*(?:nano|vi|vim|emacs|gedit|code)\s+(\S+)\s*$/, isText = (x) => x.type === "file" && !/[\0-\x08]/.test(x.node.data) && x.node.data.length < 60000;
export function terminal(host) {
  const d = host.dataset, start = Object.fromEntries([...host.querySelectorAll("pre")].map((p) => [p.dataset.file, `${p.textContent.replace(/\s+$/, "")}\n`])), given = { ...readFiles(d.files), ...start }, key = d.keep && `sys-files-${d.keep}`, side = d.side ?? "tree";
  const fresh = (saved = null) => { let fs = system(saved ?? given); if (d.setup) fs = runScript(SETUPS[d.setup].replace(/\ncd .*$/, ""), { fs }).fs; return fs; };
  const screen = h("div", { class: "tm-out", role: "log", "aria-label": t("Uçbirim çıktısı", "Output of the terminal") }), prompt = h("span", { class: "tm-prompt" }), input = h("input", { type: "text", class: "tm-in", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", "aria-label": t("Komut yazın", "Type a command") }), line = h("label", { class: "tm-line" }, prompt, input), box = h("div", { class: "tm", style: { height: `${Number(d.rows ?? 14) * 1.5 + 1.4}em` }, onclick: () => { if (!String(getSelection())) input.focus({ preventScroll: true }); } }, screen, line);
  const panel = h("div", { class: "tm-side" }), edit = h("div", { class: "tm-edit" });
  let term, timer = 0, last = 0, at = 0, draft = "", open = null, seen = "", block = null;
  const write = (s, cls) => { if (!s) return; if (block?.cls !== cls || !block.el.isConnected) { block = { cls, el: h("span", { class: cls }) }; screen.append(block.el); } block.el.append(s); while (screen.childNodes.length > 400) screen.firstChild.remove(); if (s.includes("\u001b")) clear(); };
  const clear = () => { screen.replaceChildren(); block = null; };
  const paintPrompt = () => { prompt.textContent = term.over || term.busy ? "" : term.prompt; input.disabled = false; box.scrollTop = box.scrollHeight; };
  const boot = (saved) => {
    clearTimeout(timer); clear(); term = new Terminal({ fs: fresh(saved), onout: (s, fd) => { const x = decode(s); if (/\u001b\[(2J|H)/.test(x)) { clear(); return; } write(x.replace(/\u001b\[[\d;]*[A-Za-z]/g, ""), fd === 2 ? "je" : ""); } });
    if (d.setup) { term.enter((SETUPS[d.setup].match(/^\w+=.*$/m)?.[0] ?? ":") + (SETUPS[d.setup].match(/\n(cd .*)$/) ? `; ${/\n(cd .*)$/.exec(SETUPS[d.setup])[1]}` : "")); term.sh.history.length = 0; }
    pump();
  };
  const pump = () => {
    clearTimeout(timer); const now = performance.now(); if (last) term.k.now += Math.min(400, now - last); last = now;
    const s = term.run(1.5e5, { sleepy: false }); paintPrompt(); drawSide();
    if (term.over) { write(t("\n[oturum kapandı]\n", "\n[session closed]\n"), "muted"); line.hidden = true; return; } line.hidden = false;
    if (s === "limit") timer = setTimeout(pump, 0); else if (s === "sleep") timer = setTimeout(pump, 60); else last = 0;
  };
  const save = () => { if (!key) return; const out = {}; let size = 0; for (const [n, x] of tree(term.k.fs)) if (isText(x)) { size += x.text.length; if (size < 300000) out[n] = x.text; } else if (x.type === "dir") out[`${n}/`] = ""; store.set(key, out); };
  const enter = (text) => {
    if (term.over) return;
    if (term.busy) { write(`${text}\n`, "tm-typed"); term.k.type(encode(`${text}\n`)); pump(); return; }
    write(term.prompt, "tm-prompt"); write(`${text}\n`, "tm-typed"); at = 0; const m = EDIT.exec(text);
    if (m) { term.sh.history.push(text); openFile(m[1]); paintPrompt(); return; }
    term.enter(text); pump(); setTimeout(save, 300);
  };
  const complete = () => {
    const s = input.value.slice(0, input.selectionStart), w = /[^\s;|&<>(]*$/.exec(s)[0], first = /(^|[;|&(]\s*)$/.test(s.slice(0, s.length - w.length)), cut = w.lastIndexOf("/") + 1, dir = w.slice(0, cut), stem = w.slice(cut); let list = [];
    if (first && !cut) list = [...new Set([...Object.keys(UTILS), ...Object.keys(BUILTINS)])].filter((n) => n.startsWith(stem)).sort().map((n) => `${n} `);
    try { const node = term.k.fs.find(dir ? dir.replace(/^~/, HOME) : ".", term.cwd); if (!first || cut) list = [...node.kids].filter(([n]) => decode(n).startsWith(stem) && (n[0] !== "." || stem[0] === ".")).map(([n, x]) => `${decode(n)}${x.type === "dir" ? "/" : " "}`).sort(); } catch { /* nothing there */ }
    if (!list.length) return; let common = list[0]; for (const x of list) while (!x.startsWith(common)) common = common.slice(0, -1);
    if (common.length > stem.length) input.setRangeText(common, s.length - stem.length, s.length, "end"); else if (list.length > 1) { write(term.prompt, "tm-prompt"); write(`${input.value}\n`, "tm-typed"); write(`${list.slice(0, 60).join("  ")}\n`, ""); box.scrollTop = box.scrollHeight; }
  };
  const interrupt = (sig) => { write(`${input.value}${sig === 2 ? "^C" : "^Z"}\n`, "tm-typed"); input.value = ""; if (term.busy) { term.signal(sig); pump(); } else { write("", ""); paintPrompt(); } };
  const eof = () => { if (input.value) return; if (term.busy) { term.k.end(); pump(); } else { write(term.prompt, "tm-prompt"); enter("exit"); } };
  const history = (n) => { const l = term.sh.history; if (!at) draft = input.value; at = Math.max(0, Math.min(l.length, at + n)); input.value = at ? l[l.length - at] : draft; input.setSelectionRange(input.value.length, input.value.length); };
  input.addEventListener("keydown", (e) => {
    const c = e.ctrlKey && !e.altKey ? e.key.toLowerCase() : "";
    if (e.key === "Enter") { e.preventDefault(); const s = input.value; input.value = ""; enter(s); } else if (e.key === "ArrowUp") { e.preventDefault(); history(1); } else if (e.key === "ArrowDown") { e.preventDefault(); history(-1); } else if (e.key === "Tab" && !e.shiftKey && input.value) { e.preventDefault(); complete(); } else if (c === "c" && !String(getSelection())) { e.preventDefault(); interrupt(2); } else if (c === "z") { e.preventDefault(); interrupt(20); } else if (c === "d") { e.preventDefault(); eof(); } else if (c === "l") { e.preventDefault(); clear(); }
  });
  input.addEventListener("paste", (e) => { const s = e.clipboardData.getData("text"); if (!s.includes("\n")) return; e.preventDefault(); const l = s.replace(/\n$/, "").split("\n"); l[0] = input.value + l[0]; input.value = ""; for (const x of s.endsWith("\n") ? l : l.slice(0, -1)) enter(x); if (!s.endsWith("\n")) input.value = l.at(-1); });

  // ------------------------------------------------------------ files beside it
  const ed = editor({ label: t("Dosyanın içeriği", "Contents of the file"), run: () => store_() }), name = h("b", {}), saved = h("span", { class: "small muted", role: "status" });
  const store_ = () => { try { term.k.fs.uid = 1000; term.k.fs.write(open, encode(ed.value.replace(/\n?$/, "\n")), HOME); saved.textContent = t("✓ Kaydedildi", "✓ Saved"); drawSide(); save(); } catch (e) { saved.textContent = e.message; } };
  const openFile = (path) => {
    open = path.startsWith("/") || path.startsWith("~") ? path.replace(/^~/, HOME) : `${term.cwd}/${path}`; let text = ""; try { const x = term.k.fs.find(open); if (x?.type === "dir") return; if (x) text = decode(term.k.fs.read(open)); } catch (e) { write(`${path}: ${e.message}\n`, "je"); return; }
    name.textContent = open.replace(`${HOME}/`, ""); saved.textContent = ""; ed.lang = /\.[ch]$/.test(path) ? "c" : /\.sh$/.test(path) || /^#!/.test(text) ? "sh" : "text"; ed.value = text.replace(/\n$/, ""); edit.hidden = false; ed.area.focus();
  };
  edit.append(h("div", { class: "jbar" }, name, saved, h("span", { class: "jspace" }), button(t("Kapat", "Close"), () => { edit.hidden = true; }, "small"), button(t("Kaydet", "Save"), store_, "small primary")), ed.el); edit.hidden = true;
  const drawSide = () => {
    if (side === "none") return; const all = [...tree(term.k.fs)], now = term.cwd.startsWith(HOME) ? term.cwd.slice(HOME.length + 1) : null;
    if (side === "inodes") {
      const by = new Map(); for (const [n, x] of all) { if (!by.has(x.node)) by.set(x.node, []); by.get(x.node).push(n); }
      const sig = [...by].map(([x, l]) => `${x.ino}${l}${x.nlink}${x.data?.length}`).join(); if (sig === seen) return; seen = sig;
      show(panel, h("p", { class: "jhead" }, t("Adlar → inode'lar", "Names → inodes")), [...by].map(([x, l]) => h("div", { class: "tm-inode" }, h("div", {}, l.map((n) => h("code", {}, n))), h("span", { "aria-hidden": "true" }, "→"), h("div", { class: `jobj ${x.type}` }, h("p", {}, `inode ${x.ino}`, h("small", {}, ` ${t({ file: "dosya", dir: "dizin", link: "sembolik bağ", fifo: "boru" }[x.type], { file: "file", dir: "directory", link: "symbolic link", fifo: "pipe" }[x.type])}`)), h("p", { class: "small" }, t(`bağ sayısı ${x.nlink}`, `link count ${x.nlink}`), x.type === "link" ? ` · “${x.target}”` : x.type === "file" ? ` · ${x.data.length} B` : ""))))); return;
    }
    const sig = `${now}|${all.map(([n, x]) => n + x.type + x.mode)}`; if (sig === seen) return; seen = sig;
    show(panel, h("p", { class: "jhead" }, "~"), h("ul", { class: "tm-tree" }, all.slice(0, 120).map(([n, x]) => { const deep = n.split("/").length - 1, label = `${n.split("/").pop()}${x.type === "dir" ? "/" : x.type === "link" ? "@" : x.type === "fifo" ? "|" : x.mode & 0o111 ? "*" : ""}`; return h("li", { style: { paddingLeft: `${deep * 0.9}em` }, class: n === now ? "on" : null }, isText(x) ? h("button", { type: "button", class: "linkish", onclick: () => openFile(`${HOME}/${n}`) }, label) : h("span", {}, label)); })), all.length > 120 && h("p", { class: "small muted" }, "…"));
  };
  const chips = (d.try ?? "").split(";;").filter(Boolean), keys = h("div", { class: "tm-keys" }, [["Tab", complete], ["↑", () => history(1)], ["Ctrl-C", () => interrupt(2)], ["Ctrl-D", eof], ["Ctrl-Z", () => interrupt(20)]].map(([n, f]) => h("button", { type: "button", onclick: () => { f(); input.focus({ preventScroll: true }); } }, n)));
  delete d.widget; host.classList.add("tool", "jtool");
  host.replaceChildren(h("section", { class: "fig", "aria-label": d.title || t("Uçbirim", "Terminal") }, h("div", { class: "jbar" }, h("p", { class: "fig-title" }, d.title || t("Uçbirim", "Terminal")), h("span", { class: "jspace" }), side === "tree" && button(t("Yeni dosya", "New file"), () => { const n = window.prompt(t("Dosyanın adı", "Name of the file"), "main.c"); if (n) openFile(n); }, "small"), button(t("Baştan başla", "Start over"), () => { if (key) store.set(key, null); edit.hidden = true; seen = ""; boot(null); }, "small")),
    h("div", { class: "tool-body" }, chips.length > 0 && h("div", { class: "tm-chips" }, h("span", { class: "small muted" }, t("Deneyin:", "Try:")), chips.map((c) => h("button", { type: "button", onclick: () => { input.value = ""; enter(c); } }, h("code", {}, c)))), h("div", { class: `tm-grid${side === "none" ? " alone" : ""}` }, h("div", {}, box, keys), side !== "none" && panel), edit)));
  boot(key ? store.get(key, null) : null);
}

/** What becomes of a line: argv boxes. data-line, data-vars="x='a b'", data-files="a.txt;;b.txt" */
export function expand(host) {
  const d = host.dataset, names = (d.files ?? "a.txt;;b.txt;;c.dat").split(";;").filter(Boolean), out = h("div", { class: "jresult" }), go = () => {
    const r = expandLine(`${names.length ? `touch ${names.map((n) => `'${n}'`).join(" ")}` : ":"}\n${vars.value}`, line.value); if (r.error) { show(out, h("p", { class: "say no" }, r.error)); return; }
    show(out, r.commands.map((c) => { let n = 0; return h("div", { class: "xp" }, h("div", { class: "xp-words" }, c.words.map(([raw, args]) => h("div", { class: "xp-word" }, h("code", {}, raw), h("span", { "aria-hidden": "true" }, "↓"), h("div", {}, args.length ? args.map((a) => h("span", { class: "xp-arg" }, h("small", {}, `argv[${n++}]`), a === "" ? h("em", {}, t("boş", "empty")) : a.replace(/ /g, "␣"))) : h("em", { class: "small muted" }, t("yok olur", "vanishes")))))), h("p", { class: "small" }, `argc = ${n}`, c.assigns.length > 0 && t(` · atama: ${c.assigns.join(", ")}`, ` · assigned: ${c.assigns.join(", ")}`), c.redirs.map(([op, to]) => t(` · yönlendirme: ${op} ${to} (komut bunu görmez)`, ` · redirection: ${op} ${to} (the command never sees it)`)))); }), r.out.length > 0 && consoleBox(r.out));
  }, line = field({ label: t("Komut satırı", "Command line"), value: d.line ?? "echo *.txt", width: 26, onInput: go }), vars = field({ label: t("Önceden", "Before it"), value: d.vars ?? "", width: 16, onInput: go });
  host.replaceChildren(); tool(host, { title: d.title || t("Kabuk bu satırdan ne yapar?", "What does the shell make of this line?"), sub: names.length ? t(`Dizindeki dosyalar: ${names.join(", ")}`, `Files in the directory: ${names.join(", ")}`) : null, controls: [line.el, vars.el], body: [out] }); go();
}
