// Propositional logic: reading a sentence, truth tables, conjunctive normal form step by step, resolution, Horn clauses.
// A sentence: { op: "var", name } | { op: "not", a } | { op: "and" | "or" | "imp" | "iff", a, b } | { op: "const", v }

const SIGN = { "¬": "not", "~": "not", "!": "not", "∧": "and", "&": "and", "^": "and", "∨": "or", "|": "or", "→": "imp", "⇒": "imp", "↔": "iff", "⇔": "iff" };
export class LogicError extends Error {}
/** Reads a sentence. ¬ ~ ! · ∧ & ^ and ve · ∨ | or veya · → -> => · ↔ <-> <=>. ∧ binds before ∨, then →, then ↔; → goes to the right. */
export function parse(text) {
  const toks = [], re = /\s*(<->|<=>|->|=>|&&|\|\||[¬~!∧&^∨|→⇒↔⇔()]|[\p{L}][\p{L}\d_]*|[01])/uy; let at = 0;
  while (/\S/.test(text.slice(at))) { re.lastIndex = at; const m = re.exec(text); if (!m) throw new LogicError(text.slice(at).trim().slice(0, 6)); at = re.lastIndex; const x = m[1], w = x.toLowerCase(); toks.push({ "<->": "↔", "<=>": "↔", "->": "→", "=>": "→", "&&": "∧", "||": "∨", and: "∧", ve: "∧", or: "∨", veya: "∨", not: "¬", değil: "¬" }[w] ?? x); }
  let i = 0; const op = () => SIGN[toks[i]], need = (c) => { if (toks[i++] !== c) throw new LogicError(c); };
  const atom = () => { const x = toks[i]; if (x === undefined) throw new LogicError("…"); if (op() === "not") { i++; return { op: "not", a: atom() }; } if (x === "(") { i++; const e = iff(); need(")"); return e; } if (SIGN[x] || x === ")") throw new LogicError(x); i++; return x === "0" || x === "1" ? { op: "const", v: x === "1" } : { op: "var", name: x }; };
  const left = (o, next) => () => { let a = next(); while (op() === o) { i++; a = { op: o, a, b: next() }; } return a; }, and = left("and", atom), or = left("or", and);
  const imp = () => { const a = or(); if (op() !== "imp") return a; i++; return { op: "imp", a, b: imp() }; };
  const iff = left("iff", imp), e = iff(); if (i < toks.length) throw new LogicError(toks[i]); return e;
}
const RANK = { iff: 1, imp: 2, or: 3, and: 4, not: 5, var: 6, const: 6 }, MARK = { and: "∧", or: "∨", imp: "→", iff: "↔" };
/** A sentence with no more brackets than needed; ∧ inside ∨ keeps its brackets, for the eye. */
export function write(e, top = true) {
  if (e.op === "var") return e.name; if (e.op === "const") return e.v ? "1" : "0"; if (e.op === "not") return `¬${RANK[e.a.op] >= 5 ? write(e.a, false) : `(${write(e.a)})`}`;
  const side = (x, right) => { const s = write(x, false), same = x.op === e.op && (e.op === "imp" ? right : e.op !== "iff" || !right); return RANK[x.op] >= 5 || same ? s : `(${s})`; };
  return `${side(e.a, false)} ${MARK[e.op]} ${side(e.b, true)}`.replace(top ? /^$/ : /^$/, "");
}
export function names(...es) { const s = new Set(), go = (e) => { if (e.op === "var") s.add(e.name); if (e.a) go(e.a); if (e.b) go(e.b); }; es.forEach(go); return [...s].sort((a, b) => a.localeCompare(b, "tr")); }
export function value(e, m) { switch (e.op) { case "var": return m[e.name]; case "const": return e.v; case "not": return !value(e.a, m); case "and": return value(e.a, m) && value(e.b, m); case "or": return value(e.a, m) || value(e.b, m); case "imp": return !value(e.a, m) || value(e.b, m); default: return value(e.a, m) === value(e.b, m); } }
/** All models of the names, 1 first as in lecture tables. */
export const models = (ns) => Array.from({ length: 2 ** ns.length }, (_, i) => Object.fromEntries(ns.map((n, k) => [n, !((i >> (ns.length - 1 - k)) & 1)])));
/** Does the knowledge base entail q? { entails, rows: [{ model, kb: bool[], all, q }], names } */
export function entails(kb, q) { const ns = names(...kb, q), rows = models(ns).map((model) => { const k = kb.map((e) => value(e, model)); return { model, kb: k, all: k.every(Boolean), q: value(q, model) }; }); return { names: ns, rows, entails: rows.every((r) => !r.all || r.q) }; }
/** "valid" | "unsatisfiable" | "contingent" */
export const kind = (e) => { const v = models(names(e)).map((m) => value(e, m)); return v.every(Boolean) ? "valid" : v.some(Boolean) ? "contingent" : "unsatisfiable"; };

const not = (a) => ({ op: "not", a }), bin = (op, a, b) => ({ op, a, b });
const deep = (e, f) => { const x = e.a ? { ...e, a: deep(e.a, f), ...(e.b && { b: deep(e.b, f) }) } : e; return f(x); };
export const dropIff = (e) => deep(e, (x) => (x.op === "iff" ? bin("and", bin("imp", x.a, x.b), bin("imp", x.b, x.a)) : x));
export const dropImp = (e) => deep(e, (x) => (x.op === "imp" ? bin("or", not(x.a), x.b) : x));
export function pushNot(e) {
  if (e.op === "not") { const a = e.a; if (a.op === "not") return pushNot(a.a); if (a.op === "and" || a.op === "or") return bin(a.op === "and" ? "or" : "and", pushNot(not(a.a)), pushNot(not(a.b))); if (a.op === "const") return { op: "const", v: !a.v }; return e; }
  return e.a ? { ...e, a: pushNot(e.a), ...(e.b && { b: pushNot(e.b) }) } : e;
}
export function spread(e) {
  if (e.op === "and") return bin("and", spread(e.a), spread(e.b));
  if (e.op === "or") { const a = spread(e.a), b = spread(e.b); if (a.op === "and") return bin("and", spread(bin("or", a.a, b)), spread(bin("or", a.b, b))); if (b.op === "and") return bin("and", spread(bin("or", a, b.a)), spread(bin("or", a, b.b))); return bin("or", a, b); }
  return e;
}
/** The way to CNF, only the steps that change something: [["iff" | "imp" | "not" | "spread", sentence], …] */
export function cnfSteps(e) { const out = []; let x = e; for (const [n, f] of [["iff", dropIff], ["imp", dropImp], ["not", pushNot], ["spread", spread]]) { const y = f(x); if (write(y) !== write(x)) out.push([n, y]); x = y; } return out; }

// ---------- clauses: a clause is a sorted list of literals "A", "¬A" ----------
export const neg = (l) => (l[0] === "¬" ? l.slice(1) : `¬${l}`);
export const clause = (ls) => [...new Set(ls)].sort((a, b) => a.replace("¬", "").localeCompare(b.replace("¬", ""), "tr") || a.length - b.length);
export const showClause = (c) => (c.length ? c.join(" ∨ ") : "□");
const idle = (c) => c.some((l) => c.includes(neg(l)));
/** The clauses of a sentence; always-true ones are left out. */
export function clauses(e) {
  const x = spread(pushNot(dropImp(dropIff(e)))), out = [], or = (n) => (n.op === "or" ? [...or(n.a), ...or(n.b)] : [n]), and = (n) => { if (n.op === "and") { and(n.a); and(n.b); return; } const ls = or(n); if (ls.some((l) => l.op === "const" && l.v)) return; out.push(clause(ls.filter((l) => l.op !== "const").map(write))); };
  and(x); const seen = new Set(); return out.filter((c) => { const k = c.join(); if (idle(c) || seen.has(k)) return false; seen.add(k); return true; });
}
/** The resolvent of two clauses on the literal l of a. */
export const resolvent = (a, b, l) => clause([...a.filter((x) => x !== l), ...b.filter((x) => x !== neg(l))]);
/**
 * Refutation with a set of support: every step uses a clause that comes from the negated goal; the shortest clauses first.
 * @returns {{ lines: { clause, from: [i, j] | null, on?, goal? }[], proof: number[], proved: boolean }}  proof: the lines that are needed
 */
export function refute(kb, goal, { most = 400, support = true } = {}) {
  const lines = [], known = new Map(), add = (c, more) => { const k = c.join(); if (known.has(k) || idle(c)) return -1; known.set(k, lines.length); lines.push({ clause: c, from: null, ...more }); return lines.length - 1; };
  for (const c of kb) add(c, {}); const first = lines.length; for (const c of goal) add(c, { goal: true });
  const done = new Set(), agenda = lines.map((_, i) => i).filter((i) => !support || i >= first); let end = lines.findIndex((l) => !l.clause.length);
  // the other clauses are partners from the start
  if (support) for (let i = 0; i < first; i++) done.add(i);
  while (end < 0 && agenda.length && lines.length < most) {
    agenda.sort((a, b) => lines[a].clause.length - lines[b].clause.length || a - b); const i = agenda.shift(); done.add(i);
    for (const j of [...done].sort((a, b) => lines[a].clause.length - lines[b].clause.length || a - b)) {
      for (const l of lines[i].clause) if (lines[j].clause.includes(neg(l))) { const n = add(resolvent(lines[i].clause, lines[j].clause, l), { from: [i, j], on: l }); if (n >= 0) { agenda.push(n); if (!lines[n].clause.length) end = n; } }
      if (end >= 0) break;
    }
  }
  const proof = new Set(), need = (i) => { if (proof.has(i)) return; proof.add(i); lines[i].from?.forEach(need); }; if (end >= 0) need(end);
  return { lines, proof: [...proof].sort((a, b) => a - b), proved: end >= 0 };
}

// ---------- Horn clauses ----------
/** "A ∧ B → C", "A": rules { body: string[], head: string }; null when the sentence is no definite clause. */
export function horn(e) {
  if (e.op === "var") return { body: [], head: e.name }; if (e.op !== "imp" || e.b.op !== "var") return null; const body = [], go = (x) => { if (x.op === "and") return go(x.a) && go(x.b); if (x.op !== "var") return false; if (!body.includes(x.name)) body.push(x.name); return true; }; return go(e.a) ? { body, head: e.b.name } : null;
}
/** Forward chaining with counters: steps { taken, fired: ruleIndex[], count: number[], known: string[], agenda: string[] }. */
export function forward(rules, q) {
  const count = rules.map((r) => r.body.length), agenda = [], known = [], steps = []; for (const r of rules) if (!r.body.length && !agenda.includes(r.head)) agenda.push(r.head);
  steps.push({ taken: null, fired: [], count: [...count], known: [], agenda: [...agenda] });
  while (agenda.length) {
    const p = agenda.shift(); known.push(p); const fired = []; if (p !== q) rules.forEach((r, i) => { if (r.body.includes(p) && --count[i] === 0) { fired.push(i); if (!known.includes(r.head) && !agenda.includes(r.head)) agenda.push(r.head); } });
    steps.push({ taken: p, fired, count: [...count], known: [...known], agenda: [...agenda] }); if (p === q) return { steps, proved: true };
  }
  return { steps, proved: false };
}
/** Backward chaining: the calls in order { goal, depth, how: "fact" | "rule" | "loop" | "fail" | "known" | "ok", rule? }. */
export function backward(rules, q) {
  const steps = [], known = new Set();
  const go = (g, depth, above) => {
    if (known.has(g)) { steps.push({ goal: g, depth, how: "known" }); return true; } if (above.includes(g)) { steps.push({ goal: g, depth, how: "loop" }); return false; }
    const mine = rules.map((r, i) => [r, i]).filter(([r]) => r.head === g); if (mine.some(([r]) => !r.body.length)) { steps.push({ goal: g, depth, how: "fact" }); known.add(g); return true; }
    for (const [r, i] of mine) { steps.push({ goal: g, depth, how: "rule", rule: i }); if (r.body.every((b) => go(b, depth + 1, [...above, g]))) { steps.push({ goal: g, depth, how: "ok", rule: i }); known.add(g); return true; } }
    steps.push({ goal: g, depth, how: "fail" }); return false;
  };
  return { proved: go(q, 0, []), steps };
}
