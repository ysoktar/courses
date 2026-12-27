// Java's types and how they relate. { k: "p", n } primitive · { k: "c", d, a } class d with type arguments a · { k: "a", e } array
// · { k: "v", n, bounds } type variable · { k: "w", up?, lo? } wildcard · NULL · ANY (not known yet, fits everywhere).
import { BOX, UNBOX, NUMS } from "./values.js";

const prims = {};
export const P = (n) => (prims[n] ??= { k: "p", n });
export const NULL = { k: "n" }, ANY = { k: "u" }, VOID = P("void");
export const cls = (d, a = []) => ({ k: "c", d, a });
export const arr = (e) => ({ k: "a", e });
export const isPrim = (t) => t.k === "p", isRef = (t) => t.k !== "p";
export const isNum = (t) => t.k === "p" && NUMS.includes(t.n);
export const isRaw = (t) => t.k === "c" && t.d.tparams.length > 0 && t.a.length === 0;

export class Types {
  constructor(find) { this.find = find; } // simple name → class declaration of the library
  c(name, ...a) { return cls(this.find(name), a); }
  get object() { return this.c("Object"); }
  get string() { return this.c("String"); }
  isString(t) { return t.k === "c" && t.d === this.find("String"); }
  box(t) { return t.k === "p" && BOX[t.n] ? this.c(BOX[t.n]) : t; }
  /** The primitive in a box, or null. */
  unbox(t) { if (t.k === "p") return t; const u = this.upper(t); return u.k === "c" && u.d.lib && UNBOX[u.d.name] ? P(UNBOX[u.d.name]) : null; }
  /** What a value of this type can be used as: the bound of a wildcard. */
  upper(t) { return t.k === "w" ? (t.up ? this.upper(t.up) : t.of ? this.upper(t.of) : this.object) : t; }
  bound(v) { return v.bounds[0] ?? this.object; }

  subst(t, map) {
    if (!map || !map.size) return t;
    switch (t.k) {
      case "v": return map.get(t) ?? t;
      case "c": return t.a.length ? cls(t.d, t.a.map((x) => this.subst(x, map))) : t;
      case "a": return arr(this.subst(t.e, map));
      case "w": return { ...t, cap: undefined, ...(t.up ? { up: this.subst(t.up, map) } : {}), ...(t.lo ? { lo: this.subst(t.lo, map) } : {}) };
      default: return t;
    }
  }
  erase(t) { return t.k === "v" ? this.erase(this.bound(t)) : t.k === "c" ? cls(t.d) : t.k === "a" ? arr(this.erase(t.e)) : t.k === "w" ? this.erase(this.upper(t)) : t; }
  argsOf(t) { return new Map(t.d.tparams.map((v, i) => [v, t.a[i]])); }
  self(d) { return cls(d, d.tparams); }
  supers(t) {
    const list = [...(t.d.ext ? [t.d.ext] : []), ...t.d.impl];
    if (t.d.kind === "interface" && !list.length) list.push(this.object);
    return isRaw(t) ? list.map((s) => this.erase(s)) : list.map((s) => this.subst(s, this.argsOf(t)));
  }
  /** t seen as its supertype declared by d: asSuper(ArrayList<String>, Iterable) is Iterable<String>; null when d is no supertype. */
  asSuper(t, d) {
    if (t.k === "v") { for (const b of t.bounds) { const r = this.asSuper(b, d); if (r) return r; } return d.name === "Object" && d.lib ? this.object : null; }
    if (t.k === "w") return this.asSuper(this.upper(t), d);
    if (t.k === "a") return d.lib && ["Object", "Cloneable", "Serializable"].includes(d.name) ? cls(d) : null;
    if (t.k !== "c") return null;
    if (t.d === d) return t;
    for (const s of this.supers(t)) { const r = this.asSuper(s, d); if (r) return r; }
    return null;
  }
  subclass(a, b) { return a === b || Boolean(this.asSuper(cls(a, a.tparams), b)); }

  same(a, b) {
    if (a === b || a.k === "u" || b.k === "u") return true;
    if (a.k !== b.k) return a.k === "v" && b.k === "w" ? Boolean(a.wild) && this.same(a.wild, b) : a.k === "w" && b.k === "v" && this.same(b, a);
    switch (a.k) {
      case "p": return a.n === b.n;
      case "a": return this.same(a.e, b.e);
      case "c": return a.d === b.d && a.a.length === b.a.length && a.a.every((x, i) => this.same(x, b.a[i]));
      case "w": return Boolean(a.up) === Boolean(b.up) && Boolean(a.lo) === Boolean(b.lo) && (!a.up || this.same(a.up, b.up)) && (!a.lo || this.same(a.lo, b.lo));
      case "v": return Boolean(a.wild && b.wild) && this.same(a.wild, b.wild);
      default: return a.k === "n";
    }
  }
  contains(arg, x) { // type argument `arg` allows x
    if (arg.k === "u" || x.k === "u") return true;
    if (arg.k !== "w") return this.same(arg, x);
    if (arg.up) return this.sub(this.upper(x), arg.up);
    if (arg.lo) return x.k === "w" ? Boolean(x.lo) && this.sub(arg.lo, x.lo) : this.sub(arg.lo, x);
    return true;
  }
  /** Subtyping between reference types (and equal primitives). */
  sub(a, b) {
    if (a === b || a.k === "u" || b.k === "u") return true;
    if (a.k === "p" || b.k === "p") return a.k === b.k && a.n === b.n;
    if (a.k === "n" || b.k === "n") return a.k === "n";
    if (b.k === "w") return Boolean(b.lo) && this.sub(a, b.lo);
    if (a.k === "w") return this.sub(this.upper(a), b);
    if (b.k === "v") return a.k === "v" && a.bounds.some((x) => this.sub(x, b));
    if (b.k === "a") return a.k === "a" ? (isPrim(a.e) || isPrim(b.e) ? this.same(a.e, b.e) : this.sub(a.e, b.e)) : a.k === "v" && a.bounds.some((x) => this.sub(x, b));
    const s = this.asSuper(a, b.d);
    return Boolean(s) && (!s.a.length || !b.a.length || b.a.every((x, i) => this.contains(x, s.a[i])));
  }
  widens(a, b) { // primitive widening
    if (a === b) return true;
    if (a === "boolean" || b === "boolean" || b === "char") return false;
    if (a === "char") return NUMS.indexOf(b) >= NUMS.indexOf("int");
    return NUMS.includes(a) && NUMS.indexOf(a) < NUMS.indexOf(b);
  }
  /** May a value of type a be passed as b? strict: without boxing. */
  fits(a, b, strict = false) {
    if (a.k === "u" || b.k === "u") return true;
    if (a.k === "p" && b.k === "p") return this.widens(a.n, b.n);
    if (a.k === "p") return !strict && a.n !== "void" && this.sub(this.box(a), b);
    if (b.k === "p") { const u = strict ? null : this.unbox(a); return Boolean(u) && this.widens(u.n, b.n); }
    return this.sub(a, b);
  }
  castable(a, b) {
    if (a.k === "u" || b.k === "u") return true;
    if (isPrim(a) && isPrim(b)) return a.n === b.n || (isNum(a) && isNum(b));
    if (isPrim(a)) return this.sub(this.box(a), b);
    if (isPrim(b)) { const u = this.unbox(a); return u ? this.widens(u.n, b.n) : a.k === "c" && this.sub(this.box(b), a); }
    if (a.k === "n" || b.k === "n") return true;
    const x = this.erase(a), y = this.erase(b);
    if (this.sub(x, y) || this.sub(y, x)) return !(a.k === "c" && b.k === "c" && a.d === b.d && a.a.length && b.a.length && a.a.some((q, i) => q.k === "c" && b.a[i].k === "c" && !this.same(q, b.a[i])));
    if (x.k === "a" && y.k === "a") return this.castable(x.e, y.e);
    if (x.k !== "c" || y.k !== "c") return false;
    return (x.d.kind === "interface" && !y.d.mods.has("final")) || (y.d.kind === "interface" && !x.d.mods.has("final"));
  }
  /** The nearest common supertype. */
  lub(a, b) {
    if (a.k === "n" || a.k === "u") return b;
    if (b.k === "n" || b.k === "u") return a;
    if (isPrim(a) && isPrim(b) && a.n === b.n) return a;
    a = this.box(a); b = this.box(b);
    if (this.sub(a, b)) return b;
    if (this.sub(b, a)) return a;
    const up = this.upper(a), faces = [];
    for (let t = up.k === "v" ? this.bound(up) : up; t?.k === "c"; t = t.d.ext ? this.supers(t)[0] : null) {
      if (t.d.name !== "Object" && this.sub(b, t)) return t;
      const seen = (x) => { if (x.d.kind === "interface" && !["Serializable", "Cloneable", "Constable"].includes(x.d.name)) { faces.push(x); this.supers(x).forEach(seen); } };
      this.supers(t).forEach(seen);
    }
    for (const f of faces) { if (this.sub(b, f)) return f; const s = this.asSuper(b, f.d); if (s && s.a.length) return cls(f.d, f.a.map(() => ({ k: "w" }))); }
    return this.object;
  }

  /** The unknown type a wildcard stands for. */
  capture(w) { return (w.cap ??= { k: "v", n: "CAP#1", bounds: [this.upper(w)], wild: w }); }
  /** Learns type variables of `map` by matching a formal type with an actual one. exact: the actual type must be kept as it is. */
  unify(formal, actual, map, vars, exact = false) {
    if (!actual || actual.k === "u" || actual.k === "n") return;
    if (formal.k === "v" && vars.has(formal)) {
      const x = actual.k === "w" ? actual.lo ?? this.capture(actual) : this.box(actual), old = map.get(formal);
      if (x.k === "p") return;
      if (!old || old.k === "u") { map.set(formal, x); if (exact) map.exact?.add(formal); } else if (!map.exact?.has(formal)) { map.set(formal, exact ? x : this.lub(old, x)); if (exact) map.exact?.add(formal); }
      return;
    }
    if (formal.k === "a") { if (actual.k === "a" && !(isPrim(actual.e) && formal.e.k === "v")) this.unify(formal.e, actual.e, map, vars, exact); return; }
    if (formal.k === "w") { const f = formal.up ?? formal.lo; if (f) this.unify(f, actual.k === "w" ? (formal.up ? this.upper(actual) : actual.lo) : actual, map, vars, false); return; }
    if (formal.k !== "c" || !formal.a.length) return;
    const s = this.asSuper(this.box(actual), formal.d);
    if (s) formal.a.forEach((f, i) => s.a[i] && this.unify(f, s.a[i], map, vars, f.k === "v"));
  }

  show(t) {
    switch (t.k) {
      case "p": return t.n;
      case "c": return (t.d.show ?? t.d.name) + (t.a.length ? `<${t.a.map((x) => this.show(x)).join(",")}>` : "");
      case "a": return `${this.show(t.e)}[]`;
      case "v": return t.n;
      case "w": return t.up ? `? extends ${this.show(t.up)}` : t.lo ? `? super ${this.show(t.lo)}` : "?";
      case "n": return "<null>";
      default: return "Object";
    }
  }
}
