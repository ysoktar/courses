// Pseudocode, read. The blocks are the indentation; braces, "then", "do" and round brackets around a condition may be written or left out.
import { t } from "../../../shared/js/i18n.js";

export class PseudoError extends Error { constructor(line, message) { super(message); this.line = line; } }
const fail = (line, tr, en) => { throw new PseudoError(line, t(tr, en)); };

const WORDS = new Set(["for", "to", "downto", "while", "if", "else", "return", "and", "or", "not", "in", "repeat", "until", "mod", "div", "new", "break", "continue", "do", "then"]);
const NAMES = { "∞": "infinity", "≤": "<=", "≥": ">=", "≠": "!=", "−": "-", "·": "*", "×": "*", "∈": "in", "∉": "notin", "∪": "union", "∅": "emptyset", "←": "=" };
const TOKEN = /\s*(?:(\d+(?:\.\d+)?(?!\.\d))|(\d+)(?=\.\.)|("[^"]*"|'[^']*')|([A-Za-z_ıİğĞüÜşŞöÖçÇ\u0370-\u03ff][\wıİğĞüÜşŞöÖçÇ\u0370-\u03ff₀-₉]*'*)|(\+\+|--|\+=|-=|\*=|==|!=|<=|>=|&&|\|\||\.\.|[∞≤≥≠−·×∈∉∪∅←⌊⌋⌈⌉√]|[-+*/^%=<>()[\]{},.:;!]))/y;

/** One line → tokens { k: "num" | "str" | "id" | "op", v }. */
function scan(text, line) {
  const out = [];
  let at = 0;
  while (at < text.length) {
    if (/^\s*$/.test(text.slice(at))) break;
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(text);
    if (!m) fail(line, `“${text.slice(at).trim()[0]}” işareti okunamadı.`, `Cannot read the sign “${text.slice(at).trim()[0]}”.`);
    at = TOKEN.lastIndex; const before = out.length, tight = !/^\s/.test(m[0]);
    if (m[1] ?? m[2]) out.push({ k: "num", v: Number(m[1] ?? m[2]) });
    else if (m[3]) out.push({ k: "str", v: m[3].slice(1, -1) });
    else if (m[4]) { const w = m[4].toLowerCase(); out.push(w === "nil" || w === "null" ? { k: "id", v: "NIL" } : w === "true" || w === "false" ? { k: "id", v: w } : { k: WORDS.has(m[4]) ? "op" : "id", v: m[4] }); }
    else { const v = NAMES[m[5]] ?? { "&&": "and", "||": "or", "!": "not", "%": "mod" }[m[5]] ?? m[5]; out.push(v === "infinity" || v === "emptyset" ? { k: "id", v } : { k: "op", v }); }
    out[before].tight = tight;
  }
  return out;
}

/** Source text → lines { n, indent, text, label, toks }: comments, empty lines and braces that only mark a block are gone. */
export function linesOf(source) {
  const out = [];
  source.split("\n").forEach((raw, i) => {
    const label = /\/\/@([\w,]+)/.exec(raw)?.[1] ?? null;
    let text = raw.replace(/\/\/.*$/, "").replace(/\t/g, "    ").trimEnd();
    const indent = text.length - text.trimStart().length;
    text = text.trim().replace(/;$/, "");
    text = text.replace(/^\}\s*/, "");
    const open = text.split("{").length - text.split("}").length;
    if (open > 0) text = text.replace(/\s*\{$/, ""); else if (open < 0) text = text.replace(/\s*\}$/, "");
    if (!text) return;
    out.push({ n: i + 1, indent, text, label, toks: scan(text, i + 1) });
  });
  return out;
}

class Line {
  constructor({ n, toks }) { this.n = n; this.toks = toks; this.i = 0; }
  get now() { return this.toks[this.i]; }
  is(v, ahead = 0) { const x = this.toks[this.i + ahead]; return x != null && x.k !== "str" && x.v === v && (x.k === "op" || x.k === "id"); }
  eat(v) { if (this.is(v)) { this.i++; return true; } return false; }
  need(v) { if (!this.eat(v)) fail(this.n, `Burada “${v}” bekleniyordu${this.now ? `, “${this.now.v}” geldi` : ""}.`, `“${v}” was expected here${this.now ? `, not “${this.now.v}”` : ""}.`); }
  name() { const x = this.now; if (x?.k !== "id") fail(this.n, `Burada bir ad bekleniyordu${x ? `, “${x.v}” geldi` : ""}.`, `A name was expected here${x ? `, not “${x.v}”` : ""}.`); this.i++; return x.v; }
  get done() { return this.i >= this.toks.length; }
  end() { if (!this.done && !this.is(";")) fail(this.n, `“${this.now.v}” burada anlamsız kaldı.`, `“${this.now.v}” makes no sense here.`); }

  expr() { return this.or(); }
  or() { let a = this.and(); while (this.eat("or")) a = { k: "or", a, b: this.and(), n: this.n }; return a; }
  and() { let a = this.not(); while (this.eat("and")) a = { k: "and", a, b: this.not(), n: this.n }; return a; }
  not() { return this.eat("not") ? { k: "not", a: this.not(), n: this.n } : this.compare(); }
  compare() {
    const a = this.sum(), list = [];
    while (this.now?.k === "op") {
      let op = this.now.v; const one = op === "=", two = op === "not" && this.is("in", 1);
      if (!two && !["==", "=", "!=", "<", ">", "<=", ">=", "in", "notin"].includes(op)) break;
      if (op === "=") op = "=="; if (two) { op = "notin"; this.i++; }
      this.i++; list.push([op, this.sum(), one]);
    }
    if (!list.length) return a;
    let left = a, all = null; // 1 ≤ i ≤ n means both
    for (const [op, b, one] of list) { const c = { k: "bin", op, a: left, b, n: this.n, one }; all = all ? { k: "and", a: all, b: c, n: this.n } : c; left = b; }
    return all;
  }
  sum() { let a = this.product(); while (this.is("+") || this.is("-") || this.is("union")) a = { k: "bin", op: this.toks[this.i++].v, a, b: this.product(), n: this.n }; return a; }
  product() { let a = this.unary(); while (this.is("*") || this.is("/") || this.is("mod") || this.is("div")) a = { k: "bin", op: this.toks[this.i++].v, a, b: this.unary(), n: this.n }; return a; }
  unary() { if (this.eat("-")) return { k: "neg", a: this.unary(), n: this.n }; if (this.eat("√")) return { k: "call", f: { k: "name", v: "sqrt", n: this.n }, args: [this.unary()], n: this.n }; return this.power(); }
  power() { const a = this.after(); return this.eat("^") ? { k: "bin", op: "^", a, b: this.unary(), n: this.n } : a; }
  list(close) { const out = []; if (this.eat(close)) return out; do out.push(this.expr()); while (this.eat(",")); this.need(close); return out; }
  after() {
    let a = this.atom();
    for (;;) {
      if (this.eat("(")) a = { k: "call", f: a, args: this.list(")"), n: this.n };
      else if (this.eat("[")) {
        const first = this.expr();
        if (this.eat("..")) { a = { k: "slice", a, from: first, to: this.expr(), n: this.n }; this.need("]"); continue; }
        const index = [first]; while (this.eat(",")) index.push(this.expr());
        this.need("]"); for (const i of index) a = { k: "index", a, i, n: this.n };
      } else if (this.is(".") ) { this.i++; a = { k: "field", a, f: this.name(), n: this.n }; } else return a;
    }
  }
  atom() {
    const x = this.now, n = this.n;
    if (!x) fail(n, "Satır yarım kaldı: burada bir değer bekleniyordu.", "The line is not finished: a value was expected here.");
    this.i++;
    if (x.k === "num" && this.now?.tight && (this.now.k === "id" || this.is("("))) return { k: "bin", op: "*", a: { k: "lit", v: x.v, n }, b: this.power(), n }; // 2n, 3(n − 1)
    if (x.k === "num" || x.k === "str") return { k: "lit", v: x.v, n };
    if (x.k === "id") return { k: "name", v: x.v, n };
    if (x.v === "(") { const l = this.list(")"); return l.length === 1 ? l[0] : { k: "tuple", list: l, n }; }
    if (x.v === "[") return { k: "array", list: this.list("]"), n };
    if (x.v === "{") return { k: "set", list: this.list("}"), n };
    if (x.v === "⌊" || x.v === "⌈") { const a = this.expr(); this.need(x.v === "⌊" ? "⌋" : "⌉"); return { k: x.v === "⌊" ? "floor" : "ceil", a, n }; }
    if (x.v === "new") { this.eat("array"); this.eat("table"); if (this.now?.k === "id") this.i++; this.need("["); const dims = []; do { const from = this.expr(); dims.push([from, this.eat("..") ? this.expr() : null]); } while (this.eat(",")); this.need("]"); return { k: "new", dims, n }; }
    this.i--;
    return fail(n, `Burada bir değer bekleniyordu, “${x.v}” geldi.`, `A value was expected here, not “${x.v}”.`);
  }
}

const TARGET = new Set(["name", "index", "field"]);
function target(e, line) { if (e.k === "tuple") { e.list.forEach((x) => target(x, line)); return e; } if (!TARGET.has(e.k)) fail(line, "Atamanın solunda bir değişken ya da dizi öğesi olmalı.", "The left side of an assignment must be a variable or an array element."); return e; }

/** A statement that needs no block. */
function simple(L) {
  const n = L.n;
  if (L.eat("return")) { if (L.done || L.is(";")) return { k: "return", e: null, n }; const list = [L.expr()]; while (L.eat(",")) list.push(L.expr()); L.end(); return { k: "return", e: list.length > 1 ? { k: "tuple", list, n } : list[0], n }; }
  if (L.eat("break")) { L.end(); return { k: "break", n }; }
  if (L.eat("continue")) { L.end(); return { k: "continue", n }; }
  if ((L.is("swap") || L.is("exchange")) && L.toks.length > 1 && !L.is("=", 1) && !L.is(".", 1)) { L.i++; const round = L.eat("("), a = target(L.expr(), n); if (!L.eat("with") && !L.eat("and")) L.need(","); const b = target(L.expr(), n); if (round) L.need(")"); L.end(); return { k: "swap", a, b, n }; }
  // "a = 1" and "a = b = 1", but not a comparison: read the left side without "="
  const list = [L.sum()];
  if (L.is(",")) { while (L.eat(",")) list.push(L.sum()); if (!L.is("=")) fail(n, "Virgülle ayrılmış adlardan sonra “=” bekleniyordu.", "After names divided by commas “=” was expected."); }
  const to = list.length > 1 ? { k: "tuple", list, n } : list[0];
  if (L.eat("=")) {
    target(to, n); const more = [to];
    let e = L.expr();
    while (e.one && TARGET.has(e.a.k)) { more.push(e.a); e = e.b; }
    if (L.is(",")) { const l = [e]; while (L.eat(",")) l.push(L.expr()); e = { k: "tuple", list: l, n }; }
    L.end(); return { k: "set=", to: more, e, n };
  }
  for (const op of ["+=", "-=", "*="]) if (L.eat(op)) { target(to, n); const e = L.expr(); L.end(); return { k: "set=", to: [to], e: { k: "bin", op: op[0], a: to, b: e, n }, n }; }
  for (const [op, s] of [["++", "+"], ["--", "-"]]) if (L.eat(op)) { target(to, n); L.end(); return { k: "set=", to: [to], e: { k: "bin", op: s, a: to, b: { k: "lit", v: 1, n }, n }, n }; }
  L.end();
  if (to.k !== "call") fail(n, "Bu satır bir şey yapmıyor: atama, çağrı ya da return değil.", "This line does nothing: it is no assignment, call or return.");
  return { k: "do", e: to, n };
}

/** The statements of a line, divided by ";". quiet: the line reports itself once, not at each of them. */
function several(L, inline) { const out = []; do { if (L.done) break; out.push(simple(L)); } while (L.eat(";")); L.end(); out.forEach((s, i) => { s.quiet = inline || i < out.length - 1; }); return out; }

/** @returns {{ funcs: Map<string, { name, params, body, n }>, top: object[], labels: Map<number, string>, lines }} */
export function parse(source) {
  const lines = linesOf(source), funcs = new Map(), labels = new Map();
  let at = 0;
  for (const l of lines) if (l.label) labels.set(l.n, l.label);
  const block = (indent, n, what) => {
    const first = lines[at];
    if (!first || first.indent <= indent) fail(n, `${what}: altında içeriden başlayan bir satır yok.`, `${what}: no indented line follows it.`);
    const out = [];
    while (at < lines.length && lines[at].indent >= first.indent) { if (lines[at].indent > first.indent) fail(lines[at].n, "Bu satırın girintisi öncekilerle uyuşmuyor.", "The indentation of this line does not fit the ones before it."); out.push(...statement()); }
    if (at < lines.length && lines[at].indent > indent) fail(lines[at].n, "Bu satırın girintisi hiçbir bloğa uymuyor.", "The indentation of this line fits no block.");
    return out;
  };
  // the body of if, while, for: the rest of the line, or the block under it
  const body = (L, l, inline = true) => { L.eat(":"); if (!L.done) return several(L, inline); return block(l.indent, l.n, l.text.length > 34 ? `${l.text.slice(0, 32)}…` : l.text); };
  function statement() {
    const l = lines[at++], L = new Line(l), n = l.n;
    if (L.eat("if")) {
      const c = L.expr(); L.eat("then"); const yes = body(L, l); let no = null;
      const next = lines[at];
      if (next && next.indent === l.indent && next.toks[0].k === "op" && next.toks[0].v === "else") { at++; const E = new Line(next); E.i = 1; if (E.is("if")) { at--; lines[at] = { ...next, toks: next.toks.slice(1) }; no = statement(); } else no = body(E, next, false); }
      return [{ k: "if", c, yes, no, n }];
    }
    if (L.eat("else")) fail(n, "Bu else'in aynı girintide bir if'i yok.", "This else has no if with the same indentation.");
    if (L.eat("while")) { const c = L.expr(); L.eat("do"); return [{ k: "while", c, body: body(L, l), n }]; }
    if (L.is("repeat") || (L.is("do") && L.toks.length === 1)) {
      L.i = 1; const b = block(l.indent, n, l.text), next = lines[at];
      if (!next || next.indent !== l.indent || !["until", "while"].includes(next.toks[0].v)) fail(n, "Döngünün sonunda until (ya da while) satırı yok.", "There is no until (or while) line at the end of the loop.");
      at++; const E = new Line(next), stop = next.toks[0].v === "until"; E.i = 1; const c = E.expr(); E.end();
      return [{ k: "repeat", c, stop, body: b, n, m: next.n }];
    }
    if (L.eat("for")) {
      const round = L.is("(") && closes(L); if (round) L.i++;
      if (L.eat("each") || L.eat("all")) {
        if (!L.is("in", 1)) L.eat("edge") || L.eat("vertex"); const v = target(L.after(), n); L.need("in"); const e = L.expr(); if (round) L.need(")"); L.eat("do");
        return [{ k: "each", v, e, body: body(L, l), n }];
      }
      const v = L.name(); L.need("="); const from = L.expr(), down = L.is("downto"); if (!L.eat("downto")) L.need("to"); const to = L.expr(); if (round) L.need(")"); L.eat("do");
      return [{ k: "for", v, from, to, down, body: body(L, l), n }];
    }
    return several(L, false);
  }
  /** Whether the bracket that opens here closes at the end of the line's head. */
  function closes(L) { let d = 0; for (let i = L.i; i < L.toks.length; i++) { const x = L.toks[i]; if (x.k !== "op") continue; if (x.v === "(") d++; if (x.v === ")" && --d === 0) return L.is("each", 1) || L.is("all", 1) || (L.toks[L.i + 1]?.k === "id" && L.is("=", 2)); } return false; }
  const top = [];
  while (at < lines.length) {
    const l = lines[at], next = lines[at + 1], T = l.toks;
    if (l.indent) fail(l.n, "İlk satırlar en soldan başlamalı.", "The first lines must start at the left edge.");
    if (T[0].k === "id" && T[1]?.v === "(" && T.at(-1).v === ")" && next?.indent > 0) {
      const L = new Line(l), name = L.name(), params = [];
      L.need("("); if (!L.eat(")")) { do { params.push(L.name()); if (L.eat("[")) { while (!L.eat("]")) { if (L.done) L.need("]"); L.i++; } } } while (L.eat(",")); L.need(")"); } L.end(); at++;
      if (funcs.has(name)) fail(l.n, `${name} iki kez yazılmış.`, `${name} is written twice.`);
      funcs.set(name, { name, params, n: l.n, body: block(0, l.n, l.text) });
    } else top.push(...statement());
  }
  return { funcs, top, labels, lines };
}
