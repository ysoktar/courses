// Natural deduction: reading a proof written line by line with boxes, and checking every line of it.
// The text form, used on the pages, in the exercises and in the tests:
//   p → q ⊢ ¬q → ¬p
//   p → q : premise
//   [                      a box opens ("[ x0" names a fresh variable)
//   ¬q : assumption
//   ¬p : MT 1,2
//   ]                      and closes
//   ¬q → ¬p : →i 2-3
// Lines number themselves. References are line numbers (2) and boxes (2-3).
import { parse, parseSequent, same, show, occurs, substitute, isFreeFor, matchTerm, signs, LogicError } from "./logic.js";

/** Rule → what it cites: "l" a line, "b" a box. */
export const RULES = {
  premise: "", assumption: "", copy: "l",
  "∧i": "ll", "∧e1": "l", "∧e2": "l", "∨i1": "l", "∨i2": "l", "∨e": "lbb", "→i": "b", "→e": "ll", "¬i": "b", "¬e": "ll", "⊥e": "l", "¬¬e": "l",
  MT: "ll", "¬¬i": "l", RAA: "b", LEM: "", "=i": "", "=e": "ll", "∀e": "l", "∀i": "b", "∃i": "l", "∃e": "lb",
};
/** Rules proved from the others, and rules an intuitionist rejects. */
export const DERIVED = ["MT", "¬¬i", "RAA", "LEM"], CLASSICAL = ["¬¬e", "RAA", "LEM"];

const ALIAS = { öncül: "premise", varsayım: "assumption", ass: "assumption", prem: "premise", kopya: "copy", mt: "MT", raa: "RAA", pbc: "RAA", lem: "LEM", "∀xe": "∀e", "∀xi": "∀i", "∃xe": "∃e", "∃xi": "∃i" };
/** What a reader may type for a rule: "->i 2-3", "∧e₁ 1", "∀xe 2", "varsayım" → { rule, refs }. */
export function readRule(text) {
  const s = signs(text).replace(/[–—]/g, "-").trim(), m = /^(.*?)\s*((?:\d+(?:\s*-\s*\d+)?[\s,;]*)*)$/su.exec(s.replace(/^([∧∨])([ei])\s?([12])(?=\s|$)/u, "$1$2§$3").replace(/^([∧∨][ei])§/u, (_, r) => `${r}§`));
  let name = m[1].trim(), rest = m[2];
  const idx = /^([∧∨][ei])§([12])$/.exec(name) ?? (/^[∧∨][ei]§$/.test(name) && [null, name.slice(0, 2), rest[0]]);
  if (idx) { if (name.endsWith("§")) rest = rest.slice(1); name = idx[1] + idx[2]; }
  name = name.replace(/^([∀∃])\s*[a-z]\d*\s*([ei])$/u, "$1$2");
  const rule = ALIAS[name.toLocaleLowerCase("tr")] ?? ALIAS[name.toLowerCase()] ?? name;
  const refs = [...rest.matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)].map((r) => (r[2] ? { from: +r[1], to: +r[2] } : { line: +r[1] }));
  return { rule: rule in RULES ? rule : null, refs, typed: name };
}

/** Text form → { sequent, rows: [{ f, r, depth, open?: [box…] }] }. A row's `open` lists the boxes that start at it. */
export function readProof(text) {
  const lines = text.trim().split("\n").map((l) => l.trim()).filter(Boolean), sequent = lines.shift(), rows = [], path = [];
  let boxes = 0, opening = [];
  for (const l of lines) {
    if (l.startsWith("[")) { const b = { id: ++boxes, v: l.slice(1).trim() || null }; path.push(b); opening.push(b); } else if (l === "]") path.pop(); else {
      const k = l.lastIndexOf(" : ");
      rows.push({ f: l.slice(0, k).trim(), r: l.slice(k + 3).trim(), path: [...path], open: opening });
      opening = [];
    }
  }
  if (path.length) throw new Error(`a box stays open: ${sequent}`);
  return { sequent, rows };
}

const err = (code, data = {}) => ({ ok: false, code, ...data });
/**
 * Check every line. rows: [{ f, r, path }] with path = the boxes around the line, outermost first, each { id, v }.
 * Returns { lines: [{ ok, code?, … }], done } — done when the last line is outside every box, is the goal, and all lines hold.
 */
export function checkProof(sequentText, rows, { ban = [] } = {}) {
  const seq = typeof sequentText === "string" ? parseSequent(sequentText) : sequentText;
  const L = rows.map((row) => { try { return { ...row, F: parse(row.f), ...readRule(row.r) }; } catch (e) { if (!(e instanceof LogicError)) throw e; return { ...row, F: null, bad: e, ...readRule(row.r) }; } });
  const first = (id) => L.findIndex((l) => l.path.some((b) => b.id === id)), last = (id) => L.findLastIndex((l) => l.path.some((b) => b.id === id));
  /** Line j can be used on line i: it comes earlier and no box around it has been closed. */
  const visible = (i, path, j) => j < i && L[j].path.every((b) => path.some((p) => p.id === b.id));

  const check = (i) => {
    const l = L[i], F = l.F;
    if (!F) return err(l.f.trim() ? "syntax" : "blank", { why: l.bad });
    if (!l.r.trim()) return err("no-rule");
    if (!l.rule) return err("rule", { typed: l.typed });
    if (ban.includes(l.rule)) return err("banned", { rule: l.rule });
    const want = RULES[l.rule];
    if (l.refs.length !== want.length || [...want].some((k, n) => (k === "b") !== ("from" in l.refs[n]))) return err("refs", { rule: l.rule, want });
    const got = [];
    for (const [n, k] of [...want].entries()) {
      const ref = l.refs[n];
      if (k === "l") {
        if (ref.line < 1 || ref.line > L.length) return err("no-line", { n: ref.line });
        if (ref.line - 1 >= i) return err("later", { n: ref.line });
        if (!visible(i, l.path, ref.line - 1)) return err("closed", { n: ref.line });
        if (!L[ref.line - 1].F) return err("broken", { n: ref.line });
        got.push(L[ref.line - 1].F);
      } else {
        const a = ref.from - 1, z = ref.to - 1, box = L[a] && L[z] && z < i && L[a].path.find((b) => first(b.id) === a && last(b.id) === z && L[a].path.indexOf(b) === l.path.length);
        if (!box) return err("no-box", { from: ref.from, to: ref.to });
        if (!L[a].path.slice(0, -1 + L[a].path.indexOf(box) + 1).every((b) => l.path.some((p) => p.id === b.id))) return err("closed", { n: ref.from });
        if (!L[a].F || !L[z].F) return err("broken", { n: L[a].F ? ref.to : ref.from });
        if (L[z].path.at(-1).id !== box.id) return err("box-end", { from: ref.from, to: ref.to });
        got.push({ box, start: L[a].F, startRule: L[a].rule, end: L[z].F, a, z });
      }
    }
    const [x, y, z] = got, no = (code = "shape", data = {}) => err(code, { rule: l.rule, ...data }), yes = (c) => (c ? { ok: true } : no());
    const starts = (b, f) => b.startRule === "assumption" && same(b.start, f), assume = (b) => b.startRule === "assumption" || no("box-start");
    // a fresh variable lives only inside its box: not before it, not in what is taken out of it
    const fresh = (b, out) => {
      if (!b.box.v) return no("no-variable");
      const before = L.slice(0, b.a).some((m) => m.F && m.path.every((p) => L[b.a].path.some((q) => q.id === p.id)) && occurs(m.F, b.box.v));
      if (before) return no("not-fresh", { v: b.box.v });
      return occurs(out, b.box.v) ? no("escaped", { v: b.box.v }) : null;
    };
    switch (l.rule) {
      case "premise": return l.path.length ? no("premise-box") : seq.premises.some((p) => same(p, F)) ? { ok: true } : no("not-premise");
      case "assumption": { const b = l.path.at(-1); return b && first(b.id) === i ? { ok: true } : no("assumption"); }
      case "copy": return yes(same(x, F));
      case "∧i": return yes(F.op === "and" && ((same(F.a, x) && same(F.b, y)) || (same(F.a, y) && same(F.b, x))));
      case "∧e1": case "∧e2": return x.op !== "and" ? no("needs", { sign: "∧", n: l.refs[0].line }) : same(l.rule === "∧e1" ? x.a : x.b, F) ? { ok: true } : same(l.rule === "∧e1" ? x.b : x.a, F) ? no("other-side") : no();
      case "∨i1": case "∨i2": return F.op !== "or" ? no("result", { sign: "∨" }) : same(l.rule === "∨i1" ? F.a : F.b, x) ? { ok: true } : same(l.rule === "∨i1" ? F.b : F.a, x) ? no("other-side") : no();
      case "∨e": {
        if (x.op !== "or") return no("needs", { sign: "∨", n: l.refs[0].line });
        if (!((starts(y, x.a) && starts(z, x.b)) || (starts(y, x.b) && starts(z, x.a)))) return no("cases");
        return same(y.end, F) && same(z.end, F) ? { ok: true } : no("cases-end");
      }
      case "→i": { const s = assume(x); return s !== true ? s : F.op !== "imp" ? no("result", { sign: "→" }) : same(F.a, x.start) && same(F.b, x.end) ? { ok: true } : no("box-gives", { gives: { op: "imp", a: x.start, b: x.end } }); }
      case "→e": { const [i1, a1] = x.op === "imp" && same(x.a, y) ? [x, y] : y.op === "imp" && same(y.a, x) ? [y, x] : []; return !i1 ? no("mp") : a1 && same(i1.b, F) ? { ok: true } : no("gives", { gives: i1.b }); }
      case "¬i": { const s = assume(x); return s !== true ? s : x.end.op !== "bot" ? no("needs-bot") : F.op === "not" && same(F.a, x.start) ? { ok: true } : no("box-gives", { gives: { op: "not", a: x.start } }); }
      case "RAA": { const s = assume(x); return s !== true ? s : x.end.op !== "bot" ? no("needs-bot") : x.start.op !== "not" ? no("raa-start") : same(x.start.a, F) ? { ok: true } : no("box-gives", { gives: x.start.a }); }
      case "¬e": return !((x.op === "not" && same(x.a, y)) || (y.op === "not" && same(y.a, x))) ? no("not-pair") : F.op === "bot" ? { ok: true } : no("gives", { gives: { op: "bot" } });
      case "⊥e": return x.op === "bot" ? { ok: true } : no("needs", { sign: "⊥", n: l.refs[0].line });
      case "¬¬e": return x.op !== "not" || x.a.op !== "not" ? no("needs", { sign: "¬¬", n: l.refs[0].line }) : same(x.a.a, F) ? { ok: true } : no("gives", { gives: x.a.a });
      case "¬¬i": return yes(F.op === "not" && F.a.op === "not" && same(F.a.a, x));
      case "MT": { const [im, ne] = x.op === "imp" ? [x, y] : [y, x], fits = (p, q) => p.op === "imp" && q.op === "not" && same(q.a, p.b), pair = fits(im, ne) ? im : fits(ne, im) ? ne : null; return !pair ? no("mt") : F.op === "not" && same(F.a, pair.a) ? { ok: true } : no("gives", { gives: { op: "not", a: pair.a } }); }
      case "LEM": return yes(F.op === "or" && F.b.op === "not" && same(F.b.a, F.a));
      case "=i": return yes(F.name === "=" && show(F).split(" = ").every((s, _, a) => s === a[0]));
      case "=e": return x.name !== "=" ? no("needs", { sign: "=", n: l.refs[0].line }) : equalSwap(y, F, x.args[0], x.args[1]) ? { ok: true } : no("swap");
      case "∀e": case "∃i": {
        const [q, inst, op] = l.rule === "∀e" ? [x, F, "all"] : [F, x, "ex"];
        if (q.op !== op) return l.rule === "∀e" ? no("needs", { sign: "∀", n: l.refs[0].line }) : no("result", { sign: "∃" });
        const m = matchTerm(q.a, q.v, inst);
        return !m ? no("instance", { pattern: q.a, v: q.v }) : m.t && !isFreeFor(q.a, q.v, m.t) ? no("capture", { v: q.v, t: m.t }) : { ok: true };
      }
      case "∀i": { if (F.op !== "all") return no("result", { sign: "∀" }); const bad = fresh(x, F); return bad ?? (same(substitute(F.a, F.v, { name: x.box.v, args: [] }), x.end) ? { ok: true } : no("generic", { v: x.box.v, want: substitute(F.a, F.v, { name: x.box.v, args: [] }) })); }
      case "∃e": {
        if (x.op !== "ex") return no("needs", { sign: "∃", n: l.refs[0].line });
        const bad = fresh(y, F); if (bad) return bad;
        const s = substitute(x.a, x.v, { name: y.box.v, args: [] });
        return !starts(y, s) ? no("witness", { want: s }) : same(y.end, F) ? { ok: true } : no("gives", { gives: y.end });
      }
      default: return no();
    }
  };
  const lines = L.map((_, i) => check(i)), end = L.at(-1);
  return { lines, done: Boolean(end?.F) && !end.path.length && same(end.F, seq.goal) && lines.every((l) => l.ok) };
}
/** Can F be got from f by replacing some occurrences of the term a with b (none of them captured)? */
function equalSwap(f, F, a, b) {
  const eq = (s, t) => s.name === t.name && s.args.length === t.args.length && s.args.every((x, i) => eq(x, t.args[i]));
  const term = (s, t) => eq(s, t) || (eq(s, a) && eq(t, b)) || (s.name === t.name && s.args.length === t.args.length && s.args.every((x, i) => term(x, t.args[i])));
  const names = [a, b].flatMap((x) => [x.name, ...x.args.map((y) => y.name)]);
  const walk = (g, h) => g.op === h.op && g.v === h.v && (g.op === "atom" ? g.name === h.name && g.args.length === h.args.length && g.args.every((s, i) => term(s, h.args[i])) : names.includes(g.v) ? same(g, h) : (!g.a || walk(g.a, h.a)) && (!g.b || walk(g.b, h.b)));
  return walk(f, F);
}
