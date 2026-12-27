// Source text → tokens, and the preprocessor: #include, #define, #if.
import { DECLS, MACROS } from "./headers.js";

const KEY = new Set("auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool".split(" "));
const TOKEN = /([A-Za-z_]\w*)|((?:0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)[a-zA-Z0-9_.]*)|(L?"(?:[^"\\\n]|\\[^])*")|(L?'(?:[^'\\\n]|\\[^])*')|(\.\.\.|<<=|>>=|->|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%&|^]=|##|[-+*/%&|^~!<>=?:;,.(){}[\]#])/y;
export class Diagnostics {
  constructor(sources) { this.sources = sources; this.list = []; this.fn = null; }
  add(kind, at, text, len = 1) { if (at?.sys && kind !== "error") return; this.list.push({ kind, file: at?.file ?? "", line: at?.line ?? 0, col: at?.col ?? 0, text, fn: this.fn, len: at?.v && len === 1 ? String(at.v).length : len }); if (this.list.filter((d) => d.kind === "error").length >= 15) throw new Stop(); }
  error(at, text) { this.add("error", at, text); }
  fatal(at, text) { this.add("error", at, text); throw new Stop(); }
  get failed() { return this.list.some((d) => d.kind === "error"); }
  /** As gcc prints them. */
  print() {
    let out = "", fn; if (this.late) this.list.sort((a, b) => (a.file === b.file ? a.line - b.line : 0));
    for (const d of this.list) {
      if (d.fn !== fn) { out += `${d.file}: ${d.fn ? `In function ‘${d.fn}’` : "At top level"}:\n`; fn = d.fn; }
      const src = this.sources.get(d.file)?.split("\n")[d.line - 1], n = String(d.line).padStart(5);
      out += `${d.file}:${d.line}:${d.col}: ${d.text.startsWith("fatal error") ? "" : `${d.kind}: `}${d.text}\n`;
      if (src !== undefined) out += `${n} | ${src}\n      | ${src.slice(0, d.col - 1).replace(/[^\t]/g, " ")}^${"~".repeat(Math.max(0, Math.min(d.len, src.length - d.col + 1) - 1))}\n`;
      if (/undeclared \(first use/.test(d.text) && !d.again) out += `${d.file}:${d.line}:${d.col}: note: each undeclared identifier is reported only once for each function it appears in\n`;
    }
    return out;
  }
}
export class Stop extends Error { constructor() { super("stop"); } }

/** One file → lines of tokens (a list per logical line). */
export function lines(text, file, diag, sys = false) {
  const out = []; let line = 1, row = [], col0 = 0, i = 0, space = false;
  const end = () => { if (row.length) out.push(row); row = []; };
  while (i < text.length) {
    const c = text[i];
    if (c === "\n") { end(); line++; col0 = ++i; space = false; continue; }
    if (c === "\\" && /^\\[ \t\r]*\n/.test(text.slice(i, i + 20))) { i = text.indexOf("\n", i) + 1; line++; col0 = i; space = true; continue; }
    if (/\s/.test(c)) { i++; space = true; continue; }
    if (c === "/" && text[i + 1] === "/") { while (i < text.length && text[i] !== "\n") { if (text[i] === "\\" && text[i + 1] === "\n") { i++; line++; col0 = i + 1; } i++; } space = true; continue; }
    if (c === "/" && text[i + 1] === "*") { const e = text.indexOf("*/", i + 2); if (e < 0) diag.fatal({ file, line, col: i - col0 + 1 }, "unterminated comment"); for (let j = i; j < e; j++) if (text[j] === "\n") { line++; col0 = j + 1; } i = e + 2; space = true; continue; }
    TOKEN.lastIndex = i; const m = TOKEN.exec(text), at = { file, line, col: i - col0 + 1, sys };
    if (!m) { if (c === '"' || c === "'") { if (row[0]?.v === "#" && row[1]?.v !== "include" && row[1]?.v !== "define") { while (i < text.length && text[i] !== "\n") i++; continue; } diag.error(at, `missing terminating ${c} character`); let e = text.indexOf("\n", i); if (e < 0) e = text.length; row.push({ k: "str", v: `"${text.slice(i + 1, e).replace(/[;)\s]+$/, "")}"`, ...at, space: true }); i = e; diag.late = true; continue; } diag.error(at, `stray ‘${c < " " || c > "~" ? [...new TextEncoder().encode(String.fromCodePoint(text.codePointAt(i)))].map((b) => `\\${b.toString(8)}`).join("") : c}’ in program`); i += text.codePointAt(i) > 0xffff ? 2 : 1; continue; }
    const k = m[1] ? (KEY.has(m[1]) ? "kw" : "id") : m[2] ? "num" : m[3] ? "str" : m[4] ? "chr" : "op";
    for (let j = i; j < TOKEN.lastIndex; j++) if (text[j] === "\n") line++;
    row.push({ k, v: m[0], ...at, space: space || !row.length }); i = TOKEN.lastIndex; space = false;
  }
  end(); return out;
}

export const ESC = { n: 10, t: 9, r: 13, 0: 0, a: 7, b: 8, f: 12, v: 11, e: 27, "\\": 92, "'": 39, '"': 34, "?": 63 };
/** The bytes between the quotes of a literal. */
export function bytes(s, warn = () => {}) {
  const out = [];
  for (let i = 0; i < s.length;) {
    if (s[i] !== "\\") { const ch = String.fromCodePoint(s.codePointAt(i)); for (const b of new TextEncoder().encode(ch)) out.push(b); i += ch.length; continue; }
    const m = /^\\([0-7]{1,3}|x[0-9a-fA-F]+|[^])/.exec(s.slice(i)); i += m[0].length;
    if (/^[0-7]/.test(m[1])) out.push(parseInt(m[1], 8) & 255); else if (m[1][0] === "x" && m[1].length > 1) out.push(parseInt(m[1].slice(1), 16) & 255); else if (m[1] === "\n") continue; else if (m[1] in ESC) out.push(ESC[m[1]]); else { warn(`unknown escape sequence: '\\${m[1]}'`); for (const b of new TextEncoder().encode(m[1])) out.push(b); }
  }
  return out;
}

export class Preprocessor {
  /** open(name) → text of a file of the user, or null. */
  constructor(diag, open, defines = {}) { this.diag = diag; this.open = open; this.macros = new Map(); this.done = new Set(); this.out = []; this.included = new Set(); for (const [n, v] of Object.entries({ __STDC__: "1", __STDC_VERSION__: "201710L", __GNUC__: "13", __linux__: "1", __x86_64__: "1", ...defines })) this.define(n, lines(String(v), "", diag)[0] ?? []); }
  define(name, body, params = null, variadic = false) { this.macros.set(name, { body, params, variadic }); }
  file(name, text, depth = 0) {
    if (depth > 30) this.diag.fatal({ file: name, line: 1, col: 1 }, "#include nested depth 31 exceeds maximum of 30");
    const rows = lines(text, name, this.diag), conds = []; let pending = [];
    const flush = () => { if (pending.length) this.out.push(...this.expand(pending)); pending = []; }, live = () => conds.every((c) => c.on);
    for (const row of rows) {
      if (row[0].v !== "#") { if (live()) pending.push(...row); continue; }
      const d = row[1]; if (!d) continue;
      const rest = row.slice(2);
      switch (d.v) {
        case "if": case "ifdef": case "ifndef": { const on = live() && (d.v === "if" ? this.truth(rest, d) : this.macros.has(rest[0]?.v) === (d.v === "ifdef")); conds.push({ on, was: on, up: live(), at: d }); continue; }
        case "elif": { const c = conds.at(-1); if (!c) this.diag.fatal(d, "#elif without #if"); const { was } = c; c.on = true; c.on = !was && conds.slice(0, -1).every((x) => x.on) && this.truth(rest, d); c.was ||= c.on; continue; }
        case "else": { const c = conds.at(-1); if (!c) this.diag.fatal(d, "#else without #if"); c.on = !c.was; c.was = true; continue; }
        case "endif": if (!conds.pop()) this.diag.fatal(d, "#endif without #if"); continue;
      }
      if (!live()) continue;
      flush();
      if (d.v === "define") {
        const n = rest[0]; if (!n || !/^[A-Za-z_]/.test(n.v)) this.diag.fatal(n ?? d, n ? "macro names must be identifiers" : "no macro name given in #define directive");
        if (rest[1]?.v === "(" && !rest[1].space) { let i = 2; const params = []; let variadic = false; for (; rest[i] && rest[i].v !== ")"; i++) { if (rest[i].v === "...") variadic = true; else if (rest[i].v !== ",") params.push(rest[i].v); } this.define(n.v, rest.slice(i + 1), params, variadic); } else this.define(n.v, rest.slice(1));
      } else if (d.v === "undef") this.macros.delete(rest[0]?.v);
      else if (d.v === "include") this.include(d, rest, name, depth);
      else if (d.v === "error") this.diag.fatal(d, `#error ${rest.map((t, i) => (i && t.space ? " " : "") + t.v).join("")}`);
      else if (d.v === "warning") this.diag.add("warning", d, `#warning ${rest.map((t, i) => (i && t.space ? " " : "") + t.v).join("")}`); else if (d.v !== "pragma" && d.v !== "line") this.diag.fatal(d, `invalid preprocessing directive #${d.v}`);
    }
    if (conds.length) this.diag.fatal(conds.at(-1).at, `unterminated #${conds.at(-1).at.v}`);
    flush();
  }
  include(d, rest, from, depth) {
    let name, user = false; if (rest[0]?.k === "str") { name = rest[0].v.slice(1, -1); user = true; } else if (rest[0]?.v === "<") { const e = rest.findIndex((t) => t.v === ">"); name = rest.slice(1, e < 0 ? undefined : e).map((t) => t.v).join(""); } else this.diag.fatal(d, '#include expects "FILENAME" or <FILENAME>');
    if (user) { const dir = from.includes("/") ? from.slice(0, from.lastIndexOf("/") + 1) : "", path = (dir + name).replace(/[^/]+\/\.\.\//, ""), text = this.open(path) ?? this.open(name); if (text != null) { this.diag.sources.set(path, text); this.file(path, text, depth + 1); return; } }
    if (!(name in DECLS)) this.diag.fatal(rest[0], `fatal error: ${name}: No such file or directory`);
    if (this.done.has(name)) return;
    this.done.add(name); this.included.add(name);
    for (const m of (MACROS[name] ?? "").split("|").filter(Boolean)) { const [head] = /^\w+(\([^)]*\))?/.exec(m), at = m.slice(head.length), p = /\((.*)\)/.exec(head); this.define(head.replace(/\(.*/, ""), lines(at, `<${name}>`, this.diag, true)[0] ?? [], p && head.includes("(") ? p[1].split(",").map((s) => s.trim()) : null); }
    for (const row of lines(DECLS[name], `<${name}>`, this.diag, true)) this.out.push(...row);
  }
  /** #if: defined(…) and integer arithmetic. */
  truth(row, at) {
    const r = []; for (let i = 0; i < row.length; i++) { if (row[i].v === "defined") { const p = row[i + 1]?.v === "(", n = row[i + (p ? 2 : 1)]; r.push({ k: "num", v: this.macros.has(n?.v) ? "1" : "0" }); i += p ? 3 : 1; } else r.push(row[i]); }
    const t = this.expand(r); let i = 0;
    const LEV = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]], big = (b) => (b ? 1n : 0n);
    const prim = () => { const x = t[i++]; if (!x) this.diag.fatal(at, "#if with no expression"); if (x.v === "(") { const v = cond(); i++; return v; } if (x.v === "!") return big(!prim()); if (x.v === "-") return -prim(); if (x.v === "+") return prim(); if (x.v === "~") return ~prim(); if (x.k === "num") return BigInt(x.v.replace(/[uUlL]+$/, "")); if (x.k === "chr") return BigInt(bytes(x.v.slice(1, -1))[0]); return 0n; };
    const bin = (l) => { if (l === LEV.length) return prim(); let a = bin(l + 1); while (LEV[l].includes(t[i]?.v)) { const o = t[i++].v, b = bin(l + 1); a = { "||": () => big(a || b), "&&": () => big(a && b), "|": () => a | b, "^": () => a ^ b, "&": () => a & b, "==": () => big(a === b), "!=": () => big(a !== b), "<": () => big(a < b), ">": () => big(a > b), "<=": () => big(a <= b), ">=": () => big(a >= b), "<<": () => a << b, ">>": () => a >> b, "+": () => a + b, "-": () => a - b, "*": () => a * b, "/": () => (b ? a / b : 0n), "%": () => (b ? a % b : 0n) }[o](); } return a; };
    const cond = () => { const c = bin(0); if (t[i]?.v !== "?") return c; i++; const a = cond(); i++; const b = cond(); return c ? a : b; };
    return cond() !== 0n;
  }
  expand(toks, hidden = new Set()) {
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.k !== "id" && t.k !== "kw" || t.hide?.has(t.v)) { out.push(t); continue; }
      if (t.v === "__LINE__") { out.push({ ...t, k: "num", v: String(t.line) }); continue; } if (t.v === "__FILE__") { out.push({ ...t, k: "str", v: JSON.stringify(t.file) }); continue; }
      const m = this.macros.get(t.v);
      if (!m || hidden.has(t.v)) { out.push(t); continue; }
      const at = { file: t.file, line: t.line, col: t.col, sys: t.sys }; let { body } = m;
      if (m.params) {
        if (toks[i + 1]?.v !== "(") { out.push(t); continue; }
        const args = [[]]; let d = 0, j = i + 1;
        for (; j < toks.length; j++) { const { v } = toks[j]; if (v === "(" && d++ === 0) continue; if (v === ")" && --d === 0) break; if (v === "," && d === 1 && !(m.variadic && args.length > m.params.length)) args.push([]); else args.at(-1).push(toks[j]); }
        if (j >= toks.length) this.diag.fatal(t, `unterminated argument list invoking macro "${t.v}"`);
        if (m.params.length === 0 && args.length === 1 && !args[0].length) args.pop();
        if (args.length !== m.params.length && !m.variadic) this.diag.fatal(t, args.length < m.params.length ? `macro "${t.v}" requires ${m.params.length} arguments, but only ${args.length} given` : `macro "${t.v}" passed ${args.length} arguments, but takes just ${m.params.length}`);
        const get = (x) => { const n = m.params.indexOf(x.v); return n >= 0 ? args[n] : x.v === "__VA_ARGS__" ? args.slice(m.params.length).flatMap((a, k) => (k ? [{ k: "op", v: "," }, ...a] : a)) : null; }, res = [];
        for (let k = 0; k < body.length; k++) {
          const b = body[k];
          if (b.v === "#" && body[k + 1] && get(body[k + 1])) { const a = get(body[++k]); res.push({ ...b, k: "str", v: `"${a.map((x, n) => (n && x.space ? " " : "") + (x.k === "str" || x.k === "chr" ? x.v.replace(/[\\"]/g, "\\$&") : x.v)).join("")}"` }); continue; }
          if (body[k + 1]?.v === "##") { let left = get(b) ?? [b]; while (body[k + 1]?.v === "##") { const r = get(body[k + 2]) ?? [body[k + 2]], glued = lines((left.at(-1)?.v ?? "") + (r[0]?.v ?? ""), "", this.diag)[0] ?? []; left = [...left.slice(0, -1), ...glued, ...r.slice(1)]; k += 2; } res.push(...left); continue; }
          const a = get(b); if (a) { const e = this.expand(a, hidden); if (e.length) res.push({ ...e[0], space: b.space }, ...e.slice(1)); } else res.push(b);
        }
        body = res; i = j;
      }
      const inner = this.expand(body.map((b, n) => ({ ...b, ...at, space: n ? b.space : t.space })), new Set([...hidden, t.v]));
      for (const x of inner) if (x.v === t.v) (x.hide ??= new Set()).add(t.v);
      // the result may end in the name of a macro whose arguments follow
      const last = inner.at(-1); if (last && toks[i + 1]?.v === "(" && this.macros.get(last.v)?.params && !hidden.has(last.v)) { const rest = this.expand([last, ...toks.slice(i + 1)], hidden); out.push(...inner.slice(0, -1), ...rest); return out; }
      out.push(...inner);
    }
    return out;
  }
}
