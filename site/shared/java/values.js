// Java's primitive values in JavaScript: int, short, byte, char (its code), float and double are numbers, long is a BigInt.
export const INTS = ["byte", "short", "char", "int"], NUMS = [...INTS, "long", "float", "double"];
export const BOX = { int: "Integer", long: "Long", double: "Double", float: "Float", boolean: "Boolean", char: "Character", byte: "Byte", short: "Short" };
export const UNBOX = Object.fromEntries(Object.entries(BOX).map(([p, b]) => [b, p]));

export const zero = (n) => (n === "boolean" ? false : n === "long" ? 0n : 0);
const toInt = (x) => (Number.isNaN(x) ? 0 : x >= 2147483647 ? 2147483647 : x <= -2147483648 ? -2147483648 : Math.trunc(x) | 0);
/** A primitive value as another primitive type. */
export function convert(v, from, to) {
  if (from === to || to === "boolean") return v;
  if (to === "double") return Number(v);
  if (to === "float") return Math.fround(Number(v));
  if (to === "long") return from === "float" || from === "double" ? (Number.isNaN(v) ? 0n : BigInt.asIntN(64, v >= 2 ** 63 ? 2n ** 63n - 1n : v <= -(2 ** 63) ? -(2n ** 63n) : BigInt(Math.trunc(v)))) : BigInt(v);
  const i = from === "long" ? Number(BigInt.asIntN(32, v)) : from === "float" || from === "double" ? toInt(v) : v;
  return to === "int" ? i : to === "byte" ? (i << 24) >> 24 : to === "short" ? (i << 16) >> 16 : i & 0xffff;
}
/** The type an operation on two numeric types is carried out in. */
export const promote = (a, b = "int") => ["double", "float", "long"].find((t) => t === a || t === b) ?? "int";

function floatText(v, single) {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "Infinity" : "-Infinity";
  if (v === 0) return Object.is(v, -0) ? "-0.0" : "0.0";
  let digits = Math.abs(v);
  if (single) { let p = 1; while (Math.fround(Number(digits.toPrecision(p))) !== digits) p++; digits = Number(digits.toPrecision(p)); }
  const [m, e] = digits.toExponential().split("e"), d = m.replace(".", ""), x = Number(e), sign = v < 0 ? "-" : "";
  if (x >= -3 && x < 7) return sign + (x < 0 ? `0.${"0".repeat(-x - 1)}${d}` : `${d.slice(0, x + 1).padEnd(x + 1, "0")}.${d.slice(x + 1) || "0"}`);
  return `${sign}${d[0]}.${d.slice(1) || "0"}E${x}`;
}
/** What println shows for a primitive. */
export const text = (v, type) => (type === "char" ? String.fromCharCode(v) : type === "double" || type === "float" ? floatText(v, type === "float") : String(v));

/** a op b, both already of type `type` (shifts: b is an int). Division by zero returns undefined for whole numbers. */
export function arith(op, type, a, b) {
  if (type === "boolean") return op === "&" ? a && b : op === "|" ? a || b : op === "^" ? a !== b : op === "==" ? a === b : a !== b;
  switch (op) { case "==": return a === b; case "!=": return a !== b; case "<": return a < b; case ">": return a > b; case "<=": return a <= b; case ">=": return a >= b; }
  if (type === "long") {
    const wrap = (x) => BigInt.asIntN(64, x);
    switch (op) {
      case "+": return wrap(a + b); case "-": return wrap(a - b); case "*": return wrap(a * b);
      case "/": return b === 0n ? undefined : wrap(a / b); case "%": return b === 0n ? undefined : a % b;
      case "&": return a & b; case "|": return a | b; case "^": return a ^ b;
      case "<<": return wrap(a << BigInt(b & 63)); case ">>": return a >> BigInt(b & 63); default: return wrap(BigInt.asUintN(64, a) >> BigInt(b & 63));
    }
  }
  if (type === "int") {
    switch (op) {
      case "+": return (a + b) | 0; case "-": return (a - b) | 0; case "*": return Math.imul(a, b);
      case "/": return b === 0 ? undefined : (a / b) | 0; case "%": return b === 0 ? undefined : (a % b) | 0;
      case "&": return a & b; case "|": return a | b; case "^": return a ^ b;
      case "<<": return a << b; case ">>": return a >> b; default: return (a >>> b) | 0;
    }
  }
  const r = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : op === "/" ? a / b : a % b;
  return type === "float" ? Math.fround(r) : r;
}
export const hashText = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (Math.imul(31, x) + s.charCodeAt(i)) | 0; return x; };
