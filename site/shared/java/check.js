// The compiler's checks: what each name means, the type of every expression, which method a call reaches, and the errors javac
// would report. The answers are written into the tree (e.ty, e.m, e.v, e.f, e.to …), where run.js reads them.
import { CompileError, parse, PRIMS } from "./parse.js";
import { Types, P, VOID, NULL, ANY, cls, arr, isPrim, isNum } from "./types.js";
import { arith, convert, promote, text, BOX } from "./values.js";

const INTEGRAL = new Set(["byte", "short", "char", "int", "long"]), VIS = { private: 0, "": 1, protected: 2, public: 3 };
const vis = (mods) => ["public", "protected", "private"].find((m) => mods.has(m)) ?? "";
const err = (line, message, key) => { throw new CompileError(line, message, key); };
const mentions = (t) => t.k === "v" || (t.k === "a" && mentions(t.e)) || (t.k === "c" && t.a.some(mentions)) || (t.k === "w" && mentions(t.up ?? t.lo ?? VOID));
const strip = (e) => (e.k === "paren" ? strip(e.e) : e);

class Scope {
  constructor(parent, more) { this.parent = parent; this.vars = new Map(); this.types = new Map(); Object.assign(this, more); }
}

export class Checker {
  /** @param {Checker | null} lib  the library, already read */
  constructor(lib = null) {
    this.lib = lib; this.tops = new Map(); this.errors = []; this.flow = []; this.count = 0;
    this.T = lib ? lib.T : new Types((name) => this.tops.get(name) ?? err(0, `library class ${name}`, "internal"));
  }

  // ---------------------------------------------------------------- declarations
  load(src) {
    let unit;
    try { unit = parse(src); } catch (e) { if (!(e instanceof CompileError)) throw e; this.errors.push(e); return this; }
    this.imports = unit.imports;
    const all = [];
    this.guard(() => { for (const n of unit.classes) { if (this.tops.has(n.name)) err(n.line, `duplicate class: ${n.name}`, "duplicate"); const d = this.declare(n, null, null); this.tops.set(n.name, d); all.push(d); } });
    for (const i of unit.imports) this.guard(() => this.checkImport(i));
    this.finish(all);
    return this;
  }
  guard(fn) { try { return fn(); } catch (e) { if (!(e instanceof CompileError)) throw e; if (!this.errors.some((x) => x.line === e.line && x.message === e.message)) this.errors.push(e); return undefined; } }
  soft(line, message, key) { if (!this.flow.some((x) => x.line === line && x.message === message)) this.flow.push(new CompileError(line, message, key)); }
  checkImport({ name, line }) {
    const at = name.lastIndexOf("."), pkg = name.slice(0, at), last = name.slice(at + 1), known = [...(this.lib ?? this).tops.values()];
    if (last === "*" ? !known.some((d) => d.pkg === pkg || pkg.endsWith(`.${d.name}`)) : !known.some((d) => (d.pkg === pkg && d.name === last) || pkg.endsWith(`.${d.name}`))) err(line, last === "*" ? `package ${pkg} does not exist` : `cannot find symbol\n  symbol:   class ${last}\n  location: package ${pkg}`, "symbol");
  }
  declare(n, outer, scope) {
    const isLib = !this.lib, d = {
      name: n.name, node: n, kind: n.kind, mods: n.mods, line: n.line, pkg: n.pkg ?? outer?.pkg ?? "", outer, lib: isLib, tparams: [], ext: null, impl: [], fields: [], methods: [], ctors: [], inits: [], inner: new Map(), checker: this,
      isStatic: !outer || n.mods.has("static") || n.kind !== "class" || outer.kind === "interface", local: Boolean(scope), index: ++this.count,
    };
    d.path = n.name ? (outer && !scope ? `${outer.path}.${n.name}` : n.name) : "";
    d.anon = !n.name;
    if (outer) { const o = (outer.locals ??= {}); d.bin = scope ? `${outer.bin}$${o[n.name] = (o[n.name] ?? 0) + 1}${n.name}` : `${outer.bin}$${n.name}`; } else d.bin = n.name;
    if (d.anon) d.show = `<anonymous ${d.bin}>`;
    if (n.kind === "enum" && !n.constants.some((c) => c.body)) d.mods.add("final");
    if (n.kind === "record") d.mods.add("final");
    for (const m of n.members) if (m.k === "class") { if (d.inner.has(m.name)) err(m.line, `class ${m.name} is already defined in class ${d.name}`, "duplicate"); d.inner.set(m.name, this.declare(m, d, null)); }
    return d;
  }
  root(d) { while (d.outer) d = d.outer; return d; }
  /** Headers, members and rules of classes that were declared; for the user's classes the code as well. */
  finish(list, scope = null) {
    const all = [], add = (d) => { all.push(d); d.inner.forEach(add); };
    list.forEach(add);
    for (const d of all) {
      d.scope = new Scope(d.outer && !list.includes(d) ? d.outer.scope : scope, { cls: d });
      if (!d.scope.parent && scope) d.scope.parent = scope;
    }
    for (const d of all) this.guard(() => this.typeVars(d.node.tparams, d.scope, d.tparams));
    for (const d of all) this.guard(() => this.header(d));
    for (const d of all) this.guard(() => { for (let s = d.ext?.d, i = 0; s; s = s.ext?.d) if (s === d || ++i > 60) { for (const x of all) if (x.ext && all.includes(x.ext.d)) x.ext = this.T.object; err(d.line, `cyclic inheritance involving ${d.name}`, "cyclic"); } });
    for (const d of all) this.members(d);
    if (!this.lib) return;
    for (const d of all) this.rules(d);
    for (const d of all) this.code(d);
  }
  typeVars(nodes, scope, into) {
    for (const p of nodes) { const v = { k: "v", n: p.name, bounds: [] }; into.push(v); scope.types.set(p.name, v); }
    nodes.forEach((p, i) => { into[into.length - nodes.length + i].bounds = p.bounds.map((b) => this.type(b, scope)); });
    return into;
  }
  header(d) {
    const n = d.node, at = d.scope;
    if (d.anonOf) { if (d.anonOf.d.kind === "interface") { d.ext = this.T.object; d.impl = [d.anonOf]; } else d.ext = d.anonOf; return; }
    d.impl = n.impl.map((x) => { const t = this.type(x, at); if (t.k !== "c" || t.d.kind !== "interface") err(x.line, "interface expected here", "extends"); return t; });
    if (d.kind === "interface") return;
    if (n.ext) {
      const t = this.type(n.ext, at);
      if (t.k !== "c") err(n.ext.line, "unexpected type", "type");
      if (t.d.kind === "interface") err(n.ext.line, "no interface expected here", "extends");
      if (t.d.mods.has("final")) err(n.ext.line, `cannot inherit from final ${t.d.name}`, "final");
      if (this.T.find && t.d.name === "Enum" && t.d.lib) err(n.ext.line, "enum classes must not be extended", "extends");
      d.ext = t;

    } else if (d.kind === "enum") d.ext = this.T.c("Enum", cls(d));
    else if (d.kind === "record") d.ext = this.T.c("Record");
    else if (d.lib && d.name === "Object") d.ext = null;
    else d.ext = this.T.object;
  }
  addMethod(d, m) {
    m.owner = d;
    m.scope ??= new Scope(d.scope, { method: m });
    if (m.tparams === undefined) m.tparams = [];
    d.methods.push(m);
    return m;
  }
  members(d) {
    const n = d.node, face = d.kind === "interface", self = this.T.self(d), pub = new Set(["public"]);
    const synth = (name, ret, params, native, mods = ["public"]) => this.addMethod(d, { name, ret, params: params.map(([a, type]) => ({ name: a, type })), throws: [], mods: new Set(mods), line: d.line, native });
    for (const c of n.constants) d.fields.push({ name: c.name, type: self, mods: new Set(["public", "static", "final"]), owner: d, line: c.line, constant: c });
    if (d.kind === "enum") { d.inits.push({ static: true, constants: true }); synth("values", arr(self), [], "enum.values", ["public", "static"]); synth("valueOf", self, [["name", this.T.string]], "enum.valueOf", ["public", "static"]); }
    for (const c of n.comps ?? []) this.guard(() => { const type = this.type(c.type, d.scope); d.fields.push({ name: c.name, type, mods: new Set(["private", "final"]), owner: d, line: c.line, comp: true }); });
    for (const m of n.members) this.guard(() => this.context({ static: m.mods?.has("static"), cls: d }, () => {
      const mods = m.mods, not = m.k === "field" ? ["synchronized", "abstract", "native"] : m.k === "ctor" ? ["static", "final", "abstract", ...(d.kind === "enum" ? ["public", "protected"] : [])] : m.k === "method" ? ["transient", "volatile", ...(face ? ["protected", "final", "synchronized"] : [])] : [], no = not.find((x) => mods?.has(x));
      if (no) err(m.line, `modifier ${no} not allowed here`, "modifiers");
      if (m.k === "field" && m.type.name === "var") err(m.line, "'var' is not allowed here", "var");
      if (m.k === "field" && face && !m.init) err(m.line, "= expected", "syntax");
      if (m.k === "field") {
        if (face) for (const x of ["public", "static", "final"]) mods.add(x);
        const type = this.type(m.type, d.scope), f = { name: m.name, type, mods, owner: d, line: m.line, init: m.init, blank: mods.has("final") && !m.init };
        if (d.fields.some((x) => x.name === m.name)) err(m.line, `variable ${m.name} is already defined in class ${d.name}`, "duplicate");
        d.fields.push(f);
        if (m.init) d.inits.push({ static: mods.has("static"), field: f });
      } else if (m.k === "init") d.inits.push({ static: m.static, body: m.body, line: m.line });
      else if (m.k === "ctor" || m.k === "method") {
        const scope = new Scope(d.scope, { method: m }), tparams = this.typeVars(m.tparams, scope, []);
        const f = { name: m.name, tparams, params: m.params.map((q) => ({ name: q.name, type: this.type(q.type, scope), final: q.final, line: q.line })), varargs: m.params.at(-1)?.varargs ?? false, ret: m.k === "ctor" ? VOID : this.type(m.ret, scope), throws: m.throws.map((x) => this.type(x, scope)), mods, line: m.line, body: m.body, scope, owner: d, compact: m.compact };
        const same = (m.k === "ctor" ? d.ctors : d.methods).find((x) => x.name === f.name && x.params.length === f.params.length && x.params.every((q, i) => this.T.same(this.T.erase(q.type), this.T.erase(f.params[i].type))));
        if (same && !same.native && !same.params.every((q, i) => this.T.same(q.type, f.params[i].type))) err(m.line, `name clash: ${this.sig(f)} and ${this.sig(same)} have the same erasure`, "erasure");
        if (same && !same.native) err(m.line, `${m.k === "ctor" ? "constructor" : "method"} ${this.sig(f)} is already defined in ${d.kind} ${d.name}`, "duplicate");
        if (m.k === "ctor") { f.isCtor = true; d.ctors.push(f); return; }
        if (face && !mods.has("private")) mods.add("public");
        if (face && !m.body && !mods.has("default") && !mods.has("static")) mods.add("abstract");
        if (mods.has("abstract")) { const bad = ["private", "static", "final"].find((x) => mods.has(x)); if (bad) err(m.line, `illegal combination of modifiers: abstract and ${bad}`, "modifiers"); if (m.body) err(m.line, face ? "interface abstract methods cannot have body" : "abstract methods cannot have a body", "abstract"); } else if (face && m.body && !mods.has("default") && !mods.has("static") && !mods.has("private")) err(m.line, "interface abstract methods cannot have body", "abstract");
        else if (!m.body && !mods.has("native")) err(m.line, "missing method body, or declare abstract", "abstract");
        if (mods.has("native")) f.native = `${d.path}.${m.name}`;
        this.addMethod(d, f);
      }
    }));
    if (d.kind === "record") {
      const comps = d.fields.filter((f) => f.comp);
      for (const f of comps) if (!d.methods.some((m) => m.name === f.name && !m.params.length)) synth(f.name, f.type, [], "record.get").field = f;
      if (!d.ctors.some((c) => c.params.length === comps.length)) d.ctors.push({ name: d.name, isCtor: true, record: true, tparams: [], params: comps.map((f) => ({ name: f.name, type: f.type })), ret: VOID, throws: [], mods: pub, line: d.line, scope: new Scope(d.scope, {}), owner: d });
      if (!d.methods.some((m) => m.name === "toString" && !m.params.length)) synth("toString", this.T.string, [], "record.toString");
      if (!d.methods.some((m) => m.name === "equals")) synth("equals", P("boolean"), [["o", this.T.object]], "record.equals");
      if (!d.methods.some((m) => m.name === "hashCode")) synth("hashCode", P("int"), [], "record.hashCode");
    }
    if (!d.ctors.length && !face && !d.anon) d.ctors.push({ name: d.name, isCtor: true, implicit: true, tparams: [], params: [], ret: VOID, throws: [], mods: new Set([vis(d.mods)].filter(Boolean)), line: d.line, scope: new Scope(d.scope, {}), owner: d });
  }
  sig(m) { return `${m.name}(${m.params.map((p, i) => (m.varargs && i === m.params.length - 1 ? `${this.T.show(p.type.e)}...` : this.T.show(p.type))).join(",")})`; }

  // ---------------------------------------------------------------- rules between classes
  /** Does m (of a subclass or implementing class d) override o? */
  overrides(m, o, d = m.owner) {
    if (m.name !== o.name || m.params.length !== o.params.length || o.mods.has("private") || o.isCtor || m.isCtor) return false;
    const s = this.T.asSuper(this.T.self(d), o.owner), ms = this.T.asSuper(this.T.self(d), m.owner);
    if (!s || !ms) return false;
    const map = this.T.argsOf(s), mm = this.T.argsOf(ms);
    const all = (same) => m.params.every((p, i) => same(p.type, o.params[i].type));
    return all((a, b) => this.T.same(this.T.erase(a), this.T.erase(b))) || all((a, b) => this.T.same(this.T.erase(this.T.subst(a, mm)), this.T.erase(this.T.subst(b, map))));
  }
  superDecls(d) { const out = new Set(), go = (x) => { for (const s of [x.ext, ...x.impl, ...(x.kind === "interface" ? [this.T.object] : [])]) if (s && !out.has(s.d)) { out.add(s.d); go(s.d); } }; go(d); return [...out]; }
  /** The code a call of m runs on an object of class d; null when nothing implements it. */
  implementation(d, m) {
    d.table ??= new Map();
    if (d.table.has(m)) return d.table.get(m);
    let found = null;
    if (m.mods.has("private") || m.mods.has("static")) found = m;
    for (let c = d; c && !found; c = c.ext?.d) found = c.methods.find((x) => !x.mods.has("abstract") && !x.mods.has("static") && (x === m || this.overrides(x, m, d))) ?? null;
    if (!found) {
      const list = [d, ...this.superDecls(d)].filter((x) => x.kind === "interface").flatMap((x) => x.methods.filter((y) => y.body && y.mods.has("default") && (y === m || this.overrides(y, m, d))));
      found = list.find((a) => list.every((b) => this.T.subclass(a.owner, b.owner))) ?? list[0] ?? null;
    }
    d.table.set(m, found);
    return found;
  }
  rules(d) {
    const supers = this.superDecls(d);
    for (const m of d.methods) this.guard(() => {
      let any = false;
      for (const s of supers) for (const o of s.methods) {
        if (!this.overrides(m, o)) continue;
        if (o.mods.has("static") !== m.mods.has("static")) { if (s.kind === "interface" && o.mods.has("static")) continue; err(m.line, `${this.sig(m)} in ${d.name} cannot override ${this.sig(o)} in ${s.name}\n  ${m.mods.has("static") ? "overriding method is static" : "overridden method is static"}`, "override"); }
        if (m.mods.has("static")) continue;
        any = true;
        const verb = s.kind === "interface" ? (d.kind === "interface" ? "override" : "implement") : "override", start = `${this.sig(m)} in ${d.anon ? d.show : d.name} cannot ${verb} ${this.sig(o)} in ${s.name}`;
        if (o.mods.has("final")) err(m.line, `${start}\n  overridden method is final`, "final");
        if (VIS[vis(m.mods)] < VIS[vis(o.mods)]) err(m.line, `${start}\n  attempting to assign weaker access privileges; was ${vis(o.mods) || "package"}`, "access");
        const want = this.T.subst(o.ret, this.T.argsOf(this.T.asSuper(this.T.self(d), s)));
        if (!(isPrim(want) || isPrim(m.ret) ? this.T.same(want, m.ret) : this.T.sub(this.T.erase(m.ret), this.T.erase(want)))) err(m.line, `${start}\n  return type ${this.T.show(m.ret)} is not compatible with ${this.T.show(want)}`, "override");
        for (const t of m.throws) if (this.checked(t) && !o.throws.some((x) => this.T.sub(t, x))) err(m.line, `${start}\n  overridden method does not throw ${this.T.show(t)}`, "throws");
      }
      if (m.mods.has("@Override") && !any && !m.field) err(m.line, "method does not override or implement a method from a supertype", "override");
    });
    this.guard(() => {
      const all = supers.filter((s) => s.kind === "interface").flatMap((s) => s.methods.filter((m) => m.mods.has("default")));
      for (const a of all) for (const s of supers) for (const b of s.kind === "interface" ? s.methods : []) {
        if (a === b || b.mods.has("static") || a.owner === b.owner || !this.overrides(a, b, d) || this.T.subclass(a.owner, b.owner) || this.T.subclass(b.owner, a.owner)) continue;
        let own = d.methods.some((m) => this.overrides(m, a));
        for (let c = d.ext?.d; c && !own; c = c.ext?.d) own = c.methods.some((m) => this.overrides(m, a, d));
        if (!own && !supers.some((x) => x.kind === "interface" && x !== a.owner && this.T.subclass(x, a.owner) && x.methods.some((m) => this.overrides(m, a)))) err(d.line, `types ${a.owner.name} and ${b.owner.name} are incompatible;\n  ${d.kind} ${d.name} inherits ${b.mods.has("default") ? "unrelated defaults" : "abstract and default"} for ${this.sig(a)} from types ${a.owner.name} and ${b.owner.name}`, "twodefaults");
      }
    });
    this.guard(() => {
      if (d.mods.has("abstract") || d.kind === "interface" || (d.kind === "enum" && d.node.constants.some((c) => c.body))) return;
      for (const s of [d, ...supers]) for (const o of s.methods) {
        if (o.mods.has("abstract") && !this.implementation(d, o) && !(s.kind === "interface" && this.T.find("Object").methods.some((x) => x.mods.has("public") && x.name === o.name && x.params.length === o.params.length))) err(d.line, `${d.anon ? d.show : d.name} is not abstract and does not override abstract method ${this.sig(o)} in ${s.name}`, "notimplemented");
      }
    });
  }

  // ---------------------------------------------------------------- names of types
  findType(name, scope) {
    for (let s = scope; s; s = s.parent) {
      if (s.types.has(name)) return s.types.get(name);
      if (s.cls) { if (s.cls.name === name) return s.cls; const t = this.memberType(s.cls, name); if (t) return t; }
    }
    if (this.tops.has(name)) return this.tops.get(name);
    const d = this.lib?.tops.get(name);
    if (d && (d.pkg === "java.lang" || this.imports.some((i) => i.name === `${d.pkg}.${name}` || i.name === `${d.pkg}.*`))) return d;
    if (d) return null;
    const i = this.imports?.find((x) => x.name.endsWith(`.${name}`) || x.name.endsWith(".*"));
    if (i && this.lib) for (const top of this.lib.tops.values()) if (top.inner.has(name) && this.imports.some((x) => x.name === `${top.pkg}.${top.name}.${name}` || x.name === `${top.pkg}.${top.name}.*`)) return top.inner.get(name);
    return null;
  }
  memberType(d, name) {
    if (d.inner.has(name)) return d.inner.get(name);
    for (const s of [d.ext, ...d.impl]) { const t = s && this.memberType(s.d, name); if (t) return t; }
    return null;
  }
  type(n, scope) {
    if (n.wild) return { k: "w", ...(n.up ? { up: this.type(n.up, scope) } : {}), ...(n.lo ? { lo: this.type(n.lo, scope) } : {}) };
    let t;
    if (PRIMS.has(n.name) || n.name === "void") t = P(n.name);
    else {
      const parts = n.name.split(".");
      let f = this.findType(parts[0], scope);
      let i = 1;
      if (!f) while (i < parts.length && !f) { const top = (this.lib ?? this).tops.get(parts[i]); if (top?.pkg === parts.slice(0, i).join(".")) f = top; i++; }
      for (const q of parts.slice(i)) f = f && !f.k ? this.memberType(f, q) : null;
      if (!f) err(n.line, `cannot find symbol\n  symbol:   class ${parts.at(-1)}`, "symbol");
      if (f.k === "v") {
        for (let s = scope, st = this.cx?.static; s; s = s.parent) {
          if (s.types.has(n.name)) { if (s.cls && st) err(n.line, `non-static type variable ${n.name} cannot be referenced from a static context`, "static"); break; }
          if (s.cls) st ||= s.cls.isStatic;
        }
        t = f;
      } else {
        if (this.lib && f.mods.has("private") && f.outer && this.cx?.cls && this.root(f) !== this.root(this.cx.cls)) err(n.line, `${f.name} has private access in ${f.outer.name}`, "access");
        const a = (n.args ?? []).map((x) => this.type(x, scope));
        if (a.length && a.length !== f.tparams.length) err(n.line, f.tparams.length ? `wrong number of type arguments; required ${f.tparams.length}` : `type ${f.name} does not take parameters`, "typeargs");
        a.forEach((x, i) => {
          if (isPrim(x)) err(n.line, `unexpected type\n  required: reference\n  found:    ${x.n}`, "primarg");
          const map = new Map(f.tparams.map((v, j) => [v, a[j]]));
          for (const b of f.tparams[i].bounds) if (x.k !== "w" && !this.T.sub(x, this.T.subst(b, map))) err(n.line, `type argument ${this.T.show(x)} is not within bounds of type-variable ${f.tparams[i].n}`, "bounds");
        });
        t = cls(f, a);
        if (n.args && !n.args.length) t = { ...t, diamond: true };
      }
    }
    for (let i = 0; i < (n.dims ?? 0); i++) t = arr(t);
    return t;
  }

  // ---------------------------------------------------------------- code
  context(cx, fn) { const old = this.cx; this.cx = cx; try { return fn(); } finally { this.cx = old; } }
  fresh(d, st, m, throws = []) { return { cls: d, static: st, m, ret: m?.ret ?? VOID, handlers: [{ base: true, types: throws }], loops: [], da: new Set(), caught: [], pre: false }; }
  code(d) {
    if (d.done) return;
    d.done = true;
    this.initCode(d);
    for (const m of [...d.ctors, ...d.methods]) this.body(m);
    for (const c of d.ctors) for (let x = c.next, n = 0; x && n < 50; x = x.next, n++) if (x === c) { this.guard(() => err(c.body.body[0].line, "recursive constructor invocation", "recursivector")); return; }
  }
  /** Field initialisers and initialiser blocks. */
  initCode(d) {
    if (d.initsDone) return;
    d.initsDone = true;
    for (const st of [true, false]) {
      const cx = this.fresh(d, st, null), scope = new Scope(d.scope, {});
      this.context(cx, () => {
        if (st) for (const c of d.node.constants) this.guard(() => { c.ctor = this.pickCtor(d, cls(d), c.args, c.line, scope); if (c.body) { c.cd = this.declare(c.body, d, scope); c.cd.anonOf = cls(d); c.cd.isStatic = true; this.finish([c.cd], scope); } });
        for (const i of d.inits.filter((x) => x.static === st && !x.constants)) {
          if (i.field) this.guard(() => { cx.at = i.field; this.init(i.field.init, i.field.type, scope); if (i.field.mods.has("final") && this.constType(i.field.type) && i.field.init.const !== undefined) i.field.const = convert(i.field.init.const, i.field.init.ty.n, i.field.type.n ?? i.field.init.ty.n); }); else this.guard(() => { cx.at = null; this.stmt(i.body, scope); });
        }
      });
      if (st) { for (const f of d.fields) if (f.blank && f.mods.has("static") && !cx.da.has(f)) this.soft(f.line, `variable ${f.name} might not have been initialized`, "uninit"); } else d.fieldDa = cx.da;
    }
  }
  body(m) {
    if (m.checked) return;
    m.checked = true;
    const d = m.owner, st = m.mods.has("static"), scope = m.scope, cx = this.fresh(d, st, m, m.throws);
    if (!m.body && !m.isCtor) return;
    if (m.record) return;
    this.context(cx, () => {
      m.vars = m.params.map((p) => this.addVar(scope, { name: p.name, type: p.type, final: p.final, param: true, init: true, writes: 0 }, m.line));
      if (m.isCtor) {
        const first = m.body?.body[0], explicit = first?.k === "ctorcall";
        if (!explicit) this.guard(() => { m.superCtor = d.kind === "enum" || d.kind === "record" || !d.ext ? null : this.pickCtor(d.ext.d, d.ext, [], m.line, scope, true); });
        if (!(explicit && first.which === "this")) cx.da = new Set(d.fieldDa); else for (const f of d.fields) if (f.blank) cx.da.add(f);
        const live = m.body ? this.stmt(m.body, scope) : true;
        if (live && !m.compact) for (const f of d.fields) if (f.blank && !f.mods.has("static") && cx.da && !cx.da.has(f)) this.soft(m.implicit ? f.line : m.body.end, m.implicit ? `variable ${f.name} not initialized in the default constructor` : `variable ${f.name} might not have been initialized`, "uninit");
      } else if (this.stmt(m.body, scope) && m.ret !== VOID) this.soft(m.body.end, "missing return statement", "missingreturn");
      this.captures(cx);
    });
  }
  captures(cx) { for (const c of cx.caught) if (!c.v.final && c.v.writes > (c.v.init ? 0 : 1)) this.guard(() => err(c.line, `local variables referenced from ${c.lambda ? "a lambda expression" : "an inner class"} must be final or effectively final`, "effectivelyfinal")); }

  addVar(scope, v, line) {
    for (let s = scope; s && !s.cls; s = s.parent) { const o = s.vars.get(v.name); if (o && !(o.binding && v.binding)) err(line, `variable ${v.name} is already defined${this.cx.m ? ` in ${this.cx.m.isCtor ? "constructor" : "method"} ${this.sig(this.cx.m)}` : ""}`, "duplicate"); }
    scope.vars.set(v.name, v);
    v.home = this.cx;
    if (v.init) this.cx.da?.add(v);
    return v;
  }
  // which variables surely have a value: a set, or null in code that is never reached
  merge(a, b) { return !a ? b : !b ? a : new Set([...a].filter((x) => b.has(x))); }
  branch(da, fn) { const old = this.cx.da; this.cx.da = da && new Set(da); const r = fn(), out = r === false ? null : this.cx.da; this.cx.da = old; return [r, out]; }
  assigned(target, line) { // target: local variable or blank final field
    const { da } = this.cx;
    if (target.final && !target.param && !target.init && da?.has(target)) this.soft(line, `variable ${target.name} might already have been assigned`, "final");
    da?.add(target);
    target.writes = (target.writes ?? 0) + 1;
  }

  // ---- statements: each returns whether the next one can be reached
  stmt(s, scope) { return this[`s_${s.k}`](s, scope); }
  s_block(s, parent) {
    const scope = new Scope(parent, {});
    s.scope = scope;
    let live = true;
    for (const x of s.body) {
      if (!live) { this.soft(x.line, "unreachable statement", "unreachable"); live = null; }
      const r = this.guard(() => this.stmt(x, scope));
      if (live !== null) live = r ?? true;
      if (live === false) this.cx.da = null;
    }
    return live !== false && live !== null;
  }
  s_empty() { return true; }
  s_local(s, scope) {
    s.vs = s.vars.map((q) => {
      if (q.type.name === "var" && !this.findType("var", scope)) {
        if (!q.init) err(q.line, `cannot infer type for local variable ${q.name}\n  (cannot use 'var' on variable without initializer)`, "var");
        if (["lambda", "mref", "arrayinit"].includes(q.init.k)) err(q.line, `cannot infer type for local variable ${q.name}`, "var");
        const t = this.ex(q.init, scope);
        if (t === NULL || t === VOID) err(q.line, `cannot infer type for local variable ${q.name}\n  (variable initializer is '${t === NULL ? "null" : "void"}')`, "var");
        return this.addVar(scope, { name: q.name, type: this.T.upper(t), final: s.final, init: true, writes: 0 }, q.line);
      }
      const type = this.type(q.type, scope);
      if (type === VOID) err(q.line, "illegal start of expression", "type");
      const v = this.addVar(scope, { name: q.name, type, final: s.final, init: false, writes: 0, line: q.line }, q.line);
      if (q.init) { this.init(q.init, type, scope); v.init = true; this.cx.da?.add(v); if (s.final && this.constType(type) && q.init.const !== undefined) v.const = convert(q.init.const, q.init.ty.n, type.n ?? q.init.ty.n); }
      return v;
    });
    return true;
  }
  /** An initialiser or assigned value: attributed and converted to the type it is stored in. */
  init(e, type, scope) {
    if (e.k === "arrayinit") { if (type.k !== "a") err(e.line, `illegal initializer for ${this.T.show(type)}`, "types"); e.ty = type; for (const i of e.items) this.init(i, type.e, scope); return; }
    this.ex(e, scope, type);
    this.assign(e, type, e.line);
  }
  s_localclass(s, scope) {
    if (!s.cd) { s.cd = this.declare(s.decl, this.cx.cls, scope); s.cd.isStatic ||= this.cx.static; if (scope.types.has(s.decl.name)) err(s.line, `class ${s.decl.name} is already defined`, "duplicate"); }
    scope.types.set(s.decl.name, s.cd);
    this.finish([s.cd], scope);
    return true;
  }
  s_expr(s, scope) { this.ex(s.e, scope); return true; }
  cond(e, scope) { const t = this.ex(e, scope, P("boolean")); this.assign(e, P("boolean"), e.line); return t; }
  s_if(s, scope) {
    const inner = new Scope(scope, {});
    this.cond(s.c, inner);
    const start = this.cx.da, [a, da] = this.branch(start, () => this.stmt(s.a, new Scope(inner, {})));
    const [b, db] = s.b ? this.branch(start, () => this.stmt(s.b, new Scope(inner, {}))) : [true, start && new Set(start)];
    this.cx.da = this.merge(da, db);
    if (!a || !b) for (const [k, v] of inner.vars) if (!scope.vars.has(k)) scope.vars.set(k, v); // if (!(o instanceof X x)) return; … x …
    return a || b;
  }
  loop(s, scope, test, body) {
    const l = { s, breaks: null, broken: false, label: s.label };
    s.loop = l;
    this.cx.loops.push(l);
    const yes = test ? test() : true, start = this.cx.da;
    if (yes === false) this.soft(s.body.line, "unreachable statement", "unreachable");
    const [live] = this.branch(start, body);
    this.cx.loops.pop();
    this.cx.da = yes === true ? l.breaks : l.broken ? this.merge(start, l.breaks) : start;
    return { forever: yes === true && !l.broken, live };
  }
  constant(e) { return e.const === true ? true : e.const === false ? false : null; }
  s_while(s, scope) { const inner = new Scope(scope, {}); return !this.loop(s, inner, () => { this.cond(s.c, inner); return this.constant(s.c); }, () => this.stmt(s.body, new Scope(inner, {}))).forever; }
  s_do(s, scope) {
    const l = { s, breaks: null, broken: false, label: s.label };
    this.cx.loops.push(l);
    this.stmt(s.body, new Scope(scope, {}));
    this.cx.loops.pop();
    this.cond(s.c, scope);
    return this.constant(s.c) !== true || l.broken;
  }
  s_for(s, parent) {
    const scope = new Scope(parent, {});
    for (const i of s.init) this.stmt(i, scope);
    return !this.loop(s, scope, () => { if (!s.c) return true; this.cond(s.c, scope); return this.constant(s.c); }, () => { const r = this.stmt(s.body, new Scope(scope, {})); for (const u of s.update) this.ex(u.e, scope); return r; }).forever;
  }
  s_foreach(s, parent) {
    const scope = new Scope(parent, {}), t = this.T.upper(this.ex(s.e, scope));
    let el;
    if (t.k === "a") el = t.e;
    else { const it = isPrim(t) ? null : this.T.asSuper(t, this.T.find("Iterable")); if (!it) err(s.e.line, `for-each not applicable to expression type\n  required: array or java.lang.Iterable\n  found:    ${this.T.show(t)}`, "foreach"); el = it.a[0] ? this.T.upper(it.a[0]) : this.T.object; }
    const type = s.type.name === "var" ? el : this.type(s.type, scope);
    if (!this.T.fits(el, type)) err(s.e.line, this.clash(el, type), "types");
    s.v = this.addVar(scope, { name: s.name, type, final: s.final, init: true, writes: 0 }, s.line);
    s.el = el; s.array = t.k === "a";
    this.loop(s, scope, () => null, () => this.stmt(s.body, new Scope(scope, {})));
    return true;
  }
  s_label(s, scope) { s.body.label = s.name; if (["for", "while", "do", "foreach"].includes(s.body.k)) return this.stmt(s.body, scope); const l = { s, label: s.name, plain: true }; this.cx.loops.push(l); const r = this.stmt(s.body, scope); this.cx.loops.pop(); return r || l.broken; }
  s_break(s) {
    const l = this.cx.loops.findLast((x) => (s.label ? x.label === s.label : !x.plain));
    if (!l) err(s.line, s.label ? `undefined label: ${s.label}` : "break outside switch or loop", "break");
    l.breaks = l.broken ? this.merge(l.breaks, this.cx.da) : this.cx.da && new Set(this.cx.da); l.broken = true;
    return false;
  }
  s_continue(s) { if (!this.cx.loops.some((x) => !x.sw && (!s.label || x.label === s.label))) err(s.line, s.label ? `undefined label: ${s.label}` : "continue outside of loop", "break"); return false; }
  s_return(s, scope) {
    const { cx } = this;
    if (cx.lambda) {
      const { want } = cx.lambda;
      if (!s.e) { cx.lambda.types.push(VOID); return false; }
      if (want === VOID) err(s.line, "incompatible types: bad return type in lambda expression\n    unexpected return value", "types");
      cx.lambda.types.push(this.ex(s.e, scope, want)); this.assign(s.e, want, s.line, "bad return type in lambda expression\n    ");
      return false;
    }
    if (!cx.m) err(s.line, "return outside method", "syntax");
    if (s.e) { if (cx.ret === VOID) err(s.e.line, "incompatible types: unexpected return value", "return"); this.init(s.e, cx.ret, scope); } else if (cx.ret !== VOID) err(s.line, "incompatible types: missing return value", "return");
    return false;
  }
  s_throw(s, scope) {
    const t = this.ex(s.e, scope);
    if (!this.T.sub(t, this.T.c("Throwable"))) err(s.line, this.clash(t, this.T.c("Throwable")), "types");
    this.throwing(this.T.upper(t), s.line);
    return false;
  }
  s_try(s, parent) {
    const { cx } = this, scope = new Scope(parent, {}), start = cx.da && new Set(cx.da);
    const types = s.catches.map((c) => { c.tys = c.types.map((x) => { const t = this.type(x, parent); if (!this.T.sub(t, this.T.c("Throwable"))) err(c.line, this.clash(t, this.T.c("Throwable")), "types"); return t; }); for (const a of c.tys) for (const b of c.tys) if (a !== b && this.T.sub(a, b)) err(c.line, `Alternatives in a multi-catch statement cannot be related by subclassing\n    Alternative ${this.T.show(a)} is a subclass of alternative ${this.T.show(b)}`, "caught"); return c.tys; });
    const handler = { types: types.flat(), thrown: [] };
    cx.handlers.push(handler);
    for (const r of s.res) {
      if (r.type) { const type = r.type.name === "var" ? null : this.type(r.type, scope), t = this.ex(r.init, scope, type); if (type) this.assign(r.init, type, r.line); r.v = this.addVar(scope, { name: r.name, type: type ?? t, final: true, init: true, writes: 0 }, r.line); } else this.ex(r.init, scope);
      const t = r.v?.type ?? r.init.ty;
      if (!this.T.sub(t, this.T.c("AutoCloseable"))) err(r.line, `incompatible types: try-with-resources not applicable to variable type\n    (${this.T.show(t)} cannot be converted to AutoCloseable)`, "types");
      const close = this.lookup(t, "close").find((x) => !x.m.params.length);
      r.close = close.m;
      for (const x of close.m.throws) this.throwing(x, r.line);
    }
    const [live, end] = this.branch(cx.da, () => this.stmt(s.body, scope));
    cx.handlers.pop();
    let any = live, da = live ? end : null;
    const before = [];
    for (const c of s.catches) {
      for (const [i, t] of c.tys.entries()) {
        if (before.some((b) => this.T.sub(t, b))) this.soft(c.line, `exception ${this.T.show(t)} has already been caught`, "caught");
        else if (this.checked(t) && !["Exception", "Throwable"].includes(t.d.name) && !handler.thrown.some((x) => this.T.sub(x, t) || this.T.sub(t, x))) this.soft(c.types[i].line, `exception ${this.T.show(t)} is never thrown in body of corresponding try statement`, "neverthrown");
      }
      before.push(...c.tys);
      const inner = new Scope(parent, {});
      const [r, out] = this.branch(start, () => { c.v = this.addVar(inner, { name: c.name, type: c.tys.reduce((a, b) => this.T.lub(a, b)), final: c.tys.length > 1, init: true, writes: 0 }, c.line); return this.stmt(c.body, inner); });
      if (r) { da = any ? this.merge(da, out) : out; any = true; }
    }
    if (s.fin) { const [r, out] = this.branch(start, () => this.stmt(s.fin, parent)); if (!r) { cx.da = null; return false; } if (da && out) da = new Set([...da, ...out]); }
    cx.da = any ? da : null;
    return any;
  }
  s_sync(s, scope) { const t = this.ex(s.e, scope); if (isPrim(t)) err(s.line, `unexpected type\n  required: reference\n  found:    ${t.n}`, "types"); return this.stmt(s.body, scope); }
  s_assert(s, scope) { this.cond(s.c, scope); if (s.m) this.ex(s.m, scope); return true; }
  s_ctorcall(s, scope) {
    const { cx } = this, d = cx.cls;
    if (!cx.m?.isCtor || cx.m.body.body[0] !== s) err(s.line, `call to ${s.which} must be first statement in constructor`, "ctorfirst");
    cx.pre = true;
    s.ctor = s.which === "this" ? this.pickCtor(d, this.T.self(d), s.args, s.line, scope) : this.pickCtor(d.ext.d, d.ext, s.args, s.line, scope);
    if (s.which === "this") cx.m.next = s.ctor.m;
    cx.pre = false;
    return true;
  }
  s_switch(s, scope) { this.switchCases(s.e, scope, null); const sw = s.e; return sw.liveEnd; }
  s_yield(s, scope) { const y = this.cx.yields?.at(-1); if (!y) err(s.line, "yield outside of switch expression", "syntax"); y.types.push(this.ex(s.e, scope, y.want)); y.nodes.push(s.e); return false; }
  s_arrowvalue(s, scope) { return this.cx.yields?.at(-1)?.sw === s.sw && s.sw.isExpr ? this.s_yield(s, scope) : (this.ex(s.e, scope), true); }

  switchCases(e, scope, y) {
    const { cx } = this, t = this.T.upper(this.ex(e.e, scope)), prim = this.T.unbox(t), en = t.k === "c" && t.d.kind === "enum" ? t.d : null;
    if (!en && !this.T.isString(t) && !(prim && ["int", "char", "byte", "short"].includes(prim.n))) err(e.line, `selector type ${this.T.show(t)} is not allowed`, "switch");
    e.mode = en ? "enum" : prim ? "prim" : "string"; e.prim = prim?.n; e.isExpr = Boolean(y);
    const l = { s: e, sw: true, breaks: null, broken: false }, seen = new Set(), start = cx.da && new Set(cx.da), inner = new Scope(scope, {});
    cx.loops.push(l);
    let live = false, out = null, end = false, def = false;
    for (const [i, c] of e.cases.entries()) {
      def ||= c.isDefault;
      c.keys = c.labels.map((q) => {
        if (en) { if (q.k === "name" && !en.fields.some((f) => f.constant && f.name === q.name)) err(q.line, `cannot find symbol\n  symbol:   variable ${q.name}\n  location: class ${en.name}`, "symbol"); if (q.k !== "name" || !en.fields.some((f) => f.constant && f.name === q.name)) err(q.line, "an enum switch case label must be the unqualified name of an enumeration constant", "switch"); if (seen.has(q.name)) err(q.line, "duplicate case label", "switch"); seen.add(q.name); return q.name; }
        const qt = this.ex(q, scope);
        if (q.const === undefined) err(q.line, "constant expression required", "switch");
        if (prim ? !this.narrows(q, prim) && !this.T.widens(qt.n, prim.n) : !this.T.isString(qt)) err(q.line, this.clash(qt, t), "switch");
        if (seen.has(q.const)) err(q.line, "duplicate case label", "switch");
        seen.add(q.const);
        return q.const;
      });
      cx.da = live && !c.arrow ? this.merge(start, cx.da) : start && new Set(start);
      const box = c.arrow ? new Scope(scope, {}) : inner;
      live = true;
      for (const s of c.body) { if (s.k === "arrowvalue") s.sw = e; if (!live) { this.soft(s.line, "unreachable statement", "unreachable"); break; } live = this.guard(() => this.stmt(s, box)) ?? true; }
      if (c.arrow || i === e.cases.length - 1) { if (live) { out = end ? this.merge(out, cx.da) : cx.da; end = true; } if (c.arrow && live && y && c.body[0].k === "block") err(c.line, "switch rule completes without providing a value", "switch"); }
    }
    cx.loops.pop();
    const full = def || (en && en.fields.filter((f) => f.constant).every((f) => seen.has(f.name)) && y);
    if (y && !full) this.soft(e.line, "the switch expression does not cover all possible input values", "switch");
    if (!full) { out = end ? this.merge(out, start) : start; end = true; }
    if (l.broken) { out = end ? this.merge(out, l.breaks) : l.breaks; end = true; }
    cx.da = y ? start : end ? out : null;
    e.liveEnd = end || !e.cases.length;
  }

  // ---- exceptions
  checked(t) { return !this.T.sub(t, this.T.c("RuntimeException")) && !this.T.sub(t, this.T.c("Error")); }
  throwing(t, line) {
    for (const h of [...this.cx.handlers].reverse()) {
      if (h.thrown) { h.thrown.push(t); if (h.types.some((x) => this.T.sub(t, x))) return; } else if (h.types.some((x) => this.T.sub(t, x))) return;
    }
    if (this.checked(t)) this.soft(line, `unreported exception ${this.T.show(t)}; must be caught or declared to be thrown`, "unreported");
  }

  // ---- conversions
  clash(a, b) {
    if (a.k === "w") a = { k: "v", n: "CAP#1" };
    if (b.k === "w") b = { k: "v", n: "CAP#1" };
    if (isPrim(a) && isPrim(b) && isNum(a) && isNum(b)) return `incompatible types: possible lossy conversion from ${a.n} to ${b.n}`;
    return `incompatible types: ${this.T.show(a)} cannot be converted to ${this.T.show(b)}`;
  }
  /** Only primitives and strings can be constants: a final Integer is an object. */
  constType(t) { return isPrim(t) || this.T.isString(t); }
  /** int constants may go into byte, short and char when they fit. */
  narrows(e, to) { return e.const !== undefined && typeof e.const === "number" && ["int", "char", "short", "byte"].includes(e.ty.n) && ["byte", "short", "char"].includes(to.n) && convert(e.const, "int", to.n) === e.const; }
  assign(e, to, line, prefix = "") {
    if (!to || to.k === "u") { if (e.ty === VOID) err(line, "incompatible types: void cannot be converted to Object", "types"); this.convertTo(e, this.T.box(e.ty)); return; }
    if (["lambda", "mref"].includes(strip(e).k)) return;
    let t = e.ty;
    if (t === VOID) err(line, `incompatible types: ${prefix}void cannot be converted to ${this.T.show(to)}`, "types");
    const small = isPrim(to) ? to : this.T.unbox(to);
    if (this.T.fits(t, to)) { this.convertTo(e, to); return; }
    if (small && isPrim(t) && this.narrows(e, small)) { e.const = convert(e.const, "int", small.n); e.ty = t = P(small.n); this.convertTo(e, to); return; }
    const x = strip(e);
    if (x.generic && !isPrim(t) && (x.k === "new" || (!x.targs && mentions(x.m.ret)))) err(line, x.k === "new" ? `incompatible types: cannot infer type arguments for ${x.cd.name}<>` : `incompatible types: inference variable ${(x.m.ret.a?.find((v) => v.k === "v") ?? x.m.tparams[0]).n} has incompatible bounds`, "types");
    err(line, prefix ? `incompatible types: ${prefix}${this.clash(t, to).replace("incompatible types: ", "")}` : this.clash(t, to), isPrim(t) && isPrim(to) && isNum(t) && isNum(to) ? "lossy" : "types");
  }
  convertTo(e, to) { if ((isPrim(e.ty) || isPrim(to)) && !(isPrim(e.ty) && isPrim(to) && e.ty.n === to.n) && to.k !== "u") e.to = to; }

  // ---- expressions
  ex(e, scope, want) {
    const t = this[`x_${e.k}`](e, scope, want);
    e.ty = t;
    return t;
  }
  x_lit(e) { if (e.type !== "null") e.const = e.v; return e.type === "null" ? NULL : e.type === "String" ? this.T.string : P(e.type); }
  x_paren(e, scope, want) { const t = this.ex(e.e, scope, want); e.const = e.e.const; return t; }
  x_this(e, scope) {
    const { cx } = this;
    if (e.of) {
      const d = this.typeName(e.of, scope), o = this.outerPath(d);
      if (!o) err(e.line, `not an enclosing class: ${d?.name ?? "?"}`, "outer");
      if (o.static) err(e.line, "non-static variable this cannot be referenced from a static context", "static");
      e.hops = o.hops;
      return this.T.self(d);
    }
    if (cx.static) err(e.line, "non-static variable this cannot be referenced from a static context", "static");
    e.hops = 0;
    return this.T.self(cx.cls);
  }
  x_name(e, scope) {
    const r = this.lookupVar(e.name, scope);
    if (!r) err(e.line, `cannot find symbol\n  symbol:   variable ${e.name}\n  location: ${this.cx.cls.kind === "interface" ? "interface" : "class"} ${this.cx.cls.name || this.cx.cls.show}`, "symbol");
    if (r.v) {
      const { v } = r;
      e.v = v;
      if (r.captured && v.home) v.home.caught.push({ v, line: e.line, lambda: r.captured === "lambda" });
      if (!v.init && this.cx.da && !this.cx.da.has(v) && !e.lhs) this.soft(e.line, `variable ${v.name} might not have been initialized`, "uninit");
      if (v.const !== undefined && !e.lhs) e.const = v.const;
      return v.type;
    }
    this.mustReach(r.f, r.own ?? r.site, e);
    return this.useField(e, r.f, r.site, scope, r);
  }
  useField(e, f, site, scope, path) {
    e.f = f;
    if (this.cx.at && path && !e.lhs && !this.cx.lambda && f.owner === this.cx.cls && f.mods.has("static") === this.cx.static && !f.constant && f.owner.fields.indexOf(f) >= f.owner.fields.indexOf(this.cx.at)) err(e.line, f === this.cx.at ? "self-reference in initializer" : "illegal forward reference", "forward");
    if (f.mods.has("static")) { if (f.const !== undefined && !e.lhs) e.const = f.const; else if (f.mods.has("final") && f.init && !e.lhs) { f.owner.checker.initCode(f.owner); if (f.const !== undefined) e.const = f.const; } } else if (path) {
      if (this.cx.pre && path.hops === 0) err(e.line, `cannot reference ${f.name} before supertype constructor has been called`, "ctorfirst");
      if (path.static) err(e.line, `non-static variable ${f.name} cannot be referenced from a static context`, "static");
      e.hops = path.hops;
      if (f.blank && !e.lhs && path.hops === 0 && (this.cx.m?.isCtor || !this.cx.m) && f.owner === this.cx.cls && !this.cx.lambda && this.cx.da && !this.cx.da.has(f)) this.soft(e.line, `variable ${f.name} might not have been initialized`, "uninit");
    }
    return this.seen(f.type, site, f.owner, e);
  }
  /** The type of a member as seen from a value of type `site`; generic members get a cast the machine performs. */
  seen(type, site, owner, e) {
    const s = site && this.T.asSuper(site, owner);
    if (!s || !owner.tparams.length) return type;
    const t = s.a.length ? this.T.subst(type, this.T.argsOf(s)) : this.T.erase(type);
    if (e && type.k === "v" && t.k !== "v") e.cast = this.T.erase(t);
    return t.k === "w" ? { ...t, of: t.up ? undefined : this.T.bound(type.k === "v" ? type : { bounds: [] }) } : t;
  }
  lookupVar(name, scope) {
    let captured = null;
    for (let s = scope; s; s = s.parent) {
      if (s.vars.has(name)) return { v: s.vars.get(name), captured };
      if (s.lambda) captured ??= "lambda";
      if (s.cls) {
        const f = this.findField(this.T.self(s.cls), name);
        if (f) { const p = this.outerPath(s.cls); return { f: f.f, site: f.site, own: this.T.self(s.cls), hops: p?.hops ?? 0, static: p?.static }; }
        captured = "class";
      }
    }
    for (const i of this.imports ?? []) { const m = /\.(\w+)\.(\w+|\*)$/.exec(i.name), d = m && (this.lib ?? this).tops.get(m[1]); if (d && (m[2] === "*" || m[2] === name)) { const f = d.fields.find((x) => x.name === name && x.mods.has("static")); if (f) return { f, site: cls(d) }; } }
    return null;
  }
  /** How many enclosing objects away the object of class d is. */
  outerPath(d) {
    let c = this.cx.cls, st = this.cx.static, hops = 0;
    while (c && !(d && this.T.subclass(c, d))) { if (c.isStatic) st = true; c = c.outer; hops++; }
    return c ? { hops, static: st } : null;
  }
  findField(t, name) {
    if (t.k === "v" || t.k === "w") return t.k === "w" ? this.findField(this.T.upper(t), name) : t.bounds.map((b) => this.findField(b, name)).find(Boolean) ?? null;
    if (t.k !== "c") return null;
    const f = t.d.fields.find((x) => x.name === name);
    if (f) return { f, site: t };
    for (const s of this.T.supers(t)) { const r = this.findField(s, name); if (r) return r; }
    return null;
  }
  accessible(m, site) {
    const v = vis(m.mods), here = this.cx.cls;
    if (v === "public" || !this.lib) return true;
    if (v === "private") return this.root(m.owner) === this.root(here) && (m.isCtor || m.mods.has("static") || !site || site.d === m.owner); // not inherited: only seen in its own type
    if (this.root(m.owner) === this.root(here)) return true;
    if (m.owner.lib === here.lib && m.owner.pkg === here.pkg) return true;
    if (v !== "protected") return false;
    for (let c = here; c; c = c.outer) if (this.T.subclass(c, m.owner) && (!site || m.isCtor || this.T.sub(this.T.erase(site), cls(c)))) return true;
    return false;
  }
  /** The class a name expression stands for, or null when it is a value. */
  typeName(e, scope) {
    if (e.k === "name") { if (this.lookupVar(e.name, scope)) return null; const t = this.findType(e.name, scope); return t && !t.k ? t : null; }
    if (e.k === "select") {
      const o = this.typeName(e.e, scope);
      if (o) return this.findField(cls(o), e.name) ? null : this.memberType(o, e.name);
      const full = (x) => (x.k === "name" ? x.name : x.k === "select" ? `${full(x.e)}.${x.name}` : "?"), d = (this.lib ?? this).tops.get(e.name);
      return d && d.pkg && d.pkg === full(e.e) ? d : null;
    }
    return null;
  }
  x_select(e, scope) {
    const d = this.typeName(e.e, scope);
    if (d) {
      const f = this.findField(cls(d), e.name);
      if (!f) err(e.line, `cannot find symbol\n  symbol:   variable ${e.name}\n  location: ${d.kind === "interface" ? "interface" : "class"} ${d.name}`, "symbol");
      if (!f.f.mods.has("static")) err(e.line, `non-static variable ${e.name} cannot be referenced from a static context`, "static");
      this.mustReach(f.f, cls(d), e, "variable");
      return this.useField(e, f.f, f.site, scope, null);
    }
    if (e.e.k === "super") { const s = this.superOf(e.e, scope), f = this.findField(s, e.name); if (!f) err(e.line, `cannot find symbol\n  symbol: variable ${e.name}`, "symbol"); this.mustReach(f.f, s, e); return this.useField(e, f.f, f.site, scope, { hops: 0 }); }
    if (e.lhs && e.e.k === "this" && !e.e.of) { const t = this.ex(e.e, scope), f = this.findField(t, e.name); if (f) { e.own = true; return this.useField(e, f.f, f.site, scope, null); } }
    const t = this.T.upper(this.ex(e.e, scope));
    if (t.k === "a" && e.name === "length") { e.length = true; return P("int"); }
    if (isPrim(t)) err(e.line, `${t.n} cannot be dereferenced`, "deref");
    const f = this.findField(t, e.name);
    if (!f) err(e.line, `cannot find symbol\n  symbol:   variable ${e.name}\n  location: ${this.where(e.e, t)}`, "symbol");
    this.mustReach(f.f, t, e);
    return this.useField(e, f.f, f.site, scope, null);
  }
  where(e, t) { return e.k === "name" && e.v ? `variable ${e.name} of type ${this.T.show(t)}` : `${t.d?.kind === "interface" ? "interface" : "class"} ${this.T.show(t)}`; }
  mustReach(f, site, e) { if (!this.accessible(f, site)) err(e.line, vis(f.mods) === "" ? `${f.name} is not public in ${f.owner.name}; cannot be accessed from outside package` : `${f.name} has ${vis(f.mods)} access in ${f.owner.name}`, "access"); }
  superOf(e, scope) {
    if (e.of) { const d = this.typeName(e.of, scope); if (d?.kind === "interface") return this.cx.cls.impl.find((x) => x.d === d) ?? err(e.line, `not an enclosing class: ${d.name}`, "outer"); return d.ext; }
    if (this.cx.static) err(e.line, "non-static variable super cannot be referenced from a static context", "static");
    return this.cx.cls.ext;
  }
  x_index(e, scope) {
    const t = this.T.upper(this.ex(e.e, scope));
    if (t.k !== "a") err(e.line, `array required, but ${this.T.show(t)} found`, "array");
    this.ex(e.i, scope); this.assign(e.i, P("int"), e.line);
    return t.e;
  }
  x_unary(e, scope) {
    const t = this.T.unbox(this.ex(e.e, scope)), bad = () => err(e.line, `bad operand type ${this.T.show(e.e.ty)} for unary operator '${e.op}'`, "operands");
    if (e.op === "!") { if (t?.n !== "boolean") bad(); this.convertTo(e.e, t); if (e.e.const !== undefined) e.const = !e.e.const; return t; }
    if (!t || !isNum(t) || (e.op === "~" && !INTEGRAL.has(t.n))) bad();
    const r = P(promote(t.n));
    this.convertTo(e.e, r);
    if (e.e.const !== undefined) { const v = convert(e.e.const, t.n, r.n); e.const = e.op === "+" ? v : e.op === "~" ? arith("^", r.n, v, r.n === "long" ? -1n : -1) : r.n === "long" || r.n === "int" ? arith("-", r.n, r.n === "long" ? 0n : 0, v) : -v; }
    return r;
  }
  x_binary(e, scope) {
    const { op } = e, a = this.ex(e.a, scope), b = this.ex(e.b, scope), consts = e.a.const !== undefined && e.b.const !== undefined;
    const bad = () => err(e.line, `bad operand types for binary operator '${op}'\n  first type:  ${this.T.show(a)}\n  second type: ${this.T.show(b)}`, "operands");
    if (op === "+" && (this.T.isString(this.T.upper(a)) || this.T.isString(this.T.upper(b)))) {
      if (a === VOID || b === VOID) err(e.line, "'void' type not allowed here", "types");
      e.concat = true;
      if (consts) e.const = text(e.a.const, a.n) + text(e.b.const, b.n);
      return this.T.string;
    }
    const pa = this.T.unbox(a), pb = this.T.unbox(b);
    if (op === "&&" || op === "||") { if (pa?.n !== "boolean" || pb?.n !== "boolean") bad(); this.convertTo(e.a, pa); this.convertTo(e.b, pb); if (consts) e.const = op === "&&" ? e.a.const && e.b.const : e.a.const || e.b.const; return P("boolean"); }
    if ((op === "==" || op === "!=") && !(isPrim(a) && pb) && !(isPrim(b) && pa)) {
      if (isPrim(a) || isPrim(b)) bad();
      if (!this.T.castable(a, b)) err(e.line, `incomparable types: ${this.T.show(a)} and ${this.T.show(b)}`, "incomparable");
      e.refs = true;
      if (consts) e.const = (e.a.const === e.b.const) === (op === "==");
      return P("boolean");
    }
    if (!pa || !pb) bad();
    if (pa.n === "boolean" || pb.n === "boolean") { if (pa.n !== pb.n || !["&", "|", "^", "==", "!="].includes(op)) bad(); e.type = "boolean"; } else if (["<<", ">>", ">>>"].includes(op)) {
      if (!INTEGRAL.has(pa.n) || !INTEGRAL.has(pb.n)) bad();
      e.type = promote(pa.n);
      this.convertTo(e.a, P(e.type)); this.convertTo(e.b, P("int"));
      if (consts) e.const = arith(op, e.type, convert(e.a.const, pa.n, e.type), convert(e.b.const, pb.n, "int"));
      return P(e.type);
    } else { if (["&", "|", "^"].includes(op) && !(INTEGRAL.has(pa.n) && INTEGRAL.has(pb.n))) bad(); e.type = promote(pa.n, pb.n); }
    this.convertTo(e.a, P(e.type)); this.convertTo(e.b, P(e.type));
    if (consts) { const r = arith(op, e.type, convert(e.a.const, pa.n, e.type), convert(e.b.const, pb.n, e.type)); if (r !== undefined) e.const = r; }
    return ["==", "!=", "<", ">", "<=", ">="].includes(op) ? P("boolean") : P(e.type);
  }
  target(e, scope) { // the left side of an assignment
    const x = strip(e);
    if (!["name", "select", "index"].includes(x.k)) err(e.line, "unexpected type\n  required: variable\n  found:    value", "assignvalue");
    x.lhs = true;
    const t = this.ex(e, scope);
    if (x.length) err(e.line, "cannot assign a value to final variable length", "final");
    return [x, t];
  }
  written(x, line, read) {
    const v = x.v ?? x.f;
    if (!v) return;
    if (read && x.v && !v.init && this.cx.da && !this.cx.da.has(v)) this.soft(line, `variable ${v.name} might not have been initialized`, "uninit");
    if (x.v) {
      if (v.final && v.param) this.soft(line, `final parameter ${v.name} may not be assigned`, "final"); else if (v.final && v.init) err(line, `cannot assign a value to final variable ${v.name}`, "final");
      if (this.cx.lambda && this.cx.outerVars?.has(v)) { v.writes = 9; }
      this.assigned(v, line);
    } else if (v.mods.has("final")) {
      const here = v.blank && v.owner === this.cx.cls && (x.k === "name" || x.own) && !this.cx.lambda && (v.mods.has("static") ? !this.cx.m && this.cx.static : !this.cx.m || this.cx.m.isCtor);
      if (!here) err(line, `cannot assign a value to ${v.mods.has("static") ? "static " : ""}final variable ${v.name}`, "final");
      if (this.cx.da?.has(v)) this.soft(line, `variable ${v.name} might already have been assigned`, "final");
      this.cx.da?.add(v);
    }
  }
  x_assign(e, scope, want) {
    void want;
    const [x, t] = this.target(e.a, scope);
    if (e.op === "=") { this.init(e.b, t, scope); if (t.k === "w" && !t.lo) err(e.line, this.clash(e.b.ty, t), "types"); this.written(x, e.line, false); return t; }
    const op = e.op.slice(0, -1), b = this.ex(e.b, scope), bad = () => err(e.line, `bad operand types for binary operator '${op}'\n  first type:  ${this.T.show(t)}\n  second type: ${this.T.show(b)}`, "operands");
    e.bin = op;
    if (op === "+" && this.T.isString(t)) { if (b === VOID) bad(); e.concat = true; } else {
      const pa = this.T.unbox(t), pb = this.T.unbox(b);
      if (op === "+" && this.T.isString(b)) err(e.line, this.clash(b, t), "types");
      if (!pa || !pb || (pa.n === "boolean") !== (pb.n === "boolean")) bad();
      const shift = ["<<", ">>", ">>>"].includes(op);
      e.prim = pa.n; e.type = pa.n === "boolean" ? "boolean" : shift ? promote(pa.n) : promote(pa.n, pb.n);
      this.convertTo(e.b, P(shift ? "int" : e.type));
    }
    this.written(x, e.line, true);
    return t;
  }
  x_incdec(e, scope) {
    const [x, t] = this.target(e.e, scope), p = this.T.unbox(t);
    if (!p || !isNum(p)) err(e.line, `bad operand type ${this.T.show(t)} for unary operator '${e.op}'`, "operands");
    e.prim = p.n;
    this.written(x, e.line, true);
    return t;
  }
  x_cond(e, scope, want) {
    this.cond(e.c, scope);
    const lazy = [e.a, e.b].some((x) => this.deferred(x)) && want;
    const a = this.ex(e.a, scope, want), b = this.ex(e.b, scope, want), pa = this.T.unbox(a), pb = this.T.unbox(b);
    if (pa && pb && (isPrim(a) || isPrim(b) || (isNum(pa) && isNum(pb) && pa.n !== pb.n))) {
      const t = pa.n === pb.n ? pa : isNum(pa) && isNum(pb) ? (this.narrows(e.a, pb) && isPrim(b) ? pb : this.narrows(e.b, pa) && isPrim(a) ? pa : P(promote(pa.n, pb.n))) : null;
      if (t) { this.convertTo(e.a, t); this.convertTo(e.b, t); if (e.c.const !== undefined && e.a.const !== undefined && e.b.const !== undefined) e.const = convert(e.c.const ? e.a.const : e.b.const, (e.c.const ? a : b).n, t.n); return t; }
    }
    const t = lazy || (want && isPrim(want) === false && want.k !== "u") ? want : a.k === "n" || b.k === "n" ? this.T.lub(this.T.box(a), this.T.box(b)) : this.T.lub(a, b);
    for (const x of [e.a, e.b]) this.assign(x, t, x.line, "bad type in conditional expression\n    ");
    return t;
  }
  x_instanceof(e, scope) {
    const t = this.ex(e.e, scope), to = this.type(e.type, scope);
    if (isPrim(t)) err(e.line, `unexpected type\n  required: reference\n  found:    ${t.n}`, "types");
    if (!this.T.castable(t, to)) err(e.line, this.clash(t, to), "cast");
    if ((to.k === "v" && !this.T.sub(t, to)) || (to.k === "c" && to.a.some((x) => x.k !== "w") && !this.T.sub(t, to))) err(e.line, `${this.T.show(t)} cannot be safely cast to ${this.T.show(to)}`, "erasure");
    e.target = to;
    if (e.bind) e.v = this.addVar(scope, { name: e.bind, type: to, init: true, writes: 0, binding: true }, e.line);
    return P("boolean");
  }
  x_cast(e, scope) {
    const to = this.type(e.type, scope), t = this.ex(e.e, scope, to);
    e.target = to;
    if (["lambda", "mref"].includes(strip(e.e).k)) return to;
    if (!this.T.castable(t, to)) err(e.line, this.clash(t, to), "cast");
    if (e.e.const !== undefined && (isPrim(to) || this.T.isString(to))) e.const = isPrim(to) ? convert(e.e.const, t.n, to.n) : e.e.const;
    return to;
  }
  x_classlit(e, scope) {
    e.target = e.type ? this.type(e.type, scope) : cls(this.typeName(e.name, scope) ?? err(e.line, "cannot find symbol", "symbol"));
    return this.T.c("Class", this.T.box(e.target));
  }
  x_newarray(e, scope) {
    for (const s of e.sizes) { this.ex(s, scope); this.assign(s, P("int"), e.line); }
    const t = this.type(e.type, scope);
    let el = t;
    while (el.k === "a") el = el.e;
    if (el.k === "v" || (el.k === "c" && el.a.some((x) => x.k !== "w" || x.up || x.lo))) err(e.line, "generic array creation", "genericarray");
    return t;
  }
  x_arrayinit(e, scope) {
    const t = this.type(e.type, scope);
    let el = t;
    while (el.k === "a") el = el.e;
    if (el.k === "v" || (el.k === "c" && el.a.length)) err(e.line, "generic array creation", "genericarray");
    this.init(e, t, scope);
    return t;
  }
  x_switchx(e, scope, want) {
    const y = { want, types: [], nodes: [], sw: e };
    (this.cx.yields ??= []).push(y);
    this.switchCases(e, scope, y);
    this.cx.yields.pop();
    const prims = y.types.map((t) => this.T.unbox(t)), t = want && want.k !== "u" ? want : prims.every((p) => p && isNum(p)) ? P(prims.map((p) => p.n).reduce((a, b) => (a === b ? a : promote(a, b)))) : y.types.reduce((a, b) => this.T.lub(a, b), NULL);
    for (const n of y.nodes) this.assign(n, t, n.line, "bad type in switch expression\n    ");
    return t;
  }

  // ---- calls
  /** Methods a value of type t has under this name, without those that are overridden: [{ m, site }] */
  lookup(t, name) {
    if (t.k === "w") return this.lookup(this.T.upper(t), name);
    if (t.k === "v") return (t.bounds.length ? t.bounds : [this.T.object]).flatMap((b) => this.lookup(b, name));
    if (t.k === "a") return this.lookup(this.T.object, name);
    if (t.k !== "c") return [];
    const out = [], seen = new Set(), go = (s) => {
      if (seen.has(s.d)) return;
      seen.add(s.d);
      for (const m of s.d.methods) if (m.name === name && !(s !== t && s.d.kind === "interface" && m.mods.has("private")) && !out.some((o) => this.overrides(o.m, m, t.d)) && !(s !== t && s.d.kind === "interface" && m.mods.has("static"))) out.push({ m, site: s });
      this.T.supers(s).forEach(go);
    };
    go(t);
    return out;
  }
  deferred(e) {
    const x = strip(e);
    if (x.k === "lambda" || x.k === "mref") return true;
    if (x.k === "cond") return this.deferred(x.a) || this.deferred(x.b);
    if (x.k === "new") return Boolean(x.type.args && !x.type.args.length);
    if (x.k !== "call") return false;
    return (x.e?.k === "name" && x.e.name === "Collectors") || (!x.args.length && x.e?.k === "name" && /^(Collections|List|Set|Map|Optional|Comparator|Stream|Function)$/.test(x.e.name)) || (x.e?.k === "name" && x.e.name === "Comparator" && x.args.some((a) => this.deferred(a)));
  }
  descriptor(t) { // the one abstract method of a functional interface
    t = this.T.upper(t);
    if (t.k !== "c" || t.d.kind !== "interface") return null;
    if (t.d.sam === undefined) {
      const list = [];
      for (const s of [t.d, ...this.superDecls(t.d)]) for (const m of s.methods) if (m.mods.has("abstract") && !this.T.find("Object").methods.some((o) => o.mods.has("public") && o.name === m.name && o.params.length === m.params.length) && !list.some((o) => this.overrides(o, m, t.d))) list.push(m);
      t.d.sam = list.length === 1 && !list[0].tparams.length ? list[0] : null;
    }
    const m = t.d.sam;
    if (!m) return null;
    const s = this.T.asSuper(t, m.owner), map = this.T.argsOf(s), low = new Map([...map].map(([v, x]) => [v, x?.k === "w" ? x.lo ?? this.T.upper(x) : x ?? this.T.object])), high = new Map([...map].map(([v, x]) => [v, x?.k === "w" ? x.up ?? x.lo ?? this.T.object : x ?? this.T.object]));
    return { m, d: t.d, params: m.params.map((p) => this.T.subst(p.type, low)), ret: this.T.subst(m.ret, high), throws: m.throws };
  }
  fitsShape(e, formal, vars) {
    const x = strip(e);
    if (x.k === "cond") return this.fitsShape(x.a, formal, vars) && this.fitsShape(x.b, formal, vars);
    if (formal.k === "u") return true;
    if (x.k !== "lambda" && x.k !== "mref") { const t = this.roughly(x); return !isPrim(formal) && (!t || formal.k !== "a") && (!t || formal.k !== "c" || this.T.sub(this.T.erase(t), this.T.erase(formal))); }
    const f = this.descriptor(formal);
    if (!f) return false;
    if (x.k === "mref") return this.refersTo(x, f.params.length, f.ret);
    if (x.params.length !== f.params.length) return false;
    if (x.body.k === "block") { x.gives ??= this.givesValue(x.body); return x.gives === "none" || (f.ret === VOID) === (x.gives === "void"); }
    return f.ret === VOID ? ["call", "assign", "incdec", "new"].includes(strip(x.body).k) : x.gives !== "void";
  }
  /** Is the body of () -> call() a void call? Where a method is overloaded for Runnable and Callable, that decides. */
  voidCall(x, scope) {
    if (x.k !== "lambda" || x.params.length || x.gives || strip(x.body).k !== "call") return;
    const copy = structuredClone(x), saved = [this.errors.length, this.flow.length];
    try { this.withDescriptor({ m: null, d: null, params: [], ret: VOID, throws: [cls(this.T.find("Throwable"))] }, () => this.x_lambda(copy, scope, cls(this.T.find("Runnable")))); x.gives = copy.rty === VOID ? "void" : "value"; } catch (e) { if (!(e instanceof CompileError)) throw e; x.gives = "?"; }
    [this.errors.length, this.flow.length] = saved;
  }
  /** Can Type::name take n arguments: a static method with n parameters, or an instance method with one less? */
  refersTo(x, n, ret) {
    if (x.e?.k === "this" && ret && ret !== VOID) { const l = this.cx.cls.methods.filter((m) => m.name === x.name); if (l.length && l.every((m) => m.ret === VOID)) return false; }
    const d = x.e?.k === "name" && /^[A-Z]/.test(x.e.name) && x.name !== "new" ? this.findType(x.e.name, this.cx.cls.scope) : null;
    if (!d || d.k) return true;
    const all = [d, ...this.superDecls(d)].flatMap((s) => s.methods).filter((m) => m.name === x.name), takes = (m, k) => m.params.length === k || (m.varargs && k >= m.params.length - 1);
    return !all.length || all.some((m) => takes(m, m.mods.has("static") ? n : n - 1) && (!ret || ret === VOID || m.ret !== VOID));
  }
  /** What a call that is looked at later returns, without its type arguments; null when that depends on more. */
  roughly(x) {
    if (x.k === "new") { const t = this.findType(x.type.name.split(".").at(-1), this.cx.cls.scope); return t && !t.k ? cls(t) : null; }
    const l = (this.lib ?? this).tops.get(x.e.name)?.methods.filter((m) => m.name === x.name) ?? [];
    return l.length && l.every((m) => m.ret.k === "c" && m.ret.d === l[0].ret.d) ? l[0].ret : null;
  }
  givesValue(b) { // "value", "void" or "none" (always throws)
    let r = null, loops = false;
    const go = (n) => { if (!n || typeof n !== "object" || n.k === "lambda" || n.k === "class" || n.k === "localclass") return; if (Array.isArray(n)) { n.forEach(go); return; } if (n.k === "return") { r = n.e ? "value" : "void"; return; } if (n.k === "while" && n.c.const) loops = true; for (const key of ["body", "a", "b", "catches", "fin", "e", "cases"]) if (key in n && (key !== "e" || n.k === "switch")) go(n[key]); };
    go(b.body);
    return r ?? (b.body.at(-1)?.k === "throw" || loops ? "none" : "void");
  }
  /**
   * Chooses the overload: subtyping first, then boxing, then variable arguments; the most specific one wins.
   * @param {{ m: object, site: object }[]} cands
   */
  resolve(cands, args, line, scope, { name, want, targs, ctorOf, where }) {
    for (const a of args) if (!this.deferred(a)) { this.ex(a, scope); if (a.ty === VOID) err(a.line, "'void' type not allowed here", "types"); }
    if (cands.length > 1) for (const a of args) this.voidCall(strip(a), scope);
    const tries = [], single = cands.length === 1;
    for (const phase of [1, 2, 3]) {
      const ok = [];
      for (const { m, site } of cands) {
        if (phase === 3 ? !m.varargs || args.length < m.params.length - 1 : m.params.length !== args.length) continue;
        const map = site.a?.length ? this.T.argsOf(site) : new Map(), raw = site.k === "c" && site.d.tparams.length && !site.a.length && !ctorOf;
        const formals = args.map((_, i) => { const p = m.params[Math.min(i, m.params.length - 1)].type, t = phase === 3 && i >= m.params.length - 1 ? p.e : p; return raw && !m.mods.has("static") ? this.T.erase(t) : this.T.subst(t, map); });
        const vars = new Set([...m.tparams, ...(ctorOf ?? [])]), s = new Map();
        s.exact = new Set();
        if (targs) m.tparams.forEach((v, i) => s.set(v, targs[i]));
        else args.forEach((a, i) => { if (!this.deferred(a)) this.T.unify(formals[i], a.ty, s, vars); });
        if (want?.k === "c" && s.size) { // new Box<>(x) and of(x) may take their type from where the result goes
          const ret = ctorOf ? cls(m.owner, m.owner.tparams) : m.ret, up = ret.k === "c" && this.T.asSuper(ret, want.d);
          if (up) up.a.forEach((v, i) => { const w = want.a[i]; if (v.k === "v" && vars.has(v) && s.has(v) && w && !["w", "u"].includes(w.k) && this.T.sub(s.get(v), w)) s.set(v, w); });
        }
        const any = new Map([...vars].map((v) => [v, s.get(v) ?? ANY]));
        let why = null;
        const good = args.every((a, i) => {
          const f = this.T.subst(formals[i], any);
          if (this.deferred(a)) { const r = this.fitsShape(a, f, vars); if (!r) why ??= { i, f, shape: true }; return r; }
          const prims = formals[i].k === "a" && vars.has(formals[i].e) && a.ty.k === "a" && isPrim(a.ty.e); // int[] is no T[]
          const r = !prims && (this.T.fits(a.ty, f, phase === 1) || (strip(a).generic && !isPrim(f) && this.T.sub(this.T.erase(a.ty), this.T.erase(f))));
          if (!r) why ??= { i, f };
          return r;
        }) && [...vars].every((v) => { const x = s.get(v); return !x || v.bounds.every((b) => { const r = this.T.sub(x, this.T.subst(b, any)); if (!r) why = { bound: v, x, b: this.T.subst(b, any) }; return r; }); });
        if (good) ok.push({ m, site, formals, s, vars, phase }); else if (phase === 2 || (phase === 3 && !tries.length)) tries.push({ m, ...why });
      }
      if (!ok.length) continue;
      const better = (a, b) => a.m.params.length === b.m.params.length && a.formals.every((f, i) => { const x = this.T.erase(f), y = this.T.erase(b.formals[i]); if (this.T.same(x, y)) return true; const q = this.deferred(args[i]) && this.descriptor(f), w = q && this.descriptor(b.formals[i]); if (q && w && w.ret === VOID) return true; return isPrim(x) === isPrim(y) ? (isPrim(x) ? this.T.widens(x.n, y.n) : this.T.sub(x, y)) : isPrim(x) === isPrim(args[i].ty ?? NULL); });
      let best = ok.filter((a) => ok.every((b) => a === b || better(a, b)));
      if (best.length > 1) { const real = best.filter((b) => !b.m.mods.has("abstract")); best = real.length ? [real[0]] : [best[0]]; }
      if (!best.length) err(line, `reference to ${name} is ambiguous\n  both method ${this.sig(ok[0].m)} in ${ok[0].m.owner.name} and method ${this.sig(ok[1].m)} in ${ok[1].m.owner.name} match`, "ambiguous");
      return this.commit(best[0], args, line, scope, want, ctorOf);
    }
    const found = args.map((a) => (this.deferred(a) ? (strip(a).k === "lambda" ? "(lambda)" : "?") : this.T.show(a.ty))).join(","), what = ctorOf || where?.ctor ? "constructor" : "method";
    const near = cands.filter((c) => c.m.params.length === args.length || (c.m.varargs && args.length >= c.m.params.length - 1)), why = near.length === 1 ? tries.find((x) => x.m === near[0].m) : null;
    if (why?.i !== undefined && !single && !why.m.varargs && !why.m.tparams.length && !ctorOf?.length && !why.shape) tries.splice(0, tries.length, why);
    if (((single && !cands[0].m.varargs) || (why && tries[0] === why && tries.length === 1)) && tries.length === 1 && tries[0].i !== undefined && !tries[0].m.tparams.length && !ctorOf?.length) {
      const { i, f, shape } = tries[0];
      if (shape) err(args[i].line, this.descriptor(f) ? "incompatible types: incompatible parameter types in lambda expression" : `incompatible types: ${this.T.show(f)} is not a functional interface`, "types");
      err(args[i].line, this.clash(args[i].ty, f), isPrim(args[i].ty) && isPrim(f) && isNum(f) && isNum(args[i].ty) ? "lossy" : "types");
    }
    if (single) { const { m } = cands[0], b = tries.find((x) => x.bound); err(line, `${what} ${name} in ${m.owner.kind} ${this.T.show(this.T.self(m.owner))} cannot be applied to given types;\n  required: ${m.params.map((p) => this.T.show(p.type)).join(",") || "no arguments"}\n  found:    ${found || "no arguments"}\n  reason: ${b ? `inference variable ${b.bound.n} has incompatible bounds` : m.params.length !== args.length ? "actual and formal argument lists differ in length" : "argument mismatch"}`, b ? "bounds" : "arguments"); }
    if (near.length === 1 && near[0].m.varargs) err(line, `${what} ${name} in ${near[0].m.owner.kind} ${near[0].m.owner.name} cannot be applied to given types;\n  found:    ${found}\n  reason: varargs mismatch`, "arguments");
    err(line, `no suitable ${what} found for ${name}(${found || "no arguments"})`, "arguments");
  }
  /** Settles the type variables of the chosen method, looks at lambdas, converts the arguments. */
  commit({ m, formals, s, vars, site, phase }, args, line, scope, want, ctorOf) {
    const ret = ctorOf ? cls(m.owner, m.owner.tparams) : m.mods.has("static") ? m.ret : this.seen(m.ret, site, m.owner, null);
    const full = () => new Map([...vars].map((v) => [v, s.get(v) ?? ANY]));
    if (vars.size && want && want.k !== "u" && ret.k !== "v" && !isPrim(want)) { const learnt = new Map(), up = ret.k === "c" && want.k === "c" ? this.T.asSuper(ret, want.d) ?? ret : ret; learnt.exact = new Set(); this.T.unify(up, want, learnt, vars); for (const [v, t] of learnt) if (!s.has(v) && t.k !== "u") s.set(v, t); }
    const maker = (a, i) => strip(a).k === "mref" && strip(a).name === "new" && vars.has(this.descriptor(formals[i])?.ret); // TreeMap::new for M extends Map<K, D>: last, when K and D are known
    [...args.entries()].sort(([i, a], [j, b]) => maker(a, i) - maker(b, j)).forEach(([i, a]) => {
      let f = this.T.subst(formals[i], full());
      if (this.deferred(a)) {
        if (maker(a, i)) { const v = this.descriptor(formals[i]).ret; if (!s.has(v) && v.bounds[0]) f = this.T.subst(formals[i], new Map([...full(), [v, this.T.subst(v.bounds[0], full())]])); }
        this.ex(a, scope, f);
        const x = strip(a), d = ["lambda", "mref"].includes(x.k) ? this.descriptor(formals[i]) : null;
        if (d) { if (d.ret !== VOID && x.rty && x.rty !== VOID) this.T.unify(d.ret, x.rty, s, vars); d.params.forEach((p, j) => x.ptypes?.[j] && this.T.unify(p, x.ptypes[j], s, vars)); } else this.T.unify(formals[i], a.ty, s, vars);
        if (!d) this.assign(a, this.T.subst(formals[i], full()), a.line);
      } else { if (strip(a).generic && !this.T.fits(a.ty, f)) this.ex(a, scope, f); this.assign(a, f, a.line); }
    });
    if (vars.size && want && want.k !== "u" && ret.k === "v" && !s.has(ret)) s.set(ret, this.T.box(want));
    const map = new Map([...vars].map((v) => [v, s.get(v) && s.get(v).k !== "u" ? s.get(v) : v.bounds[0] ? this.T.erase(v.bounds[0]) : this.T.object]));
    for (const x of m.throws) this.throwing(this.T.subst(x, map), line);
    return { m, ret: this.T.subst(ret, map), va: phase === 3 ? m.params.length - 1 : -1, map };
  }
  x_call(e, scope, want) {
    let cands, site, where, d = null;
    const targs = e.targs?.map((t) => this.type(t, scope));
    if (!e.e) {
      for (let s = scope; s && !cands; s = s.parent) if (s.cls) { const l = this.lookup(this.T.self(s.cls), e.name); if (l.length) { cands = l; d = s.cls; } }
      if (!cands) for (const i of this.imports ?? []) { const q = /\.(\w+)\.(\w+|\*)$/.exec(i.name), c = q && (this.lib ?? this).tops.get(q[1]); if (c && (q[2] === "*" || q[2] === e.name)) { const l = this.lookup(cls(c), e.name).filter((x) => x.m.mods.has("static")); if (l.length) cands = l; } }
      where = `${this.cx.cls.kind === "interface" ? "interface" : "class"} ${this.cx.cls.name || this.cx.cls.show}`;
    } else if (e.e.k === "super") { site = this.superOf(e.e, scope); e.mode = "super"; cands = this.lookup(site, e.name); where = `class ${this.T.show(site)}`; } else {
      const t = this.typeName(e.e, scope);
      if (t) { site = cls(t); e.onType = true; cands = this.lookup(site, e.name); where = `${t.kind === "interface" ? "interface" : "class"} ${t.name}`; } else {
        site = this.T.upper(this.ex(e.e, scope));
        if (isPrim(site)) err(e.line, `${site.n} cannot be dereferenced`, "deref");
        cands = this.lookup(site, e.name); where = this.where(e.e, site);
        if (site.k === "a" && e.name === "clone") { e.m = cands[0].m; e.mode = "virtual"; e.args.length = 0; return site; }
      }
    }
    if (!cands?.length) { const list = e.args.map((a) => (this.deferred(a) ? "?" : this.T.show(this.ex(a, scope)))); err(e.line, `cannot find symbol\n  symbol:   method ${e.name}(${list.join(",")})\n  location: ${where}`, "symbol"); }
    const reach = cands.filter((c) => this.accessible(c.m, e.mode === "super" ? null : site));
    if (!reach.length) this.mustReach({ ...cands[0].m, name: this.sig(cands[0].m) }, site, e);
    const r = this.resolve(reach, e.args, e.line, scope, { name: e.name, want, targs }), { m } = r, st = m.mods.has("static");
    e.m = m; e.va = r.va; e.generic = m.tparams.length > 0;
    if (st) {
      e.mode = "static";
      if (m.owner.kind === "interface" && e.e && !e.onType) err(e.line, `illegal static interface method call\n  the receiver expression should be replaced with the type qualifier '${m.owner.path}'`, "ifacestatic");
    } else if (!e.e) {
      const o = this.outerPath(d);
      if (this.cx.pre && o.hops === 0) err(e.line, `cannot reference this before supertype constructor has been called`, "ctorfirst");
      if (o.static) err(e.line, `non-static method ${this.sig(m)} cannot be referenced from a static context`, "static");
      e.hops = o.hops; e.mode = "virtual";
    } else if (e.onType) err(e.line, `non-static method ${this.sig(m)} cannot be referenced from a static context`, "static");
    else if (e.mode === "super") { if (m.mods.has("abstract")) err(e.line, `abstract method ${this.sig(m)} in ${m.owner.name} cannot be accessed directly`, "abstract"); } else e.mode = "virtual";
    if (e.name === "getClass" && m.owner.name === "Object") return this.T.c("Class", { k: "w", up: this.T.erase(site ?? cls(this.cx.cls)) });
    if (m.ret.k === "v" && r.ret.k !== "v") e.cast = this.T.erase(r.ret);
    return r.ret;
  }
  pickCtor(d, site, args, line, scope, implicit = false) {
    const list = d.ctors.filter((c) => this.accessible(c, null)).map((m) => ({ m, site }));
    if (!list.length) err(line, `${this.sig(d.ctors[0])} has private access in ${d.name}`, "access");
    const r = this.resolve(list, args, line, scope, { name: d.name, where: { ctor: true, implicit } });
    return { m: r.m, va: r.va, args };
  }
  x_new(e, scope, want) {
    let t;
    if (e.outer) {
      const o = this.T.upper(this.ex(e.outer, scope)), d = o.k === "c" ? this.memberType(o.d, e.type.name) : null;
      if (!d) err(e.line, `cannot find symbol\n  symbol:   class ${e.type.name}`, "symbol");
      if (d.isStatic) err(e.line, "qualified new of static class", "static");
      t = cls(d, (e.type.args ?? []).map((a) => this.type(a, scope)));
      if (e.type.args && !e.type.args.length) t.diamond = true;
    } else t = this.type(e.type, scope);
    if (t.k !== "c") err(e.line, `unexpected type\n  required: class\n  found:    type parameter ${this.T.show(t)}`, "newvar");
    const { d } = t;
    if (t.a.some((x) => x.k === "w")) err(e.line, `unexpected type\n  required: class or interface without bounds\n  found:    ${this.T.show(t.a.find((x) => x.k === "w"))}`, "newvar");
    if (d.kind === "enum") err(e.line, "enum classes may not be instantiated", "abstract");
    if (!e.body && (d.mods.has("abstract") || d.kind === "interface")) err(e.line, `${d.name} is abstract; cannot be instantiated`, "abstract");
    if (!d.isStatic && !e.outer && !d.local) { const o = this.outerPath(d.outer); if (!o || o.static) err(e.line, o || this.root(d) === this.root(this.cx.cls) ? "non-static variable this cannot be referenced from a static context" : `an enclosing instance that contains ${d.path} is required`, "static"); e.hops = o.hops; }
    if (d.local && !d.isStatic) { const o = this.outerPath(d.outer); e.hops = o?.hops ?? 0; }
    let r;
    if (d.kind === "interface") { if (e.args.length) err(e.line, "anonymous class implements interface; cannot have arguments", "arguments"); r = null; if (t.diamond) t = want && this.T.asSuper(want, d) ? cls(d, this.T.asSuper(want, d).a.map((x) => (x.k === "w" ? x.lo ?? this.T.upper(x) : x))) : cls(d, d.tparams.map(() => this.T.object)); } else {
      const ctors = d.ctors.filter((c) => this.accessible(c, null) || (e.body && !c.mods.has("private")));
      if (!ctors.length) err(e.line, `${this.sig(d.ctors[0])} has ${vis(d.ctors[0].mods) || "package"} access in ${d.name}`, "access");
      if (t.diamond && !d.tparams.length) err(e.line, `cannot infer type arguments for ${d.path}\n  reason: cannot use '<>' with non-generic class ${d.path}`, "diamond");
      r = this.resolve(ctors.map((m) => ({ m, site: t.diamond ? cls(d, d.tparams) : t })), e.args, e.line, scope, { name: d.name, want, ctorOf: t.diamond ? d.tparams : undefined, where: { ctor: true } });
      if (t.diamond) { t = r.ret; e.generic = true; }
      e.ctor = r;
    }
    e.cd = d;
    if (e.body) {
      if (!e.anon) { e.anon = this.declare(e.body, this.cx.cls, scope); e.anon.anonOf = t; e.anon.isStatic = this.cx.static; this.finish([e.anon], scope); }
      e.cd = e.anon;
      return cls(e.anon);
    }
    return cls(t.d, t.a);
  }
  x_lambda(e, scope, want) {
    const f = want && this.descriptor(want);
    if (!f) err(e.line, want && want.k !== "u" ? `incompatible types: ${this.T.show(want)} is not a functional interface` : "lambda expression not expected here", "types");
    if (f.params.length !== e.params.length) err(e.line, "incompatible types: incompatible parameter types in lambda expression", "types");
    const { cx } = this, inner = new Scope(scope, { lambda: true }), outer = new Set();
    for (let s = scope; s && !s.cls; s = s.parent) for (const v of s.vars.values()) outer.add(v);
    const ret = f.ret.k === "w" ? this.T.upper(f.ret) : f.ret, l = { want: ret === VOID ? VOID : ret, types: [] };
    e.ptypes = [];
    this.context({ ...cx, lambda: l, outerVars: outer, handlers: [{ base: true, types: f.throws }], loops: [], yields: [], da: cx.da && new Set(cx.da) }, () => {
      e.vars = e.params.map((p, i) => { const declared = p.type && p.type.name !== "var" ? this.type(p.type, scope) : null; if (declared) e.ptypes[i] = declared; const t = f.params[i]; return this.addVar(inner, { name: p.name, type: declared ?? (t.k === "u" ? this.T.object : t), init: true, writes: 0 }, e.line); });
      if (e.body.k === "block") { const live = this.stmt(e.body, inner); if (live && ret !== VOID) err(e.line, `incompatible types: bad return type in lambda expression\n    missing return value`, "types"); e.rty = l.types.length ? l.types.reduce((a, b) => this.T.lub(a, b)) : VOID; } else {
        e.rty = this.ex(e.body, inner, ret === VOID ? undefined : ret);
        if (ret !== VOID) this.assign(e.body, ret, e.body.line, "bad return type in lambda expression\n    "); else if (!["call", "assign", "incdec", "new"].includes(strip(e.body).k)) err(e.line, "incompatible types: bad return type in lambda expression\n    lambda body is not compatible with a void functional interface", "types");
      }
    });
    e.fn = f;
    return this.T.upper(want).k === "c" ? this.T.upper(want) : want;
  }
  /** A method reference is checked, and run, as the lambda it abbreviates. */
  x_mref(e, scope, want) {
    const f = want && this.descriptor(want);
    if (!f) err(e.line, want && want.k !== "u" ? `incompatible types: ${this.T.show(want)} is not a functional interface` : "method reference not expected here", "types");
    const names = f.params.map((_, i) => `$${i}`), { line } = e, vars = (from) => names.slice(from).map((name) => ({ k: "name", name, line }));
    const d = e.type ? this.type(e.type, scope) : e.e.k === "super" ? null : this.typeName(e.e, scope), shapes = [];
    const asType = e.type ?? (d && { name: "$T", args: null, dims: 0, line }), inner = new Scope(scope, {});
    if (d) inner.types.set("$T", d.k ? d.d : d);
    if (e.name === "new") {
      const generic = !e.type && d.tparams.length;
      shapes.push(e.type?.dims ? { k: "newarray", type: e.type, sizes: vars(0), line } : { k: "new", type: generic ? { ...asType, args: [] } : asType, outer: null, args: vars(0), body: null, line });
    } else if (d) {
      const T = d.k ? d : cls(d, []);
      shapes.push({ k: "call", e: { k: "name", name: "$T", line }, name: e.name, args: vars(0), line, needs: "static" });
      if (names.length) { shapes.push({ k: "call", e: { k: "name", name: "$0", line }, name: e.name, args: vars(1), line, needs: "instance" }); const p = f.params[0]; if (p.k === "u" || (p.k === "c" && p.d.name === "Object" && T.d?.name !== "Object")) { f.params[0] = this.T.upper(T); e.ptypes = [f.params[0]]; } }
    } else if (e.e.k === "super") shapes.push({ k: "call", e: e.e, name: e.name, args: vars(0), line });
    else { const t = this.ex(e.e, scope); e.recv = { name: "$r", type: t, init: true, writes: 0, final: true }; inner.vars.set("$r", e.recv); shapes.push({ k: "call", e: { k: "name", name: "$r", line }, name: e.name, args: vars(0), line }); }
    let first;
    for (const body of shapes) {
      const lam = { k: "lambda", params: names.map((name) => ({ name, type: null, line })), body, line }, saved = this.flow.length;
      const typed = { ...f, params: f.params };
      try {
        this.withDescriptor(typed, () => this.ex(lam, inner, want));
        if ((body.needs === "static") !== (body.m?.mods.has("static") ?? false) && body.needs) err(line, `invalid method reference\n  ${body.needs === "static" ? "non-static" : "unexpected static"} method ${e.name} found`, "mref");
        e.lam = lam; e.rty = lam.rty; e.fn = lam.fn;
        return lam.ty;
      } catch (x) { if (!(x instanceof CompileError)) throw x; this.flow.length = saved; first = x; }
    }
    if (first.key === "types" && /bad return type/.test(first.message)) throw new CompileError(line, first.message.replace("lambda expression", "method reference"), "types");
    if (first.key === "symbol") err(line, `invalid method reference\n  cannot find symbol\n    symbol:   method ${e.name}()`, "mref");
    throw first.key === "mref" ? first : new CompileError(line, `incompatible types: invalid method reference\n    ${first.message}`, "mref");
  }
  withDescriptor(f, fn) { const old = this.descriptor; let first = true; this.descriptor = (t) => { if (first) { first = false; this.descriptor = old; return f; } return old.call(this, t); }; try { return fn(); } finally { delete this.descriptor; } }
  x_super(e) { return err(e.line, "'.' expected", "syntax"); }
}
export { BOX };
