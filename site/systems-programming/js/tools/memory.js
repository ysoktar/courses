// A program one statement at a time: the code, the call stack, the globals, the heap, and with several processes their descriptors.
import { h, t, show } from "../../../shared/js/ui.js";
import { arrows } from "../../../shared/js/arrows.js";
import { stepper } from "../../../shared/js/stepper.js";
import { trace, screen } from "../c/trace.js";
import { SIGNAME } from "../sys/kernel.js";
import { codeBlock } from "./editor.js";

export const consoleBox = (out) => h("pre", { class: "jout", role: "status" }, out.length ? out.map((o) => (o.fd === 2 ? h("span", { class: "je" }, o.s) : o.s)) : h("span", { class: "muted" }, t("(çıktı yok)", "(no output)")));
export const WAITS = { read: ["okuma bekliyor", "waits to read"], write: ["yazma bekliyor", "waits to write"], open: ["karşı ucu bekliyor", "waits for the other end"], sleep: ["uyuyor", "sleeps"], wait: ["çocuk bekliyor", "waits for a child"], pause: ["sinyal bekliyor", "waits for a signal"], mutex: ["kilit bekliyor", "waits for the lock"], cond: ["koşul bekliyor", "waits for the condition"], join: ["iş parçacığı bekliyor", "waits for a thread"], sem: ["semafor bekliyor", "waits for the semaphore"] };
/** How a process ended, from the status wait() gives. */
export const ending = (s) => (s & 127 ? `SIG${SIGNAME[s & 127] ?? s & 127}` : `exit ${s >> 8}`);
const BAD = { fresh: ["Değer verilmemiş: içinde önceden kalan baytlar var.", "No value yet: whatever bytes were there."], freed: ["Bu bellek geri verildi.", "This memory was given back."], none: ["Burası programın değil.", "This is not the program's."] };

/** One node of a picture (see c/trace.js) as elements. pre: of the ids, so that two processes do not mix; known: the addresses drawn */
function node(x, pre, known, wide = false) {
  const id = { "data-a": `${pre}${x.a}` };
  if (x.k === "arr") {
    const text = x.chars && x.items.some((c) => !c.bad);
    if (x.items[0]?.k === "arr") return h("span", { class: "m-rows", ...id }, x.items.map((r, i) => h("span", { class: "m-row" }, h("small", {}, i), node(r, pre, known))), x.more > 0 && `+${x.more}`);
    if (x.items[0]?.k === "rec") return h("span", { class: "m-rows", ...id }, x.items.map((r, i) => h("span", { class: "m-row" }, h("small", {}, i), node(r, pre, known))), x.more > 0 && `+${x.more}`);
    return h("span", { class: `jcells${x.chars ? " m-chars" : ""}`, ...id }, x.items.map((c, i) => h("span", { "data-i": i, class: c.bad ? "bad" : null, title: c.bad ? t(...BAD[c.bad]) : text ? String(c.v) : null, "data-a": `${pre}${c.a}` }, x.chars && !c.bad ? c.c : value(c, pre, known))), x.more > 0 && h("em", {}, `+${x.more}`));
  }
  if (x.k === "rec") return h("table", { class: `m-rec${wide ? " wide" : ""}`, ...id }, h("tbody", {}, x.rows.map(([n, v]) => h("tr", {}, h("th", {}, n), h("td", {}, node(v, pre, known))))));
  return h("span", { class: "m-val", ...id }, value(x, pre, known));
}
function value(x, pre, known) {
  if (x.bad) return h("span", { class: "m-bad", title: t(...BAD[x.bad]) }, x.s);
  if (x.k !== "ptr") return h("span", { class: x.nul ? "jv-null" : x.fn ? "m-fn" : "" }, x.s);
  if (x.file) return h("span", { class: "m-lit" }, x.text);
  if (x.text != null) return h("span", { class: "m-lit", title: t("Salt okunur bellekteki metin sabiti", "A string literal in read-only memory") }, "→ ", JSON.stringify(x.text.length > 30 ? `${x.text.slice(0, 29)}…` : x.text));
  if (known.has(x.to)) return h("span", { class: "jref", title: x.s, "data-to": `${pre}${x.to}` }, "●");
  return h("span", { class: "m-far", title: t("Çizilen hiçbir şeyi göstermeyen bir adres", "An address of nothing that is drawn") }, x.s);
}
/** Every address a picture draws something at. */
function places(proc) {
  const out = new Set(), go = (x) => { if (!x) return; out.add(x.a); for (const y of x.items ?? []) go(y); for (const [, y] of x.rows ?? []) go(y); };
  for (const th of proc.threads) for (const f of th.frames) for (const v of f.vars) go(v.node);
  go(proc.argv); for (const v of proc.statics) go(v.node); for (const b of proc.heap) { out.add(b.a); go(b.node); } return out;
}
const row = (v, pre, known) => h("tr", {}, h("th", { title: v.type }, v.name, v.fn && h("small", {}, ` ${v.fn}`)), h("td", {}, node(v.node, pre, known)));
function processView(proc, current, many) {
  const pre = `${proc.pid}:`, known = places(proc), used = proc.threads.flatMap((x) => x.frames.map((f) => ({ ...f, thread: x })));
  const stack = h("div", { class: "jstack" }, proc.threads.length > 1 ? proc.threads.map((x) => h("div", { class: "m-thread" }, h("p", { class: "jhead" }, t(`İş parçacığı ${x.id}`, `Thread ${x.id}`), x.name && ` · ${x.name}`, x.wait && ` · ${WAITS[x.wait] ? t(...WAITS[x.wait]) : x.wait}`), frames(x.frames, current && x.id === proc.tid))) : [h("p", { class: "jhead" }, t("Yığın (stack)", "Stack")), frames(used, current)],
    proc.statics.length > 0 && [h("p", { class: "jhead" }, t("Global ve static", "Globals and statics")), h("div", { class: "jframe static" }, h("table", {}, h("tbody", {}, proc.statics.map((v) => row(v, pre, known)))))],
    proc.argv && [h("p", { class: "jhead" }, t("Komut satırı", "Command line")), h("div", { class: "jframe static" }, h("table", {}, h("tbody", {}, proc.argv.items.map((x, i) => h("tr", {}, h("th", {}, `[${i}]`), h("td", {}, node(x, pre, known)))))))]);
  function frames(l, on) { return l.map((f, k) => h("div", { class: `jframe${k || !on ? "" : " on"}` }, h("p", {}, f.name, h("small", {}, t(` ${f.line}. satır`, ` line ${f.line}`))), f.vars.length > 0 && h("table", {}, h("tbody", {}, f.vars.map((v) => row(v, pre, known)))))); }
  // the heap in columns: what the stack points to first, then what those point to
  const depth = new Map(), at = (a) => proc.heap.find((b) => a >= b.a && a < b.a + Math.max(1, b.size)), refs = (x) => (!x ? [] : x.k === "ptr" ? [x.to] : [...(x.items ?? []).flatMap(refs), ...(x.rows ?? []).flatMap((r) => refs(r[1]))]);
  let level = [...used.flatMap((f) => f.vars), ...proc.statics].flatMap((v) => refs(v.node)).map(at).filter(Boolean);
  for (let d = 0; level.length && d < 40; d++) { const next = []; for (const b of level) if (!depth.has(b)) { depth.set(b, Math.min(d, 7)); next.push(...refs(b.node).map(at).filter(Boolean)); } level = next; }
  const cols = []; for (const b of proc.heap) if (!b.freed || depth.has(b)) (cols[depth.get(b) ?? 0] ??= []).push(h("div", { class: `jobj${b.freed ? " freed" : ""}${b.reached || b.freed ? "" : " lost"}`, "data-a": `${pre}${b.a}` }, h("p", {}, b.type ?? t(`${b.size} bayt`, `${b.size} bytes`), h("small", {}, b.freed ? ` free (${b.freed === true ? "" : t(`${b.freed}. satır`, `line ${b.freed}`)})` : ` ${b.size} B · ${t(`${b.line}. satır`, `line ${b.line}`)}`)), b.node && node(b.node, pre, known, true), !b.reached && !b.freed && h("p", { class: "m-lost" }, t("Artık ona işaret eden yok: sızıntı", "Nothing points to it any more: a leak"))));
  const heap = proc.heap.length > 0 && h("div", { class: "jheap" }, h("p", { class: "jhead" }, "Heap"), h("div", { class: "jcols" }, cols.filter(Boolean).map((c) => h("div", {}, c))));
  const head = many && h("p", { class: "m-head" }, h("b", {}, `PID ${proc.pid}`), proc.ppid !== 1 ? ` · ${t("ebeveyn", "parent")} ${proc.ppid}` : "", ` · `, proc.state === "zombie" ? h("em", {}, t(`zombi (${ending(proc.status)})`, `zombie (${ending(proc.status)})`)) : proc.wait ? h("em", {}, WAITS[proc.wait] ? t(...WAITS[proc.wait]) : proc.wait) : proc.state === "stop" ? t("durduruldu", "stopped") : proc.name);
  const box = h("div", { class: "jstate" }, stack, heap);
  return { el: h("div", { class: `m-proc${current && many ? " on" : ""}` }, head, proc.state !== "zombie" && proc.threads.length > 0 && box), box };
}
const KIND = { tty: ["uçbirim", "terminal"], pipe: ["boru", "pipe"], null: ["/dev/null", "/dev/null"] };
/** The descriptors of every process and what is inside the pipes. */
export function descriptorsView(s) {
  return h("div", { class: "m-fds" }, s.procs.filter((p) => p.state !== "zombie").map((p) => h("table", { class: "simple" }, h("caption", {}, `PID ${p.pid}`), h("tbody", {}, p.fds.map((f) => h("tr", {}, h("th", {}, f.n), h("td", { class: f.kind === "pipe" ? `p${f.pipe % 4}` : null }, f.kind === "file" ? f.path : t(...KIND[f.kind]), f.kind === "pipe" && ` ${f.pipe} · ${f.way === "r" ? t("okuma ucu", "read end") : t("yazma ucu", "write end")}`, f.pos != null && h("small", {}, ` @${f.pos}`))))))),
    s.pipes.filter((x) => x.r + x.w > 0 || x.n).map((x) => h("p", { class: `m-pipe p${x.id % 4}` }, h("b", {}, t(`Boru ${x.id}`, `Pipe ${x.id}`)), t(` · ${x.w} yazma ucu açık · ${x.r} okuma ucu açık`, ` · ${x.w} write end${x.w === 1 ? "" : "s"} open · ${x.r} read end${x.r === 1 ? "" : "s"} open`), h("code", {}, x.n ? JSON.stringify(x.buf) + (x.n > 60 ? "…" : "") : t("(boş)", "(empty)")))));
}

/** source → { ok: false, text, list } or { ok, el, start() }. opts as for trace(); fds shows descriptors; only: the name of the file whose lines are marked */
export function stepView(source, opts = {}) {
  const r = trace(source, opts); if (!r.ok) return r;
  const { steps, kernel, cut, p } = r, code = codeBlock(source, "c", "numbered"), lines = [...code.querySelectorAll(".jl")], state = h("div", { class: "m-all" }), out = h("div", {}), note = h("p", { class: "small", role: "status" }), fds = h("div", {});
  let boxes = [];
  const paint = () => {
    // a picture that does not fit beside the code goes below it, and stays there
    if (el.isConnected && boxes.some((b) => b.isConnected && b.scrollWidth > b.clientWidth + 2)) grid.classList.add("below");
    for (const b of boxes) { for (const e of b.querySelectorAll("[data-a]")) { const { a } = e.dataset; if (!e.querySelector(`[data-a="${a}"]`) || e.classList.contains("jobj")) e.dataset.id = a; } arrows(b, { from: (x) => x.closest(".jframe") }); }
  };
  const draw = (i) => {
    const s = steps[i], many = kernel.nextPid > p.pid;
    for (const l of lines) l.classList.remove("on", "wait");
    const cur = s.procs.find((q) => q.pid === s.pid), th = cur?.threads.find((x) => x.id === s.tid) ?? cur?.threads[0];
    for (const q of s.procs) for (const x of q.threads) for (const f of x.frames) if (!(q === cur && x === th && f === x.frames[0])) lines[f.line - 1]?.classList.add("wait");
    const at = s.file === (opts.name ?? "main.c") ? lines[s.line - 1] : null;
    if (at) { at.classList.remove("wait"); at.classList.add("on"); const top = at.offsetTop - code.offsetTop; if (top < code.scrollTop + 30 || top > code.scrollTop + code.clientHeight - 50) code.scrollTop = top - code.clientHeight / 2; }
    const views = s.procs.map((q) => processView(q, q.pid === s.pid, many)); boxes = views.map((v) => v.box);
    show(state, views.map((v) => v.el)); show(out, consoleBox(screen(kernel, s))); show(fds, (opts.fds ?? /\b(pipe|dup2?|mkfifo)\s*\(/.test(source)) && !s.end && descriptorsView(s));
    const w = p.status; show(note, s.end ? [cut ? t("İzleme burada kesildi: program çok uzun.", "The trace is cut off here: the program is very long.") : kernel.status === "input" ? t("Program klavyeden girdi bekliyor.", "The program waits for the keyboard.") : kernel.status === "stuck" ? t("Kilitlendi: bütün süreçler sonsuza dek bekliyor.", "Stuck: every process waits for ever.") : [t("Program bitti: ", "The program has ended: "), h("code", {}, ending(w))]] : [many && [h("b", {}, `PID ${s.pid}`), " · "], t("Sıradaki satır: ", "Next line: "), h("b", {}, String(s.line)), s.file !== (opts.name ?? "main.c") && ` (${s.file})`]);
    paint();
  };
  const grid = h("div", { class: "jgrid" }, h("div", {}, code, out), h("div", { class: "m-right" }, state, fds)), st = stepper(draw, { speed: 900 }), el = h("div", { class: "jsteps" }, st.el, note, grid);
  // the layout is settled by the step that needs the most room, so that it does not jump in the middle
  const room = (s) => s.procs.reduce((n, q) => n + (q.heap?.length ?? 0), 0), widest = steps.reduce((m, s, i) => (room(s) > room(steps[m]) ? i : m), 0);
  new ResizeObserver(paint).observe(state);
  return { ok: true, el, start: (at = 0) => { draw(widest); st.load(steps.length, at); }, text: r.text, list: r.list };
}
