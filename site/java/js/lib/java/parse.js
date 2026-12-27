// Reads Java source: characters → tokens → syntax tree. The subset the course needs: classes, interfaces, enums, records,
// generics, lambdas, method references, exceptions, threads' keywords. No annotations beyond their names, no modules.

/** A compile error. `key` names the kind, for the explanations of the site. */
export class CompileError extends Error { constructor(line, message, key) { super(message); this.line = line; this.key = key; } }
const fail = (line, message, key = "syntax") => { throw new CompileError(line, message, key); };

const KEYWORDS = new Set(("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null").split(" "));
const MODS = new Set("public protected private static final abstract native synchronized transient volatile strictfp default".split(" "));
export const PRIMS = new Set("int long double float boolean char byte short".split(" "));
const OPS = ["...", "<<=", "->", "::", "++", "--", "&&", "||", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "&=", "|=", "^=", "%=", "<<"];
const ESC = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", s: " ", 0: "\0", "'": "'", '"': '"', "\\": "\\" };

/** Tokens { t: "id" | "key" | "op" | "num" | "str" | "char" | "end", v, line, at, type? } */
export function tokenize(src) {
  const out = [];
  let i = 0, line = 1;
  const push = (t, v, at, more) => out.push({ t, v, line, at, ...more });
  const escape = () => { // src[i] is a backslash
    const c = src[i + 1];
    if (c === "u") { const code = parseInt(src.slice(i + 2, i + 6), 16); i += 6; return String.fromCharCode(code); }
    if (!(c in ESC)) fail(line, "illegal escape character");
    i += 2;
    return ESC[c];
  };
  while (i < src.length) {
    const c = src[i], at = i;
    if (c === "\n") { line++; i++; } else if (/\s/.test(c)) i++;
    else if (src.startsWith("//", i)) while (i < src.length && src[i] !== "\n") i++;
    else if (src.startsWith("/*", i)) {
      const end = src.indexOf("*/", i + 2);
      if (end < 0) fail(line, "unterminated comment");
      for (; i < end + 2; i++) if (src[i] === "\n") line++;
    } else if (/[\p{L}_$]/u.test(c)) {
      while (i < src.length && /[\p{L}\p{N}_$]/u.test(src[i])) i++;
      const v = src.slice(at, i);
      push(KEYWORDS.has(v) ? "key" : "id", v, at);
    } else if (/\d/.test(c) || (c === "." && /\d/.test(src[i + 1] ?? ""))) {
      const m = /^(0[xX][\da-fA-F_]+|0[bB][01_]+|(\d[\d_]*)?(\.\d[\d_]*|\.(?![\w.]))?([eE][+-]?\d+)?)([lLfFdD]?)/.exec(src.slice(i));
      i += m[0].length;
      const text = m[1].replace(/_/g, ""), suffix = m[5].toLowerCase(), hex = /^0[xb]/i.test(text);
      const type = suffix === "l" ? "long" : suffix === "f" ? "float" : suffix === "d" || (!hex && /[.eE]/.test(text)) ? "double" : "int";
      let v = type === "int" || type === "long" ? BigInt(!hex && /^0\d/.test(text) ? `0o${text}` : text) : Number(text);
      if (type === "int") { if (v > 2147483648n && !(hex && v <= 0xffffffffn)) fail(line, "integer number too large", "toolarge"); v = hex ? Number(v) | 0 : Number(v); }
      if (type === "float") v = Math.fround(v);
      push("num", v, at, { type });
    } else if (src.startsWith('"""', i)) {
      const end = src.indexOf('"""', i + 3), start = line;
      if (end < 0) fail(line, "unclosed text block");
      const rows = src.slice(src.indexOf("\n", i) + 1, end).split("\n"), pad = Math.min(...rows.filter((r, k) => r.trim() || k === rows.length - 1).map((r) => /^ */.exec(r)[0].length));
      line += rows.length; i = end + 3;
      out.push({ t: "str", v: rows.map((r) => r.slice(pad).trimEnd()).join("\n"), line: start, at });
    } else if (c === '"' || c === "'") {
      let v = "";
      i++;
      while (src[i] !== c) {
        if (i >= src.length || src[i] === "\n") fail(line, c === '"' ? "unclosed string literal" : "unclosed character literal");
        if (src[i] === "\\") v += escape(); else v += src[i++];
      }
      i++;
      if (c === "'" && v.length !== 1) fail(line, v ? "unclosed character literal" : "empty character literal");
      if (c === '"') push("str", v, at); else push("char", v.charCodeAt(0), at);
    } else {
      const op = OPS.find((o) => src.startsWith(o, i)) ?? c;
      if (!/[-+*/%=<>!&|^~?:;,.(){}[\]@]/.test(c)) fail(line, `illegal character: '${c}'`);
      i += op.length;
      push("op", op, at);
    }
  }
  out.push({ t: "end", v: "<end>", line: out.at(-1)?.line ?? line, at: src.length });
  return out;
}

const BINARY = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">=", "instanceof"], ["<<", ">>", ">>>"], ["+", "-"], ["*", "/", "%"]];
const ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);

/** @returns {{ imports: {name: string, line: number}[], classes: object[] }} */
export function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const cur = () => toks[p], peek = (n = 1) => toks[Math.min(p + n, toks.length - 1)];
  const is = (v, n = 0) => { const k = peek(n); return k.v === v && (k.t === "op" || k.t === "key"); };
  const word = (v, n = 0) => peek(n).t === "id" && peek(n).v === v;
  const eat = (v) => is(v) && (p++, true);
  const last = () => toks[Math.max(0, p - 1)].line;
  const want = (v) => { if (!eat(v)) fail(v === ";" || v === ")" ? last() : cur().line, cur().t === "end" ? "reached end of file while parsing" : `'${v}' expected`); };
  const ident = () => { const k = cur(); if (k.t !== "id") fail(k.line, "<identifier> expected"); p++; return k.v; };
  const attempt = (fn) => { const at = p; try { const r = fn(); if (r) return r; } catch (e) { if (!(e instanceof CompileError)) throw e; } p = at; return null; };
  // ">>" and ">>>" are read as single ">" tokens so that List<List<String>> closes; here they are joined again
  const binop = () => {
    if (!is(">")) return cur().t === "op" || is("instanceof") ? [cur().v, 1] : ["", 0];
    let n = 1;
    while (n < 3 && is(">", n) && peek(n).at === peek(n - 1).at + 1) n++;
    if (n > 1 && is(">=", n) && peek(n).at === peek(n - 1).at + 1) return [`${">".repeat(n)}>=`, n + 1];
    if (n === 1 && is(">=", 1) && peek(1).at === cur().at + 1) return [">>=", 2];
    return [">".repeat(n), n];
  };

  // ---- types: { name: "Map.Entry", args: [] | null, dims, line } ; wildcards { wild: true, up?, lo? }
  function type({ arrays = true } = {}) {
    const line = cur().line;
    let r;
    if (cur().t === "key" && (PRIMS.has(cur().v) || cur().v === "void")) r = { name: toks[p++].v, args: null, dims: 0, line };
    else {
      r = { name: ident(), args: typeArgs(), dims: 0, line };
      while (is(".") && peek().t === "id") { p++; r = { name: `${r.name}.${ident()}`, args: typeArgs(), dims: 0, line }; }
    }
    while (arrays && is("[") && is("]", 1)) { p += 2; r.dims++; }
    return r;
  }
  function typeArgs() {
    if (!is("<")) return null;
    p++;
    if (eat(">")) return [];
    const list = [];
    do {
      if (eat("?")) list.push({ wild: true, ...(eat("extends") ? { up: type() } : eat("super") ? { lo: type() } : {}) });
      else list.push(type());
    } while (eat(","));
    want(">");
    return list;
  }
  function typeParams() {
    const list = [];
    if (!eat("<")) return list;
    do { const line = cur().line, name = ident(), bounds = []; if (eat("extends")) do bounds.push(type()); while (eat("&")); list.push({ name, bounds, line }); } while (eat(","));
    want(">");
    return list;
  }
  const dims = (ty) => { while (is("[") && is("]", 1)) { p += 2; ty = { ...ty, dims: ty.dims + 1 }; } return ty; };

  // ---- declarations
  function modifiers() {
    const mods = new Set();
    for (;;) {
      if (is("@") && !is("interface", 1)) { p++; const a = ident(); mods.add(`@${a}`); if (eat("(")) { while (!is(")")) p++; p++; } } else if (cur().t === "key" && MODS.has(cur().v) && !(is("default") && (is(":", 1) || is("->", 1)))) {
        if (mods.has(cur().v)) fail(cur().line, "repeated modifier");
        mods.add(toks[p++].v);
      } else return mods;
    }
  }
  const classAhead = () => is("class") || is("interface") || is("enum") || (word("record") && peek().t === "id" && (is("(", 2) || is("<", 2)));
  function classDecl(mods) {
    const line = cur().line, kind = toks[p++].v, name = ident(), d = { k: "class", kind, name, mods, line, tparams: typeParams(), ext: null, impl: [], members: [], constants: [] };
    if (kind === "record") { d.comps = params(); }
    if (eat("extends")) { if (kind === "interface") do d.impl.push(type()); while (eat(",")); else d.ext = type(); }
    if (eat("implements")) do d.impl.push(type()); while (eat(","));
    classBody(d);
    return d;
  }
  function classBody(d) {
    want("{");
    if (d.kind === "enum") {
      while (cur().t === "id") {
        const c = { name: cur().v, line: cur().line, args: [] };
        p++;
        if (is("(")) c.args = args();
        if (is("{")) { c.body = { k: "class", kind: "class", name: "", mods: new Set(), line: c.line, tparams: [], ext: null, impl: [], members: [], constants: [] }; classBody(c.body); }
        d.constants.push(c);
        if (!eat(",")) break;
      }
      if (!is("}")) want(";");
    }
    while (!is("}")) { if (cur().t === "end") fail(cur().line, "reached end of file while parsing"); if (!eat(";")) member(d); }
    d.end = cur().line;
    p++;
  }
  function params() {
    want("(");
    const list = [];
    if (!is(")")) do { const mods = modifiers(), line = cur().line; let ty = type(); const varargs = eat("..."); if (varargs) ty = { ...ty, dims: ty.dims + 1 }; const name = ident(); list.push({ name, type: dims(ty), varargs, final: mods.has("final"), line }); } while (eat(","));
    want(")");
    return list;
  }
  function member(d) {
    const line = cur().line;
    if (is("{") || (is("static") && is("{", 1))) { const st = eat("static"); d.members.push({ k: "init", static: st, body: block(), line }); return; }
    const mods = modifiers();
    if (classAhead()) { d.members.push(classDecl(mods)); return; }
    const tparams = typeParams(), at = cur().line;
    const rest = () => { const thr = []; if (eat("throws")) do thr.push(type()); while (eat(",")); const body = is("{") ? block() : (want(";"), null); return { throws: thr, body }; };
    if (cur().t === "id" && is("(", 1)) {
      const name = ident();
      if (name !== d.name) fail(at, "invalid method declaration; return type required", "noreturntype");
      d.members.push({ k: "ctor", name, mods, tparams, params: params(), ...rest(), line: at });
      return;
    }
    if (d.kind === "record" && cur().t === "id" && cur().v === d.name && is("{", 1)) { p++; d.members.push({ k: "ctor", name: d.name, compact: true, mods, tparams, params: d.comps, throws: [], body: block(), line: at }); return; }
    const ty = type(), name = ident();
    if (is("(")) { const ps = params(), ret = dims(ty); d.members.push({ k: "method", name, mods, tparams, ret, params: ps, ...rest(), line: at }); return; }
    let n = name, l = at;
    for (;;) {
      const t2 = dims(ty), f = { k: "field", name: n, mods, type: t2, init: null, line: l };
      if (eat("=")) f.init = is("{") ? arrayInit(t2) : expr();
      d.members.push(f);
      if (!eat(",")) break;
      l = cur().line; n = ident();
    }
    want(";");
  }

  // ---- statements
  function block() {
    const line = cur().line, body = [];
    want("{");
    while (!is("}")) { if (cur().t === "end") fail(cur().line, "reached end of file while parsing"); body.push(statement()); }
    const end = cur().line;
    p++;
    return { k: "block", body, line, end };
  }
  /** A local variable declaration, or null when this is something else. */
  function localDecl() {
    return attempt(() => {
      const line = cur().line, mods = modifiers();
      if (cur().t !== "id" && !(cur().t === "key" && PRIMS.has(cur().v))) return null;
      const ty = type();
      if (cur().t !== "id" || !["=", ";", ",", ":", "["].some((v) => is(v, 1))) return null;
      const at = p;
      return { k: "local", type: ty, final: mods.has("final"), line, at };
    });
  }
  function declarators(d) {
    d.vars = [];
    do { const line = cur().line, name = ident(), ty = dims(d.type); d.vars.push({ name, type: ty, init: eat("=") ? (is("{") ? arrayInit(ty) : expr()) : null, line }); } while (eat(","));
    return d;
  }
  function statement() {
    const line = cur().line, k = cur();
    if (is("{")) return block();
    if (eat(";")) return { k: "empty", line };
    if (k.t === "id" && is(":", 1)) { p += 2; return { k: "label", name: k.v, body: statement(), line }; }
    if (classAhead() || ((is("final") || is("abstract") || is("static")) && (is("class", 1) || is("interface", 1)))) { const mods = modifiers(); return { k: "localclass", decl: classDecl(mods), line }; }
    const paren = () => { want("("); const e = expr(); want(")"); return e; };
    if (k.t === "key") {
      if (eat("if")) { const c = paren(), a = statement(), b = eat("else") ? statement() : null; return { k: "if", c, a, b, line }; }
      if (is("else")) fail(line, "'else' without 'if'", "syntax");
      if (eat("while")) return { k: "while", c: paren(), body: statement(), line };
      if (eat("do")) { const body = statement(); want("while"); const c = paren(); want(";"); return { k: "do", c, body, line, endLine: last() }; }
      if (eat("for")) return forStatement(line);
      if (eat("return")) { const e = is(";") ? null : expr(); want(";"); return { k: "return", e, line }; }
      if (is("break") || is("continue")) { p++; const label = cur().t === "id" ? ident() : null; want(";"); return { k: k.v, label, line }; }
      if (eat("throw")) { const e = expr(); want(";"); return { k: "throw", e, line }; }
      if (eat("try")) return tryStatement(line);
      if (is("switch")) { const e = switchExpr(); return { k: "switch", e, line }; }
      if (is("synchronized")) { p++; const e = paren(); return { k: "sync", e, body: block(), line }; }
      if (eat("assert")) { const c = expr(), m = eat(":") ? expr() : null; want(";"); return { k: "assert", c, m, line }; }
      if (is("this") && is("(", 1)) { p++; const a = args(); want(";"); return { k: "ctorcall", which: "this", args: a, line }; }
      if (is("super") && is("(", 1)) { p++; const a = args(); want(";"); return { k: "ctorcall", which: "super", args: a, line }; }
      if (is("case") || is("default") || is("catch") || is("finally")) fail(line, `orphaned ${k.v}`);
    }
    if (word("yield") && !is("=", 1) && !is(".", 1) && !is("(", 1)) { p++; const e = expr(); want(";"); return { k: "yield", e, line }; }
    const d = localDecl();
    if (d) { declarators(d); want(";"); return d; }
    const e = expr();
    if (!["assign", "incdec", "call", "new"].includes(e.k)) fail(line, "not a statement", "notstatement");
    want(";");
    return { k: "expr", e, line };
  }
  function forStatement(line) {
    want("(");
    let init = [];
    if (!is(";")) {
      const d = localDecl();
      if (d) {
        if (is(":", 1)) { const name = ident(); p++; const e = expr(); want(")"); return { k: "foreach", type: d.type, name, final: d.final, e, body: statement(), line }; }
        init = [declarators(d)];
      } else do init.push({ k: "expr", e: expr(), line }); while (eat(","));
    }
    want(";");
    const c = is(";") ? null : expr();
    want(";");
    const update = [];
    if (!is(")")) do update.push({ k: "expr", e: expr(), line }); while (eat(","));
    want(")");
    return { k: "for", init, c, update, body: statement(), line };
  }
  function tryStatement(line) {
    const res = [], catches = [];
    if (eat("(")) {
      do { if (is(")")) break; const l = cur().line, d = localDecl(); if (d) { const name = ident(); want("="); res.push({ name, type: d.type, init: expr(), line: l }); } else res.push({ name: null, init: expr(), line: l }); } while (eat(";"));
      want(")");
    }
    const body = block();
    while (is("catch")) {
      const l = cur().line, types = [];
      p++; want("("); modifiers();
      do types.push(type()); while (eat("|"));
      const name = ident();
      want(")");
      catches.push({ types, name, body: block(), line: l });
    }
    const fin = eat("finally") ? block() : null;
    if (!catches.length && !fin && !res.length) fail(line, "'try' without 'catch', 'finally' or resource declarations");
    return { k: "try", res, body, catches, fin, line };
  }
  function switchExpr() {
    const line = cur().line;
    want("switch"); want("(");
    const e = expr(), cases = [];
    want(")"); want("{");
    while (!eat("}")) {
      const c = { labels: [], isDefault: false, body: [], line: cur().line, arrow: false };
      if (eat("default")) c.isDefault = true;
      else { want("case"); do { if (eat("default")) c.isDefault = true; else c.labels.push(ternary()); } while (eat(",")); }
      if (eat("->")) {
        c.arrow = true;
        const l = cur().line;
        if (is("{")) c.body = [block()]; else if (is("throw")) c.body = [statement()]; else { const v = expr(); want(";"); c.body = [{ k: "arrowvalue", e: v, line: l }]; }
      } else { want(":"); while (!is("case") && !is("default") && !is("}")) c.body.push(statement()); }
      cases.push(c);
    }
    return { k: "switchx", e, cases, line };
  }

  // ---- expressions
  function args() { want("("); const list = []; if (!is(")")) do list.push(expr()); while (eat(",")); want(")"); return list; }
  function arrayInit(ty) {
    const line = cur().line, items = [], el = ty && { ...ty, dims: ty.dims - 1 };
    want("{");
    while (!is("}")) { items.push(is("{") ? arrayInit(el) : expr()); if (!eat(",")) break; }
    want("}");
    return { k: "arrayinit", type: ty, items, line };
  }
  function lambdaAhead() {
    if (cur().t === "id" && is("->", 1)) return true;
    if (!is("(")) return false;
    let depth = 0, n = 0;
    for (; peek(n).t !== "end"; n++) { if (is("(", n)) depth++; else if (is(")", n) && --depth === 0) return is("->", n + 1); }
    return false;
  }
  function expr() {
    const line = cur().line;
    if (lambdaAhead()) {
      let ps;
      if (cur().t === "id") ps = [{ name: ident(), type: null, line }];
      else if (is(")", 1) || (peek().t === "id" && (is(",", 2) || is(")", 2)))) { want("("); ps = []; while (!is(")")) { ps.push({ name: ident(), type: null, line }); if (!eat(",")) break; } want(")"); } else ps = params();
      want("->");
      return { k: "lambda", params: ps, body: is("{") ? block() : expr(), line };
    }
    const a = ternary(), [op, n] = binop();
    if (ASSIGN.has(op)) { p += n; return { k: "assign", op, a, b: expr(), line }; }
    return a;
  }
  function ternary() {
    const c = binary(0);
    if (!is("?")) return c;
    const line = cur().line;
    p++;
    const a = lambdaAhead() ? expr() : ternary();
    want(":");
    return { k: "cond", c, a, b: lambdaAhead() ? expr() : ternary(), line };
  }
  function binary(level) {
    if (level === BINARY.length) return unary();
    let a = binary(level + 1);
    for (;;) {
      const [op, n] = binop(), line = cur().line;
      if (!BINARY[level].includes(op)) return a;
      p += n;
      if (op === "instanceof") { eat("final"); const ty = type(); a = { k: "instanceof", e: a, type: ty, bind: cur().t === "id" ? ident() : null, line }; } else a = { k: "binary", op, a, b: binary(level + 1), line };
    }
  }
  function unary() {
    const line = cur().line;
    for (const op of ["++", "--"]) if (eat(op)) return { k: "incdec", op, prefix: true, e: unary(), line };
    if (is("-") && peek().t === "num") { p++; const k = cur(); if (!is(".", 1)) { p++; return postfix({ k: "lit", type: k.type, v: -k.v, line }); } p--; }
    for (const op of ["+", "-", "!", "~"]) if (eat(op)) return { k: "unary", op, e: unary(), line };
    if (is("(")) {
      const cast = attempt(() => {
        p++;
        const ty = type(), more = [];
        while (eat("&")) more.push(type());
        if (!eat(")")) return null;
        const k = cur(), prim = PRIMS.has(ty.name) && !ty.dims;
        return prim || k.t === "id" || k.t === "num" || k.t === "str" || k.t === "char" || is("(") || is("!") || is("~") || ["this", "super", "new", "true", "false", "null", "switch"].some((v) => is(v)) ? { ty } : null;
      });
      if (cast) return { k: "cast", type: cast.ty, e: lambdaAhead() ? expr() : unary(), line };
    }
    return postfix(primary());
  }
  function primary() {
    const k = cur(), line = k.line;
    if (k.t === "num") { if (k.type === "int" && k.v === 2147483648) fail(line, "integer number too large", "toolarge"); p++; return { k: "lit", type: k.type, v: k.v, line }; }
    if (k.t === "str") { p++; return { k: "lit", type: "String", v: k.v, line }; }
    if (k.t === "char") { p++; return { k: "lit", type: "char", v: k.v, line }; }
    if (is("true") || is("false")) { p++; return { k: "lit", type: "boolean", v: k.v === "true", line }; }
    if (eat("null")) return { k: "lit", type: "null", v: null, line };
    if (eat("(")) { const e = expr(); want(")"); return { k: "paren", e, line }; }
    if (eat("this")) return { k: "this", line };
    if (is("super")) {
      p++;
      if (eat("::")) return { k: "mref", e: { k: "super", line }, name: ident(), line };
      want(".");
      const name = ident();
      return is("(") ? { k: "call", e: { k: "super", line }, name, args: args(), line } : { k: "select", e: { k: "super", line }, name, line };
    }
    if (is("switch")) return switchExpr();
    if (is("new")) return creation(null);
    if (k.t === "key" && (PRIMS.has(k.v) || k.v === "void")) {
      const ty = type();
      if (eat("::")) { want("new"); return { k: "mref", type: ty, name: "new", line }; }
      want("."); want("class");
      return { k: "classlit", type: ty, line };
    }
    if (k.t === "id") {
      // List<String>::new, int[]::new, String[].class: a type that cannot be a name
      const ref = attempt(() => { const ty = type(); if (!ty.args && !ty.dims) return null; return eat("::") ? { k: "mref", type: ty, name: eat("new") ? "new" : ident(), line } : ty.dims && eat(".") && eat("class") ? { k: "classlit", type: ty, line } : null; });
      if (ref) return ref;
      p++;
      return is("(") ? { k: "call", e: null, name: k.v, args: args(), line } : { k: "name", name: k.v, line };
    }
    return fail(line, k.t === "end" ? "reached end of file while parsing" : "illegal start of expression");
  }
  function creation(outer) {
    const line = cur().line;
    want("new");
    const ty = type({ arrays: false });
    if (is("[")) {
      const sizes = [];
      let n = 0;
      while (is("[")) { p++; if (eat("]")) n++; else { sizes.push(expr()); want("]"); n++; } }
      const full = { ...ty, dims: n };
      if (is("{")) { if (sizes.length) fail(line, "array creation with both dimension expression and initialization is illegal"); return { ...arrayInit(full), line }; }
      if (!sizes.length) fail(line, "array dimension missing");
      return { k: "newarray", type: full, sizes, line };
    }
    const e = { k: "new", type: ty, outer, args: args(), body: null, line };
    if (is("{")) { e.body = { k: "class", kind: "class", name: "", mods: new Set(), line, tparams: [], ext: null, impl: [], members: [], constants: [] }; classBody(e.body); }
    return e;
  }
  function postfix(e) {
    for (;;) {
      const line = cur().line;
      if (eat(".")) {
        if (is("new")) { e = creation(e); continue; }
        if (eat("class")) { e = { k: "classlit", name: e, line }; continue; }
        if (eat("this")) { e = { k: "this", of: e, line }; continue; }
        if (is("super")) { p++; want("."); const name = ident(); e = { k: "call", e: { k: "super", of: e, line }, name, args: args(), line }; continue; }
        const targs = is("<") ? typeArgs() : null, name = ident();
        e = is("(") ? { k: "call", e, name, targs, args: args(), line } : { k: "select", e, name, line };
      } else if (is("[")) { p++; const i = expr(); want("]"); e = { k: "index", e, i, line }; } else if (is("++") || is("--")) { e = { k: "incdec", op: toks[p++].v, prefix: false, e, line }; } else if (eat("::")) e = { k: "mref", e, name: eat("new") ? "new" : ident(), line };
      else return e;
    }
  }

  const unit = { imports: [], classes: [], pkgs: [] };
  let pkg = "";
  while (cur().t !== "end") {
    if (eat(";")) continue;
    if (eat("package")) { let n = ident(); while (eat(".")) n += `.${ident()}`; want(";"); pkg = n; continue; }
    if (eat("import")) { const line = last(); eat("static"); let n = ident(); while (eat(".")) n += `.${eat("*") ? "*" : ident()}`; want(";"); unit.imports.push({ name: n, line }); continue; }
    const mods = modifiers();
    if (!classAhead()) fail(cur().line, "class, interface, enum, or record expected");
    unit.classes.push(Object.assign(classDecl(mods), { pkg }));
  }
  return unit;
}
