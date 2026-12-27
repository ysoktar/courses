// The windows of a Swing program: draws the component tree of the machine and sends clicks, keys and time back into it.
import { h, t, button } from "../../../shared/js/ui.js";
import { css, family } from "../lib/java/swing.js";

const DIALOG = { 0: ["OK"], 1: ["OK", "Cancel"], 2: ["Yes", "No"], 3: ["Yes", "No", "Cancel"] };
const is = (o, name) => { for (let c = o?.cls; c; c = c.ext?.d) if (c.lib && c.name === name) return true; return false; };
const paints = (o) => { for (let c = o.cls; c && !c.lib; c = c.ext?.d) if (c.methods.some((m) => (m.name === "paintComponent" || m.name === "paint") && m.params.length === 1)) return true; return false; };

function draw(canvas, ops, W, H) {
  const k = devicePixelRatio || 1;
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  const g = canvas.getContext("2d");
  g.scale(k, k);
  for (const { kind, n, s, color, font } of ops) {
    const [a, b, c, d, e, f] = n, fill = kind.endsWith("F"), what = fill ? kind.slice(0, -1) : kind, off = fill ? 0 : 0.5;
    g.fillStyle = g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
    if (what === "text") { g.font = font; g.fillText(s, a, b); continue; }
    if (what === "clear") { g.clearRect(a, b, c, d); continue; }
    if (what === "line") { g.moveTo(a + 0.5, b + 0.5); g.lineTo(c + 0.5, d + 0.5); } else if (what === "rect") g.rect(a + off, b + off, Math.max(0, c), Math.max(0, d));
    else if (what === "oval") g.ellipse(a + c / 2 + off, b + d / 2 + off, Math.abs(c / 2), Math.abs(d / 2), 0, 0, 2 * Math.PI);
    else if (what === "arc") { if (fill) g.moveTo(a + c / 2, b + d / 2); g.ellipse(a + c / 2 + off, b + d / 2 + off, Math.abs(c / 2), Math.abs(d / 2), 0, (-e * Math.PI) / 180, (-(e + f) * Math.PI) / 180, f > 0); if (fill) g.closePath(); } else if (what === "round") g.roundRect(a + off, b + off, c, d, [{ x: e / 2, y: f / 2 }]);
    else if (what === "poly") { for (let i = 0; i < n.length; i += 2) g[i ? "lineTo" : "moveTo"](n[i] + off, n[i + 1] + off); g.closePath(); }
    if (fill) g.fill(); else g.stroke();
  }
}

/**
 * @param {Machine} m  made with { realtime: true }
 * @param {{ changed(): void, over(status: string): void }} on   after every turn; when the program has really ended
 */
export function windows(m, on) {
  const el = h("div", { class: "jdesk" }), nodes = new Map(), events = [], t0 = performance.now();
  let wake = 0, ended = false, clocks = [], shown = null;
  const F = (o, cls, name) => o.f.get(m.field(m.D(cls), name)), str = (s) => (s ? s.s : ""), list = (o) => m.items(o);
  const frames = () => [...nodes.keys()].filter((o) => is(o, "Window"));
  const edt = () => m.alive.some((x) => x.name === "AWT-EventQueue-0");
  const send = (...e) => { if (!ended) { events.push(e); turn(); } };
  const over = (s) => { if (ended) return; ended = true; clearTimeout(wake); for (const c of clocks) clearInterval(c); el.classList.add("closed"); on.over(s); };

  /** Lets the program run as far as it can now. */
  function turn(first) {
    if (ended) return;
    if (!el.isConnected && !first) { over("closed"); return; }
    clearTimeout(wake);
    for (let go = 0; go < 200; go++) {
      m.clock = Math.max(m.clock, performance.now() - t0);
      let s = m.run(m.count + 2e6);
      if (s === "exit" || s === "limit") { refresh(); over(s); return; }
      if (m.gui?.dialog) break;
      if (!edt()) {
        const r = m.gui?.queue.shift(), e = r ? null : events.shift();
        if (!r && !e) break;
        s = r ? m.fire("Gui", "run", null, [r]) : m.fire(...e);
        if (s === "exit" || s === "limit") { refresh(); over(s); return; }
        continue;
      }
      break;
    }
    if (m.wakeAt !== null && m.wakeAt !== undefined) wake = setTimeout(turn, Math.max(4, m.wakeAt - (performance.now() - t0)));
    refresh();
    on.changed();
    if (!m.gui || (!m.alive.length && !visible().length && !m.gui.timers.size && !events.length)) over("done");
  }
  const visible = () => frames().filter((o) => F(o, "Component", "visible"));
  function refresh() {
    const g = m.gui;
    if (!g) return;
    el.classList.toggle("busy", edt() && !g.dialog);
    if (g.retime) { g.retime = false; for (const c of clocks) clearInterval(c); clocks = [...g.timers].map(([o, ms]) => setInterval(() => { if (!events.some((e) => e[2] === o)) send("Timer", "tick", o); }, Math.max(15, ms))); }
    if (g.dirty) { g.dirty = false; for (const o of collect()) { const n = win(o); if (n.parentNode !== el) el.append(n); n.hidden = !F(o, "Component", "visible"); } paintAll(); }
    if (g.focus) { nodes.get(g.focus)?.focus({ preventScroll: true }); g.focus = null; }
    if (g.dialog !== shown) { shown = g.dialog; el.querySelector(".jdialog")?.remove(); if (shown) el.append(dialog(shown)); }
  }
  // every window the program has made: they are reachable from the heap only through references, so the machine keeps a list
  const collect = () => m.made ?? [];

  function dialog(d) {
    const input = d.kind === 1 && h("input", { type: "text", value: d.first ?? "", "aria-label": d.text }), close = (v) => { d.answer(v); turn(); };
    const box = h("div", { class: "jdialog", role: "dialog", "aria-label": d.title }, h("div", { class: "jtitle" }, d.title), h("p", {}, d.text), input, h("div", { class: "btn-row" }, DIALOG[d.kind].map((x, i) => button(x, () => close(d.kind === 1 ? (i ? null : input.value) : d.kind === 0 ? null : i), "small"))));
    if (input) input.addEventListener("keydown", (e) => { if (e.key === "Enter") close(input.value); });
    queueMicrotask(() => (input || box.querySelector("button")).focus({ preventScroll: true }));
    return box;
  }
  function win(o) {
    let n = nodes.get(o);
    if (!n) {
      const client = h("div", { class: "jclient" }), title = h("span", {});
      n = h("div", { class: "jwin", tabindex: "0" }, h("div", { class: "jtitle" }, h("img", { src: "img/favicon.svg", alt: "", width: 14, height: 14 }), title, h("button", { type: "button", "aria-label": t("Pencereyi kapat", "Close the window"), onclick: () => send("Window", "closing", o) }, "×")), h("div", { class: "jmenus" }), client);
      nodes.set(o, n); n.client = client; n.titleEl = title;
      new ResizeObserver(() => paintAll()).observe(client);
      listen(n, o);
    }
    n.titleEl.textContent = str(F(o, "Frame", "title"));
    const w = F(o, "Component", "w"), H = F(o, "Component", "h"), key = `${w}/${H}`;
    if (n.sized !== key) { n.sized = key; n.style.width = w ? `${w}px` : "max-content"; n.client.style.height = H ? `${Math.max(0, H - 30)}px` : ""; }
    n.client.style.resize = F(o, "Frame", "resizable") ? "both" : "none";
    const bar = is(o, "JFrame") && F(o, "JFrame", "bar"), menus = n.children[1];
    menus.replaceChildren(...(bar ? list(F(bar, "Container", "kids")).map(menu) : []));
    kids(n.client, is(o, "JFrame") ? [F(o, "JFrame", "pane")] : list(F(o, "Container", "kids")));
    return n;
  }
  const menu = (o) => { const d = h("details", {}, h("summary", {}, str(F(o, "AbstractButton", "text"))), h("div", {}, list(F(o, "Container", "kids")).map((k) => (is(k, "JLabel") ? h("hr", {}) : is(k, "JMenu") ? menu(k) : h("button", { type: "button", disabled: !F(k, "Component", "enabled"), onclick: () => { d.open = false; send("AbstractButton", "press", k); } }, F(k, "AbstractButton", "selected") ? "✓ " : "", str(F(k, "AbstractButton", "text"))))))); return d; };
  function kids(box, objs) {
    const want = objs.map((o) => node(o)), have = [...box.children].filter((x) => x.tagName !== "CANVAS");
    if (want.length !== have.length || want.some((n, i) => n !== have[i])) { for (const x of have) if (!want.includes(x)) x.remove(); want.forEach((n) => box.append(n)); }
  }
  const GAP = { FlowLayout: ["h", "v"], BorderLayout: ["h", "v"], GridLayout: ["h", "v"] };
  function node(o) {
    let n = nodes.get(o);
    const C = (k) => F(o, "Component", k), text = is(o, "AbstractButton") ? str(F(o, "AbstractButton", "text")) : null;
    if (!n) {
      if (is(o, "JCheckBox") || is(o, "JRadioButton")) { const input = h("input", { type: is(o, "JCheckBox") ? "checkbox" : "radio", onclick: (e) => { e.preventDefault(); send("AbstractButton", "press", o); } }); n = h("label", { class: "jw check" }, input, h("span", {})); n.input = input; } else if (is(o, "AbstractButton")) n = h("button", { type: "button", class: "jw button", onclick: () => send("AbstractButton", "press", o) });
      else if (is(o, "JTextField")) { n = h("input", { class: "jw", type: is(o, "JPasswordField") ? "password" : "text", "aria-label": t("Metin alanı", "Text field") }); n.addEventListener("keydown", (e) => { if (e.key === "Enter") send("JTextField", "enter", o); }); } else if (is(o, "JTextArea")) n = h("textarea", { class: "jw", "aria-label": t("Metin alanı", "Text area") });
      else if (is(o, "JComboBox")) n = h("select", { class: "jw", "aria-label": t("Seçim", "Choice"), onchange: () => send("JComboBox", "choose", o, [n.selectedIndex]) }); else if (is(o, "JSlider")) n = h("input", { class: "jw", type: "range", "aria-label": t("Kaydırıcı", "Slider"), oninput: () => send("JSlider", "setValue", o, [Number(n.value)]) });
      else n = h("div", { class: is(o, "JLabel") ? "jw label" : "jw panel" });
      if (is(o, "JTextComponent")) n.addEventListener("input", () => { o.f.set(m.field(m.D("JTextComponent"), "text"), m.string2(n.value)); });
      nodes.set(o, n);
      listen(n, o);
    }
    n.hidden = !C("visible") || C("place")?.s === "hidden";
    const parent = C("parent"), layout = F(parent, "Container", "layout"), L = is(parent, "JFrame") && !is(o, "Window") ? "root" : layout?.cls.name, place = C("place")?.s, st = n.style, pref = C("pref"), pw = pref && F(pref, "Dimension", "width"), ph = pref && F(pref, "Dimension", "height"), bg = css(m, C("bg")), font = C("font");
    st.color = css(m, C("fg")) ?? ""; st.font = font ? `${F(font, "Font", "s") & 2 ? "italic " : ""}${F(font, "Font", "s") & 1 ? "bold " : ""}${F(font, "Font", "z")}px ${family(str(F(font, "Font", "n")))}` : "";
    if (!is(o, "JLabel") || F(o, "JComponent", "opaque")) st.background = bg ?? "";
    if ("disabled" in n) n.disabled = !C("enabled");
    n.title = is(o, "JComponent") ? str(F(o, "JComponent", "tip")) : "";
    const b = is(o, "JComponent") && F(o, "JComponent", "border");
    if (b) {
      const B = (k) => F(b, "SomeBorder", k), kind = B("kind").s;
      if (kind === "empty") st.padding = `${B("t")}px ${B("r")}px ${B("b")}px ${B("l")}px`; else if (kind === "line") st.border = `${B("t")}px solid ${css(m, B("color"))}`; else { n.classList.add("titled"); n.dataset.title = str(B("title")); }
    }
    st.gridArea = L === "BorderLayout" ? ({ North: "n", South: "s", East: "e", West: "w", Center: "c" })[place] ?? "c" : "";
    st.width = st.height = st.position = st.left = st.top = st.flex = st.minWidth = st.minHeight = "";
    if (L === "FlowLayout" || L === "BoxLayout") { if (pref) { st.width = `${pw}px`; st.height = `${ph}px`; } st.flex = "none"; } else if (L === "BorderLayout") { if (pref) { if (place === "North" || place === "South") st.height = `${ph}px`; else if (place === "East" || place === "West") st.width = `${pw}px`; else { st.minWidth = `${pw}px`; st.minHeight = `${ph}px`; } } } else if (L === undefined && !is(parent, "JScrollPane")) { st.position = "absolute"; st.left = `${C("x")}px`; st.top = `${C("y")}px`; st.width = `${C("w")}px`; st.height = `${C("h")}px`; } else if (L === "root" && pref) { st.minWidth = `${pw}px`; st.minHeight = `${ph}px`; }
    if (is(o, "JLabel")) { const a = F(o, "JLabel", "align"), s = str(F(o, "JLabel", "text")), html = /^<html>/i.test(s); n.textContent = html ? s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "") : s || "\u200b"; st.justifyContent = a === 0 ? "center" : a === 4 ? "flex-end" : ""; } else if (n.input) { n.input.checked = F(o, "AbstractButton", "selected"); n.input.disabled = !C("enabled"); n.lastChild.textContent = text; } else if (text !== null) n.textContent = text;
    else if (is(o, "JTextComponent")) { const s = str(F(o, "JTextComponent", "text")); if (n.value !== s) n.value = s; n.readOnly = !F(o, "JTextComponent", "editable"); const cols = F(o, is(o, "JTextArea") ? "JTextArea" : "JTextField", "cols"); if (is(o, "JTextArea")) { n.rows = F(o, "JTextArea", "rows") || 3; n.cols = cols || 20; } else { n.style.setProperty("--cols", cols || Math.max(1, s.length)); n.style.textAlign = ({ 0: "", 4: "right" })[F(o, "JTextField", "align")] ?? ""; } } else if (is(o, "JComboBox")) { const l = list(F(o, "JComboBox", "list")).map((x) => (x?.s ?? x?.name ?? String(x?.v ?? ""))); if (n.length !== l.length) n.replaceChildren(...l.map((x) => h("option", {}, x))); n.selectedIndex = F(o, "JComboBox", "at"); } else if (is(o, "JSlider")) { n.min = F(o, "JSlider", "min"); n.max = F(o, "JSlider", "max"); n.value = F(o, "JSlider", "value"); st.setProperty("--fill", `${(100 * (n.value - n.min)) / (n.max - n.min || 1)}%`); } else {
      const lay = F(o, "Container", "layout"), k = lay?.cls.name, V = (x) => F(lay, k, x), objs = list(F(o, "Container", "kids"));
      n.classList.toggle("scroll", is(o, "JScrollPane")); n.dataset.layout = k ?? (is(o, "JScrollPane") ? "scroll" : "none");
      if (GAP[k]) { st.columnGap = `${V("h")}px`; st.rowGap = `${V("v")}px`; }
      if (k === "FlowLayout") { st.justifyContent = ["flex-start", "center", "flex-end"][V("align")]; if (!b) st.padding = `${V("v")}px ${V("h")}px`; }
      if (k === "GridLayout") { const r = V("rows"), c = r ? Math.ceil(objs.length / r) || 1 : V("cols"); st.gridTemplate = `repeat(${r || Math.ceil(objs.length / c) || 1}, minmax(min-content, 1fr)) / repeat(${c}, minmax(0, 1fr))`; }
      if (k === "BoxLayout") st.flexDirection = V("axis") ? "column" : "row";
      kids(n, objs);
    }
    return n;
  }
  const canvas = (box) => { let c = [...box.children].find((x) => x.tagName === "CANVAS"); if (!c) box.prepend(c = h("canvas", { "aria-hidden": "true" })); return c; };
  function paintAll() {
    if (ended || edt() || !m.gui) return;
    for (const [o, n] of nodes) {
      if (n.hidden || !n.isConnected || !paints(o)) continue;
      const frame = is(o, "Window"), r = frame ? { width: n.clientWidth, height: n.clientHeight } : { width: n.clientWidth, height: n.clientHeight };
      if (!r.width || !r.height) continue;
      m.gui.ops = [];
      const keep = [F(o, "Component", "w"), F(o, "Component", "h")], s = m.fire("Gui", "paint", null, [o, Math.round(r.width), Math.round(r.height)]), { ops } = m.gui;
      m.gui.ops = null;
      if (frame) { o.f.set(m.field(m.D("Component"), "w"), keep[0]); o.f.set(m.field(m.D("Component"), "h"), keep[1]); }
      draw(canvas(n), ops, r.width, r.height);
      if (s === "exit" || s === "limit") { over(s); return; }
    }
    for (const [o, n] of nodes) if (n.isConnected && !is(o, "Window") && !paints(o)) { o.f.set(m.field(m.D("Component"), "w"), n.offsetWidth); o.f.set(m.field(m.D("Component"), "h"), n.offsetHeight); }
    m.gui.dirty = false;
    on.changed();
  }
  function listen(n, o) {
    const has = (k) => list(F(o, "Component", k)).length > 0, at = (e) => { const r = n.getBoundingClientRect(); return [Math.round(e.clientX - r.left - n.clientLeft), Math.round(e.clientY - r.top - n.clientTop)]; }, B = (e) => [1, 2, 3][e.button] ?? 0;
    let down = null;
    n.addEventListener("pointerdown", (e) => { if (!has("mouse") && !has("motion")) return; if (n.tabIndex >= 0) n.focus({ preventScroll: true }); if (!is(o, "AbstractButton") && !is(o, "JTextComponent")) n.setPointerCapture(e.pointerId); down = at(e); send("Component", "onMouse", o, [0, ...down, B(e), e.detail || 1]); });
    n.addEventListener("pointerup", (e) => { if (!down) return; const p = at(e); send("Component", "onMouse", o, [1, ...p, B(e), 1]); if (Math.abs(p[0] - down[0]) + Math.abs(p[1] - down[1]) < 4) send("Component", "onMouse", o, [2, ...p, B(e), Math.max(1, e.detail)]); down = null; });
    n.addEventListener("pointermove", (e) => { if (has("motion") && !events.some((x) => x[1] === "onMouse" && x[3][0] >= 5)) send("Component", "onMouse", o, [down ? 6 : 5, ...at(e), 0, 0]); });
    n.addEventListener("pointerenter", (e) => { if (has("mouse")) send("Component", "onMouse", o, [3, ...at(e), 0, 0]); });
    n.addEventListener("pointerleave", (e) => { if (has("mouse")) send("Component", "onMouse", o, [4, ...at(e), 0, 0]); });
    n.addEventListener("contextmenu", (e) => { if (has("mouse")) e.preventDefault(); });
    const key = (kind) => (e) => { if (!has("keys")) return; e.stopPropagation(); if (/^Arrow| $/.test(e.key) && !is(o, "JTextComponent")) e.preventDefault(); const code = e.keyCode, c = e.key.length === 1 ? e.key.charCodeAt(0) : e.key === "Enter" ? 10 : 65535; send("Component", "onKey", o, [kind, code, c]); if (!kind && c !== 65535) send("Component", "onKey", o, [2, 0, c]); };
    n.addEventListener("keydown", key(0)); n.addEventListener("keyup", key(1));
    if (!n.matches("button, input, textarea, select, label, .jwin") && has("keys")) n.tabIndex = 0;
  }
  return { el, start: () => turn(true), stop: () => over("closed") };
}
