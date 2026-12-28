// Formulas inside tools: m("the slope is \\(2x\\)") is a piece of text with typeset formulas. KaTeX is loaded once, at the first use.
import { h, escapeHtml, loadScript } from "../dom.js";
import { fromRoot } from "../paths.js";
import { typeset } from "../tex.js";
import { EN } from "../ui.js";

const KATEX = fromRoot("shared/vendor/katex/"), waiting = new Set();
let ready = false, loading = null;
function load() {
  loading ??= (async () => {
    if (!document.querySelector('link[href*="katex.min.css"]')) document.head.append(h("link", { rel: "stylesheet", href: `${KATEX}katex.min.css` }));
    await loadScript(`${KATEX}katex.min.js`);
    ready = true;
    for (const paint of waiting) paint();
    waiting.clear();
  })();
}
const quiet = (f) => { const w = console.warn; console.warn = () => {}; try { return f(); } finally { console.warn = w; } };
// the numbers of a tool are written 1.25 in TeX; Turkish pages show 1,25
const local = (s) => (EN ? s : s.replace(/(\d)\.(?=\d)/g, "$1,"));
/** Text (never HTML) with formulas between \( … \) or \[ … \], and *emphasis*, as an element. */
export function m(text, tag = "span", cls) {
  const s = escapeHtml(String(text)).replace(/&#39;/g, "'"), el = h(tag, { class: cls });
  const paint = () => { el.innerHTML = quiet(() => typeset(s.replace(/\\[([][\s\S]*?\\[)\]]/g, local), globalThis.katex, "", { comma: !EN })[0]); };
  if (!/\\[([]/.test(s)) el.innerHTML = s;
  else if (ready) paint();
  else { el.textContent = " "; waiting.add(paint); load(); }
  return el;
}
/** A number for a formula: at most d decimals, no needless zeros, always with a point (m turns it into the language of the page). */
export const n = (x, d = 3) => { const r = Number(x.toFixed(d)); return Number.isFinite(x) ? String(r === 0 ? 0 : r) : x > 0 ? "\\infty" : x < 0 ? "-\\infty" : "?"; };
/** The same number in plain text */
export const nt = (x, d = 3) => { const s = n(x, d).replace("-", "−"); return Number.isFinite(x) ? (EN ? s : s.replace(".", ",")) : x > 0 ? "∞" : x < 0 ? "−∞" : "–"; };
