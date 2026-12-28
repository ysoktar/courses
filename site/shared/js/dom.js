// DOM helpers used by every course.

/**
 * Tiny hyperscript: h("div", {class: "x", onclick: f}, "text", child, …). Strings become text nodes, never HTML.
 * "svg:circle" creates an SVG element. Children may be nested arrays; null and false are skipped.
 */
export function h(tag, attrs = {}, ...children) {
  const el = tag.startsWith("svg:") ? document.createElementNS("http://www.w3.org/2000/svg", tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.setAttribute("class", v);
    else if (k === "style" && typeof v === "object") for (const [name, value] of Object.entries(v)) name.startsWith("--") ? el.style.setProperty(name, value) : (el.style[name] = value);
    else if (k === "html") el.innerHTML = v; // only ever used with markup written by this site
    else if (k === "dataset") Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Remove the common leading indentation of a block of code and trim blank first/last lines. */
export function dedent(s, tab = 2) {
  const lines = s.replace(/\t/g, " ".repeat(tab)).split("\n");
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

/**
 * Syntax highlighting: every match of `re` (a global regex) is wrapped in <span class="…"> with the class that
 * classOf(match) returns; null leaves the text plain. Each course brings the grammar of its own language.
 */
export function highlight(src, re, classOf) {
  let out = "", last = 0;
  for (const m of src.matchAll(re)) {
    const cls = classOf(m), text = escapeHtml(m[0]);
    out += escapeHtml(src.slice(last, m.index)) + (cls ? `<span class="${cls}">${text}</span>` : text);
    last = m.index + m[0].length;
  }
  return out + escapeHtml(src.slice(last));
}

/** Run once the page's own modules have added their content (they run after the layout module). */
export function afterPageScripts(fn) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(fn, 0));
  else setTimeout(fn, 0);
}

/** Call fn at most once per frame while the page scrolls. */
export function onScroll(fn) {
  let waiting = false;
  addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; fn(); });
  }, { passive: true });
}

const scripts = new Map();
/** Load a classic script once. Unlike import(), this also works in the downloaded copy opened from file://. */
export function loadScript(src) {
  if (!scripts.has(src)) scripts.set(src, new Promise((ok, fail) => {
    const s = h("script", { src });
    s.onload = ok;
    s.onerror = () => { scripts.delete(src); fail(new Error(`could not load ${src}`)); };
    document.head.append(s);
  }));
  return scripts.get(src);
}
