// What several processes did, one row each: born, printing, waiting, signals, ended, a zombie until its parent asks.
import { h, t } from "../../../shared/js/ui.js";
import { decode } from "../sys/fs.js";
import { SIGNAME } from "../sys/kernel.js";
import { ending } from "./memory.js";

/** The events worth a column: { kind, pid, …, text } in the order they happened. */
export function story(k) {
  const out = [], ev = [...k.events]; let i = 0;
  const say = (n) => { for (; i < n; i++) { const o = k.out[i]; if (!o) break; const last = out.at(-1); if (last?.kind === "print" && last.pid === o.pid && last.fd === o.fd) last.text += decode(o.s); else out.push({ kind: "print", pid: o.pid, fd: o.fd, text: decode(o.s), at: o.at }); } };
  for (const e of ev) {
    if (e.kind === "signal" && e.sig === 17) { if (!ev.some((x) => x.kind === "handler" && x.sig === 17)) continue; }
    if (!["fork", "exec", "exit", "reap", "signal", "handler", "orphan", "pipe", "read", "write", "alarm", "thread", "thread-exit", "joined", "lock", "unlock", "cont"].includes(e.kind)) continue;
    say(e.n); if ((e.kind === "read" && !e.s) || (e.kind === "fork" && e === ev.find((x) => x.kind === "fork"))) continue; out.push({ ...e });
  }
  say(k.out.length); return out;
}
const cut = (s, n = 16) => { const x = s.replace(/[\n\0]+$/, "").replace(/\n/g, "⏎").replace(/[\0-\x1f]/g, "·"); return x.length > n ? `${x.slice(0, n - 1)}…` : x || "⏎"; };

export function timeline(k, first, { threads = false } = {}) {
  const all = story(k).filter((e) => threads || !["thread", "thread-exit", "joined", "lock", "unlock"].includes(e.kind)), limit = 90, list = all.slice(0, limit), rows = new Map([[first, 0]]), born = new Map([[first, 0]]), dead = new Map(), gone = new Map();
  for (const [i, e] of list.entries()) { if (e.kind === "fork" && e.pid !== first) { rows.set(e.pid, rows.size); born.set(e.pid, i); } if (e.kind === "exit") dead.set(e.pid, [i, e.status]); if (e.kind === "reap") gone.set(e.pid, i); }
  const X0 = 92, W = 58, R = 62, Y = (p) => 34 + (rows.get(p) ?? 0) * R, s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), widths = []; let x = X0;
  for (const e of list) { const n = e.kind === "print" ? cut(e.text).length * 7 + 18 : e.kind === "read" || e.kind === "write" ? cut(e.s, 10).length * 6.5 + 26 : W; widths.push(x + Math.max(W, n) / 2); x += Math.max(W, n) + 6; }
  const total = x + 20, H = 34 + rows.size * R, X = (i) => widths[i], parts = [];
  for (const [pid, r] of rows) {
    const a = pid === first ? X0 - 8 : X(born.get(pid)), d = dead.get(pid), g = gone.get(pid), y = Y(pid), b = d ? X(d[0]) : total - 10;
    parts.push(s("line", { x1: a, x2: b, y1: y, y2: y, class: "tl-life" }), d && g != null && g > d[0] + 1 && s("line", { x1: b, x2: X(g), y1: y, y2: y, class: "tl-zombie" }), d && g != null && g > d[0] + 1 && X(g) - b > 70 && s("text", { x: (b + X(g)) / 2, y: y - 8, class: "tl-dim", "text-anchor": "middle" }, t("zombi", "zombie")),
      s("text", { x: 8, y: 38 + r * R, class: "tl-name" }, `PID ${pid}`));
  }
  list.forEach((e, i) => {
    const px = X(i), y = Y(e.pid); if (!rows.has(e.pid)) return; const label = (text, dy = 20, cls = "") => s("text", { x: px, y: y + dy, class: `tl-label ${cls}`, "text-anchor": "middle" }, text);
    if (e.kind === "fork" && e.pid !== first) parts.push(s("path", { d: `M${px} ${Y(e.ppid)}V${y}`, class: "tl-fork" }), s("circle", { cx: px, cy: Y(e.ppid), r: 4, class: "tl-dot" }), s("text", { x: px + 6, y: Y(e.ppid) - 8, class: "tl-label", "text-anchor": "middle" }, "fork"));
    else if (e.kind === "print") { const text = cut(e.text), w = text.length * 7 + 14; parts.push(s("rect", { x: px - w / 2, y: y - 12, width: w, height: 24, rx: 6, class: `tl-out${e.fd === 2 ? " err" : ""}` }), s("text", { x: px, y: y + 4, class: "tl-text", "text-anchor": "middle" }, text)); }
    else if (e.kind === "exec") parts.push(s("rect", { x: px - 6, y: y - 6, width: 12, height: 12, class: "tl-exec" }), label(`exec ${e.argv?.[0]?.split("/").pop() ?? ""}`));
    else if (e.kind === "exit") parts.push(s("line", { x1: px, x2: px, y1: y - 9, y2: y + 9, class: "tl-end" }), label(ending(e.status), 24));
    else if (e.kind === "reap") { const up = k.events.find((q) => q.kind === "fork" && q.pid === e.pid)?.ppid; if (rows.has(up) && dead.has(e.pid) && dead.get(up)?.[0] !== undefined ? i < dead.get(up)[0] : rows.has(up)) parts.push(s("path", { d: `M${px} ${y}V${Y(up)}`, class: "tl-wait" }), s("circle", { cx: px, cy: Y(up), r: 4, class: "tl-dot open" }), s("text", { x: px, y: Y(up) - 9, class: "tl-label", "text-anchor": "middle" }, "wait")); }
    else if (e.kind === "signal") parts.push(rows.has(e.from) && e.from !== e.pid && s("path", { d: `M${px} ${Y(e.from)}V${y + (Y(e.from) > y ? 8 : -8)}`, class: "tl-signal" }), s("path", { d: `M${px + 3} ${y - 11}l-7 12h7l-4 10l9-13h-7l4-9z`, class: "tl-bolt" }), label(`SIG${SIGNAME[e.sig]}`, 26));
    else if (e.kind === "handler") parts.push(s("circle", { cx: px, cy: y, r: 6, class: "tl-handler" }), label(t("işleyici", "handler"), 22));
    else if (e.kind === "orphan") parts.push(s("circle", { cx: px, cy: y, r: 5, class: "tl-dot open" }), label(t("yetim → 1", "orphan → 1"), 22));
    else if (e.kind === "read" || e.kind === "write") { const text = cut(e.s, 10), w = text.length * 6.5 + 22; parts.push(s("rect", { x: px - w / 2, y: y - 11, width: w, height: 22, rx: 11, class: "tl-pipe" }), s("text", { x: px, y: y + 4, class: "tl-text", "text-anchor": "middle" }, `${e.kind === "write" ? "▸" : "◂"} ${text}`), label(e.kind, 24)); }
    else if (e.kind === "lock" || e.kind === "unlock") parts.push(s("circle", { cx: px, cy: y, r: 5, class: e.kind === "lock" ? "tl-dot" : "tl-dot open" }), label(`${e.kind} ${e.tid}`));
    else parts.push(s("circle", { cx: px, cy: y, r: 4, class: "tl-dot open" }), label(e.kind === "thread" ? `+${e.child}` : e.kind === "thread-exit" ? `×${e.tid}` : e.kind));
  });
  return h("div", { class: "timeline" }, h("div", { class: "scroll-x", tabindex: "0" }, s("svg", { width: total, height: H, viewBox: `0 0 ${total} ${H}`, role: "img", "aria-label": t("Süreçlerin zaman çizgisi", "Timeline of the processes") }, parts)), all.length > limit && h("p", { class: "small muted" }, t(`İlk ${limit} olay gösteriliyor.`, `Showing the first ${limit} events.`)));
}
