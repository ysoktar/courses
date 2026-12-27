// Tokens → a tree with types. Finds the mistakes a compiler finds, in the words of gcc.
import { Diagnostics, Preprocessor, Stop, bytes } from "./lex.js";
import { HOME } from "./headers.js";
import { T, arr, big, cls, common, fit, fun, isAgg, isInt, isNum, isPtr, isScalar, isVla, plain, promote, ptr, quoted, same, show, withConst } from "./types.js";
import { SPEC } from "../sys/format.js";

const BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]], ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="]);
const TYPEWORD = new Set("void char short int long float double signed unsigned _Bool struct union enum const volatile restrict typedef extern static auto register inline".split(" "));
/** The distance gcc uses: a change of case costs half a change. */
function distance(a, b) { let p = [...Array(b.length + 1).keys()].map((x) => x * 2); for (let i = 1; i <= a.length; i++) { const r = [i * 2]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 2, r[j - 1] + 2, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 1 : 2)); p = r; } return p[b.length]; }
const near = (t) => (t.k === "eof" ? "at end of input" : t.k === "num" ? "before numeric constant" : t.k === "chr" ? "before character constant" : t.k === "str" ? "before string constant" : t.k === "op" ? `before ‘${t.v}’ token` : `before ‘${t.v}’`);

export class Parser {
  constructor(toks, diag, { wall = false } = {}) {
    this.toks = toks; this.i = 0; this.diag = diag; this.wall = wall; this.scopes = [new Map()]; this.tags = [new Map()]; this.globals = []; this.funcs = []; this.strings = []; this.fn = null; this.loops = []; this.undeclared = new Set(); this.anon = 0;
    const l = toks.at(-1) ?? { file: "", line: 1, col: 1 }; this.eof = { k: "eof", v: "", file: l.file, line: l.line, col: l.col + String(l.v ?? "").length - 1 };
  }
  // ------------------------------------------------------------ tokens
  get t() { return this.toks[this.i] ?? this.eof; }
  peek(n = 1) { return this.toks[this.i + n] ?? this.eof; }
  next() { return this.toks[this.i++] ?? this.eof; }
  is(v) { const { t } = this; return t.v === v && t.k !== "str" && t.k !== "chr"; }
  take(v) { return this.is(v) && this.next(); }
  need(v, what = `‘${v}’`) {
    if (this.is(v)) return this.next();
    const { t } = this, prev = this.toks[this.i - 1], after = prev && (v === ";" || v === "," || v === ")") && prev.line <= t.line ? { ...prev, col: prev.col + String(prev.v).length, v: "" } : t;
    if (t.k === "eof") return this.diag.fatal(t, `expected ${v === "}" ? "declaration or statement" : what} at end of input`);
    return this.diag.fatal([";", ")", "]", ",", ":"].includes(v) && what === `‘${v}’` ? after : t, `expected ${what} ${near(t)}`);
  }
  error(at, text) { this.diag.error(at, text); }
  warn(at, text, flag, always = true) { if (always || this.wall) this.diag.add("warning", at, flag === "enabled by default" ? text : `${text} [${flag}]`); }
  // ------------------------------------------------------------ names
  find(n) { for (let i = this.scopes.length - 1; i >= 0; i--) { const s = this.scopes[i].get(n); if (s) return s; } return null; }
  tag(n) { for (let i = this.tags.length - 1; i >= 0; i--) { const s = this.tags[i].get(n); if (s) return s; } return null; }
  open() { this.scopes.push(new Map()); this.tags.push(new Map()); }
  shut() { const s = this.scopes.pop(); this.tags.pop(); for (const v of [...s.values()].reverse()) if (v.kind === "var" && !v.used && !v.param && !v.at.sys && v.storage !== "extern") this.warn(v.at, `${v.set ? "variable" : "unused variable"} ‘${v.name}’${v.set ? " set but not used" : ""}`, v.set ? "-Wunused-but-set-variable" : "-Wunused-variable", false); return s; }
  local(name, ty, at, more = {}) { // a place in the frame of the function
    const s = { name, kind: "var", ty, at, local: true, ...more }, { fn } = this; s.off = this.room(isVla(ty) ? T.long : ty); fn.vars.push(s); return s;
  }
  room(ty) { const { fn } = this, al = Math.max(ty.align, ty.k === "array" && ty.size >= 16 ? 16 : 1); const off = Math.ceil(fn.size / al) * al; fn.size = off + Math.max(1, ty.size); return off; }
  isType(t = this.t) { if (t.k === "kw") return TYPEWORD.has(t.v); return t.k === "id" && this.find(t.v)?.kind === "typedef"; }

  // ------------------------------------------------------------ declarations
  spec() {
    const at = this.t, n = {}, q = {}; let storage = null, ty = null, any = false;
    for (;;) {
      const { t } = this;
      if (t.k === "id") { if (ty || Object.keys(n).length) break; const s = this.find(t.v); if (s?.kind !== "typedef") break; this.next(); ty = { ...s.ty, alias: s.ty.k === "ptr" || s.ty.k === "array" || s.ty.k === "func" ? undefined : t.v, ...(isAgg(s.ty) ? { self: s.ty.self ?? s.ty } : {}) }; if (s.ty.k === "array") ty = s.ty; any = true; continue; }
      if (t.k !== "kw" || !TYPEWORD.has(t.v)) break;
      this.next(); any = true;
      switch (t.v) {
        case "typedef": case "extern": case "static": case "auto": case "register": if (storage && storage !== t.v) this.error(t, "multiple storage classes in declaration specifiers"); storage = t.v; break;
        case "inline": case "restrict": break; case "const": case "volatile": q[t.v] = true; break;
        case "struct": case "union": ty = this.struct(t); break; case "enum": ty = this.enumeration(); break;
        default: if (ty) this.error(t, "two or more data types in declaration specifiers"); n[t.v] = (n[t.v] ?? 0) + 1;
      }
    }
    if (!any) return null;
    if (!ty) {
      const u = n.unsigned;
      if (n.void) ty = T.void; else if (n._Bool) ty = T.bool; else if (n.char) ty = u ? T.uchar : n.signed ? T.schar : T.char; else if (n.float) ty = T.float; else if (n.double) ty = n.long ? T.ldouble : T.double; else if (n.short) ty = u ? T.ushort : T.short; else if (n.long > 1) ty = u ? T.ullong : T.llong; else if (n.long) ty = u ? T.ulong : T.long; else if (u) ty = T.uint; else if (n.int || n.signed) ty = T.int; else { this.warn(at, "type defaults to ‘int’ in declaration", "-Wimplicit-int"); ty = T.int; }
    }
    if (q.const) ty = withConst(ty);
    return { ty, storage, at };
  }
  struct(kw) {
    const name = this.t.k === "id" ? this.next() : null; let ty = name && (this.is("{") || (this.is(";") && this.tags.length > 1) ? this.tags.at(-1).get(name.v) : this.tag(name.v));
    if (!ty) { ty = { k: kw.v, name: `${kw.v} ${name ? name.v : "<anonymous>"}`, fields: null, size: 0, align: 1, tag: name?.v ?? null }; if (name) this.tags.at(-1).set(name.v, ty); } else if (ty.k !== kw.v) this.error(name, `‘${name.v}’ defined as wrong kind of tag`);
    if (!this.take("{")) { if (!name) this.diag.fatal(this.t, `expected identifier or ‘{’ ${near(this.t)}`); return ty; }
    if (ty.fields) this.error(name, `redefinition of ‘${ty.name}’`);
    const fields = []; let off = 0, bit = 0, align = 1; const union = kw.v === "union";
    const put = (f) => {
      if (f.name && fields.some((x) => x.name === f.name)) this.error(f.at, `duplicate member ‘${f.name}’`);
      align = Math.max(align, f.width === 0 ? 1 : f.ty.align);
      if (union) { f.off = 0; if (f.width !== undefined) f.bit = 0; off = Math.max(off, f.ty.size); } else if (f.width !== undefined) {
        const w = f.ty.size * 8; if (!f.width) { bit = Math.ceil(bit / w) * w; off = Math.ceil(bit / 8); return; }
        if (Math.floor(bit / w) !== Math.floor((bit + f.width - 1) / w)) bit = Math.ceil(bit / w) * w;
        f.off = Math.floor(bit / w) * f.ty.size; f.bit = bit % w; bit += f.width; off = Math.ceil(bit / 8);
      } else { off = Math.ceil(off / f.ty.align) * f.ty.align; f.off = off; off += f.ty.size; bit = off * 8; }
      if (f.name || isAgg(f.ty)) fields.push(f);
    };
    while (!this.is("}")) {
      if (this.t.k === "eof") this.need("}");
      const s = this.spec(); if (!s) this.diag.fatal(this.t, this.t.k === "id" && this.peek().k === "id" ? `unknown type name ‘${this.t.v}’` : `expected specifier-qualifier-list ${near(this.t)}`);
      if (this.is(";") && isAgg(s.ty)) { put({ name: null, ty: s.ty, at: s.at }); this.next(); continue; }
      do {
        let d = { ty: s.ty, name: null, at: this.t }; if (!this.is(":")) d = this.declarator(s.ty);
        const f = { name: d.name, ty: d.ty, at: d.at }; if (this.take(":")) f.width = Number(this.constant("bit-field width"));
        if (d.ty.k === "func") this.error(d.at, `field ‘${d.name}’ declared as a function`); else if (isAgg(d.ty) && !(d.ty.self ?? d.ty).fields) { this.error(d.at, `field ‘${d.name}’ has incomplete type`); continue; }
        put(f);
      } while (this.take(","));
      this.need(";", "‘,’, ‘;’ or ‘}’"); // before the next member
    }
    this.next(); ty.fields = fields; ty.align = align; ty.size = Math.ceil(off / align) * align; return ty;
  }
  enumeration() {
    const name = this.t.k === "id" ? this.next() : null, ty = (name && this.tag(name.v)) || { ...T.uint, enum: true, name: `enum ${name?.v ?? "<anonymous>"}`, values: new Map() };
    if (name) this.tags.at(-1).set(name.v, ty);
    if (!this.take("{")) return ty;
    let v = 0;
    while (!this.is("}")) { const n = this.t; if (n.k !== "id") this.diag.fatal(n, `expected identifier ${near(n)}`); this.next(); if (this.take("=")) v = Number(this.constant("enumerator value")); if (this.scopes.at(-1).has(n.v)) this.error(n, `redeclaration of enumerator ‘${n.v}’`); this.scopes.at(-1).set(n.v, { name: n.v, kind: "enum", v, ty: T.int, at: n, used: true }); ty.values.set(v, n.v); v++; if (!this.take(",")) break; }
    this.need("}", "‘,’ or ‘}’"); return ty;
  }
  /** → { name, ty, at, params }; ty from the base inwards: int *(*f[3])(int) */
  declarator(base, abstract = false) {
    let ty = base; const at0 = this.t;
    while (this.take("*")) { ty = ptr(ty); for (;;) { if (this.take("const")) ty = { ...ty, const: true }; else if (!this.take("restrict") && !this.take("volatile")) break; } }
    let name = null, at = at0, inner = null, params = null;
    if (this.is("(") && !(abstract && (this.isType(this.peek()) || this.peek().v === ")"))) { this.next(); inner = this.i; this.skip(); this.need(")"); } else if (this.t.k === "id") { at = this.next(); name = at.v; } else if (!abstract) this.diag.fatal(this.t, `expected identifier or ‘(’ ${near(this.t)}`);
    const suffix = (t) => {
      if (this.take("(")) { const p = this.params(); params ??= p; const r = suffix(t); if (r.k === "array") this.error(at, `‘${name}’ declared as function returning an array`); return fun(r, p.map((x) => x.ty), p.variadic, p.old); }
      if (this.is("[")) {
        const b = this.next(); while (["static", "const", "restrict"].includes(this.t.v)) this.next();
        let n = null, vla = null;
        if (!this.is("]")) { const e = this.rvalue(this.assign()); if (!isInt(e.ty)) { this.error(at, `size of array ‘${name ?? ""}’ has non-integer type`); n = 1; } else { const v = this.fold(e); if (v !== null) { n = Number(v); if (n < 0) { this.error(at, `size of array ‘${name}’ is negative`); n = 1; } } else if (this.fn || this.inParams) vla = { e, sym: null }; else { this.error(at, `variably modified ‘${name}’ at file scope`); n = 1; } } }
        this.need("]"); const r = suffix(t);
        if (r.k === "array" && r.n == null && !r.vla) { this.error(b, `array type has incomplete element type ${quoted(r)}`); return arr(arr(r.of, 1), n, vla); } if (r.k === "void") this.error(at, `declaration of ‘${name}’ as array of voids`);
        return arr(r, n, vla);
      }
      return t;
    };
    ty = suffix(ty);
    if (inner !== null) { const end = this.i; this.i = inner; const d = this.declarator(ty, abstract); this.i = end; return { ...d, params: d.params ?? params }; }
    return { name, ty, at, params };
  }
  skip() { for (let d = 0; this.t.k !== "eof"; this.next()) { if (this.is("(")) d++; else if (this.is(")") && d-- === 0) return; } }
  params() {
    const list = []; list.variadic = false;
    if (this.take(")")) { list.old = true; return list; }
    if (this.is("void") && this.peek().v === ")") { this.next(); this.next(); return list; }
    const was = this.inParams; this.inParams = true; this.open(); this.scopes.at(-1).params = true;
    do {
      if (this.take("...")) { list.variadic = true; break; }
      const s = this.spec(); if (!s) this.diag.fatal(this.t, this.t.k === "id" ? `unknown type name ‘${this.t.v}’` : `expected declaration specifiers or ‘...’ ${near(this.t)}`);
      const d = this.declarator(s.ty, true); let { ty } = d; const written = ty; if (ty.k === "array") ty = ptr(ty.of); else if (ty.k === "func") ty = ptr(ty);
      const p = { name: d.name, ty, at: d.at, written }; if (d.name && list.some((x) => x.name === d.name)) this.error(d.at, `redefinition of parameter ‘${d.name}’`); list.push(p); if (d.name) this.scopes.at(-1).set(d.name, { ...p, kind: "var", used: true, dummy: true });
    } while (this.take(","));
    this.scopes.pop(); this.tags.pop(); this.inParams = was; this.need(")", "‘;’, ‘,’ or ‘)’"); return list;
  }
  typeName() { const s = this.spec(); if (!s) this.diag.fatal(this.t, `expected type name ${near(this.t)}`); return this.is(")") ? s.ty : this.declarator(s.ty, true).ty; }

  /** Even after an error that stops the parser gcc still says which variables were of no use. */
  program() { try { return this.units(); } catch (e) { if (e instanceof Stop && !this.diag.late && this.diag.list.filter((d) => d.kind === "error").length < 15) while (this.scopes.length > 1) this.shut(); throw e; } }
  units() {
    while (this.t.k !== "eof") {
      if (this.take(";")) continue;
      const start = this.t, s = this.spec();
      if (!s) { if (start.k === "id" && this.peek().v === "(" ) { this.warn(start, "return type defaults to ‘int’", "-Wimplicit-int"); this.define({ ty: T.int, storage: null, at: start }); continue; } this.diag.fatal(start, start.k === "id" && (this.peek().k === "id" || this.peek().v === "*") ? `unknown type name ‘${start.v}’` : start.k === "id" ? `expected ‘=’, ‘,’, ‘;’, ‘asm’ or ‘__attribute__’ ${near(this.peek())}` : `expected identifier or ‘(’ ${near(start)}`); }
      if (this.take(";")) continue;
      this.define(s);
    }
    this.shut();
    for (const s of this.globals) if (s.ty.k === "array" && s.ty.n == null) { s.ty = arr(s.ty.of, 1); if (s.storage !== "extern") this.warn(s.at, `array ‘${s.name}’ assumed to have one element`, "enabled by default"); }
    return { globals: this.globals, funcs: this.funcs, strings: this.strings };
  }
  define(s) {
    for (let first = true; ; first = false) {
      const d = this.declarator(s.ty);
      if (first && d.ty.k === "func" && this.is("{") && s.storage !== "typedef") { this.func(s, d); return; }
      this.declare(s, d);
      if (this.take(",")) continue;
      if (this.is("{") || (this.t.k !== "eof" && !this.is(";") && d.ty.k === "func")) this.need(";", "‘=’, ‘,’, ‘;’, ‘asm’ or ‘__attribute__’");
      this.need(";", d.init ? "‘,’ or ‘;’" : "‘=’, ‘,’, ‘;’, ‘asm’ or ‘__attribute__’"); return;
    }
  }
  /** One name of a declaration. Inside functions it returns the statement that initializes it. */
  declare(s, d) {
    const scope = this.scopes.at(-1), { name, at } = d, old = scope.get(name); let { ty } = d;
    if (s.storage === "typedef") { scope.set(name, { name, kind: "typedef", ty, at, used: true }); return null; }
    if (ty.k === "func") { this.function(name, ty, at, s.storage); return null; }
    if (ty.k === "void") { this.error(at, `variable or field ‘${name}’ declared void`); ty = T.int; }
    const inFn = Boolean(this.fn); let sym;
    if (inFn && s.storage !== "static" && s.storage !== "extern") {
      if (old && !old.dummy) this.error(at, old.param ? `‘${name}’ redeclared as different kind of symbol` : same(old.ty, ty) ? `redeclaration of ‘${name}’ with no linkage` : `conflicting types for ‘${name}’; have ${quoted(ty)}`);
      const pre = this.vla(ty);
      sym = this.local(name, ty, at, { register: s.storage === "register" }); scope.set(name, sym); this.block?.syms.push(sym);
      let init = null; if (this.take("=")) { if (isVla(ty)) this.error(this.t, "variable-sized object may not be initialized except with an empty initializer"); d.init = true; init = this.initializer(sym, at); if (sym.ty !== ty) { sym.off = this.room(sym.ty); } } else if (ty.k === "array" && ty.n == null && !isVla(ty)) { this.error(at, `array size missing in ‘${name}’`); sym.ty = arr(ty.of, 1); }
      if (isAgg(ty) && !(ty.self ?? ty).fields) this.error(at, `storage size of ‘${name}’ isn’t known`);
      return { k: "decl", sym, init, pre, at };
    }
    if (old && old.global && !inFn) {
      if (!same(old.ty, ty)) this.error(at, `conflicting types for ‘${name}’; have ${quoted(ty)}`); sym = old; if (ty.n != null) sym.ty = ty; if (s.storage !== "extern") sym.storage = s.storage;
    } else {
      if (old && !old.dummy && !(s.storage === "extern")) this.error(at, `redeclaration of ‘${name}’ with no linkage`);
      sym = (s.storage === "extern" && this.globals.find((g) => g.name === name && !g.static)) || { name, kind: "var", ty, at, global: true, storage: s.storage, static: inFn && s.storage === "static" ? this.fn.name : null, used: !inFn };
      if (!this.globals.includes(sym)) this.globals.push(sym); scope.set(name, sym); if (inFn) this.block?.syms.push(sym);
    }
    if (this.take("=")) { d.init = true; if (sym.init) this.error(at, `redefinition of ‘${name}’`); sym.storage = sym.storage === "extern" ? null : sym.storage; sym.init = this.initializer(sym, at, true); } else if (inFn && ty.k === "array" && ty.n == null && s.storage !== "extern") this.error(at, `array size missing in ‘${name}’`);
    if (isAgg(ty) && !(ty.self ?? ty).fields && s.storage !== "extern") this.error(at, `storage size of ‘${name}’ isn’t known`);
    return null;
  }
  /** Variable array sizes are worked out once, where the declaration stands. */
  vla(ty) { const list = []; for (let t = ty; t.k === "array" || t.k === "ptr"; t = t.of ?? t.to) if (t.vla && !t.vla.sym) { t.vla.sym = this.local(`<n${this.anon++}>`, T.ulong, this.t, { hidden: true, used: true }); list.push({ sym: t.vla.sym, e: this.cast(t.vla.e, T.ulong) }); } return list; }
  function(name, ty, at, storage) {
    const old = this.scopes[0].get(name);
    if (old) { if (old.kind !== "func") this.error(at, `‘${name}’ redeclared as different kind of symbol`); else if (!same(old.ty, ty)) { this.error(at, `conflicting types for ‘${name}’; have ${quoted(ty)}`); } else if (old.ty.old && !ty.old) old.ty = ty; if (this.scopes.length > 1) this.scopes.at(-1).set(name, old); return old; }
    const f = { name, kind: "func", ty, at, storage, used: true, lib: Boolean(at.sys) }; this.scopes[0].set(name, f); return f;
  }
  func(s, d) {
    const sym = this.function(d.name, d.ty, d.at, s.storage); this.diag.fn = d.name;
    if (sym.body) this.error(d.at, `redefinition of ‘${d.name}’`);
    const fn = this.fn = { name: d.name, sym, ty: d.ty, at: d.at, size: 0, vars: [], params: [], labels: new Map(), gotos: [] }; sym.body = fn; sym.lib = false; this.undeclared.clear(); this.open(); const pre = [];
    for (const p of d.params ?? []) { if (!p.name) { this.error(p.at, "parameter name omitted"); continue; } const v = this.local(p.name, p.ty, p.at, { param: true, written: p.written }); fn.params.push(v); this.scopes.at(-1).set(p.name, v); }
    for (const [i, v] of fn.params.entries()) { const w = d.params[i].written; if (w.k === "array") { for (let t = w.of; t.k === "array"; t = t.of) if (t.vla && !t.vla.sym) { this.resolve(t.vla); } pre.push(...this.vla(v.ty)); } }
    fn.va = d.ty.variadic; fn.body = this.compound(true); fn.pre = pre; this.shut();
    for (const g of fn.gotos) if (!fn.labels.has(g.v)) this.error(g, `label ‘${g.v}’ used but not defined`);
    if (d.ty.ret.k !== "void" && d.name !== "main" && !ends(fn.body)) this.warn({ ...this.toks[this.i - 1] }, "control reaches end of non-void function", "-Wreturn-type", false);
    this.funcs.push(fn); this.fn = null; this.diag.fn = null;
  }
  /** int a[][n]: the n of the parameter list becomes the parameter itself. */
  resolve(v) { const go = (e) => { if (!e || typeof e !== "object") return; if (e.k === "var" && e.sym.dummy) e.sym = this.find(e.sym.name) ?? e.sym; for (const x of Object.values(e)) if (x && typeof x === "object" && x.k && x !== e.ty) go(x); }; go(v.e); }

  // ------------------------------------------------------------ initializers
  /** → list of { off, ty, e, field }: what is stored where; everything else becomes 0. */
  initializer(sym, at, fixed = false) {
    const list = []; let ty = sym.ty;
    const store = (off, t, e, a, field = null) => { e = this.convert(e, t, a, "initialization"); if (fixed && !this.steady(e)) this.error(a, "initializer element is not constant"); list.push({ off, ty: t, e, field }); };
    const string = (t) => t.k === "array" && isInt(t.of) && t.of.size === 1 && this.t.k === "str";
    const text = (off, t, a) => { const s = this.stringToken(); let b = [...s, 0]; if (t.n != null && b.length > t.n) { if (s.length > t.n) this.warn(a, `initializer-string for array of ‘${show(t.of)}’ is too long`, "enabled by default"); b = b.slice(0, t.n); } list.push({ off, bytes: b }); return t.n == null ? arr(t.of, b.length) : t; };
    const fill = (t, off, braced, field = null) => { // one object; braced: its own { } was opened
      const a = this.t;
      if (string(t)) return text(off, t, a);
      if (t.k === "array") {
        let i = 0, max = 0;
        while (!this.is("}") && this.t.k !== "eof") {
          if (braced && this.take("[")) { i = Number(this.constant("array index")); this.need("]"); this.take("="); }
          if (t.n != null && i >= t.n) { if (!braced) break; if (i === t.n) this.warn(this.t, "excess elements in array initializer", "enabled by default"); this.item(); i++; } else { one(t.of, off + i * t.of.size); i++; max = Math.max(max, i); }
          if (!braced && t.n != null && i >= t.n) break;
          if (!this.is(",") || this.peek().v === "}") break;
          if (!braced && this.peek().v === "[") break;
          this.next();
        }
        return t.n == null ? arr(t.of, max) : t;
      }
      if (isAgg(t)) {
        const { fields } = t.self ?? t; let i = 0;
        if (!fields) return t;
        while (!this.is("}") && this.t.k !== "eof") {
          if (braced && this.is(".")) { this.next(); const n = this.next(), p = this.member(t, n.v); if (!p) { this.error(n, `‘${show(t)}’ has no member named ‘${n.v}’`); return t; } this.take("="); one(p.field.ty, off + p.off, p.field); i = fields.indexOf(p.field) + 1; } else { if (i >= fields.length) { if (!braced) break; this.warn(this.t, `excess elements in ${t.k} initializer`, "enabled by default"); this.item(); } else { one(fields[i].ty, off + fields[i].off, fields[i]); i = t.k === "union" ? fields.length : i + 1; } }
          if (!braced && i >= fields.length) break;
          if (!this.is(",") || this.peek().v === "}") break;
          if (!braced && this.peek().v === ".") break;
          this.next();
        }
        return t;
      }
      store(off, t, this.assign(), a, field); return t;
    };
    const one = (t, off, field = null) => {
      if (this.is("{")) { const b = this.next(); if (isScalar(t) && this.is("}")) { this.error(b, "empty scalar initializer"); this.next(); return t; } const r = fill(t, off, true, field); this.take(","); if (!this.is("}") && isScalar(t)) { this.warn(this.t, "excess elements in scalar initializer", "enabled by default"); while (!this.is("}") && this.t.k !== "eof") { this.item(); this.take(","); } } this.need("}", "‘}’"); return r; }
      if (isAgg(t)) { const { i } = this, a = this.t, had = this.diag.list.length; const e = this.rvalue(this.assign()); if (isAgg(e.ty)) { store(off, t, e, a); return t; } this.i = i; this.diag.list.length = had; }
      return fill(t, off, false, field);
    };
    if (ty.k === "array" && !this.is("{") && !string(ty)) { this.error(this.t, "invalid initializer"); this.assign(); return []; }
    const r = one(ty, 0); if (r !== ty && ty.k === "array") { sym.ty = r; ty = r; }
    return { list, zero: ty.k === "array" || isAgg(ty) };
  }
  item() { if (this.is("{")) { let d = 0; do { if (this.is("{")) d++; if (this.is("}")) d--; this.next(); } while (d && this.t.k !== "eof"); } else this.assign(); }
  /** Known before the program runs: numbers and addresses of global things. */
  steady(e) {
    switch (e.k) { case "num": case "str": return true; case "cast": case "decay": case "un": return this.steady(e.e); case "addr": return this.fixedPlace(e.e); case "bin": case "logic": return this.steady(e.a) && this.steady(e.b); case "cond": return this.steady(e.c) && this.steady(e.a) && this.steady(e.b); case "var": return e.ty.k === "array" ? Boolean(e.sym.global) : e.sym.kind === "func"; default: return false; }
  }
  fixedPlace(e) { return e.k === "var" ? Boolean(e.sym.global) || e.sym.kind === "func" : e.k === "member" ? this.fixedPlace(e.e) : e.k === "deref" ? this.steady(e.e) : e.k === "str" || (e.k === "literal" && !this.fn); }

  // ------------------------------------------------------------ statements
  compound(outer = false) {
    const at = this.need("{"), was = this.block, b = this.block = { k: "block", list: [], syms: [], at }; if (!outer) this.open();
    while (!this.is("}")) { if (this.t.k === "eof") this.need("}"); b.list.push(this.item_()); }
    b.end = this.next(); if (!outer) this.shut(); this.block = was; return b;
  }
  item_() {
    const { t } = this;
    if (this.isType() && !(t.k === "id" && this.peek().v === ":")) {
      const s = this.spec(), list = []; if (this.take(";")) return { k: "empty", at: t };
      for (;;) { const d = this.declarator(s.ty); if (this.is("{") && d.ty.k === "func") this.diag.fatal(this.t, "nested functions are not supported here"); const r = this.declare(s, d); if (r) list.push(r); if (this.take(",")) continue; this.need(";", d.init ? "‘,’ or ‘;’" : "‘=’, ‘,’, ‘;’, ‘asm’ or ‘__attribute__’"); break; }
      return { k: "decls", list, at: t };
    }
    if (t.k === "id" && (this.peek().k === "id" || (this.peek().v === "*" && this.peek(2).k === "id" && [";", "=", ","].includes(this.peek(3).v))) && !this.find(t.v)) this.diag.fatal(t, `unknown type name ‘${t.v}’`);
    return this.statement();
  }
  cond(what) { this.need("("); const { t } = this, e = this.expr(); if (e.k === "assign" && !e.paren && what !== "switch") this.warn(t, "suggest parentheses around assignment used as truth value", "-Wparentheses", false); if (!isScalar(this.rvalue(e).ty) && e.ty.k !== "error") this.error(t, e.ty.k === "void" ? "void value not ignored as it ought to be" : "used struct type value where scalar is required"); this.need(")"); return this.rvalue(e); }
  body() { const s = this.isType() ? this.diag.fatal(this.t, `expected expression ${near(this.t)}`) : this.statement(); return s; }
  statement() {
    const at = this.t;
    if (this.is("{")) return this.compound();
    if (this.take(";")) return { k: "empty", at };
    if (at.k === "id" && this.peek().v === ":") { this.next(); this.next(); if (this.fn.labels.has(at.v)) this.error(at, `duplicate label ‘${at.v}’`); this.fn.labels.set(at.v, {}); return { k: "label", name: at.v, body: this.is("}") ? { k: "empty", at } : this.item_(), at }; }
    if (at.k === "kw") switch (at.v) {
      case "if": { this.next(); const c = this.cond(), a = this.is(";") && !this.empty(this.t, "if") ? this.statement() : this.body(); const b = this.take("else") ? this.body() : null; return { k: "if", c, a, b, at }; }
      case "while": { this.next(); const c = this.cond(); return { k: "while", c, body: this.loop(() => this.body()), at }; }
      case "do": { this.next(); const body = this.loop(() => this.body()); this.need("while"); const c = this.cond(); this.need(";"); return { k: "do", c, body, at }; }
      case "for": { this.next(); this.need("("); this.open(); const was = this.block, b = this.block = { k: "block", list: [], syms: [], at }; if (this.isType()) b.list.push(this.item_()); else { if (!this.is(";")) { const a = this.t; b.list.push({ k: "expr", e: this.effect(this.expr(), a), at: a }); } this.need(";"); } const c = this.is(";") ? null : this.rvalue(this.expr()); this.need(";"); const a = this.t, step = this.is(")") ? null : this.effect(this.expr(), a); this.need(")"); b.list.push({ k: "for", c, step, body: this.loop(() => this.body()), at }); this.shut(); this.block = was; return b; }
      case "switch": { this.next(); const c = this.cond("switch"), s = { k: "switch", c: this.cast(c, promote(c.ty)), cases: [], other: null, at }; if (!isInt(c.ty)) this.error(at, "switch quantity not an integer"); this.loops.push(s); s.body = this.body(); this.loops.pop(); return s; }
      case "case": { this.next(); const v = this.constant("case label", at), s = this.loops.findLast((x) => x.k === "switch"); this.need(":", "‘:’ or ‘...’"); if (!s) this.error(at, "case label not within a switch statement"); const n = { k: "case", at }; if (s) { const x = fit(v, s.c.ty); if (s.cases.some((y) => y.v === x)) this.error(at, "duplicate case value"); s.cases.push({ v: x, n }); } n.body = this.is("}") ? { k: "empty", at } : this.item_(); return n; }
      case "default": { this.next(); this.need(":"); const s = this.loops.findLast((x) => x.k === "switch"), n = { k: "case", at }; if (!s) this.error(at, "‘default’ label not within a switch statement"); else { if (s.other) this.error(at, "multiple default labels in one switch"); s.other = n; } n.body = this.is("}") ? { k: "empty", at } : this.item_(); return n; }
      case "break": this.next(); this.need(";"); if (!this.loops.length) this.error(at, "break statement not within loop or switch"); return { k: "break", at };
      case "continue": this.next(); this.need(";"); if (!this.loops.some((x) => x.k === "loop")) this.error(at, "continue statement not within a loop"); return { k: "continue", at };
      case "goto": { this.next(); const n = this.next(); this.fn.gotos.push(n); this.need(";"); return { k: "goto", name: n.v, at }; }
      case "return": {
        this.next(); const { ret } = this.fn.ty; let e = null; const a = this.t;
        if (!this.is(";")) { e = this.rvalue(this.expr()); if (ret.k === "void") { if (e.ty.k !== "void") this.warn(a, "‘return’ with a value, in function returning void", "-Wreturn-mismatch"); } else { this.escape(e, a); e = this.convert(e, ret, a, "return"); } } else if (ret.k !== "void") this.warn(at, "‘return’ with no value, in function returning non-void", "-Wreturn-mismatch");
        this.need(";"); return { k: "return", e, at };
      }
      case "else": this.diag.fatal(at, "‘else’ without a previous ‘if’");
    }
    const e = this.effect(this.expr(), at); this.need(";"); return { k: "expr", e, at };
  }
  empty(t, w) { this.warn(t, `suggest braces around empty body in an ‘${w}’ statement`, "-Wempty-body", false); return false; }
  escape(e, at) { let x = e; while (x.k === "cast") x = x.e; if ((x.k === "decay" || x.k === "addr") && x.e.k === "var" && x.e.sym.local && !isVla(x.e.ty)) this.warn(at, "function returns address of local variable", "-Wreturn-local-addr"); }
  loop(f) { this.loops.push({ k: "loop" }); const b = f(); this.loops.pop(); return b; }
  effect(e, at) { let x = e; while (x.k === "decay" || (x.k === "cast" && x.auto)) x = x.e; if (["num", "var", "bin", "deref", "member", "un", "logic"].includes(x.k) && !this.effects(x) && e.ty.k !== "error") this.warn(x.k === "bin" || x.k === "logic" ? x.at : at, "statement with no effect", "-Wunused-value", false); return e; }
  effects(e) { if (!e || typeof e !== "object") return false; if (["assign", "op", "inc", "call"].includes(e.k)) return true; return ["e", "a", "b", "c"].some((n) => e[n] && this.effects(e[n])); }

  // ------------------------------------------------------------ expressions
  constant(what, at = this.t) { const e = this.rvalue(this.ternary()), v = this.fold(e); if (v === null || !isInt(e.ty)) { this.error(at, what === "case label" ? "case label does not reduce to an integer constant" : what === "enumerator value" ? "enumerator value is not an integer constant" : `${what} is not an integer constant`); return 0; } return v; }
  expr() { let e = this.assign(); while (this.is(",")) { const at = this.next(), b = this.rvalue(this.assign()); e = { k: "comma", a: this.rvalue(e), b, ty: b.ty, at }; } return e; }
  assign() {
    const at = this.t, a = this.ternary();
    if (this.t.k !== "op" || !ASSIGN.has(this.t.v)) return a;
    const op = this.next(), rhs = this.t, b = this.rvalue(this.assign());
    this.writable(a, op, "assignment", "left operand of assignment");
    if (a.ty.k === "array") { this.error(op, "assignment to expression with array type"); return { k: "num", v: 0, ty: ERR, at: op }; }
    if (op.v === "=") { if (a.k === "var") a.sym.set = true; return { k: "assign", a, b: this.convert(b, a.ty, op, "assignment", rhs), ty: plain(a.ty), at: op, from: at }; }
    const o = op.v.slice(0, -1); if (a.k === "var") a.sym.set = true;
    if (isPtr(a.ty) && isInt(b.ty) && (o === "+" || o === "-")) { this.pointee(a.ty, op); return { k: "op", op: o, a, b: this.cast(b, T.long), ty: plain(a.ty), calc: a.ty, at: op }; }
    const r = this.binary(o, { ...a, k: "seen", ty: plain(a.ty) }, b, op);
    return { k: "op", op: o, a, b: r.b, ty: plain(a.ty), calc: o === "<<" || o === ">>" ? promote(a.ty) : r.ty, at: op };
  }
  lvalue(e) { return e.k === "var" ? e.sym.kind === "var" : e.k === "deref" || e.k === "literal" || e.k === "str" || (e.k === "member" && (e.arrow || this.lvalue(e.e))); }
  writable(e, at, verb, role) {
    if (e.ty.k === "error") return;
    if (!this.lvalue(e)) { this.error(at, `lvalue required as ${role}`); return; }
    if (e.ty.const || (e.ty.k === "array" && e.ty.of.const)) this.error(at, `${verb} of read-only ${e.k === "var" ? `variable ‘${e.sym.name}’` : e.k === "member" && !e.field.ty.const && e.e.k === "var" ? `member ‘${e.field.name}’ in read-only object` : e.k === "member" ? `member ‘${e.field.name}’` : `location ‘${this.src(e)}’`}`);
  }
  /** An expression as text, for messages. */
  src(e) { switch (e.k) { case "var": return e.sym.name; case "num": return String(e.v); case "deref": { let x = e.e; if (x.k === "bin" && x.op === "+") { let b = x.b; while (b.k === "cast") b = b.e; return `${this.src(x.a)}[${this.src(b)}]`.replace(/^\*/, "*"); } while (x.k === "cast" && x.auto) x = x.e; return x.k === "bin" ? `*(${this.src(x)})` : `*${this.src(x)}`; } case "decay": case "cast": return this.src(e.e); case "member": return e.arrow ? `${this.src(e.e.k === "deref" ? e.e.e : e.e)}->${e.field.name}` : `${this.src(e.e)}.${e.field.name}`; case "bin": return `${this.src(e.a)} ${e.op} ${this.src(e.b)}`; case "addr": return `&${this.src(e.e)}`; default: return "<expr>"; } }
  ternary() {
    const c = this.logical(0); if (!this.is("?")) return c;
    const at = this.next(), x = this.truth(this.rvalue(c), at); let a = this.rvalue(this.expr()); this.need(":"); let b = this.rvalue(this.ternary()), ty;
    if (isNum(a.ty) && isNum(b.ty)) { ty = common(a.ty, b.ty); a = this.cast(a, ty); b = this.cast(b, ty); } else if (isPtr(a.ty) && this.isNull(b)) { ty = a.ty; b = this.cast(b, ty); } else if (isPtr(b.ty) && this.isNull(a)) { ty = b.ty; a = this.cast(a, ty); } else if (isPtr(a.ty) && isPtr(b.ty)) { if (a.ty.to.k !== "void" && b.ty.to.k !== "void" && !same(plain(a.ty.to), plain(b.ty.to))) this.warn(at, "pointer type mismatch in conditional expression", "enabled by default"); ty = a.ty.to.k === "void" ? a.ty : b.ty.to.k === "void" ? b.ty : a.ty; } else if (a.ty.k === "void" || b.ty.k === "void") ty = T.void; else if (isAgg(a.ty) && same(a.ty, b.ty)) ({ ty } = a); else if (a.ty.k === "error" || b.ty.k === "error") ty = ERR; else { this.error(at, "type mismatch in conditional expression"); ty = ERR; }
    return { k: "cond", c: x, a, b, ty, at };
  }
  logical(l) {
    if (l === BIN.length) return this.unary();
    let a = this.logical(l + 1);
    while (this.t.k === "op" && BIN[l].includes(this.t.v)) { const op = this.next(), b = this.logical(l + 1); a = l < 2 ? { k: "logic", op: op.v, a: this.truth(this.rvalue(a), op), b: this.truth(this.rvalue(b), op), ty: T.int, at: op } : this.binary(op.v, this.rvalue(a), this.rvalue(b), op); }
    return a;
  }
  truth(e, at) { if (!isScalar(e.ty) && e.ty.k !== "error") this.error(at, e.ty.k === "void" ? "void value not ignored as it ought to be" : "used struct type value where scalar is required"); return e; }
  pointee(t, at) { const { to } = t; if (isAgg(to) && !(to.self ?? to).fields) this.error(at, `invalid use of undefined type ${quoted(to)}`); }
  binary(op, a, b, at) {
    const x = a.ty, y = b.ty, bad = () => { if (x.k !== "error" && y.k !== "error") this.error(at, x.k === "void" || y.k === "void" ? "void value not ignored as it ought to be" : `invalid operands to binary ${op} (have ${quoted(x)} and ${quoted(y)})`); return { k: "num", v: 0, ty: ERR, at, b }; };
    if (x.k === "error" || y.k === "error") return bad();
    if (op === "+" || op === "-") {
      if (isPtr(x) && isInt(y)) { this.pointee(x, at); return { k: "bin", op, a, b: this.cast(b, T.long), ty: plain(x), at }; }
      if (op === "+" && isInt(x) && isPtr(y)) { this.pointee(y, at); return { k: "bin", op, a: b, b: this.cast(a, T.long), ty: plain(y), at, swapped: true }; }
      if (op === "-" && isPtr(x) && isPtr(y)) { if (!same(plain(x.to), plain(y.to))) return bad(); return { k: "bin", op: "pd", a, b, ty: T.long, at }; }
    }
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      if (isPtr(x) || isPtr(y)) {
        if (isPtr(x) && isPtr(y)) { if (x.to.k !== "void" && y.to.k !== "void" && !same(plain(x.to), plain(y.to))) this.warn(at, "comparison of distinct pointer types lacks a cast", "-Wcompare-distinct-pointer-types"); if (this.wall && (op === "==" || op === "!=") && [a, b].some((e) => e.k === "decay" && e.e.k === "str")) this.warn(at, "comparison with string literal results in unspecified behavior", "-Waddress", false); } else if (isInt(x) || isInt(y)) { if (!this.isNull(isPtr(x) ? b : a)) this.warn(at, "comparison between pointer and integer", "enabled by default"); } else return bad();
        return { k: "bin", op, a: this.cast(a, ptr(T.void)), b: this.cast(b, ptr(T.void)), ty: T.int, at };
      }
      if (!isNum(x) || !isNum(y)) return bad();
      const ty = common(x, y);
      return { k: "bin", op, a: this.cast(a, ty), b: this.cast(b, ty), ty: T.int, at };
    }
    if (op === "<<" || op === ">>") { if (!isInt(x) || !isInt(y)) return bad(); const ty = promote(x), n = this.fold(b); if (n !== null && Number(n) < 0) this.warn(at, `${op === "<<" ? "left" : "right"} shift count is negative`, "-Wshift-count-negative"); else if (n !== null && Number(n) >= ty.size * 8) this.warn(at, `${op === "<<" ? "left" : "right"} shift count >= width of type`, "-Wshift-count-overflow"); return { k: "bin", op, a: this.cast(a, ty), b: this.cast(b, T.int), ty, at }; }
    if (!isNum(x) || !isNum(y) || ("%&|^".includes(op) && !(isInt(x) && isInt(y)))) return bad();
    const ty = common(x, y); if ((op === "/" || op === "%") && isInt(ty) && this.fold(b) !== null && Number(this.fold(b)) === 0) this.warn(at, "division by zero", "-Wdiv-by-zero");
    return { k: "bin", op, a: this.cast(a, ty), b: this.cast(b, ty), ty, at };
  }
  isNull(e) { let x = e; while (x.k === "cast" && (isInt(x.ty) || (isPtr(x.ty) && x.ty.to.k === "void"))) x = x.e; return x.k === "num" && isInt(x.ty) && Number(x.v) === 0; }
  /** Arrays and functions turn into addresses when their value is used. */
  rvalue(e) {
    if (e.k === "var" && e.sym.kind === "var") e.sym.used = true;
    if (e.ty.k === "array") return { k: "decay", e, ty: ptr(e.ty.of), at: e.at }; if (e.ty.k === "func") return { k: "addr", e, ty: ptr(e.ty), at: e.at }; return e;
  }
  cast(e, ty) { if (cls(e.ty) === cls(ty) && e.ty.size === ty.size && e.ty.k === ty.k && e.ty.name === ty.name && !isPtr(ty)) return e; if (e.k === "num" && isNum(ty) && e.ty.k !== "error") return { ...e, v: isInt(ty) ? fit(e.v, ty) : ty.size === 4 ? Math.fround(Number(e.v)) : Number(e.v), ty: plain(ty) }; return { k: "cast", e, ty: plain(ty), at: e.at, auto: true }; }
  /** The conversions an assignment makes by itself, with the complaints they deserve. */
  convert(e, ty, at, how, rhs = at) {
    e = this.rvalue(e); const f = e.ty, say = (what) => ({ assignment: `assignment to ${quoted(plain(ty))} from ${what}`, initialization: `initialization of ${quoted(plain(ty))} from ${what}`, return: `returning ${quoted(f)} from a function with return type ${quoted(plain(ty))}`, arg: `passing argument ${how.n} of ‘${how.f}’ from ${what}` })[how.f ? "arg" : how];
    if (f.k === "error" || ty.k === "error") return { ...e, ty: f.k === "error" ? ty : f };
    if (f.k === "void") { this.error(how === "assignment" ? rhs : at, "void value not ignored as it ought to be"); return { k: "num", v: 0, ty, at }; }
    const wrong = () => { this.error(how === "assignment" ? rhs : at, how === "return" ? `incompatible types when returning type ${quoted(f)} but ${quoted(ty)} was expected` : how === "initialization" ? (isAgg(ty) && !isAgg(f) ? "invalid initializer" : `incompatible types when initializing type ${quoted(ty)} using type ${quoted(f)}`) : how.f ? `incompatible type for argument ${how.n} of ‘${how.f}’` : `incompatible types when assigning to type ${quoted(ty)} from type ${quoted(f)}`); return { k: "num", v: 0, ty, at }; };
    if (isAgg(ty) || isAgg(f)) return isAgg(ty) && isAgg(f) && same(ty, f) ? e : wrong();
    if (isNum(ty) && isNum(f)) { if (e.k === "num" && isInt(ty) && isInt(f) && ty.size < 4 && ty.name !== "_Bool" && Number(fit(e.v, ty)) !== Number(e.v) && Number(e.v) > (ty.size === 1 ? 255 : 65535)) this.warn(rhs, `overflow in conversion from ${quoted(f)} to ${quoted(plain(ty))} changes value from ‘${e.v}’ to ‘${fit(e.v, ty)}’`, "-Woverflow"); return this.cast(e, ty); }
    if (isPtr(ty) && isInt(f)) { if (!this.isNull(e)) this.warn(at, how === "return" ? `returning ${quoted(f)} from a function with return type ${quoted(plain(ty))} makes pointer from integer without a cast` : `${say(quoted(f)).replace(/^(passing argument \d+ of ‘\w+’) from .*/, "$1")} makes pointer from integer without a cast`, "-Wint-conversion"); return this.cast(e, ty); }
    if (isInt(ty) && isPtr(f)) { if (ty.name !== "_Bool") this.warn(at, `${say(quoted(f)).replace(/^(passing argument \d+ of ‘\w+’) from .*/, "$1")} makes integer from pointer without a cast`, "-Wint-conversion"); return this.cast(e, ty); }
    if (isPtr(ty) && isPtr(f)) {
      const a = ty.to, b = f.to;
      if (a.k !== "void" && b.k !== "void" && !same(a, b) && !(isInt(a) && isInt(b) && a.size === b.size && a.signed !== b.signed)) this.warn(at, how === "return" ? `${say("")} from incompatible pointer type`.replace(/returning (.*) from a function with return type (.*) from incompatible pointer type/, "returning $1 from a function with incompatible return type $2") : say(`incompatible pointer type ${quoted(f)}`).replace(/^(passing.*?) ‘[^’]*’( \{.*\})?$/, (all) => all.replace(/ type ‘.*$/, " type")), "-Wincompatible-pointer-types");
      else if (b.const && !a.const && a.k !== "func") this.warn(at, `${how === "return" ? "return" : how.f ? `passing argument ${how.n} of ‘${how.f}’` : how} discards ‘const’ qualifier from pointer target type`, "-Wdiscarded-qualifiers");
      return this.cast(e, ty);
    }
    return wrong();
  }
  unary() {
    const at = this.t;
    if (at.k === "kw" && at.v === "sizeof") {
      this.next(); let ty;
      if (this.is("(") && this.isType(this.peek())) { this.next(); ty = this.typeName(); this.need(")"); if (this.is("{")) ty = this.postfix(this.literal(ty, at)).ty; } else { const e = this.unary(); if (e.k === "var") e.sym.used = true; ({ ty } = e); if (e.k === "member" && e.field.width !== undefined) this.error(at, "‘sizeof’ applied to a bit-field"); }
      if (isAgg(ty) && !(ty.self ?? ty).fields) this.error(at, `invalid application of ‘sizeof’ to incomplete type ${quoted(ty)}`);
      return this.sizeOf(ty, at);
    }
    if (at.k !== "op") return this.postfix(this.primary());
    switch (at.v) {
      case "(": if (this.isType(this.peek())) {
        this.next(); const ty = this.typeName(); this.need(")"); if (this.is("{")) return this.postfix(this.literal(ty, at));
        const e = this.rvalue(this.unary()); if (ty.k === "void") return { k: "cast", e, ty: T.void, at }; if (e.ty.k === "error") return e;
        if (!isScalar(ty) || !isScalar(e.ty)) { this.error(at, e.ty.k === "void" ? "void value not ignored as it ought to be" : isAgg(ty) || ty.k === "array" ? "conversion to non-scalar type requested" : isInt(ty) ? "aggregate value used where an integer was expected" : "aggregate value used where a float was expected"); return { k: "num", v: 0, ty: ERR, at }; }
        if (isPtr(ty) && e.ty.k === "float") this.error(at, "cannot convert to a pointer type"); if (isPtr(e.ty) && ty.k === "float") this.error(at, "pointer value used where a floating-point was expected"); else if (isPtr(ty) && isInt(e.ty) && e.ty.size < 8 && this.fold(e) === null) this.warn(at, "cast to pointer from integer of different size", "-Wint-to-pointer-cast"); else if (isPtr(e.ty) && isInt(ty) && ty.size < 8) this.warn(at, "cast from pointer to integer of different size", "-Wpointer-to-int-cast");
        return e.k === "num" && isNum(ty) ? this.cast(e, ty) : { k: "cast", e, ty: plain(ty), at };
      } break;
      case "&": { this.next(); const e = this.unary(); if (e.ty.k === "error") return e; if (e.ty.k === "func") return this.rvalue(e); if (!this.lvalue(e)) { this.error(at, "lvalue required as unary ‘&’ operand"); return { k: "num", v: 0, ty: ERR, at }; } if (e.k === "var") { e.sym.used = true; if (e.sym.register) this.error(at, `address of register variable ‘${e.sym.name}’ requested`); } if (e.k === "member" && e.field.width !== undefined) this.error(at, `cannot take address of bit-field ‘${e.field.name}’`); return { k: "addr", e, ty: ptr(e.ty), at }; }
      case "*": { this.next(); const e = this.rvalue(this.unary()); return this.star(e, at); }
      case "+": case "-": case "~": { this.next(); const e = this.rvalue(this.unary()); if (e.ty.k === "error") return e; if (!isNum(e.ty) || (at.v === "~" && !isInt(e.ty))) { this.error(at, `wrong type argument to ${{ "-": "unary minus", "+": "unary plus", "~": "bit-complement" }[at.v]}`); return { k: "num", v: 0, ty: ERR, at }; } const ty = e.ty.k === "float" ? plain(e.ty) : promote(e.ty), x = this.cast(e, ty); return at.v === "+" ? { ...x, k: x.k } : this.solid({ k: "un", op: at.v, e: x, ty, at }); }
      case "!": { this.next(); const e = this.truth(this.rvalue(this.unary()), at); return { k: "un", op: "!", e, ty: T.int, at }; }
      case "++": case "--": { this.next(); const e = this.unary(); return this.step(e, at, false); }
    }
    return this.postfix(this.primary());
  }
  solid(e) { const v = isInt(e.ty) ? this.fold(e) : e.e?.k === "num" && e.op === "-" ? -e.e.v : null; return v === null ? e : { k: "num", v, ty: e.ty, at: e.at }; }
  sizeOf(ty, at) { if (!isVla(ty)) return { k: "num", v: BigInt(ty.k === "func" ? 1 : (ty.self ?? ty).size), ty: T.ulong, at }; const n = ty.vla ? { k: "var", sym: ty.vla.sym, ty: T.ulong, at } : { k: "num", v: BigInt(ty.n), ty: T.ulong, at }; return { k: "bin", op: "*", a: n, b: this.sizeOf(ty.of, at), ty: T.ulong, at }; }
  star(e, at) {
    if (e.ty.k === "error") return e;
    if (!isPtr(e.ty)) { this.error(at, `invalid type argument of unary ‘*’ (have ${quoted(e.ty)})`); return { k: "num", v: 0, ty: ERR, at }; }
    if (e.ty.to.k === "void") { this.warn(at, "dereferencing ‘void *’ pointer", "enabled by default"); } if (e.ty.to.k === "func") return e.k === "addr" ? e.e : { k: "deref", e, ty: e.ty.to, at };
    if (e.k === "addr") return e.e;
    return { k: "deref", e, ty: e.ty.to, at };
  }
  step(e, at, post) {
    if (e.ty.k === "error") return e;
    this.writable(e, at, at.v === "++" ? "increment" : "decrement", `${at.v === "++" ? "increment" : "decrement"} operand`); if (e.k === "var") e.sym.used = true;
    if (!isScalar(e.ty)) { this.error(at, `wrong type argument to ${at.v === "++" ? "increment" : "decrement"}`); return { k: "num", v: 0, ty: ERR, at }; }
    if (isPtr(e.ty)) this.pointee(e.ty, at); return { k: "inc", by: at.v === "++" ? 1 : -1, post, e, ty: plain(e.ty), at };
  }
  literal(ty, at) { const sym = this.fn ? this.local(`<lit${this.anon++}>`, ty, at, { hidden: true, used: true }) : { name: `<lit${this.anon++}>`, kind: "var", ty, at, global: true, hidden: true, used: true }; const init = this.initializer(sym, at, !this.fn); if (this.fn) { if (sym.ty !== ty) sym.off = this.room(sym.ty); } else { sym.init = init; this.globals.push(sym); } return { k: "literal", sym, init: this.fn ? init : null, ty: sym.ty, at }; }
  stringToken() { const b = []; while (this.t.k === "str") { const t = this.next(); b.push(...bytes(t.v.slice(t.v.indexOf('"') + 1, -1), (m) => this.warn(t, m, "enabled by default"))); } return b; }
  primary() {
    const t = this.next();
    if (t.k === "num") return this.number(t);
    if (t.k === "chr") { const b = bytes(t.v.slice(t.v.indexOf("'") + 1, -1), (m) => this.warn(t, m, "enabled by default")); if (!b.length) this.diag.fatal(t, "empty character constant"); if (b.length > 1) this.warn(t, "multi-character character constant", "-Wmultichar"); return { k: "num", v: b.length === 1 ? (b[0] << 24) >> 24 : b.reduce((s, x) => ((s << 8) | x) | 0, 0), ty: T.int, at: t, chr: true }; }
    if (t.k === "str") { this.i--; const b = this.stringToken(), s = { k: "str", bytes: [...b, 0], ty: arr(T.char, b.length + 1), at: t }; this.strings.push(s); return s; }
    if (t.v === "(" && t.k === "op") { const e = this.expr(); this.need(")"); return { ...e, paren: true }; }
    if (t.k !== "id") this.diag.fatal(t.k === "eof" ? t : t, `expected expression ${near(t)}`);
    if (t.v === "__func__" || t.v === "__FUNCTION__") { const b = [...new TextEncoder().encode(this.fn?.name ?? ""), 0], s = { k: "str", bytes: b, ty: arr(T.char, b.length), at: t }; this.strings.push(s); return s; }
    let s = this.find(t.v);
    if (!s && this.is("(")) { const h = HOME[t.v], known = h && /^(stdio|stdlib|string|math|ctype)\.h$/.test(h); this.warn(t, `implicit declaration of function ‘${t.v}’${known ? "" : this.like(t.v, true)}`, "-Wimplicit-function-declaration"); if (known) this.warn(t, `incompatible implicit declaration of built-in function ‘${t.v}’`, "-Wbuiltin-declaration-mismatch"); s = { name: t.v, kind: "func", ty: (known && Parser.library(t.v)) || fun(T.int, [], false, true), at: t, used: true, lib: Boolean(h), implicit: true }; this.scopes[0].set(t.v, s); }
    if (!s) { if (!this.undeclared.has(t.v)) { this.error(t, this.fn ? `‘${t.v}’ undeclared (first use in this function)${this.like(t.v)}` : `‘${t.v}’ undeclared here (not in a function)`); this.undeclared.add(t.v); } return { k: "num", v: 0, ty: ERR, at: t }; }
    if (s.kind === "typedef") this.diag.fatal(t, `expected expression before ‘${t.v}’`);
    if (s.kind === "enum") return { k: "num", v: s.v, ty: T.int, at: t };
    return { k: "var", sym: s, ty: s.ty, at: t };
  }
  /** The type a function of the library really has. */
  static library(name) { const h = HOME[name]; Parser.known ??= new Map(); if (!Parser.known.has(h)) { const d = new Diagnostics(new Map()), p = new Preprocessor(d, () => null); p.file("lib", `#include <${h}>\n`); const q = new Parser(p.out, d), top = q.scopes[0]; q.program(); Parser.known.set(h, top); } return Parser.known.get(h).get(name)?.ty; }
  /** gcc's guess at what a misspelt name was meant to be. */
  like(name, fn = false) {
    let best = null, low = Infinity; const names = new Set(); for (const s of this.scopes) for (const [n, x] of s) if (x.kind !== "typedef" && (!fn || x.kind === "func") && !n.startsWith("_")) names.add(n);
    for (const n of names) { const d = distance(name, n), a = Math.max(name.length, n.length), b = Math.min(name.length, n.length), cut = a <= 1 ? 0 : 2 * (a - b <= 1 ? Math.max(Math.floor(a / 3), 1) : Math.floor((a + 2) / 3)); if (d < low && d <= cut) { low = d; best = n; } }
    return best ? `; did you mean ‘${best}’?` : "";
  }
  number(t) {
    const m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)(.*)$/.exec(t.v), hex = /^0[xXbB]/.test(t.v), suf = m[2].toLowerCase();
    if (!hex && /[.eE]/.test(m[1])) { if (!/^[fl]?$/.test(suf)) this.error(t, `invalid suffix "${m[2]}" on floating constant`); const v = Number(m[1]); return suf === "f" ? { k: "num", v: Math.fround(v), ty: T.float, at: t } : { k: "num", v, ty: suf === "l" ? T.ldouble : T.double, at: t }; }
    if (!/^(u?l{0,2}|l{1,2}u)$/.test(suf)) this.error(t, `invalid suffix "${m[2]}" on integer constant`);
    if (/^0\d*[89]/.test(m[1])) { this.error(t, `invalid digit "${/[89]/.exec(m[1])[0]}" in octal constant`); return { k: "num", v: 0, ty: T.int, at: t }; }
    const v = BigInt(/^0[0-7]+$/.test(m[1]) ? `0o${m[1].slice(1)}` : m[1]), u = suf.includes("u"), l = suf.replace("u", "").length, dec = !/^0/.test(m[1]);
    const list = [[T.int, 31n, 0], [T.uint, 32n, 0], [T.long, 63n, 1], [T.ulong, 64n, 1], [T.llong, 63n, 2], [T.ullong, 64n, 2]].filter(([ty,, r]) => r >= l && (u ? !ty.signed : ty.signed || !dec)), hit = list.find(([, bits]) => v < 1n << bits); if (!hit) this.warn(t, "integer constant is too large for its type", "enabled by default");
    const ty = hit?.[0] ?? T.ullong; return { k: "num", v: fit(v, ty), ty, at: t };
  }
  /** Finds a member, also inside anonymous structs. */
  member(ty, name, off = 0) { for (const f of (ty.self ?? ty).fields ?? []) { if (f.name === name) return { field: f, off: off + f.off }; if (!f.name && isAgg(f.ty)) { const r = this.member(f.ty, name, off + f.off); if (r) return r; } } return null; }
  postfix(e) {
    for (;;) {
      const at = this.t; if (at.k !== "op") return e;
      if (at.v === "[") {
        this.next(); let a = this.rvalue(e), b = this.rvalue(this.expr()); this.need("]");
        if (a.ty.k === "error" || b.ty.k === "error") { e = { k: "num", v: 0, ty: ERR, at }; continue; }
        if (isInt(a.ty) && isPtr(b.ty)) [a, b] = [b, a];
        if (!isPtr(a.ty)) { this.error(at, "subscripted value is neither array nor pointer nor vector"); e = { k: "num", v: 0, ty: ERR, at }; continue; } if (!isInt(b.ty)) { this.error(at, "array subscript is not an integer"); e = { k: "num", v: 0, ty: ERR, at }; continue; }
        const src = a.k === "decay" && a.e.ty.n != null && !isVla(a.e.ty) ? a.e : null; this.pointee(a.ty, at); e = { k: "deref", e: { k: "bin", op: "+", a, b: this.cast(b, T.long), ty: a.ty, at }, ty: a.ty.to, at, limit: src?.ty.n ?? null, of: src }; continue;
      }
      if (at.v === "(") { e = this.call(e, at); continue; }
      if (at.v === "." || at.v === "->") {
        this.next(); const n = this.next(); if (n.k !== "id") this.diag.fatal(n, `expected identifier ${near(n)}`); let o = e; if (e.k === "var") e.sym.used = true;
        if (e.ty.k === "error") continue;
        if (at.v === "->") { const p = this.rvalue(e); if (!isPtr(p.ty)) { this.error(at, `invalid type argument of ‘->’ (have ${quoted(p.ty)})`); e = { k: "num", v: 0, ty: ERR, at }; continue; } o = { k: "deref", e: p, ty: p.ty.to, at }; } else if (isPtr(e.ty)) { this.error(at, `‘${this.src(e)}’ is a pointer; did you mean to use ‘->’?`); e = { k: "num", v: 0, ty: ERR, at }; continue; }
        if (!isAgg(o.ty)) { this.error(at, `request for member ‘${n.v}’ in something not a structure or union`); e = { k: "num", v: 0, ty: ERR, at }; continue; }
        if (!(o.ty.self ?? o.ty).fields) { this.error(at, `invalid use of undefined type ${quoted(o.ty)}`); e = { k: "num", v: 0, ty: ERR, at }; continue; }
        const m = this.member(o.ty, n.v); if (!m) { this.error(at, `${quoted(o.ty)} has no member named ‘${n.v}’`); e = { k: "num", v: 0, ty: ERR, at }; continue; }
        e = { k: "member", e: o, field: m.field, off: m.off, ty: o.ty.const ? withConst(m.field.ty) : m.field.ty, at, arrow: at.v === "->" }; continue;
      }
      if (at.v === "++" || at.v === "--") { this.next(); e = this.step(e, at, true); continue; }
      return e;
    }
  }
  call(f, at) {
    this.next(); const args = [], ats = []; if (!this.is(")")) do { ats.push(this.t); args.push(this.rvalue(this.assign())); } while (this.take(",")); this.need(")");
    if (f.ty.k === "error") return f;
    const ty = f.ty.k === "func" ? f.ty : isPtr(f.ty) && f.ty.to.k === "func" ? f.ty.to : null, name = f.k === "var" ? f.sym.name : null, here = f.at ?? at;
    if (!ty) { this.error(here, `called object ${name ? `‘${name}’ ` : ""}is not a function or function pointer`); return { k: "num", v: 0, ty: ERR, at }; }
    if (!ty.old) { if (args.length < ty.params.length) this.error(here, `too few arguments to function ‘${name ?? this.src(f)}’`); else if (args.length > ty.params.length && !ty.variadic) this.error(here, `too many arguments to function ‘${name ?? this.src(f)}’`); }
    const out = args.map((a, i) => { if (ty.params[i] && !ty.old) return this.convert(a, ty.params[i], ats[i], { n: i + 1, f: name ?? this.src(f) }); if (a.ty.k === "void") { this.error(ats[i], "invalid use of void expression"); return a; } return isInt(a.ty) ? this.cast(a, promote(a.ty)) : a.ty.k === "float" && a.ty.size === 4 ? this.cast(a, T.double) : a; });
    if (f.sym?.lib && /^(f|s|sn)?(printf|scanf)$/.test(name)) this.format(name, args, ats);
    return { k: "call", f: f.ty.k === "func" ? f : f, name, args: out, ty: ty.ret, at: here, fty: ty };
  }
  /** -Wformat: do the directives fit the arguments? */
  format(name, args, ats) {
    const at = { printf: 0, scanf: 0, fprintf: 1, fscanf: 1, sprintf: 1, sscanf: 1, snprintf: 2 }[name], scan = name.endsWith("scanf"); let f = args[at]; while (f?.k === "decay" || f?.k === "cast") f = f.e; if (f?.k !== "str") return;
    const s = String.fromCharCode(...f.bytes.slice(0, -1)); let n = at + 1; const spot = (j) => { const raw = f.at.v ?? ""; let r = 1; for (let k = 0; k < j; k++) r += raw[r] === "\\" ? /^\\([0-7]{1,3}|x[0-9a-fA-F]+|[^])/.exec(raw.slice(r))[0].length : 1; return { ...f.at, col: f.at.col + r, v: "" }; }, LEN = { "": T.int, hh: T.schar, h: T.short, l: T.long, ll: T.llong, z: T.ulong, j: T.long, t: T.long };
    const re = scan ? /%(\*)?(\d+)?(hh|h|ll|l|z|j|t|L)?(\[\^?\]?[^\]]*\]|[a-zA-Z%])/y : SPEC;
    for (let i = 0; (i = s.indexOf("%", i)) >= 0;) {
      re.lastIndex = i; const m = re.exec(s); if (!m) { this.warn(ats[at], i === s.length - 1 ? "spurious trailing ‘%’ in format" : "unknown conversion type character in format", "-Wformat="); return; } i = re.lastIndex;
      const conv = scan ? m[4][0] : m[5], len = (scan ? m[3] : m[4]) ?? ""; if (conv === "%") continue; if (scan && m[1]) continue;
      if (!scan) for (const w of [m[2], m[3]]) if (w === "*") { const a = args[n++]; if (a && !(isInt(a.ty) && a.ty.size <= 4)) this.warn(ats[n - 1], `field width specifier ‘*’ expects argument of type ‘int’, but argument ${n} has type ${quoted(a.ty)}`, "-Wformat="); }
      let want; if ("di".includes(conv)) want = LEN[len]; else if ("uoxX".includes(conv)) want = { "": T.uint, hh: T.uchar, h: T.ushort, l: T.ulong, ll: T.ullong, z: T.ulong, j: T.ulong, t: T.ulong }[len]; else if ("fFeEgGaA".includes(conv)) want = scan ? (len === "l" ? T.double : len === "L" ? T.ldouble : T.float) : len === "L" ? T.ldouble : T.double; else if (conv === "c") want = scan ? T.char : T.int; else if (conv === "s" || conv === "[") want = scan ? T.char : ptr(T.char); else if (conv === "p") want = ptr(T.void); else if (conv === "n") want = ptr(T.int); else { this.warn(ats[at], `unknown conversion type character ‘${conv}’ in format`, "-Wformat="); return; }
      if (scan) want = ptr(want); const here = spot(i - 1);
      const a = args[n++], shown = scan ? `%${m[2] ?? ""}${len}${m[4]}` : m[0].replace(/[-+ #0]*(\d+|\*)?(\.(\d*|\*))?/, "$&");
      if (!a) { this.warn(here, `format ‘${shown}’ expects a matching ‘${show(want)}’ argument`, "-Wformat="); continue; }
      const t = a.ty; if (t.k === "error") continue;
      const ok = isInt(want) ? isInt(t) && Math.max(t.size, 4) === Math.max(want.size, 4) : want.k === "float" ? t.k === "float" && (t.size === 16) === (want.size === 16) : isPtr(want) && isPtr(t) && (want.to.k === "void" || t.to.k === want.to.k && (isInt(t.to) ? t.to.size === want.to.size && (t.to.size > 1 || true) : t.to.k === "float" ? t.to.size === want.to.size : true));
      if (!ok) this.warn(here, `format ‘${shown}’ expects argument of type ‘${show(want)}’, but argument ${n} has type ${quoted(!scan && t.k === "float" && t.size === 4 ? T.double : !scan && isInt(t) ? promote(t) : plain(t))}`, "-Wformat=");
    }
    if (n < args.length) this.warn(ats[at], "too many arguments for format", "-Wformat-extra-args");
  }
  // ------------------------------------------------------------ constants
  /** The value of a constant integer expression, or null. */
  fold(e) {
    if (e.k === "num") return isInt(e.ty) ? e.v : null;
    if (e.k === "cast") { if (!isInt(e.ty)) return null; if (e.e.k === "num" && e.e.ty.k === "float") return fit(e.e.v, e.ty); const v = this.fold(e.e); return v === null ? null : fit(v, e.ty); }
    if (e.k === "un") { const v = this.fold(e.e); if (v === null) return null; return e.op === "!" ? Number(Number(v) === 0) : fit(e.op === "-" ? -toBig(v) : ~toBig(v), e.ty); }
    if (e.k === "logic") { const a = this.fold(e.a), b = this.fold(e.b); return a === null || b === null ? null : Number(e.op === "&&" ? Number(a) && Number(b) ? 1 : 0 : Number(a) || Number(b) ? 1 : 0); }
    if (e.k === "cond") { const c = this.fold(e.c); return c === null ? null : this.fold(Number(c) ? e.a : e.b); }
    if (e.k !== "bin") return null;
    const x = this.fold(e.a), y = this.fold(e.b); if (x === null || y === null) return null;
    const a = toBig(x), b = toBig(y), t = isInt(e.a.ty) ? e.a.ty : T.long;
    switch (e.op) { case "+": return fit(a + b, e.ty); case "-": return fit(a - b, e.ty); case "*": return fit(a * b, e.ty); case "/": return b ? fit(a / b, e.ty) : null; case "%": return b ? fit(a % b, e.ty) : null; case "&": return fit(a & b, e.ty); case "|": return fit(a | b, e.ty); case "^": return fit(a ^ b, e.ty); case "<<": return b >= 0n && b < 64n ? fit(a << b, e.ty) : null; case ">>": return b >= 0n && b < 64n ? fit(a >> b, e.ty) : null; case "==": return Number(a === b); case "!=": return Number(a !== b); case "<": return Number(a < b); case ">": return Number(a > b); case "<=": return Number(a <= b); case ">=": return Number(a >= b); default: return t && null; }
  }
}
const toBig = (v) => (typeof v === "bigint" ? v : big(v));
export const ERR = { k: "error", name: "error", size: 4, align: 4 };
/** Does a statement never go on to the next one? */
export function ends(s) {
  switch (s?.k) { case "return": case "goto": return true; case "block": return s.list.some(ends); case "if": return s.b ? ends(s.a) && ends(s.b) : false; case "label": case "case": return ends(s.body); case "expr": return s.e.k === "call" && ["exit", "abort", "_exit", "execv", "pthread_exit"].includes(s.e.name); case "while": case "for": return (!s.c || (s.c.k === "num" && Number(s.c.v) !== 0)) && !leaves(s.body); case "do": return s.c.k === "num" && Number(s.c.v) !== 0 && !leaves(s.body); case "switch": return Boolean(s.other) && !leaves(s.body) && s.body.k === "block" && ends(s.body.list.at(-1)); default: return false; }
}
const leaves = (s) => { if (!s) return false; switch (s.k) { case "break": return true; case "block": return s.list.some(leaves); case "if": return leaves(s.a) || leaves(s.b); case "label": case "case": return leaves(s.body); default: return false; } };
export { cls };
