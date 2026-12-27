// Formulas of propositional and predicate logic: reading, printing, parse trees, truth values, free variables, substitution.
// A formula is { op, … }:
//   atom  { op: "atom", name, args: [term…] }      p, P(x), S(x, m(y)); equality is the atom named "="
//   bot   { op: "bot" }                            ⊥      (and top ⊤)
//   not   { op: "not", a }
//   and / or / imp { op, a, b }
//   all / ex { op, v, a }
// A term is { name, args }: a variable or constant has no arguments.

/** ASCII spellings a keyboard has, as the real signs. */
export const signs = (s) => s.replace(/_\|_|#/g, "⊥").replace(/\|[-=]/g, (m) => (m === "|-" ? "⊢" : "⊨")).replace(/<->/g, "↔").replace(/->|=>/g, "→").replace(/\/\\|&&?|\^/g, "∧").replace(/\\\/|\|\|?/g, "∨").replace(/~|!/g, "¬")
  .replace(/\b(?:forall|A)(?=\s*[a-z]\d?\b)\s*/g, "∀").replace(/\b(?:exists|E)(?=\s*[a-z]\d?\b)\s*/g, "∃").replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080));

export class LogicError extends Error { constructor(code, at, got = "") { super(code); this.code = code; this.at = at; this.got = got; } }

const TOKEN = /\s*(?:([A-Za-z]\d*(?:')?)|([∧∨→↔¬⊥⊤∀∃(),=⊢⊨]))/uy;
function tokens(text) {
  const s = signs(text), out = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < s.length) {
    const from = TOKEN.lastIndex;
    if (!s.slice(from).trim()) break;
    const m = TOKEN.exec(s);
    if (!m) throw new LogicError("char", from, s.slice(from).trim()[0]);
    out.push({ v: m[1] ?? m[2], id: Boolean(m[1]), at: from });
  }
  return out;
}

/** Read a formula. ¬ and the quantifiers bind tightest, then ∧ and ∨, then → (to the right). p ∧ q ∨ r needs brackets. */
export function parse(text) {
  const t = tokens(text);
  let i = 0;
  const peek = () => t[i]?.v, fail = (code) => { throw new LogicError(code, t[i]?.at ?? text.length, peek() ?? ""); };
  const eat = (v) => (peek() === v ? (i++, true) : false), need = (v) => { if (!eat(v)) fail(v === ")" ? "close" : "expected"); };
  const term = () => { if (!t[i]?.id) fail("term"); const name = t[i++].v, args = []; if (eat("(")) { do args.push(term()); while (eat(",")); need(")"); } return { name, args }; };
  const unary = () => {
    if (eat("¬")) return { op: "not", a: unary() };
    if (peek() === "∀" || peek() === "∃") { const op = t[i++].v === "∀" ? "all" : "ex"; if (!t[i]?.id) fail("variable"); const v = t[i++].v; return { op, v, a: unary() }; }
    if (eat("⊥")) return { op: "bot" };
    if (eat("⊤")) return { op: "top" };
    if (eat("(")) {
      const f = formula();
      need(")");
      return f;
    }
    if (!t[i]?.id) fail(i < t.length ? "operand" : "end");
    const a = term();
    if (eat("=")) return { op: "atom", name: "=", args: [a, term()] };
    return { op: "atom", name: a.name, args: a.args };
  };
  const junction = () => {
    let f = unary(), op = null;
    while (peek() === "∧" || peek() === "∨") {
      const now = peek() === "∧" ? "and" : "or";
      if (op && op !== now) fail("mixed");
      op = now; i++;
      f = { op, a: f, b: unary() };
    }
    return f;
  };
  const formula = () => { const f = junction(); if (peek() === "↔") { i++; const b = formula(); return { op: "and", a: { op: "imp", a: f, b }, b: { op: "imp", a: b, b: f } }; } return eat("→") ? { op: "imp", a: f, b: formula() } : f; };
  if (!t.length) throw new LogicError("empty", 0);
  const f = formula();
  if (i < t.length) fail(peek() === ")" ? "extra" : "rest");
  return f;
}
/** "φ₁, φ₂ ⊢ ψ" → { premises, goal }. */
export function parseSequent(text) {
  const [left, right, more] = signs(text).split(/[⊢⊨]/);
  if (right === undefined || more !== undefined) throw new LogicError("turnstile", 0);
  const parts = []; let depth = 0, cur = "";
  for (const c of left) { if (c === "(") depth++; if (c === ")") depth--; if (c === "," && !depth) { parts.push(cur); cur = ""; } else cur += c; }
  if (cur.trim()) parts.push(cur);
  return { premises: parts.map(parse), goal: parse(right) };
}

const SIGN = { and: "∧", or: "∨", imp: "→" }, sub = (n) => n.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
export const showTerm = (t) => sub(t.name) + (t.args.length ? `(${t.args.map(showTerm).join(", ")})` : "");
const head = (f) => (f.name === "=" ? `${showTerm(f.args[0])} = ${showTerm(f.args[1])}` : showTerm(f));
/** A formula as text with only the brackets it needs; full: every bracket of the formal definition. */
export function show(f, full = false) {
  if (f.op === "atom") return head(f);
  if (f.op === "bot") return "⊥";
  if (f.op === "top") return "⊤";
  if (full) return f.op === "not" ? `(¬${show(f.a, true)})` : f.v ? `(${f.op === "all" ? "∀" : "∃"}${sub(f.v)} ${show(f.a, true)})` : `(${show(f.a, true)} ${SIGN[f.op]} ${show(f.b, true)})`;
  const wrap = (g, bare) => (bare(g) ? show(g) : `(${show(g)})`), tight = (g) => ["bot", "top", "not", "all", "ex"].includes(g.op) || (g.op === "atom" && g.name !== "=");
  if (f.op === "not") return `¬${wrap(f.a, tight)}`;
  if (f.v) return `${f.op === "all" ? "∀" : "∃"}${sub(f.v)}${f.a.v || (f.a.op !== "atom" && f.a.op !== "not") || f.a.name === "=" ? "" : " "}${wrap(f.a, tight)}`;
  const low = (g) => tight(g) || g.op === "atom";
  if (f.op === "imp") return `${wrap(f.a, (g) => g.op !== "imp")} → ${wrap(f.b, (g) => g.op !== "imp")}`;
  return `${wrap(f.a, low)} ${SIGN[f.op]} ${wrap(f.b, low)}`;
}
export const showSequent = ({ premises, goal }) => `${premises.map((p) => show(p)).join(", ")}${premises.length ? " " : ""}⊢ ${show(goal)}`;

const sameTerm = (a, b) => a.name === b.name && a.args.length === b.args.length && a.args.every((x, i) => sameTerm(x, b.args[i]));
export function same(f, g) {
  if (f.op !== g.op || f.v !== g.v) return false;
  if (f.op === "atom") return f.name === g.name && f.args.length === g.args.length && f.args.every((x, i) => sameTerm(x, g.args[i]));
  return (!f.a || same(f.a, g.a)) && (!f.b || same(f.b, g.b));
}

// ---- parse trees
const kids = (f) => (f.op === "atom" ? f.args : [f.a, f.b].filter(Boolean));
/** The parse tree as { label, kids, f?, free? }: connectives and predicates inside, atoms and terms at the leaves. */
export function tree(f, bound = []) {
  if (!f.op) { const leaf = !f.args.length; return { label: sub(f.name), kids: f.args.map((x) => tree(x, bound)), term: f, state: leaf && isVariable(f.name) ? (bound.includes(f.name) ? "bound" : "free") : null }; }
  const label = { and: "∧", or: "∨", imp: "→", not: "¬", bot: "⊥", top: "⊤" }[f.op] ?? (f.v ? (f.op === "all" ? "∀" : "∃") + sub(f.v) : sub(f.name));
  return { label, f, kids: kids(f).map((k) => tree(k, f.v ? [...bound, f.v] : bound)) };
}
/** 1 + the length of the longest path down (the notes' definition). */
export const height = (f) => 1 + Math.max(0, ...(f.op === "atom" ? [] : kids(f).map(height)));
/** Different subformulas, small ones first; the formula itself is the last. */
export function subformulas(f) {
  const out = [];
  const walk = (g) => { if (g.op !== "atom") kids(g).forEach(walk); if (!out.some((x) => same(x, g))) out.push(g); };
  walk(f);
  return out.map((g, i) => [g, i]).sort((a, b) => height(a[0]) - height(b[0]) || a[1] - b[1]).map(([g]) => g);
}

// ---- truth values
export function atoms(...list) {
  const out = new Set(), walk = (f) => { if (f.op === "atom") out.add(head(f)); else kids(f).forEach(walk); };
  list.forEach(walk);
  return [...out].sort();
}
export function evaluate(f, v) {
  switch (f.op) {
    case "atom": return v[head(f)];
    case "bot": return false;
    case "top": return true;
    case "not": return !evaluate(f.a, v);
    case "and": return evaluate(f.a, v) && evaluate(f.b, v);
    case "or": return evaluate(f.a, v) || evaluate(f.b, v);
    case "imp": return !evaluate(f.a, v) || evaluate(f.b, v);
    default: throw new LogicError("quantifier", 0);
  }
}
/** Every assignment, T first as in the notes. */
export function assignments(names) {
  return Array.from({ length: 2 ** names.length }, (_, r) => Object.fromEntries(names.map((n, i) => [n, !((r >> (names.length - 1 - i)) & 1)])));
}
/** premises ⊨ goal: { holds, counter: the first assignment that breaks it }. */
export function entails(premises, goal) {
  const counter = assignments(atoms(...premises, goal)).find((v) => premises.every((p) => evaluate(p, v)) && !evaluate(goal, v));
  return { holds: !counter, counter };
}
/** The value of a predicate formula in a finite world: { size, rel: { P: (…elements) => boolean }, fun: { m: (…elements) => element } }. */
export function truthIn(world, f, env = {}) {
  const val = (t) => (t.args.length || !(t.name in env) ? world.fun[t.name](...t.args.map(val)) : env[t.name]);
  switch (f.op) {
    case "atom": return f.name === "=" ? val(f.args[0]) === val(f.args[1]) : Boolean(world.rel[f.name](...f.args.map(val)));
    case "bot": return false;
    case "top": return true;
    case "not": return !truthIn(world, f.a, env);
    case "and": return truthIn(world, f.a, env) && truthIn(world, f.b, env);
    case "or": return truthIn(world, f.a, env) || truthIn(world, f.b, env);
    case "imp": return !truthIn(world, f.a, env) || truthIn(world, f.b, env);
    default: { const each = Array.from({ length: world.size }, (_, e) => e), at = (e) => truthIn(world, f.a, { ...env, [f.v]: e }); return f.op === "all" ? each.every(at) : each.some(at); }
  }
}

// ---- variables
/** The notes' convention: variables are u … z (with or without an index); other small letters are constants. */
export const isVariable = (name) => /^[u-z]\d*$/.test(name);
export const termNames = (t) => [t.name, ...t.args.flatMap(termNames)];
const inTerm = (t, x) => (!t.args.length && t.name === x) || t.args.some((a) => inTerm(a, x));
/** Does the name x occur anywhere in f (as a term or after a quantifier)? */
export const occurs = (f, x) => f.v === x || (f.op === "atom" ? f.args.some((t) => inTerm(t, x)) : kids(f).some((k) => occurs(k, x)));
export const isFreeIn = (f, x) => (f.op === "atom" ? f.args.some((t) => inTerm(t, x)) : f.v !== x && kids(f).some((k) => isFreeIn(k, x)));
export function freeVariables(f) {
  const out = new Set(), term = (t, b) => { if (!t.args.length) { if (isVariable(t.name) && !b.includes(t.name)) out.add(t.name); } else t.args.forEach((a) => term(a, b)); };
  const walk = (g, b) => (g.op === "atom" ? g.args.forEach((t) => term(t, b)) : kids(g).forEach((k) => walk(k, g.v ? [...b, g.v] : b)));
  walk(f, []);
  return [...out].sort();
}
const substTerm = (s, x, t) => (!s.args.length ? (s.name === x ? t : s) : { ...s, args: s.args.map((a) => substTerm(a, x, t)) });
/** φ[t/x]: every free x replaced by t. It does not check for capture; see isFreeFor. */
export function substitute(f, x, t) {
  if (f.op === "atom") return { ...f, args: f.args.map((s) => substTerm(s, x, t)) };
  if (f.v === x) return f;
  return { ...f, ...(f.a && { a: substitute(f.a, x, t) }), ...(f.b && { b: substitute(f.b, x, t) }) };
}
/** Is t free for x in f: does no free x stand under a quantifier of a variable of t? */
export function isFreeFor(f, x, t) {
  const names = termNames(t), walk = (g, caught) => (g.op === "atom" ? !(caught && g.args.some((s) => inTerm(s, x))) : g.v === x || kids(g).every((k) => walk(k, caught || names.includes(g.v))));
  return walk(f, false);
}
/** The term t with φ[t/x] = ψ: { t }, { t: null } when x is not free in φ and the two are equal, or null when there is none. */
export function matchTerm(f, x, g) {
  let found = null, ok = true;
  const term = (s, r) => { if (!s.args.length && s.name === x) { if (found && !sameTerm(found, r)) ok = false; found ??= r; } else if (s.name !== r.name || s.args.length !== r.args.length) ok = false; else s.args.forEach((a, i) => term(a, r.args[i])); };
  const walk = (a, b) => {
    if (!ok) return;
    if (a.op !== b.op || a.v !== b.v) ok = false;
    else if (a.op === "atom") { if (a.name !== b.name || a.args.length !== b.args.length) ok = false; else a.args.forEach((s, i) => term(s, b.args[i])); } else if (a.v === x) ok = same(a, b); else kids(a).forEach((k, i) => walk(k, kids(b)[i]));
  };
  walk(f, g);
  return ok ? { t: found } : null;
}
