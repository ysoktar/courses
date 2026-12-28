// HTML the way jsoup sees it: a forgiving parser, normalised text and CSS selectors. Used by the library classes of web.js
// and by tools that show a page. A node is { tag, attrs: Map, kids, up } or { text, up } or { data, up } (script, style).
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAW = new Set(["script", "style"]), HEAD = new Set(["title", "meta", "link", "script", "style", "base"]);
export const BLOCK = new Set("html head body frameset script noscript style meta link title frame noframes section nav aside hgroup header footer p h1 h2 h3 h4 h5 h6 ul ol pre div blockquote hr address figure figcaption form fieldset ins del dl dt dd li table caption thead tfoot tbody colgroup col tr th td video audio canvas details menu plaintext template article main svg math center template dir applet marquee listing".split(" "));
const CLOSES_P = new Set("address article aside blockquote center details dir div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section summary table ul".split(" "));
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "©", reg: "®", euro: "€", pound: "£", yen: "¥", hellip: "…", mdash: "—", ndash: "–", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", times: "×", middot: "·", bull: "•", deg: "°", frac12: "½", rarr: "→", larr: "←", ccedil: "ç", Ccedil: "Ç", ouml: "ö", Ouml: "Ö", uuml: "ü", Uuml: "Ü", eacute: "é", auml: "ä", szlig: "ß", star: "☆", starf: "★" };
export const decode = (s) => s.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z][a-zA-Z0-9]*));?/g, (all, dec, hex, name) => (name ? ENTITIES[name] ?? all : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16))));

/** The tokens of a page: { open, attrs, self } | { close } | { text } */
function* tokens(src, xml) {
  const re = /<!--[\s\S]*?-->|<\?[^>]*>|<!\[CDATA\[([\s\S]*?)\]\]>|<![^>]*>|<\/([a-zA-Z][^\s>/]*)[^>]*>|<([a-zA-Z][^\s>/]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let at = 0;
  for (let m; (m = re.exec(src));) {
    if (m.index > at) yield { text: decode(src.slice(at, m.index)) };
    at = re.lastIndex;
    if (m[1] !== undefined) yield { text: m[1] };
    else if (m[2]) yield { close: m[2].toLowerCase() };
    else if (m[3]) {
      const tag = m[3].toLowerCase(), attrs = new Map();
      for (const [, k, , a, b, c] of m[4].matchAll(/([^\s=/"'>]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) { const key = k.toLowerCase(); if (!attrs.has(key)) attrs.set(key, decode(a ?? b ?? c ?? "")); }
      yield { open: tag, attrs, self: m[4].endsWith("/") };
      if (!xml && RAW.has(tag)) {
        const end = new RegExp(`</${tag}\\s*>`, "i").exec(src.slice(at)), stop = end ? at + end.index : src.length;
        if (stop > at) yield { data: src.slice(at, stop) };
        yield { close: tag };
        at = re.lastIndex = end ? stop + end[0].length : src.length;
      }
    }
  }
  if (at < src.length) yield { text: decode(src.slice(at)) };
}
const node = (tag, attrs = new Map()) => ({ tag, attrs, kids: [], up: null });
const put = (up, x) => { x.up = up; up.kids.push(x); return x; };

/** XML has no forgiving rules: what is open stays open until it is closed. @returns the document node */
export function parseXml(src) {
  const doc = node("#root"), open = [doc];
  for (const k of tokens(src, true)) {
    if (k.open) { const e = put(open.at(-1), node(k.open, k.attrs)); if (!k.self) open.push(e); }
    else if (k.close) { const i = open.findLastIndex((e) => e.tag === k.close); if (i > 0) open.length = i; }
    else put(open.at(-1), { text: k.text });
  }
  return doc;
}

/** @returns the document node; its only child is <html>, with <head> and <body> */
export function parseHtml(src) {
  const doc = node("#root"), html = put(doc, node("html")), head = put(html, node("head")), body = put(html, node("body"));
  let open = [], inBody = false;
  const top = () => open.at(-1) ?? body, inside = (tag, stop) => { for (let i = open.length - 1; i >= 0; i--) { if (open[i].tag === tag) return i; if (stop?.has(open[i].tag)) return -1; } return -1; }, cut = (i) => { if (i >= 0) open = open.slice(0, i); };
  const TABLE = new Set(["table"]), LISTS = new Set(["ul", "ol", "table"]);
  for (const k of tokens(src)) {
    if (k.open) {
      const t = k.open;
      if (t === "html" || t === "head" || t === "body") { const e = { html, head, body }[t]; k.attrs.forEach((v, a) => { if (!e.attrs.has(a)) e.attrs.set(a, v); }); if (t === "body") { inBody = true; open = []; } continue; }
      if (!inBody && !open.length && HEAD.has(t)) { const e = put(head, node(t, k.attrs)); if (!VOID.has(t)) open.push(e); continue; }
      if (!inBody) { inBody = true; open = []; }
      if (CLOSES_P.has(t)) cut(inside("p", TABLE));
      if (t === "li") cut(inside("li", LISTS));
      else if (t === "dt" || t === "dd") cut(Math.max(inside("dt", new Set(["dl"])), inside("dd", new Set(["dl"]))));
      else if (t === "option") cut(inside("option", new Set(["select"])));
      else if (["thead", "tbody", "tfoot"].includes(t)) { const i = inside("table"); if (i >= 0) open = open.slice(0, i + 1); }
      else if (t === "tr") {
        const i = Math.max(inside("tbody", TABLE), inside("thead", TABLE), inside("tfoot", TABLE)), tab = inside("table");
        if (i >= 0) open = open.slice(0, i + 1); else if (tab >= 0) { open = open.slice(0, tab + 1); open.push(put(top(), node("tbody"))); } else continue;
      } else if (t === "td" || t === "th") {
        const i = inside("tr", TABLE), tab = inside("table");
        if (i >= 0) open = open.slice(0, i + 1); else if (tab >= 0) { if (top().tag === "table") open.push(put(top(), node("tbody"))); open.push(put(top(), node("tr"))); } else continue;
      }
      const e = put(top(), node(t, k.attrs));
      if (!VOID.has(t)) open.push(e);
    } else if (k.close) {
      const t = k.close;
      if (t === "head") { open = []; continue; }
      if (t === "body" || t === "html") continue;
      if (t === "br") { put(top(), node("br")); continue; }
      const i = inside(t);
      if (i < 0) { if (t === "p") put(top(), node("p")); continue; }
      cut(i);
    } else if (k.data !== undefined) put(top(), { data: k.data });
    else {
      if (!inBody && !open.length) { if (!k.text.trim()) continue; inBody = true; }
      const where = top();
      if (["table", "tbody", "thead", "tfoot", "tr"].includes(where.tag) && !k.text.trim()) { put(where, { text: k.text }); continue; }
      const last = where.kids.at(-1);
      if (last?.text !== undefined) last.text += k.text; else put(where, { text: k.text });
    }
  }
  return doc;
}

// ---- reading a tree
export const isEl = (n) => n.tag !== undefined;
export const elements = (n) => n.kids.filter(isEl);
export function* walk(n) { yield n; for (const c of n.kids) if (isEl(c)) yield* walk(c); }
export const attr = (n, k) => n.attrs.get(k.toLowerCase()) ?? "";
export const classes = (n) => attr(n, "class").trim().split(/\s+/).filter(Boolean);
const SPACE = /[ \t\n\f\r\u00a0]+/g, squeeze = (s) => s.replace(SPACE, " ");
/** Text as jsoup's text(): runs of white space become one space, blocks and <br> separate words. */
export function textOf(n) {
  let out = "";
  const add = (s) => { s = squeeze(s); out += out === "" || out.endsWith(" ") ? s.replace(/^ /, "") : s; };
  const go = (x) => { for (const c of x.kids) { if (c.text !== undefined) { if (inPre(c)) out += c.text; else add(c.text); } else if (isEl(c)) { const wide = BLOCK.has(c.tag) || c.tag === "br"; if (out && wide && !out.endsWith(" ")) out += " "; go(c); if (BLOCK.has(c.tag) && next(c) && out && !out.endsWith(" ")) out += " "; } } };
  go(n);
  return out.trim();
}
const next = (n) => n.up.kids[n.up.kids.indexOf(n) + 1], inPre = (n) => { for (let u = n.up, i = 0; u && i < 6; u = u.up, i++) if (u.tag === "pre") return true; return false; };
export function ownText(n) { let out = ""; for (const c of n.kids) { if (c.text !== undefined && inPre(c)) out += c.text; else if (c.text !== undefined) { const s = squeeze(c.text); out += out === "" || out.endsWith(" ") ? s.replace(/^ /, "") : s; } else if (c.tag === "br" && !out.endsWith(" ")) out += " "; } return out.trim(); }
export const dataOf = (n) => n.kids.map((c) => c.data ?? (isEl(c) ? dataOf(c) : "")).join("");
const esc = (s, q) => { const x = s.replace(/&/g, "&amp;").replace(/\u00a0/g, "&nbsp;"); return q ? x.replace(/"/g, "&quot;") : x.replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
export const openTag = (n) => `<${n.tag}${[...n.attrs].map(([k, v]) => (v === "" && ["checked", "disabled", "selected", "required", "hidden", "multiple", "readonly", "async", "defer"].includes(k) ? ` ${k}` : ` ${k}="${esc(v, true)}"`)).join("")}>`;
/** Source text of a node; blocks go on lines of their own, one space deeper than their parent. */
export function outer(n, depth = 0) {
  if (n.data !== undefined) return n.data;
  if (n.text !== undefined) return esc(inPre(n) ? n.text : squeeze(n.text));
  if (n.tag === "#root") return n.kids.map((c) => outer(c, 0)).join("\n");
  const start = openTag(n);
  return VOID.has(n.tag) ? start : `${start}${inner(n, depth)}</${n.tag}>`;
}
export function inner(n, depth = 0) {
  const kids = n.kids.filter((c) => c.text === undefined || c.text.trim() !== "" || !n.kids.some((k) => isEl(k) && BLOCK.has(k.tag)));
  if (!kids.some((k) => isEl(k) && BLOCK.has(k.tag))) return kids.map((c) => outer(c, depth)).join("").trim();
  const lines = [];
  for (const c of kids) lines.push(outer(c, depth + 1).trim());
  return `\n${lines.map((l) => " ".repeat(depth + 1) + l).join("\n")}\n${" ".repeat(depth)}`;
}

// ---- selectors
export class SelectorError extends Error {}
const bad = (q, rest) => { throw new SelectorError(`Could not parse query '${q}': unexpected token at '${rest}'`); };
const nth = (s) => { const t = s.replace(/\s+/g, "").toLowerCase(); if (t === "odd") return [2, 1]; if (t === "even") return [2, 0]; const m = /^([+-]?\d*)n([+-]\d+)?$/.exec(t); if (m) return [m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]), Number(m[2] ?? 0)]; if (/^[+-]?\d+$/.test(t)) return [0, Number(t)]; throw new SelectorError(`Could not parse nth-index '${s}': unexpected format`); };
const fits = ([a, b], i) => (a === 0 ? i === b : (i - b) / a >= 0 && Number.isInteger((i - b) / a));
const place = (n) => elements(n.up).indexOf(n) + 1, ofType = (n) => elements(n.up).filter((x) => x.tag === n.tag);
const real = (n) => n.up && n.up.tag !== "#root";
const low = (s) => squeeze(s).toLowerCase();
/** Text between the bracket at s[0] and its partner. */
function balanced(q, s, open, close) { let d = 0, quote = ""; for (let i = 0; i < s.length; i++) { const c = s[i]; if (quote) { if (c === quote) quote = ""; continue; } if (c === '"' || c === "'") quote = c; else if (c === open) d++; else if (c === close && --d === 0) return s.slice(1, i); } return bad(q, s); }
const plain = (v) => v.trim().replace(/^(["'])([\s\S]*)\1$/, "$2");
const PSEUDO = {
  "first-child": () => (n) => real(n) && place(n) === 1, "last-child": () => (n) => real(n) && place(n) === elements(n.up).length, "only-child": () => (n) => real(n) && elements(n.up).length === 1,
  "first-of-type": () => (n) => real(n) && ofType(n)[0] === n, "last-of-type": () => (n) => real(n) && ofType(n).at(-1) === n, "only-of-type": () => (n) => real(n) && ofType(n).length === 1,
  "nth-child": (x) => { const k = nth(x); return (n) => real(n) && fits(k, place(n)); }, "nth-last-child": (x) => { const k = nth(x); return (n) => real(n) && fits(k, elements(n.up).length - place(n) + 1); }, "nth-of-type": (x) => { const k = nth(x); return (n) => real(n) && fits(k, ofType(n).indexOf(n) + 1); },
  eq: (x) => (n) => n.up && place(n) - 1 === Number(x), lt: (x) => (n) => n.up && place(n) - 1 < Number(x), gt: (x) => (n) => n.up && place(n) - 1 > Number(x),
  contains: (x) => { const s = low(plain(x)); return (n) => low(textOf(n)).includes(s); }, containsown: (x) => { const s = low(plain(x)); return (n) => low(ownText(n)).includes(s); },
  matches: (x) => { const r = new RegExp(x, "u"); return (n) => r.test(textOf(n)); }, matchesown: (x) => { const r = new RegExp(x, "u"); return (n) => r.test(ownText(n)); },
  has: (x) => { const s = compileSelector(x); return (n) => { for (const c of walk(n)) if (c !== n && s(c, n)) return true; return false; }; }, not: (x) => { const s = compileSelector(x); return (n, root) => !s(n, root); }, is: (x) => { const s = compileSelector(x); return (n, root) => s(n, root); },
  empty: () => (n) => n.kids.every((c) => c.text !== undefined && !c.text.trim()), root: () => (n, root) => n === (root.tag === "#root" ? elements(root)[0] : root),
};
const OPS = { "=": (a, b) => a === b, "!=": (a, b) => a !== b, "^=": (a, b) => a.startsWith(b), "$=": (a, b) => a.endsWith(b), "*=": (a, b) => a.includes(b) };
const both = (a, b) => (a ? (n, r) => a(n, r) && b(n, r) : b);
/** One compound such as a.book[href]:first-child; returns [test, rest]. */
function compound(q, s) {
  let f = null, m;
  const add = (g) => { f = both(f, g); };
  for (;;) {
    if ((m = /^\*/.exec(s))) add(() => true);
    else if (!f && (m = /^[a-zA-Z][\w-]*/.exec(s))) { const t = m[0].toLowerCase(); add((n) => n.tag === t); }
    else if ((m = /^#((?:[\w\u0080-\uffff-]|\\.)+)/.exec(s))) { const id = m[1].replace(/\\/g, ""); add((n) => attr(n, "id") === id); }
    else if ((m = /^\.((?:[\w\u0080-\uffff-]|\\.)+)/.exec(s))) { const c = m[1].replace(/\\/g, "").toLowerCase(); add((n) => classes(n).some((x) => x.toLowerCase() === c)); }
    else if (s[0] === "[") {
      const x = balanced(q, s, "[", "]"), p = /^\s*(\^?[^\s=!^$*~]+)\s*(?:([!^$*~]?=)\s*([\s\S]*))?$/.exec(x); if (!p) bad(q, s);
      m = [`[${x}]`];
      const key = p[1].toLowerCase();
      if (!p[2]) add(key[0] === "^" ? (n) => [...n.attrs.keys()].some((k) => k.startsWith(key.slice(1))) : (n) => n.attrs.has(key));
      else if (p[2] === "~=") { const r = new RegExp(plain(p[3]), "u"); add((n) => n.attrs.has(key) && r.test(attr(n, key))); }
      else { const v = plain(p[3]).trim().toLowerCase(), op = OPS[p[2]]; add((n) => (p[2] === "!=" || n.attrs.has(key)) && op(attr(n, key).trim().toLowerCase(), v)); }
    } else if ((m = /^:([a-zA-Z-]+)/.exec(s))) {
      const name = m[1].toLowerCase(), g = PSEUDO[name]; if (!g) bad(q, s);
      let arg = "";
      if (s[m[0].length] === "(") { arg = balanced(q, s.slice(m[0].length), "(", ")"); m = [`${m[0]}(${arg})`]; } else if (g.length) bad(q, s);
      add(g(arg));
    } else break;
    s = s.slice(m[0].length);
  }
  if (!f) bad(q, s);
  return [f, s];
}
/** compileSelector("ul > li.x, a[href]") → (node, root) => boolean. The search never looks above root. */
export function compileSelector(q) {
  if (q.trim() === "") throw new SelectorError("String must not be empty");
  const any = [];
  let s = q.trim(), cur = null;
  if (/^[>+~]/.test(s)) cur = (n, r) => n === r;
  for (;;) {
    const m = /^\s*([>+~])\s*|^\s+/.exec(s), how = m ? m[1] ?? " " : "";
    if (m) s = s.slice(m[0].length);
    const [f, rest] = compound(q, s), left = cur;
    s = rest;
    cur = !left ? f : how === ">" ? (n, r) => f(n, r) && n !== r && n.up && left(n.up, r) : how === "+" ? (n, r) => { if (!f(n, r) || n === r || !n.up) return false; const l = elements(n.up), i = l.indexOf(n); return i > 0 && left(l[i - 1], r); }
      : how === "~" ? (n, r) => { if (!f(n, r) || n === r || !n.up) return false; const l = elements(n.up); return l.slice(0, l.indexOf(n)).some((x) => left(x, r)); } : (n, r) => { if (!f(n, r)) return false; for (let u = n; u !== r && (u = u.up);) if (left(u, r)) return true; return false; };
    const comma = /^\s*,\s*/.exec(s);
    if (comma || !s.trim()) { any.push(cur); cur = null; if (!comma) break; s = s.slice(comma[0].length); if (!s) bad(q, ""); }
  }
  return (n, r) => any.some((f) => f(n, r));
}
/** All matches in document order; root itself can match too, as in jsoup. */
export function select(root, q) { const f = compileSelector(q), out = []; for (const n of walk(root)) if (f(n, root)) out.push(n); return out; }
