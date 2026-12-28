// First-order logic: reading formulas, clause form step by step, unification with its steps, resolution with variables.
// Small letters at the end of the alphabet (u … z, with a number) are variables, other names are constants; f(…) is a function,
// a name with a capital letter at the head of an atom is a relation. x = y is not read.
// A term: { v: name } | { f: name, args: [] }. An atom: { op: "atom", p: name, args: [] }. { op: "all" | "some", x, a }.

export class FolError extends Error {}
const isVar = (w) => /^[u-z]\d*$/.test(w);
/** Reads a formula: ∀x or "all x", ∃y or "some y"; the connectives as in propositional logic. A quantifier holds for the bracket that follows it; without a bracket it reaches as far as it can. */
export function parse(text) {
  const toks = [], re = /\s*(<->|<=>|->|=>|[¬~∧&∨|→⇒↔⇔∀∃().,]|[\p{L}][\p{L}\d_]*)/uy; let at = 0, i = 0;
  while (/\S/.test(text.slice(at))) { re.lastIndex = at; const m = re.exec(text); if (!m) throw new FolError(text.slice(at).trim().slice(0, 6)); at = re.lastIndex; const x = m[1]; toks.push({ "<->": "↔", "<=>": "↔", "⇔": "↔", "->": "→", "=>": "→", "⇒": "→", "~": "¬", "&": "∧", "|": "∨", all: "∀", her: "∀", some: "∃", bazı: "∃" }[x] ?? x); }
  const need = (c) => { if (toks[i++] !== c) throw new FolError(c); };
  const term = () => { const w = toks[i++]; if (!w || !/^\p{L}/u.test(w)) throw new FolError(w ?? "…"); if (toks[i] === "(") return { f: w, args: list() }; return isVar(w) ? { v: w } : { f: w, args: [] }; };
  const list = () => { need("("); const a = [term()]; while (toks[i] === ",") { i++; a.push(term()); } need(")"); return a; };
  const unit = () => {
    const x = toks[i]; if (x === undefined) throw new FolError("…"); if (x === "¬") { i++; return { op: "not", a: unit() }; }
    if (x === "∀" || x === "∃") { i++; const vs = []; do { const v = toks[i++]; if (!v || !isVar(v)) throw new FolError(v ?? "…"); vs.push(v); if (toks[i] === ",") i++; } while (toks[i] && isVar(toks[i]) && toks[i + 1] !== "("); const body = toks[i] === "(" ? unit() : (toks[i] === "." && i++, iff()); return vs.reduceRight((a, v) => ({ op: x === "∀" ? "all" : "some", x: v, a }), body); }
    if (x === "(") { i++; const e = iff(); need(")"); return e; }
    if (!/^\p{L}/u.test(x)) throw new FolError(x); i++; return { op: "atom", p: x, args: toks[i] === "(" ? list() : [] };
  };
  const left = (c, op, next) => () => { let a = next(); while (toks[i] === c) { i++; a = { op, a, b: next() }; } return a; }, and = left("∧", "and", unit), or = left("∨", "or", and);
  const imp = () => { const a = or(); if (toks[i] !== "→") return a; i++; return { op: "imp", a, b: imp() }; }, iff = left("↔", "iff", imp);
  const e = iff(); if (i < toks.length) throw new FolError(toks[i]); return e;
}
export const showTerm = (t) => (t.v ? t.v : t.args.length ? `${t.f}(${t.args.map(showTerm).join(", ")})` : t.f);
export const showAtom = (a) => (a.args.length ? `${a.p}(${a.args.map(showTerm).join(", ")})` : a.p);
const RANK = { iff: 1, imp: 2, or: 3, and: 4, all: 5, some: 5, not: 6, atom: 7 }, MARK = { and: "∧", or: "∨", imp: "→", iff: "↔" };
/** Does the text of e end in a quantifier that would swallow what comes next? */
const loose = (e) => (e.x ? RANK[e.a.op] >= 5 : e.op === "not" ? loose(e.a) : e.b ? loose(e.b) : false);
export function write(e) {
  if (e.op === "atom") return showAtom(e); const sub = (x) => (RANK[x.op] >= 5 ? write(x) : `(${write(x)})`);
  if (e.op === "not") return `¬${sub(e.a)}`; if (e.op === "all" || e.op === "some") return `${e.op === "all" ? "∀" : "∃"}${e.x} ${RANK[e.a.op] >= 5 ? write(e.a) : `(${write(e.a)})`}`;
  const side = (x, r) => (!r && loose(x) ? `(${write(x)})` : x.op === e.op && (e.op === "imp" ? r : true) && (e.op !== "iff" || !r) ? write(x) : sub(x)); return `${side(e.a, false)} ${MARK[e.op]} ${side(e.b, true)}`;
}
/** Reads one atom or term such as P(x, f(A)). */
export function parseAtom(text) { const e = parse(text); if (e.op !== "atom") throw new FolError(write(e)); return e; }

// ---------- substitution and unification: a substitution is a Map(variable → term) ----------
export const applyTerm = (t, s) => (t.v ? (s.has(t.v) ? applyTerm(s.get(t.v), s) : t) : { f: t.f, args: t.args.map((a) => applyTerm(a, s)) });
export const applyAtom = (a, s) => ({ ...a, args: a.args.map((t) => applyTerm(t, s)) });
const occurs = (v, t, s) => { const x = applyTerm(t, s), go = (y) => (y.v ? y.v === v : y.args.some(go)); return go(x); };
/** @returns {{ s: Map | null, steps: { left, right, why: "same" | "bind" | "occurs" | "clash" | "open", v?, t? }[] }}  terms are given as they are after the substitution so far */
export function unify(a, b, start = new Map()) {
  const s = new Map(start), steps = [];
  if (a.p !== b.p || a.args.length !== b.args.length) return { s: null, steps: [{ left: a, right: b, why: "clash" }] };
  const todo = a.args.map((t, i) => [t, b.args[i]]);
  while (todo.length) {
    const [p, q] = todo.shift(), x = applyTerm(p, s), y = applyTerm(q, s), st = (why, more) => steps.push({ left: x, right: y, why, ...more });
    if (showTerm(x) === showTerm(y)) { st("same"); continue; }
    if (x.v || y.v) { const [v, t] = x.v ? [x.v, y] : [y.v, x]; if (occurs(v, t, s)) { st("occurs", { v, t }); return { s: null, steps }; } s.set(v, t); st("bind", { v, t }); continue; }
    if (x.f !== y.f || x.args.length !== y.args.length) { st("clash"); return { s: null, steps }; }
    st("open"); todo.unshift(...x.args.map((u, i) => [u, y.args[i]]));
  }
  return { s: new Map([...s].map(([v, t]) => [v, applyTerm(t, s)])), steps };
}
export const showSub = (s) => `{${[...s].map(([v, t]) => `${v}/${showTerm(t)}`).join(", ")}}`;

// ---------- clause form ----------
const not = (a) => ({ op: "not", a }), bin = (op, a, b) => ({ op, a, b });
const deep = (e, f) => f(e.op === "atom" ? e : { ...e, a: deep(e.a, f), ...(e.b && { b: deep(e.b, f) }) });
const dropArrows = (e) => { if (e.op === "atom") return e; const a = dropArrows(e.a), b = e.b && dropArrows(e.b); return e.op === "imp" ? bin("or", not(a), b) : e.op === "iff" ? bin("and", bin("or", not(a), b), bin("or", not(b), a)) : { ...e, a, ...(b && { b }) }; };
const pushNot = (e) => {
  if (e.op !== "not") return e.op === "atom" ? e : { ...e, a: pushNot(e.a), ...(e.b && { b: pushNot(e.b) }) };
  const a = e.a; if (a.op === "atom") return e; if (a.op === "not") return pushNot(a.a); if (a.op === "all" || a.op === "some") return { op: a.op === "all" ? "some" : "all", x: a.x, a: pushNot(not(a.a)) }; return bin(a.op === "and" ? "or" : "and", pushNot(not(a.a)), pushNot(not(a.b)));
};
const termVars = (t, out = new Set()) => { if (t.v) out.add(t.v); else t.args.forEach((a) => termVars(a, out)); return out; };
const all = (e, out = new Set()) => { if (e.op === "atom") e.args.forEach((t) => termVars(t, out)); else { if (e.x) out.add(e.x); all(e.a, out); if (e.b) all(e.b, out); } return out; };
const rename = (e, from, to) => { const m = new Map([[from, { v: to }]]), go = (x) => (x.op === "atom" ? applyAtom(x, m) : x.x === from ? x : { ...x, a: go(x.a), ...(x.b && { b: go(x.b) }) }); return go(e); };
/** Every quantifier gets a variable of its own. */
function apart(e) { const used = new Set(), names = all(e), fresh = () => { for (const l of "xyzwvu") if (!used.has(l) && !names.has(l)) return l; for (let k = 1; ; k++) for (const l of "xyzwvu") if (!used.has(l + k) && !names.has(l + k)) return l + k; }; const go = (x) => { if (x.op === "atom") return x; if (x.x) { let y = x; if (used.has(x.x)) { const n = fresh(); y = { ...x, x: n, a: rename(x.a, x.x, n) }; } used.add(y.x); return { ...y, a: go(y.a) }; } return { ...x, a: go(x.a), ...(x.b && { b: go(x.b) }) }; }; return go(e); }
/** ∃ becomes a function of the ∀ around it, or a new constant. */
function skolem(e, taken = new Set()) {
  const made = [], letters = ["f", "g", "h", "k", "m"], big = ["C", "D", "E", "K", "M"]; (function look(x) { if (x.op === "atom") { const t = (u) => { if (!u.v) { taken.add(u.f); u.args.forEach(t); } }; x.args.forEach(t); } else { look(x.a); if (x.b) look(x.b); } })(e);
  const name = (l) => { for (let k = 0; ; k++) for (const c of l) { const n = k ? c + k : c; if (!taken.has(n)) { taken.add(n); return n; } } };
  const go = (x, outer) => { if (x.op === "atom") return x; if (x.op === "all") return { ...x, a: go(x.a, [...outer, x.x]) }; if (x.op === "some") { const t = { f: name(outer.length ? letters : big), args: outer.map((v) => ({ v })) }; made.push([x.x, t]); const m = new Map([[x.x, t]]), put = (y) => (y.op === "atom" ? applyAtom(y, m) : { ...y, a: put(y.a), ...(y.b && { b: put(y.b) }) }); return go(put(x.a), outer); } return { ...x, a: go(x.a, outer), ...(x.b && { b: go(x.b, outer) }) }; };
  return [go(e, []), made];
}
const dropAll = (e) => deep(e, (x) => (x.op === "all" ? x.a : x));
const spread = (e) => { if (e.op === "and") return bin("and", spread(e.a), spread(e.b)); if (e.op === "or") { const a = spread(e.a), b = spread(e.b); if (a.op === "and") return bin("and", spread(bin("or", a.a, b)), spread(bin("or", a.b, b))); if (b.op === "and") return bin("and", spread(bin("or", a, b.a)), spread(bin("or", a, b.b))); return bin("or", a, b); } return e; };
/** The steps to clause form that change something: [[name, formula], …]; name: arrows, not, apart, skolem, all, spread. taken: function names already in use. */
export function clauseSteps(e, taken = new Set()) {
  const out = []; let x = e, made = []; const step = (n, f) => { const y = f(x); if (write(y) !== write(x)) out.push([n, y]); x = y; };
  step("arrows", dropArrows); step("not", pushNot); step("apart", apart); step("skolem", (y) => { const [z, m] = skolem(y, taken); made = m; return z; }); step("all", dropAll); step("spread", spread);
  return { steps: out, matrix: x, made };
}
/** A literal: { neg, p, args }. */
export const showLit = (l) => (l.neg ? "¬" : "") + showAtom(l);
export const showClause = (c) => (c.length ? c.map(showLit).join(" ∨ ") : "□");
export function clausesOf(e, taken) { const { matrix } = clauseSteps(e, taken), or = (x) => (x.op === "or" ? [...or(x.a), ...or(x.b)] : [x.op === "not" ? { neg: true, p: x.a.p, args: x.a.args } : { neg: false, p: x.p, args: x.args }]), and = (x) => (x.op === "and" ? [...and(x.a), ...and(x.b)] : [or(x)]); return and(matrix); }

/** The variables of a clause renamed to x1, y1, … in order, so that two clauses never share one. */
const fresh = (c, k) => { const m = new Map(), t = (u) => (u.v ? { v: m.get(u.v) ?? (m.set(u.v, `${u.v[0]}${k}`), [...m.values()].filter((x) => x === `${u.v[0]}${k}`).length > 1 ? m.set(u.v, `${u.v}_${k}`).get(u.v) : m.get(u.v)) } : { f: u.f, args: u.args.map(t) }); return c.map((l) => ({ ...l, args: l.args.map(t) })); };
/** A clause with its variables called x, y, z … in order of appearance: equal clauses get equal text. */
export const tidy = (c) => { const m = new Map(), pool = ["x", "y", "z", "w", "v", "u"], t = (u) => { if (!u.v) return { f: u.f, args: u.args.map(t) }; if (!m.has(u.v)) m.set(u.v, pool[m.size] ?? `x${m.size}`); return { v: m.get(u.v) }; }; return c.map((l) => ({ ...l, args: l.args.map(t) })); };
const once = (c) => { const s = new Set(); return c.filter((l) => { const k = showLit(l); if (s.has(k)) return false; s.add(k); return true; }); };
const text = (c) => once(tidy([...c].sort((a, b) => (a.p + a.neg < b.p + b.neg ? -1 : 1)))).map(showLit).sort().join("|");
/** All resolvents of two clauses: [{ clause, on: [literal, literal], s: Map }] */
export function resolvents(a, b) { const x = fresh(a, 1), y = fresh(b, 2), out = []; x.forEach((l, i) => y.forEach((m, j) => { if (l.neg === m.neg || l.p !== m.p) return; const { s } = unify(l, m); if (s) out.push({ clause: once([...x.filter((_, k) => k !== i), ...y.filter((_, k) => k !== j)].map((q) => applyAtom(q, s))), on: [l, m], s }); })); return out; }
/** A clause with two of its literals made equal. */
export function factors(c) { const out = []; c.forEach((l, i) => c.slice(i + 1).forEach((m) => { if (l.neg !== m.neg || l.p !== m.p) return; const { s } = unify(l, m); if (s) out.push({ clause: once(c.map((q) => applyAtom(q, s))), on: [l, m], s }); })); return out; }
/** Refutation with a set of support, short clauses first. lines: { clause, from: number[] | null, s?, goal? } */
export function refute(kb, goal, { most = 400, size = 6 } = {}) {
  const lines = [], known = new Set(), add = (c, more) => { const t = tidy(c), k = text(t); if (known.has(k) || t.length > size || t.some((l) => t.some((m) => l.neg !== m.neg && showAtom(l) === showAtom(m)))) return -1; known.add(k); lines.push({ clause: t, from: null, ...more }); return lines.length - 1; };
  for (const c of kb) add(c, {}); const first = lines.length; for (const c of goal) add(c, { goal: true });
  const done = lines.map((_, i) => i).slice(0, first), agenda = lines.map((_, i) => i).slice(first), weight = (i) => lines[i].clause.length * 10 + showClause(lines[i].clause).length / 10; let end = lines.findIndex((l) => !l.clause.length);
  while (end < 0 && agenda.length && lines.length < most) {
    agenda.sort((a, b) => weight(a) - weight(b) || a - b); const i = agenda.shift(); done.push(i);
    for (const f of factors(lines[i].clause)) { const n = add(f.clause, { from: [i], s: f.s, on: f.on }); if (n >= 0) agenda.push(n); }
    for (const j of [...done].sort((a, b) => weight(a) - weight(b) || a - b)) { for (const r of resolvents(lines[i].clause, lines[j].clause)) { const n = add(r.clause, { from: [i, j], s: r.s, on: r.on }); if (n >= 0) { agenda.push(n); if (!r.clause.length) end = n; } } if (end >= 0) break; }
  }
  const proof = new Set(), need = (i) => { if (proof.has(i)) return; proof.add(i); lines[i].from?.forEach(need); }; if (end >= 0) need(end);
  return { lines, proof: [...proof].sort((a, b) => a - b), proved: end >= 0, open: end < 0 && agenda.length > 0 };
}
/** From sentences to a proof: { kb: clauses[][], goal: clauses[], ...refute } */
export function prove(sentences, question, o) { const taken = new Set(), kb = sentences.map((e) => clausesOf(e, taken)), goal = clausesOf(not(question), taken); return { kb, goal, ...refute(kb.flat(), goal, o) }; }

// ---------- small worlds: a sentence can be checked against one ----------
/** world: { things: string[], rel: { Name: string[] of "a,b" }, fun?: { f: { a: b } } } */
export function holds(e, w, env = {}) {
  const val = (t) => (t.v ? env[t.v] : t.args.length ? w.fun[t.f][t.args.map(val).join()] : t.f);
  switch (e.op) { case "atom": return w.rel[e.p]?.includes(e.args.map(val).join()) ?? false; case "not": return !holds(e.a, w, env); case "and": return holds(e.a, w, env) && holds(e.b, w, env); case "or": return holds(e.a, w, env) || holds(e.b, w, env); case "imp": return !holds(e.a, w, env) || holds(e.b, w, env); case "iff": return holds(e.a, w, env) === holds(e.b, w, env);
    case "all": return w.things.every((t) => holds(e.a, w, { ...env, [e.x]: t })); default: return w.things.some((t) => holds(e.a, w, { ...env, [e.x]: t })); }
}
