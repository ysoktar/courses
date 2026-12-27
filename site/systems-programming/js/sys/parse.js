// Shell text → a tree. Words keep their quoting as parts: { t: "lit", v, q } text (q: quoted), "param", "cmd", "arith".
export class ShellSyntax extends Error { constructor(message, line, more = false) { super(message); this.line = line; this.more = more; } }

const META = " \t\n;&|<>()";
const KEYWORDS = new Set(["if", "then", "elif", "else", "fi", "for", "while", "until", "do", "done", "case", "esac", "in", "function", "{", "}", "!", "[[", "]]", "select", "time"]);
const NAME = /^[A-Za-z_]\w*/;

/** Where the text that starts at i with an opening sign ends: quotes and nested signs are skipped. */
function closing(s, i, open, close, line) {
  for (let depth = 1; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") i++;
    else if (c === "'") { i = s.indexOf("'", i + 1); if (i < 0) break; } else if (c === '"') i = dquote(s, i + 1, line);
    else if (c === "`") { i = s.indexOf("`", i + 1); if (i < 0) break; } else if (c === "$" && s[i + 1] === "{" && open !== "{") i = closing(s, i + 2, "{", "}", line);
    else if (c === "#" && open === "(" && /[\s;(]/.test(s[i - 1] ?? " ")) { const n = s.indexOf("\n", i); if (n < 0) break; i = n; } else if (c === open) depth++;
    else if (c === close && --depth === 0) return i;
  }
  throw new ShellSyntax(`unexpected EOF while looking for matching \`${close}'`, line, true);
}
/** The end of a "…" that starts before i. */
function dquote(s, i, line) {
  for (; i < s.length; i++) {
    if (s[i] === "\\") i++;
    else if (s[i] === '"') return i;
    else if (s[i] === "`") { i = s.indexOf("`", i + 1); if (i < 0) break; } else if (s[i] === "$" && s[i + 1] === "(") i = closing(s, i + 2, "(", ")", line);
    else if (s[i] === "$" && s[i + 1] === "{") i = closing(s, i + 2, "{", "}", line);
  }
  throw new ShellSyntax("unexpected EOF while looking for matching `\"'", line, true);
}
const ESC = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", E: "\x1b", f: "\f", v: "\v", "\\": "\\", "'": "'", '"': '"', "?": "?" };
/** Escapes of $'…', echo -e and printf. */
export const unescape = (s, { zero = false } = {}) => s.replace(zero ? /\\(0[0-7]{0,3}|x[0-9a-fA-F]{1,2}|[^])/g : /\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|[^])/g, (all, e) => (e[0] === "x" && e.length > 1 ? String.fromCharCode(parseInt(e.slice(1), 16)) : /^[0-7]+$/.test(e) && (!zero || e[0] === "0") ? String.fromCharCode(parseInt(e, 8) & 255) : zero && (e === "'" || e === '"' || e === "?") ? all : ESC[e] ?? all));

/** {a,b} and {1..5}: works on the text of a word, before anything else is expanded. */
export function braces(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") { i++; continue; }
    if (c === "'") { i = s.indexOf("'", i + 1); if (i < 0) break; continue; }
    if (c === '"') { i = dquote(s, i + 1, 0); continue; }
    if (c === "$" && (s[i + 1] === "{" || s[i + 1] === "(")) { i = s[i + 1] === "{" ? closing(s, i + 2, "{", "}", 0) : closing(s, i + 2, "(", ")", 0); continue; }
    if (c !== "{") continue;
    const cuts = []; let j = i + 1, depth = 0;
    for (; j < s.length; j++) { const d = s[j]; if (d === "\\") j++; else if (d === "'") { j = s.indexOf("'", j + 1); if (j < 0) return [s]; } else if (d === '"') j = dquote(s, j + 1, 0); else if (d === "$" && s[j + 1] === "{") j = closing(s, j + 2, "{", "}", 0); else if (d === "{") depth++; else if (d === "}") { if (!depth) break; depth--; } else if (d === "," && !depth) cuts.push(j); }
    if (j >= s.length) continue;
    const head = s.slice(0, i), inner = s.slice(i + 1, j), tail = braces(s.slice(j + 1));
    let list = null;
    if (cuts.length) { const at = [i, ...cuts, j]; list = at.slice(1).flatMap((e, k) => braces(s.slice(at[k] + 1, e))); } else {
      const n = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(inner), a = /^([A-Za-z])\.\.([A-Za-z])(?:\.\.(-?\d+))?$/.exec(inner);
      if (n || a) {
        const [, x, y, by] = n ?? a, from = n ? Number(x) : x.charCodeAt(0), to = n ? Number(y) : y.charCodeAt(0), step = Math.abs(Number(by ?? 1)) || 1, wide = n && /^-?0\d/.test(x) || n && /^-?0\d/.test(y) ? Math.max(x.length, y.length) : 0;
        list = [];
        for (let v = from; from <= to ? v <= to : v >= to; v += from <= to ? step : -step) list.push(n ? (wide ? (v < 0 ? "-" : "") + String(Math.abs(v)).padStart(wide - (v < 0 ? 1 : 0), "0") : String(v)) : String.fromCharCode(v));
      }
    }
    if (!list) continue;
    return list.flatMap((m) => tail.map((t) => head + m + t));
  }
  return [s];
}

/** ${…} without its braces → a parameter part. */
function paramPart(inner, q, line) {

  let m;
  if ((m = /^#([A-Za-z_]\w*|[0-9]+|[@*#?$!-])(?:\[([\s\S]*)\])?$/.exec(inner))) return { t: "param", name: m[1], index: m[2] ?? null, op: "#len", q };
  if ((m = /^!([A-Za-z_]\w*)\[([@*])\]$/.exec(inner))) return { t: "param", name: m[1], index: m[2], op: "keys", q };
  const indirect = /^![A-Za-z_]/.test(inner), rest = indirect ? inner.slice(1) : inner;
  m = /^([A-Za-z_]\w*|[0-9]+|[@*#?$!-])/.exec(rest);
  if (!m) return { t: "param", name: inner, bad: true, q };
  let at = m[0].length, index = null;
  if (rest[at] === "[") { const e = closing(rest, at + 1, "[", "]", line); index = rest.slice(at + 1, e); at = e + 1; }
  const tail = rest.slice(at), p = { t: "param", name: m[0], index, op: null, q, indirect };
  if (!tail) return p;
  const o = /^(:?[-=+?]|##?|%%?|\^\^?|,,?|\/[/#%]?|:|@[QULu])/.exec(tail);
  if (!o) return { t: "param", name: inner, bad: true, q };
  p.op = o[1]; const arg = tail.slice(o[1].length);
  if (p.op[0] === "/") { let k = 0; for (; k < arg.length && arg[k] !== "/"; k++) if (arg[k] === "\\") k++; else if (arg[k] === '"') k = dquote(arg, k + 1, line); else if (arg[k] === "'") k = arg.indexOf("'", k + 1); p.a = parseWord(arg.slice(0, k), line); p.b = parseWord(arg.slice(k + 1), line); } else if (p.op === ":") { let depth = 0, k = 0; for (; k < arg.length; k++) { if (arg[k] === "(" ) depth++; else if (arg[k] === ")") depth--; else if (arg[k] === "?") depth++; else if (arg[k] === ":") { if (!depth) break; depth--; } } p.a = parseWord(arg.slice(0, k), line, true); p.b = k < arg.length ? parseWord(arg.slice(k + 1), line, true) : null; } else p.a = parseWord(arg, line, false, q);
  return p;
}
/** The text of one word → its parts. dq: inside double quotes. */
export function parseWord(s, line = 0, dq = false, soft = false) {
  const parts = [], lit = (v, q) => { const last = parts.at(-1); if (last?.t === "lit" && last.q === q) last.v += v; else parts.push({ t: "lit", v, q }); };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === "\\") {
      if (i + 1 >= s.length) { lit("\\", true); break; }
      if (s[i + 1] === "\n") { i += 2; continue; }
      if (dq && !'$`"\\'.includes(s[i + 1])) lit("\\", true);
      lit(s[i + 1], true); i += 2;
    } else if (c === "'" && !dq && !soft) { const e = s.indexOf("'", i + 1); lit(s.slice(i + 1, e), true); if (e === i + 1) parts.push({ t: "lit", v: "", q: true }); i = e + 1; } else if (c === '"' && !dq) {
      const e = dquote(s, i + 1, line), inner = parseWord(s.slice(i + 1, e), line, true);
      if (!inner.length) parts.push({ t: "lit", v: "", q: true });
      for (const p of inner) { if (p.t === "lit") lit(p.v, true); else parts.push({ ...p, q: true }); }
      i = e + 1;
    } else if (c === "$" && s[i + 1] === "'" && !dq) { let e = i + 2; while (e < s.length && s[e] !== "'") e += s[e] === "\\" ? 2 : 1; lit(unescape(s.slice(i + 2, e)), true); i = e + 1; } else if (c === "$" && s[i + 1] === "(") {
      if (s[i + 2] === "(") { const e = closing(s, i + 3, "(", ")", line); if (s[e + 1] === ")") { parts.push({ t: "arith", a: parseWord(s.slice(i + 3, e), line, true), q: dq, src: s.slice(i + 3, e) }); i = e + 2; continue; } }
      const e = closing(s, i + 2, "(", ")", line); parts.push({ t: "cmd", body: parse(s.slice(i + 2, e), line), q: dq }); i = e + 1;
    } else if (c === "$" && s[i + 1] === "{") { const e = closing(s, i + 2, "{", "}", line); parts.push(paramPart(s.slice(i + 2, e), dq, line)); i = e + 1; } else if (c === "$" && /[A-Za-z_0-9@*#?$!-]/.test(s[i + 1] ?? "")) {
      const m = /^([A-Za-z_]\w*|.)/.exec(s.slice(i + 1)); parts.push({ t: "param", name: m[0], index: null, op: null, q: dq }); i += 1 + m[0].length;
    } else if (c === "`") { let e = i + 1; while (e < s.length && s[e] !== "`") e += s[e] === "\\" ? 2 : 1; parts.push({ t: "cmd", body: parse(s.slice(i + 1, e).replace(/\\([$`\\])/g, "$1"), line), q: dq }); i = e + 1; } else {
      let e = i + 1; while (e < s.length && !"\\'\"$`".includes(s[e])) e++;
      lit(s.slice(i, e), dq); i = e;
    }
  }
  return parts;
}
const words = (raw, line) => braces(raw).map((r) => Object.assign(parseWord(r, line), { raw: r }));

class Parser {
  constructor(src, line = 1) { this.s = src; this.i = 0; this.line = line; this.heredocs = []; this.tok = null; }
  error(t = this.peek()) { const end = t.t === "eof"; return new ShellSyntax(end ? "syntax error: unexpected end of file" : `syntax error near unexpected token \`${t.t === "nl" ? "newline" : t.v}'`, end ? this.s.replace(/\n$/, "").split("\n").length + 1 : t.line, end); }
  peek() { return (this.tok ??= this.lex()); }
  next() { const t = this.peek(); this.tok = null; return t; }
  lex() {
    const { s } = this;
    for (;;) { if (s[this.i] === " " || s[this.i] === "\t") this.i++; else if (s[this.i] === "\\" && s[this.i + 1] === "\n") { this.i += 2; this.line++; } else break; }
    if (s[this.i] === "#") { while (this.i < s.length && s[this.i] !== "\n") this.i++; }
    const { i, line } = this;
    if (i >= s.length) return { t: "eof", v: "", line };
    if (s[i] === "\n") { this.i++; this.line++; this.readHeredocs(); return { t: "nl", v: "\n", line }; }
    const op = /^(?:(\d+)?(<<<|<<-|<<|<&|<>|<|>>|>&|>\||>)|(&>>|&>|&&|\|\||\|&|;;&|;;|;&|[;&|()]))/.exec(s.slice(i, i + 12));
    if (op) { this.i += op[0].length; return op[2] ? { t: "redir", v: op[2], fd: op[1] ? Number(op[1]) : null, line } : op[3].startsWith("&>") ? { t: "redir", v: op[3], fd: null, line } : { t: "op", v: op[3], line }; }
    return { t: "word", v: this.word(), line, start: i };
  }
  word() {
    const { s } = this, from = this.i; let i = from;
    while (i < s.length && !META.includes(s[i])) {
      const c = s[i];
      if (c === "\\") i += 2;
      else if (c === "'") { const e = s.indexOf("'", i + 1); if (e < 0) throw new ShellSyntax("unexpected EOF while looking for matching `''", this.line, true); i = e + 1; } else if (c === '"') i = dquote(s, i + 1, this.line) + 1;
      else if (c === "`") { let e = i + 1; while (e < s.length && s[e] !== "`") e += s[e] === "\\" ? 2 : 1; if (e >= s.length) throw new ShellSyntax("unexpected EOF while looking for matching ``'", this.line, true); i = e + 1; } else if (c === "$" && s[i + 1] === "(") i = closing(s, i + 2, "(", ")", this.line) + 1;
      else if (c === "$" && s[i + 1] === "{") i = closing(s, i + 2, "{", "}", this.line) + 1;
      else if (c === "$" && s[i + 1] === "'") { let e = i + 2; while (e < s.length && s[e] !== "'") e += s[e] === "\\" ? 2 : 1; i = e + 1; } else if (c === "[" && /^[A-Za-z_]\w*$/.test(s.slice(from, i))) { // a[i + 1]=…
        const e = s.indexOf("]", i); if (e > 0 && /^\+?=/.test(s.slice(e + 1))) i = e + 1; else i++;
      } else i++;
    }
    i = Math.min(i, s.length);
    const v = s.slice(from, i);
    for (const c of v) if (c === "\n") this.line++;
    this.i = i;
    return v;
  }
  readHeredocs() {
    for (const r of this.heredocs.splice(0)) {
      const out = [];
      for (;;) {
        if (this.i >= this.s.length) { this.lost = true; break; }
        let e = this.s.indexOf("\n", this.i); if (e < 0) e = this.s.length;
        let l = this.s.slice(this.i, e); this.i = e + 1; this.line++;
        if (r.strip) l = l.replace(/^\t+/, "");
        if (l === r.end) break;
        out.push(`${l}\n`);
      }
      const text = out.join("");
      r.word = r.quoted ? [{ t: "lit", v: text, q: true }] : parseWord(text.replace(/"/g, "\u0001"), this.line, true).map((p) => (p.t === "lit" ? { ...p, v: p.v.replaceAll("\u0001", '"') } : p));
    }
  }
  is(v) { const t = this.peek(); return (t.t === "word" || t.t === "op") && t.v === v; }
  expect(v) { if (!this.is(v)) throw this.error(); return this.next(); }
  lines() { while (this.peek().t === "nl") this.next(); }
  program() {
    const items = this.top = [];
    try { const l = this.list(() => this.peek().t === "eof", items); if (this.peek().t !== "eof") throw this.error(); if (this.lost) l.lost = true; return l; } catch (e) { if (e instanceof ShellSyntax) e.before = items; throw e; } // what stands above the mistake still runs
  }
  /** Commands up to a word that ends them. */
  list(stop, items = []) {
    for (;;) {
      this.lines();
      if (stop() || this.peek().t === "eof") break;
      const from = this.peek().start ?? this.i, line = this.peek().line, cmd = this.andOr(), t = this.peek(); let bg = false;
      const text = this.s.slice(from, t.t === "eof" ? this.s.length : this.i - t.v.length).trim();
      if (t.t === "op" && (t.v === ";" || t.v === "&")) { bg = t.v === "&"; this.next(); } else if (t.t !== "nl" && t.t !== "eof" && !stop()) throw this.error();
      items.push({ cmd, bg, line, text });
    }
    return { k: "list", items };
  }
  body(...ends) { const l = this.list(() => ends.some((e) => this.is(e))); if (!l.items.length || !ends.some((e) => this.is(e))) throw this.error(); return l; }
  andOr() { let a = this.pipeline(); while (this.is("&&") || this.is("||")) { const k = this.next().v; this.lines(); a = { k: k === "&&" ? "and" : "or", a, b: this.pipeline() }; } return a; }
  pipeline() {
    let not = false; while (this.peek().t === "word" && this.is("!")) { this.next(); not = !not; }
    const time = this.is("time") && this.next();
    const list = [this.command()];
    while (this.is("|") || this.is("|&")) { const both = this.next().v === "|&"; this.lines(); if (both) (list.at(-1).redirs ??= []).push({ fd: 2, op: ">&", word: [{ t: "lit", v: "1", q: false }] }); list.push(this.command()); }
    return list.length === 1 && !not && !time ? list[0] : { k: "pipe", list, not, time: Boolean(time) };
  }
  redir() {
    const t = this.next(), w = this.next();
    if (w.t !== "word") throw this.error(w);
    const r = { fd: t.fd, op: t.v, word: parseWord(w.v, w.line), line: t.line };
    if (t.v === "<<" || t.v === "<<-") { r.quoted = /['"\\]/.test(w.v); r.end = w.v.replace(/['"\\]/g, ""); r.strip = t.v === "<<-"; this.heredocs.push(r); }
    return r;
  }
  command() {
    const t = this.peek(), { line } = t;
    if (t.t === "op" && t.v === "(") {
      if (this.s[this.i] === "(") { const e = closing(this.s, this.i + 1, "(", ")", line); if (this.s[e + 1] === ")") { const src = this.s.slice(this.i + 1, e); this.next(); this.i = e + 2; return this.tail({ k: "arith", word: parseWord(src, line, true), src, line }); } }
      this.next(); const body = this.list(() => this.is(")")); if (!body.items.length) throw this.error(); this.expect(")"); return this.tail({ k: "sub", body, line });
    }
    if (t.t !== "word" && t.t !== "redir") throw this.error();
    if (t.t === "word" && KEYWORDS.has(t.v)) return this.compound(t);
    if (t.t === "word" && NAME.exec(t.v)?.[0] === t.v || t.t === "word" && /^[\w.:-]+$/.test(t.v)) { const m = /^[ \t]*\([ \t]*\)/.exec(this.s.slice(this.i)); if (m) { this.next(); this.i += m[0].length; return this.func(t); } }
    return this.simple();
  }
  func(t) { this.lines(); const from = this.peek().start ?? this.i - 1, body = this.command(), end = this.peek(); return { k: "func", name: t.v, body, line: t.line, text: this.s.slice(from, this.i - (end.t === "eof" ? 0 : end.v.length)).trim() }; }
  tail(node) { while (this.peek().t === "redir") (node.redirs ??= []).push(this.redir()); return node; }
  doGroup() { if (this.is("{")) { this.next(); const b = this.body("}"); this.next(); return b; } this.expect("do"); const b = this.body("done"); this.next(); return b; }
  compound(t) {
    const { line } = t; this.next();
    switch (t.v) {
      case "{": { const body = this.body("}"); this.next(); return this.tail({ k: "group", body, line }); }
      case "if": {
        const arms = []; let other = null;
        for (;;) { const c = this.body("then"); this.next(); const b = this.body("elif", "else", "fi"); arms.push([c, b]); const n = this.next().v; if (n === "elif") continue; if (n === "else") { other = this.body("fi"); this.next(); } break; }
        return this.tail({ k: "if", arms, other, line });
      }
      case "while": case "until": { const c = this.body("do"), body = this.doGroup(); return this.tail({ k: "while", c, body, until: t.v === "until", line }); }
      case "for": case "select": {
        if (this.is("(") && this.s[this.i] === "(") {
          const e = closing(this.s, this.i + 1, "(", ")", line), src = this.s.slice(this.i + 1, e).split(";"); this.next(); this.i = e + 2;
          if (src.length !== 3) throw new ShellSyntax("syntax error: arithmetic expression required", line);
          if (this.is(";")) this.next(); this.lines();
          return this.tail({ k: "cfor", parts: src.map((x) => (x.trim() ? parseWord(x, line, true) : null)), body: this.doGroup(), line });
        }
        const v = this.next(); if (v.t !== "word") throw this.error(v);
        if (!/^[A-Za-z_]\w*$/.test(v.v)) throw new ShellSyntax(`\`${v.v}': not a valid identifier`, line);
        this.lines(); let list = null;
        if (this.is("in")) { this.next(); list = []; while (this.peek().t === "word") { const w = this.next(); list.push(...words(w.v, w.line)); } }
        if (this.is(";")) this.next(); else if (list && this.peek().t !== "nl") throw this.error();
        this.lines();
        return this.tail({ k: t.v, name: v.v, words: list, body: this.doGroup(), line });
      }
      case "case": {
        const w = this.next(); if (w.t !== "word") throw this.error(w);
        this.lines(); this.expect("in"); this.lines(); const arms = [];
        while (!this.is("esac")) {
          if (this.is("(")) this.next();
          const pats = [];
          for (;;) { const p = this.next(); if (p.t !== "word") throw this.error(p); pats.push(parseWord(p.v, p.line)); if (this.is("|")) { this.next(); continue; } break; }
          this.expect(")");
          const ends = [";;", ";&", ";;&"], body = this.list(() => ends.some((x) => this.is(x)) || this.is("esac"));
          arms.push({ pats, body });
          if (ends.some((x) => this.is(x))) arms.at(-1).next = this.next().v; else if (!this.is("esac")) throw this.error();
          this.lines();
        }
        this.next();
        return this.tail({ k: "case", word: parseWord(w.v, w.line), arms, line });
      }
      case "function": { const n = this.next(); if (n.t !== "word") throw this.error(n); if (this.is("(")) { this.next(); this.expect(")"); } return this.func(n); }
      case "[[": return this.tail({ k: "cond", e: this.condOr(), line });
      default: throw this.error(t);
    }
  }
  // [[ … ]]
  condOr() { let a = this.condAnd(); while (this.is("||")) { this.next(); this.lines(); a = { k: "or", a, b: this.condAnd() }; } if (this.is("]]")) this.next(); return a; }
  condAnd() { let a = this.condNot(); while (this.is("&&")) { this.next(); this.lines(); a = { k: "and", a, b: this.condNot() }; } return a; }
  condNot() {
    this.lines();
    if (this.is("!")) { this.next(); return { k: "not", a: this.condNot() }; }
    if (this.is("(")) { this.next(); let a = this.condAnd(); while (this.is("||")) { this.next(); a = { k: "or", a, b: this.condAnd() }; } this.expect(")"); return a; }
    const t = this.next(); if (t.t !== "word" || t.v === "]]") throw this.error(t);
    if (/^-[a-zA-Z]$/.test(t.v) && !this.is("]]") && this.peek().t === "word" && !/^(==?|!=|=~|-[a-z]{2})$/.test(this.peek().v)) return { k: "un", op: t.v, a: parseWord(this.next().v, t.line) };
    const a = parseWord(t.v, t.line), o = this.peek();
    if (o.t === "redir" && (o.v === "<" || o.v === ">") || (o.t === "word" && /^(==?|!=|=~|-(eq|ne|lt|le|gt|ge|nt|ot|ef))$/.test(o.v))) {
      this.next();
      if (o.v === "=~") { // the pattern may hold ( ) | without quotes
        while (/[ \t]/.test(this.s[this.i])) this.i++;
        const from = this.i; let d = 0; while (this.i < this.s.length && (d > 0 || !/\s/.test(this.s[this.i]))) { const c = this.s[this.i]; if (c === "\\") this.i++; else if (c === "'") this.i = this.s.indexOf("'", this.i + 1); else if (c === '"') this.i = dquote(this.s, this.i + 1, o.line); else if (c === "[") { const e = this.s.indexOf("]", this.i + 2); if (e > 0 && !/\s\]\]/.test(this.s.slice(this.i, e + 1))) { const k = /\[:\w+:\]/.exec(this.s.slice(this.i, e + 1)); this.i = k ? this.s.indexOf("]", e + 1) : e; } } else if (c === "(") d++; else if (c === ")") d--; this.i++; }
        return { k: "bin", op: "=~", a, b: parseWord(this.s.slice(from, this.i), o.line) };
      }
      const b = this.next(); if (b.t !== "word") throw this.error(b);
      return { k: "bin", op: o.v, a, b: parseWord(b.v, b.line) };
    }
    return { k: "un", op: "-n", a };
  }
  simple() {
    const node = { k: "simple", assigns: [], words: [], line: this.peek().line };
    for (;;) {
      const t = this.peek();
      if (t.t === "redir") { (node.redirs ??= []).push(this.redir()); continue; }
      if (t.t !== "word") break;
      const m = /^([A-Za-z_]\w*)(?:\[([^\]]*)\])?(\+?=)/.exec(t.v), declares = node.words.length && ["local", "declare", "export", "readonly", "typeset"].includes(node.words[0].raw);
      if (m && (!node.words.length || declares)) {
        this.next();
        const a = { name: m[1], index: m[2] != null ? parseWord(m[2], t.line) : null, append: m[3] === "+=", line: t.line }, rest = t.v.slice(m[0].length);
        if (!rest && this.s[this.i] === "(") {
          this.i++; a.array = [];
          for (;;) { this.lines(); const w = this.next(); if (w.t === "op" && w.v === ")") break; if (w.t !== "word") throw this.error(w); const k = /^\[([^\]]*)\]=/.exec(w.v); if (k) a.array.push({ index: parseWord(k[1], w.line), word: parseWord(w.v.slice(k[0].length), w.line) }); else a.array.push(...words(w.v, w.line).map((word) => ({ word }))); }
        } else a.word = parseWord(rest, t.line);
        if (declares) node.words.push(Object.assign([], { assign: a, raw: t.v })); else node.assigns.push(a);
        continue;
      }
      this.next(); node.words.push(...words(t.v, t.line));
    }
    if (!node.words.length && !node.assigns.length && !node.redirs) throw this.error();
    const p = this.peek(); if (p.t === "op" && p.v === "(") throw this.error(p);
    return node;
  }
}
/** @returns {{ k: "list", items: object[] }} */
export const parse = (src, line = 1) => new Parser(src, line).program();
