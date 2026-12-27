// The types of C: how big they are, how gcc writes them, what fits together.
const int = (name, size, signed, rank) => ({ k: "int", name, size, align: size, signed, rank });
export const T = {
  void: { k: "void", name: "void", size: 1, align: 1 }, bool: int("_Bool", 1, false, 0), char: int("char", 1, true, 1), schar: int("signed char", 1, true, 1), uchar: int("unsigned char", 1, false, 1), short: int("short int", 2, true, 2), ushort: int("short unsigned int", 2, false, 2),
  int: int("int", 4, true, 3), uint: int("unsigned int", 4, false, 3), long: int("long int", 8, true, 4), ulong: int("long unsigned int", 8, false, 4), llong: int("long long int", 8, true, 5), ullong: int("long long unsigned int", 8, false, 5),
  float: { k: "float", name: "float", size: 4, align: 4 }, double: { k: "float", name: "double", size: 8, align: 8 }, ldouble: { k: "float", name: "long double", size: 16, align: 16 },
};
export const ptr = (to) => ({ k: "ptr", to, size: 8, align: 8 });
/** n: null when not known (yet); vla: the variable that holds the number of elements */
export const arr = (of, n, vla = null) => ({ k: "array", of, n, vla, align: of.align, get size() { return this.n == null ? 0 : this.n * this.of.size; } });
export const fun = (ret, params, variadic = false, old = false) => ({ k: "func", ret, params, variadic, old, size: 1, align: 1 });
export const isInt = (t) => t.k === "int", isNum = (t) => t.k === "int" || t.k === "float", isPtr = (t) => t.k === "ptr", isAgg = (t) => t.k === "struct" || t.k === "union", isScalar = (t) => isNum(t) || isPtr(t);
export const isVla = (t) => t.k === "array" && (t.vla !== null || isVla(t.of));
/** How a value is held: i/u 32-bit numbers, l/q 64-bit BigInts, f/d floating point, p addresses, s memory, v nothing */
export const cls = (t) => (t.k === "int" ? (t.size === 8 ? (t.signed ? "l" : "q") : t.signed || t.size < 4 ? "i" : "u") : t.k === "float" ? (t.size === 4 ? "f" : "d") : t.k === "void" ? "v" : isAgg(t) ? "s" : "p");
export const plain = (t) => (t.const || t.volatile ? { ...t, const: false, volatile: false, ...(t.k === "array" ? {} : {}) } : t);
export const withConst = (t) => (t.k === "array" ? arr(withConst(t.of), t.n, t.vla) : { ...t, const: true, ...(isAgg(t) ? { self: t.self ?? t } : {}) });
export function same(a, b) {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case "ptr": return same(a.to, b.to); case "array": return same(a.of, b.of) && (a.n == null || b.n == null || a.n === b.n);
    case "func": return same(a.ret, b.ret) && (a.old || b.old || (a.params.length === b.params.length && a.variadic === b.variadic && a.params.every((p, i) => same(p, b.params[i]))));
    case "struct": case "union": return (a.self ?? a) === (b.self ?? b); case "int": case "float": return a.name === b.name || (a.enum && b.name === "unsigned int") || (b.enum && a.name === "unsigned int") || (a.enum && b.enum) || false;
    default: return true;
  }
}
/** As gcc writes a type in its messages. */
export function show(t, inner = "") {
  const c = t.const ? "const " : "";
  switch (t.k) {
    case "ptr": { const s = `*${t.const ? " const" : ""}${t.const && inner ? " " : ""}${inner}`; return show(t.to, t.to.k === "array" || t.to.k === "func" ? `(${s})` : s); }
    case "array": return show(t.of, `${inner}[${t.n ?? ""}]`);
    case "func": return show(t.ret, `${inner}(${t.params.map((p) => show(p)).join(", ") || (t.old ? "" : "void")}${t.variadic ? ", ..." : ""})`).replace(/^(\S+) \(/, "$1(").replace(/ \((?=\*\))/, " (");
    default: return `${c}${t.alias ?? t.name}${inner ? (inner[0] === "[" || (inner[0] === "(" && inner[1] !== "*") ? "" : " ") + inner : ""}`;
  }
}
export const quoted = (t) => `‘${show(t)}’${t.alias && t.alias !== t.name ? ` {aka ‘${show({ ...t, alias: undefined })}’}` : t.k === "ptr" && t.to.alias && t.to.alias !== t.to.name ? ` {aka ‘${show(ptr({ ...t.to, alias: undefined }))}’}` : ""}`;
export const promote = (t) => (isInt(t) && t.rank < 3 ? T.int : isInt(t) && t.enum ? T.uint : plain(t));
/** The usual arithmetic conversions. */
export function common(a, b) {
  if (a.k === "float" || b.k === "float") { const r = (t) => (t.k === "float" ? t.size : 0), w = Math.max(r(a), r(b)); return w === 16 ? T.ldouble : w === 8 ? T.double : T.float; }
  a = promote(a); b = promote(b);
  if (a.signed === b.signed) return a.rank >= b.rank ? a : b;
  const [u, s] = a.signed ? [b, a] : [a, b];
  if (u.rank >= s.rank) return u;
  if (s.size > u.size) return s;
  return s.rank === 5 ? T.ullong : T.ulong;
}
/** Brings an integer (number or BigInt) into the range of a type; the result has the form of its class. */
export function fit(v, t) {
  if (t === T.bool || t.name === "_Bool") return Number(v) !== 0 ? 1 : 0;
  if (t.size === 8) { const b = typeof v === "bigint" ? v : big(v); return t.signed ? BigInt.asIntN(64, b) : BigInt.asUintN(64, b); }
  const n = typeof v === "bigint" ? Number(BigInt.asIntN(32, v)) : toInt(v);
  switch (t.size) { case 1: return t.signed ? (n << 24) >> 24 : n & 255; case 2: return t.signed ? (n << 16) >> 16 : n & 65535; default: return t.signed ? n | 0 : n >>> 0; }
}
export const big = (n) => (Number.isFinite(n) ? BigInt(Math.trunc(n)) : -0x8000000000000000n);
export const toInt = (n) => (Number.isInteger(n) ? n : Number.isFinite(n) ? Math.trunc(n) : -2147483648);
