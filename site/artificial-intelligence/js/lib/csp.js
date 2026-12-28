// Constraint satisfaction: { vars, domains: Map(var → values), links: [a, b, ok(x, y)][], } with constraints between two variables.
// solveCsp keeps every step for the tools; the sentences are made by the tools.

/** @returns neighbours of each variable: Map(var → [[other, ok(own, others)]]) */
export function neighbours({ vars, links }) {
  const m = new Map(vars.map((v) => [v, []]));
  for (const [a, b, ok] of links) { m.get(a).push([b, ok]); m.get(b).push([a, (x, y) => ok(y, x)]); }
  return m;
}
const copy = (d) => new Map([...d].map(([k, v]) => [k, [...v]]));

/** Makes every arc consistent. @returns {{ domains, ok, log: { from, to, removed }[] }}  removed: values of `from` without a partner in `to` */
export function ac3(csp, domains = csp.domains, queue = null) {
  const near = neighbours(csp), d = copy(domains), log = [], q = queue ?? csp.links.flatMap(([a, b]) => [[a, b], [b, a]]);
  while (q.length) {
    const [a, b] = q.shift(), tests = near.get(a).filter(([x]) => x === b).map(([, ok]) => ok), removed = d.get(a).filter((x) => !d.get(b).some((y) => tests.every((ok) => ok(x, y))));
    log.push({ from: a, to: b, removed });
    if (!removed.length) continue;
    d.set(a, d.get(a).filter((x) => !removed.includes(x)));
    if (!d.get(a).length) return { domains: d, ok: false, log };
    for (const c of new Set(near.get(a).map(([x]) => x))) if (c !== b && !q.some(([x, y]) => x === c && y === a)) q.push([c, a]);
  }
  return { domains: d, ok: true, log };
}

/**
 * Backtracking. order: "given" | "mrv" (fewest values left, then most constraints on open variables) ; value: "given" | "lcv";
 * look: "none" | "forward" | "arc".
 * steps: { kind: "assign" | "clash" | "wipe" | "back" | "done", v, x, assigned: Map, domains: Map, removed: [var, value][], why: var? }
 */
export function solveCsp(csp, { order = "given", value = "given", look = "none", limit = 3000 } = {}) {
  const near = neighbours(csp), steps = [], tally = { tried: 0, backs: 0 }; let cut = false;
  const say = (kind, assigned, domains, more = {}) => { if (steps.length < limit) steps.push({ kind, assigned: new Map(assigned), domains: copy(domains), removed: [], ...more }); else cut = true; };
  const pick = (assigned, domains) => {
    const open = csp.vars.filter((v) => !assigned.has(v)); if (order === "given") return open[0];
    const deg = (v) => new Set(near.get(v).filter(([w]) => !assigned.has(w)).map(([w]) => w)).size;
    return open.reduce((b, v) => (domains.get(v).length < domains.get(b).length || (domains.get(v).length === domains.get(b).length && deg(v) > deg(b)) ? v : b));
  };
  const rules = (v, x, assigned, domains) => near.get(v).filter(([w]) => !assigned.has(w)).reduce((n, [w, ok]) => n + domains.get(w).filter((y) => !ok(x, y)).length, 0);
  const go = (assigned, domains) => {
    if (cut) return null;
    if (assigned.size === csp.vars.length) { say("done", assigned, domains); return assigned; }
    const v = pick(assigned, domains), values = value === "lcv" ? [...domains.get(v)].map((x, i) => [x, rules(v, x, assigned, domains), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([x]) => x) : domains.get(v);
    for (const x of values) {
      tally.tried++;
      const enemy = near.get(v).find(([w, ok]) => assigned.has(w) && !ok(x, assigned.get(w)));
      if (enemy) { say("clash", assigned, domains, { v, x, why: enemy[0] }); continue; }
      const now = new Map(assigned).set(v, x); let d = copy(domains).set(v, [x]); const removed = []; let ok = true, empty = null;
      if (look === "forward") for (const [w, good] of near.get(v)) if (!now.has(w)) { const keep = d.get(w).filter((y) => good(x, y)); for (const y of d.get(w)) if (!keep.includes(y)) removed.push([w, y]); d.set(w, keep); if (!keep.length) { ok = false; empty ??= w; } }
      if (look === "arc") { const r = ac3(csp, d, [...new Set(near.get(v).map(([w]) => w))].filter((w) => !now.has(w)).map((w) => [w, v])); for (const l of r.log) for (const y of l.removed) removed.push([l.from, y]); d = r.domains; ok = r.ok; empty = r.ok ? null : csp.vars.find((w) => !d.get(w).length); }
      say(ok ? "assign" : "wipe", now, d, { v, x, removed, why: empty });
      if (!ok) continue;
      const done = go(now, d); if (done) return done;
      if (cut) return null;
    }
    tally.backs++; if (assigned.size) say("back", assigned, domains, { v });
    return null;
  };
  const solution = go(new Map(), copy(csp.domains));
  return { steps, solution, ...tally, cut };
}
/** Counts all solutions. */
export function countSolutions(csp, most = 1e6) {
  const near = neighbours(csp); let n = 0;
  const go = (i, a) => { if (n >= most) return; if (i === csp.vars.length) { n++; return; } const v = csp.vars[i]; for (const x of csp.domains.get(v)) if (near.get(v).every(([w, ok]) => !a.has(w) || ok(x, a.get(w)))) { a.set(v, x); go(i + 1, a); a.delete(v); } };
  go(0, new Map()); return n;
}
export const differ = (a, b) => a !== b;
/** A map to colour. pairs: "A-B, A-C" */
export function colouring(vars, pairs, colours) {
  return { vars, domains: new Map(vars.map((v) => [v, [...colours]])), links: pairs.map(([a, b]) => [a, b, differ]) };
}
/** n queens, one in each column; the value is the row. */
export function queens(n) {
  const vars = Array.from({ length: n }, (_, i) => i), links = [];
  for (const a of vars) for (const b of vars) if (a < b) links.push([a, b, (x, y) => x !== y && Math.abs(x - y) !== b - a]);
  return { vars, domains: new Map(vars.map((v) => [v, [...vars]])), links };
}
/** Pairs of queens that attack each other; board[i] is the row of the queen in column i. */
export const attacks = (board) => { let n = 0; for (let i = 0; i < board.length; i++) for (let j = i + 1; j < board.length; j++) if (board[i] === board[j] || Math.abs(board[i] - board[j]) === j - i) n++; return n; };
/** Attacks if the queen of column c stood in each row. */
export const conflicts = (board, c) => board.map((_, r) => board.reduce((n, x, j) => n + (j !== c && (x === r || Math.abs(x - r) === Math.abs(j - c)) ? 1 : 0), 0));

/** Min-conflicts: a random queen under attack goes to a row with the fewest attacks. steps: { board, c, r, before } */
export function minConflicts(board, rnd, { most = 200 } = {}) {
  let b = [...board]; const steps = [{ board: b, attacks: attacks(b) }];
  while (steps.length <= most && steps.at(-1).attacks) {
    const bad = b.map((_, c) => c).filter((c) => conflicts(b, c)[b[c]] > 0), c = bad[Math.floor(rnd() * bad.length)], row = conflicts(b, c), least = Math.min(...row), rows = row.map((_, r) => r).filter((r) => row[r] === least), r = rows[Math.floor(rnd() * rows.length)];
    b = [...b]; b[c] = r; steps.push({ board: b, c, attacks: attacks(b) });
  }
  return steps;
}
/** Hill climbing on the queens: the best of all single moves, as long as it is better. */
export function climbQueens(board) {
  let b = [...board]; const steps = [{ board: b, attacks: attacks(b) }];
  for (;;) {
    let best = null; b.forEach((old, c) => b.forEach((_, r) => { if (r === old) return; const n = [...b]; n[c] = r; const a = attacks(n); if (!best || a < best.a) best = { a, c, r, n }; }));
    if (best.a >= steps.at(-1).attacks) return steps;
    b = best.n; steps.push({ board: b, c: best.c, attacks: best.a });
  }
}

/** A sum with letters: TWO + TWO = FOUR. All ways to give the letters different digits without a leading zero. */
export function cryptarithm(words, sum, most = 100) {
  const letters = [...new Set([...words.join(""), ...sum])], lead = new Set([...words, sum].filter((w) => w.length > 1).map((w) => w[0])), out = [], val = new Map(), used = new Set();
  // column by column from the right, so that a wrong sum is seen early
  const width = Math.max(sum.length, ...words.map((w) => w.length)), order = []; for (let k = 1; k <= width; k++) for (const w of [...words, sum]) { const c = w.at(-k); if (c && !order.includes(c)) order.push(c); }
  const need = Array.from({ length: width }, (_, k) => new Set([...words, sum].map((w) => w.at(-k - 1)).filter(Boolean)));
  const check = () => { let carry = 0; for (let k = 0; k < width; k++) { if ([...need[k]].some((c) => !val.has(c))) return true; const s = words.reduce((n, w) => n + (w.at(-k - 1) ? val.get(w.at(-k - 1)) : 0), carry), d = sum.at(-k - 1) ? val.get(sum.at(-k - 1)) : 0; if (s % 10 !== d) return false; carry = Math.floor(s / 10); } return carry === 0; };
  let tried = 0;
  const go = (i) => { if (out.length >= most) return; if (i === order.length) { out.push(new Map(val)); return; } for (let d = lead.has(order[i]) ? 1 : 0; d < 10; d++) { if (used.has(d)) continue; tried++; val.set(order[i], d); used.add(d); if (check()) go(i + 1); used.delete(d); val.delete(order[i]); } };
  if (letters.length <= 10) go(0);
  return { letters, solutions: out, tried };
}
