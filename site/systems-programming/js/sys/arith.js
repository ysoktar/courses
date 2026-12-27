// $((…)): C's integer arithmetic on 64 bits. vars: { get(name, index) → string, set(name, index, string) }
const RE = /\s*(?:(0[xX][0-9a-fA-F]+|\d+#[0-9a-zA-Z]+|\d+)|([A-Za-z_]\w*)|(<<=|>>=|\*\*|\+\+|--|&&|\|\||<<|>>|<=|>=|==|!=|[-+*/%&|^]=|[-+*/%&|^!~<>=?:,()[\]]))/y;
const wrap = (v) => BigInt.asIntN(64, v), BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
export class ArithError extends Error { }
export function arith(src, vars, depth = 0) {
  if (depth > 50) throw new ArithError(`${src}: expression recursion level exceeded (error token is "${src}")`);
  const toks = []; RE.lastIndex = 0;
  for (let at = 0; ;) { RE.lastIndex = at; const m = RE.exec(src); if (!m) { if (src.slice(at).trim()) throw new ArithError(`${src.trim()}: syntax error: operand expected (error token is "${src.slice(at).trim()}")`); break; } toks.push({ n: m[1], id: m[2], op: m[3], at }); at = RE.lastIndex; }
  let i = 0;
  const peek = (op) => toks[i]?.op === op, take = (op) => peek(op) && Boolean(++i);
  const oops = (what) => { const rest = toks[i] ? src.slice(toks[i].at).trim() : ""; throw new ArithError(`${src.trim()}: ${what} (error token is "${rest || src.trim().split(/\s+/).pop()}")`); };
  const need = (op) => { if (!take(op)) oops(op === ")" ? "missing `)'" : "syntax error in expression"); };
  const num = (t) => { const b = /^(\d+)#(.+)$/.exec(t); if (b) return [...b[2]].reduce((s, c) => { const d = parseInt(c, 36); if (d >= Number(b[1])) throw new ArithError(`${t}: value too great for base (error token is "${t}")`); return s * BigInt(b[1]) + BigInt(d); }, 0n); if (/^0\d/.test(t)) { if (/[89]/.test(t)) throw new ArithError(`${t}: value too great for base (error token is "${t}")`); return BigInt(`0o${t.slice(1)}`); } return BigInt(t); };
  const load = (r) => { const s = (vars.get(r.id, r.index) ?? "").trim(); return !s ? 0n : /^-?\d+$/.test(s) && !/^-?0\d/.test(s) ? wrap(BigInt(s)) : arith(s, vars, depth + 1); };
  const store = (r, v) => { vars.set(r.id, r.index, String(v)); return v; };
  const apply = (op, a, b) => {
    switch (op) {
      case "+": return wrap(a + b); case "-": return wrap(a - b); case "*": return wrap(a * b);
      case "/": case "%": if (b === 0n) throw new ArithError(`${src.trim()}: division by 0 (error token is "${src.trim().split(/[/%]=?/).pop().trim()}")`); return op === "/" ? a / b : a % b;
      case "<<": return wrap(a << (b & 63n)); case ">>": return a >> (b & 63n);
      case "&": return a & b; case "|": return a | b; case "^": return a ^ b;
      case "<": return BigInt(a < b); case ">": return BigInt(a > b); case "<=": return BigInt(a <= b); case ">=": return BigInt(a >= b); case "==": return BigInt(a === b); default: return BigInt(a !== b);
    }
  };
  // run = false: skipped by && || ?: – parsed, but nothing changes
  const comma = (run) => { let v = assign(run); while (take(",")) v = assign(run); return v; };
  const assign = (run) => {
    const from = i, t = toks[i];
    if (t?.id) {
      const r = ref(run), op = toks[i]?.op;
      if (op === "=" ) { i++; const v = assign(run); return run ? store(r, v) : v; }
      if (/^(<<|>>|[-+*/%&|^])=$/.test(op ?? "")) { i++; const v = assign(run); return run ? store(r, apply(op.slice(0, -1), load(r), v)) : v; }
      i = from;
    }
    return cond(run);
  };
  const cond = (run) => { const c = bin(0, run); if (!take("?")) return c; const a = comma(run && c !== 0n); need(":"); const b = cond(run && c === 0n); return c !== 0n ? a : b; };
  const bin = (l, run) => {
    if (l === BIN.length) return power(run);
    let a = bin(l + 1, run);
    while (toks[i]?.op && BIN[l].includes(toks[i].op)) { const { op } = toks[i++]; if (op === "||") { const b = bin(l + 1, run && a === 0n); a = BigInt(a !== 0n || b !== 0n); } else if (op === "&&") { const b = bin(l + 1, run && a !== 0n); a = BigInt(a !== 0n && b !== 0n); } else { const b = bin(l + 1, run); a = run ? apply(op, a, b) : 0n; } }
    return a;
  };
  const power = (run) => { const a = unary(run); if (!take("**")) return a; const b = power(run); if (b < 0n) throw new ArithError(`${src.trim()}: exponent less than 0 (error token is "${src.trim().split("**").pop().trim()}")`); return wrap(a ** b); };
  const ref = (run) => { const { id } = toks[i++]; let index = null; if (take("[")) { index = String(comma(run)); need("]"); } return { id, index }; };
  const unary = (run) => {
    const t = toks[i];
    if (!t) oops("syntax error: operand expected");
    if (t.op === "++" || t.op === "--") { i++; if (toks[i]?.id) { const r = ref(run), v = wrap(load(r) + (t.op === "++" ? 1n : -1n)); return run ? store(r, v) : v; } return t.op === "++" ? unary(run) : unary(run); }
    if (t.op === "-") { i++; return wrap(-unary(run)); } if (t.op === "+") { i++; return unary(run); } if (t.op === "!") { i++; return BigInt(unary(run) === 0n); } if (t.op === "~") { i++; return ~unary(run); }
    if (t.op === "(") { i++; const v = comma(run); need(")"); return v; }
    if (t.n) { i++; return num(t.n); }
    if (t.id) { const r = ref(run), v = load(r), op = toks[i]?.op; if (op === "++" || op === "--") { i++; if (run) store(r, wrap(v + (op === "++" ? 1n : -1n))); } return v; }
    return oops("syntax error: operand expected");
  };
  if (!toks.length) return 0n;
  const v = comma(true);
  if (i < toks.length) oops("syntax error in expression");
  return v;
}
