// Threads made visible: a race of two threads in single steps, and the timeline of a running program.
import { h, t, button, choice, show, tool } from "../../../shared/js/ui.js";
import { compile } from "../../../shared/java/index.js";
import { lanes, outcomes, Race, STEPS } from "../lib/threads.js";
import { consoleBox, execute, problems } from "../../../shared/java/tools/java.js";
import { choices } from "../../../shared/js/choices.js";
import { highlight } from "../../../shared/java/highlight.js";

const WHAT = { read: ["yazmaç ← count", "register ← count"], add: ["yazmaç + 1", "register + 1"], write: ["count ← yazmaç", "count ← register"] };
export function race(host) {
  let r = new Race(), locked = false;
  const box = h("div", {}), say = h("p", { class: "say", role: "status" }), tried = new Map();
  const step = (i) => { r.step(i, locked); if (r.done) tried.set(r.count, (tried.get(r.count) ?? 0) + 1); draw(); };
  const draw = () => {
    show(box, h("div", { class: "race" }, r.th.map((x, i) => h("div", { class: "racer" }, h("p", {}, h("b", {}, `T${i + 1}`), " count++"), h("ol", {}, STEPS.map((s, k) => h("li", { class: k < x.at ? "past" : k === x.at ? "now" : "" }, t(...WHAT[s])))), h("p", { class: "small" }, t("yazmaç: ", "register: "), h("b", {}, x.reg ?? "–")), button(x.at >= 3 ? t("bitti", "finished") : t(`T${i + 1} bir adım`, `T${i + 1}: one step`), () => step(i), "small primary"))), h("div", { class: "racer shared" }, h("p", {}, t("ortak bellek", "shared memory")), h("p", { class: "bigline" }, "count = ", h("b", {}, String(r.count))), locked && h("p", { class: "small" }, t("kilit: ", "lock: "), h("b", {}, r.lock === null ? t("boşta", "free") : `T${r.lock + 1}`)))),
      h("div", { class: "cells" }, r.log.map((l) => h("span", { class: `cell ${l.i ? "b" : "c"}`, title: t(...WHAT[l.what]) }, `T${l.i + 1} ${{ read: t("oku", "read"), add: "+1", write: t("yaz", "write") }[l.what]}`))));
    box.querySelectorAll(".racer button").forEach((b, i) => { b.disabled = r.th[i].at >= 3 || (locked && r.lock !== null && r.lock !== i); });
    say.className = `say${r.done ? (r.count === 2 ? " ok" : " no") : ""}`;
    say.textContent = r.done ? (r.count === 2 ? t("İki artış, sonuç 2.", "Two increments, result 2.") : t("İki artış yapıldı ama sonuç 1: bir artış kayboldu.", "Two increments, but the result is 1: one update is lost.")) : t("Sırayı siz seçin. count'u 1 olarak bitirebilir misiniz?", "You choose the order. Can you make it end with count = 1?");
  };
  const all = outcomes(2), n = [...all.values()].reduce((a, b) => a + b);
  tool(host, { title: t("count++ üç adımdır", "count++ is three steps"), sub: t("İki iş parçacığı aynı sayacı artırıyor. Zamanlayıcı sizsiniz.", "Two threads increment the same counter. You are the scheduler."), controls: [choice({ label: "synchronized", value: "no", options: [["no", t("yok", "no")], ["yes", t("var", "yes")]], onChange: (v) => { locked = v === "yes"; r = new Race(); draw(); } }).el, button(t("Baştan", "Start over"), () => { r = new Race(); draw(); }, "small")], body: [box, say], note: t(`Olası ${n} sıralamanın ${all.get(1)} tanesi 1, yalnızca ${all.get(2)} tanesi 2 verir. Gerçekte zamanlayıcı bir iş parçacığını uzun süre çalıştırdığı için hata seyrek görülür; bu onu daha tehlikeli yapar.`, `Of the ${n} possible orders ${all.get(1)} give 1 and only ${all.get(2)} give 2. In practice the scheduler lets a thread run for a long time, so the error is rare, which makes it more dangerous.`) });
  draw();
}

const STATE = { run: ["çalışabilir", "runnable"], blocked: ["kilit bekliyor", "blocked on a lock"], waiting: ["wait / join", "wait / join"], sleep: ["uyuyor", "sleeping"] };
const MARK = { lock: "L", unlock: "U", notify: "n", notifyAll: "N", wait: "W", start: "▸" };
export function timeline(host) {
  const code = choices(host.querySelector("pre").textContent.replace(/\s+$/, ""), () => go(), highlight), { title } = host.dataset;
  let seed = Number(host.dataset.seed ?? 1);
  const pic = h("div", {}), out = h("div", {}), say = h("p", { class: "small", role: "status" });
  const go = async () => {
    const { errors, program } = compile(code.source());
    if (errors.length) { show(out, problems(errors)); return; }
    const m = await execute(program, { seed }), { lanes: L, length } = lanes(m), cut = Math.min(length, 70), W = 640, X = (a) => 96 + (Math.min(a, cut) / cut) * (W - 106), S = (tag, a, ...c) => h(`svg:${tag}`, a, ...c);
    show(pic, h("div", { class: "ch-legend" }, Object.entries(STATE).map(([k, n]) => h("span", {}, h("i", { class: `lane-${k}` }), t(...n)))), h("div", { class: "scroll-x" }, S("svg", { viewBox: `0 0 ${W} ${L.length * 34 + 8}`, class: "tool-svg", style: { minWidth: "560px" }, role: "img", "aria-label": t("İş parçacıklarının zaman çizelgesi", "Timeline of the threads") }, L.map((l, i) => S("g", { transform: `translate(0 ${i * 34 + 4})` }, S("text", { x: 90, y: 19, "text-anchor": "end" }, l.name.slice(0, 13)), l.spans.filter((s) => s.from < cut).map((s) => S("rect", { x: X(s.from), y: 5, width: Math.max(1, X(s.to) - X(s.from) - 1), height: 20, rx: 3, class: `lane-${s.state}` }, S("title", {}, t(...STATE[s.state])))), l.marks.filter((k) => k.at < cut && MARK[k.kind]).map((k) => S("text", { x: X(k.at) + 2, y: 19, class: "lane-mark" }, S("title", {}, k.kind), MARK[k.kind])))))));
    show(out, consoleBox(m.out));
    say.textContent = `${m.status === "deadlock" ? t("Kilitlenme: herkes bekliyor. ", "Deadlock: everyone is waiting. ") : m.status === "limit" ? t("Çok uzun sürdü. ", "It ran too long. ") : ""}${t(`Zamanlama no. ${seed}. L kilitle, U bırak, W wait, n/N notify/notifyAll.`, `Schedule no. ${seed}. L lock, U unlock, W wait, n/N notify/notifyAll.`)}${length > cut ? t(" İlk 70 olay.", " The first 70 events.") : ""}`;
    say.className = `small${m.status === "done" ? "" : " say no"}`;
  };
  host.replaceChildren();
  tool(host, { title: title || t("Zaman çizelgesi", "Timeline"), sub: t("Aynı program, farklı zamanlamalar.", "The same program, different schedules."), body: [code.el, h("div", { class: "btn-row" }, button(t("Başka bir zamanlama", "Another schedule"), () => { seed++; go(); }, "small primary")), pic, say, out] });
  go();
}
