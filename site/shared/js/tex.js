// Turn the TeX in an HTML string into typeset math with KaTeX. Pages write formulas between \( … \) (inline) and
// \[ … \] (display). The build calls this for every page (scripts/lib/pages.mjs); the practice widgets call it in the browser
// for the solutions they show, after loading KaTeX on demand.

import { h, loadScript } from "./dom.js";
import { fromRoot } from "./paths.js";

// KaTeX splits ç, ğ, ş, ö, ü into a letter plus a loose accent; \char keeps the precomposed letter (from the text font)
const precompose = (tex) => tex.replace(/[çğşöüÇĞŞÖÜİ]/g, (c) => `\\char"${c.codePointAt(0).toString(16).toUpperCase()}{}`);
// a display formula is typeset in inline mode with \displaystyle, so on a phone it wraps after = + ← and after \quad
// instead of running off the screen; outside \text{…} every \quad and every "label: " is a place where the line may break
const breakable = (tex) => tex.split(/(\\text\{[^{}]*\})/).map((p, i) => (i % 2 === 0 ? p.replace(/\\(q?quad)(?![a-z])/g, "\\$1\\allowbreak") : p.endsWith(": }") ? `${p}\\allowbreak ` : p)).join("");
const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// 0,082 in TeX sets the comma as a list separator with a gap; {,} is a decimal comma
const decimalComma = (tex) => tex.replace(/(\d),(?=\d)/g, "$1{,}");

/** No new line between a formula and the bracket, the comma or the Turkish ending beside it. A long formula must be able to break, so there U+2060 has to do. */
const beside = (before, math, sign, short) => (!before && !sign ? math : short ? `<span class="nb">${before}${math}${sign}</span>` : `${before && "(\u2060"}${math}${sign && `\u2060${sign}`}`);

/**
 * Typeset every \( … \) and \[ … \] in html; returns [html, count]. Throws on a TeX error.
 * @param {{comma?: boolean}} opts  comma: a comma between two digits is a decimal comma (Turkish numbers)
 */
export function typeset(html, katex, where = "", { comma = false } = {}) {
  let count = 0;
  const out = html.replace(/\\\[([\s\S]*?)\\\]|(\(?)\\\(([\s\S]*?)\\\)([.,;:!?)]|['’]\p{L}+[.,;:!?)]?)?/gu, (_, display, before, inline, sign) => {
    count++;
    const tex = (comma ? decimalComma : String)(decode(display ?? inline));
    const opts = { displayMode: false, throwOnError: true, strict: "ignore", output: "htmlAndMathml" };
    try {
      return display != null ? `<span class="kd">${katex.renderToString(precompose(`\\displaystyle ${breakable(tex)}`), opts)}</span>` : beside(before, katex.renderToString(precompose(tex), opts), sign ?? "", tex.length < 32);
    } catch (e) {
      throw new Error(`${where}: TeX error in "${tex}": ${e.message}`);
    }
  });
  return [out, count];
}

const KATEX = fromRoot("shared/vendor/katex/");
/** In the browser: load KaTeX (and its stylesheet) once, then typeset html. */
export async function typesetLater(html, opts) {
  if (!/\\[([]/.test(html)) return html;
  if (!document.querySelector('link[href*="katex.min.css"]')) document.head.append(h("link", { rel: "stylesheet", href: `${KATEX}katex.min.css` }));
  await loadScript(`${KATEX}katex.min.js`);
  const warn = console.warn;
  console.warn = () => {};
  try { return typeset(html, globalThis.katex, "", opts)[0]; } finally { console.warn = warn; }
}
