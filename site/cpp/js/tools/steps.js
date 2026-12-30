// A recorded run, one line at a time: the code, what was printed so far, the call stack and the heap with arrows.
import { h, t, show } from "../../../shared/js/ui.js";
import { arrows } from "../../../shared/js/arrows.js";
import { stepper } from "../../../shared/js/stepper.js";
import { codeBlock } from "../../../shared/js/code/editor.js";
import { cpp as highlight } from "../../../shared/js/code/highlight.js";

/** Every address the picture draws something at. The address of a reference is that of its object, so it is left out. */
function places(s) {
  const out = new Set(), go = (x) => { if (!x || typeof x !== "object") return; if (x.a && !x.ref) out.add(x.a); for (const y of x.items ?? []) go(y); for (const [, y] of x.rows ?? []) go(y); for (const [k, v] of x.rows2 ?? []) { go(k); go(v); } go(x.of); };
  for (const f of s.frames) for (const v of f.v) go(v[2]); for (const v of s.statics) go(v[2]); for (const b of s.heap) { out.add(b.a); go(b.node); } return out;
}
function value(x, known, freed) {
  if (x.str != null) return h("span", { class: "jv-s" }, JSON.stringify(x.str), x.n > 60 && "…");
  if (x.p) {
    const count = x.count && h("small", { class: "m-count", title: t("sahip sayısı", "number of owners") }, ` ×${x.count[0]}`);
    if (x.text != null) return h("span", { class: "m-lit", title: t("Salt okunur bellekteki metin sabiti", "A string literal in read-only memory") }, `→ ${JSON.stringify(x.text)}`);
    if (!known.has(x.p)) return h("span", { class: "m-far", title: t("Çizilen hiçbir şeyi göstermeyen bir adres", "An address of nothing that is drawn") }, `0x${x.p.slice(-4)}`);
    return [h("span", { class: `jref${x.ref ? " m-ref" : ""}${freed.has(x.p) ? " m-dead" : ""}${x.weak ? " m-weak" : ""}`, title: x.ref ? t("başvuru", "reference") : freed.has(x.p) ? t("Silinmiş belleği gösteriyor", "Points to deleted memory") : `0x${x.p}`, "data-to": x.p }, x.ref ? "&" : x.own ? "◆" : "●"), count];
  }
  return h("span", { class: x.s === "nullptr" ? "jv-null" : x.fn ? "m-fn" : "" }, x.s ?? "");
}
function node(x, known, freed) {
  const id = x.a && !x.ref ? { "data-a": x.a } : {}, go = (y) => node(y, known, freed), dots = x.more > 0 && h("em", {}, `+${x.more}`);
  if (x.vec) return x.items ? h("span", { ...id }, go({ items: x.items, more: x.more })) : h("span", { class: "m-vec", ...id }, h("small", {}, `size ${x.n} · capacity ${x.cap} `), x.p ? h("span", { class: "jref", "data-to": x.p }, "◆") : null);
  if (x.opt) return h("span", { class: "m-val m-opt", ...id }, x.of ? go(x.of) : h("span", { class: "jv-null" }, t("(boş)", "(empty)")));
  if (x.items) {
    const big = x.items.some((y) => y.rows || y.items || y.rows2 || y.vec);
    if (big) return h("span", { class: "m-rows", ...id }, x.items.map((y, i) => h("span", { class: "m-row" }, h("small", {}, i), go(y))), dots, x.spare > 0 && h("small", { class: "muted" }, t(`+ ${x.spare} boş yer`, `+ ${x.spare} free`)));
    if (!x.items.length && !x.spare) return h("span", { class: "jv-null", ...id }, t("(boş)", "(empty)"));
    return h("span", { class: `jcells${x.chars ? " m-chars" : ""}${x.links ? " m-links" : ""}`, ...id }, x.items.map((c, i) => h("span", { "data-i": x.links ? null : i, ...(c.a && !c.ref ? { "data-a": c.a } : {}) }, value(c, known, freed))), Array.from({ length: Math.max(0, x.spare ?? 0) }, (_, i) => h("span", { class: "bad", "data-i": x.items.length + i, title: t("Ayrılmış ama henüz nesne yok", "Reserved, no object yet") }, " ")), dots);
  }
  if (x.rows2) return x.rows2.length ? h("table", { class: "m-rec", ...id }, h("tbody", {}, x.rows2.map(([k, v]) => h("tr", {}, h("th", {}, go(k)), h("td", {}, go(v)))))) : h("span", { class: "jv-null", ...id }, t("(boş)", "(empty)"));
  if (x.rows) return x.rows.length ? h("table", { class: "m-rec", ...id }, h("tbody", {}, x.rows.map(([n, v]) => h("tr", {}, h("th", {}, n), h("td", {}, go(v)))))) : h("span", { class: "muted", ...id }, "{ }");
  return h("span", { class: "m-val", ...id }, value(x, known, freed));
}
const table = (list, known, freed) => h("table", {}, h("tbody", {}, list.map(([n, type, x]) => h("tr", {}, h("th", { title: type }, n), h("td", {}, node(x, known, freed))))));
const refs = (x) => (!x ? [] : [x.p, ...(x.items ?? []).flatMap(refs), ...(x.rows ?? []).flatMap((r) => refs(r[1])), ...(x.rows2 ?? []).flat().flatMap(refs), ...refs(x.of)].filter(Boolean));

/** One step as a picture → an element for arrows(). */
export function picture(s) {
  const known = places(s), freed = new Set(), dead = (x) => { if (!x) return; if (x.a) freed.add(x.a); (x.items ?? []).forEach(dead); (x.rows ?? []).forEach((r) => dead(r[1])); }; for (const b of s.heap) if (b.freed) { freed.add(b.a); dead(b.node); }
  const stack = h("div", { class: "jstack" }, h("p", { class: "jhead" }, t("Yığın (stack)", "Stack")), s.frames.map((f, k) => h("div", { class: `jframe${k ? "" : " on"}` }, h("p", {}, f.f, h("small", {}, t(` ${f.l}. satır`, ` line ${f.l}`))), f.v.length > 0 && table(f.v, known, freed))),
    s.statics.length > 0 && [h("p", { class: "jhead" }, t("Global ve static", "Globals and statics")), h("div", { class: "jframe static" }, table(s.statics, known, freed))]);
  // the heap in columns: what the stack points to first, then what those point to
  const depth = new Map(), num = (a) => parseInt(a, 16), at = (a) => s.heap.find((b) => num(a) >= num(b.a) && num(a) < num(b.a) + Math.max(1, b.size)); let level = [...s.frames.flatMap((f) => f.v), ...s.statics].flatMap((v) => refs(v[2])).map(at).filter(Boolean);
  for (let d = 0; level.length && d < 30; d++) { const next = []; for (const b of level) if (!depth.has(b)) { depth.set(b, Math.min(d, 6)); next.push(...refs(b.node).map(at).filter(Boolean)); } level = next; }
  const cols = []; for (const b of s.heap) (cols[depth.get(b) ?? 0] ??= []).push(h("div", { class: `jobj${b.freed ? " freed" : ""}${b.lost ? " lost" : ""}`, "data-a": b.a }, h("p", {}, b.t, h("small", {}, b.freed ? t(" · silindi", " · deleted") : ` · ${b.size} B`)), node(b.node, known, freed), b.lost && h("p", { class: "m-lost" }, t("Artık ona işaret eden yok: sızıntı", "Nothing points to it any more: a leak"))));
  return h("div", { class: "jstate" }, stack, s.heap.length > 0 && h("div", { class: "jheap" }, h("p", { class: "jhead" }, "Heap"), h("div", { class: "jcols" }, cols.filter(Boolean).map((c) => h("div", {}, c)))));
}

/** source and its recording → { el, start(at) } */
export function stepView(source, { steps, code: exit, out: printed }) {
  const bytes = new TextEncoder().encode(printed), upTo = (n) => new TextDecoder().decode(bytes.slice(0, n)), code = codeBlock(source, highlight, "numbered"), lines = [...code.querySelectorAll(".jl")], state = h("div", { class: "m-all" }), out = h("div", {}), note = h("p", { class: "small", role: "status" }); let box = null;
  const all = [...steps, { end: true }], room = (s) => s.heap?.length ?? 0, widest = steps.reduce((m, s, i) => (room(s) > room(steps[m]) ? i : m), 0);
  const paint = () => { if (!box) return; if (el.isConnected && box.isConnected && box.scrollWidth > box.clientWidth + 2) grid.classList.add("below"); for (const e of box.querySelectorAll("[data-a]")) { const { a } = e.dataset; if (!e.querySelector(`[data-a="${a}"]`) || e.classList.contains("jobj")) e.dataset.id = a; } arrows(box, { from: (x) => x.closest(".jframe") }); };
  const draw = (i) => {
    const s = all[i]; for (const l of lines) l.classList.remove("on", "wait");
    if (s.end) { box = null; show(state, h("p", { class: "muted" }, t("Yığın boşaldı; program bitti.", "The stack is empty; the program has ended."))); show(note, t("Program bitti. Çıkış kodu: ", "The program has ended. Exit code: "), h("code", {}, String(exit ?? 0))); } else {
      for (const f of s.frames.slice(1)) lines[f.l - 1]?.classList.add("wait");
      const at = lines[s.line - 1]; if (at) { at.classList.remove("wait"); at.classList.add("on"); const top = at.offsetTop - code.offsetTop; if (top < code.scrollTop + 30 || top > code.scrollTop + code.clientHeight - 50) code.scrollTop = top - code.clientHeight / 2; }
      box = picture(s); show(state, box); show(note, t("Sıradaki satır: ", "Next line: "), h("b", {}, String(s.line)));
    }
    const text = upTo(s.end ? bytes.length : s.out); show(out, h("pre", { class: "jout" }, text || h("span", { class: "muted" }, t("(henüz çıktı yok)", "(no output yet)")))); paint();
  };
  const grid = h("div", { class: "jgrid" }, h("div", {}, code, out), h("div", { class: "m-right" }, state)), st = stepper(draw, { speed: 900 }), el = h("div", { class: "jsteps" }, st.el, note, grid); new ResizeObserver(paint).observe(state);
  return { el, start: (at = 0) => { draw(widest); st.load(all.length, at); } };
}
