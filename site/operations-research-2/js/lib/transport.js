// Transportation and assignment, step by step, on plain numbers. A forbidden cell costs null.
const BIG = 1e6;
export const total = (l) => l.reduce((a, b) => a + b, 0);

/** Equal totals: a dummy source or destination takes the difference at cost 0. → { cost, supply, demand, dummy: null|"row"|"col" } */
export function balance({ cost, supply, demand }, price = 0) {
  const d = total(supply) - total(demand);
  if (d === 0) return { cost: cost.map((r) => [...r]), supply: [...supply], demand: [...demand], dummy: null };
  return d > 0 ? { cost: cost.map((r) => [...r, price]), supply: [...supply], demand: [...demand, d], dummy: "col" } : { cost: [...cost.map((r) => [...r]), demand.map(() => price)], supply: [...supply, -d], demand: [...demand], dummy: "row" };
}
const num = (c) => (c === null ? BIG : c);
/**
 * A first plan with exactly m + n − 1 basic cells (some may carry 0). method: "corner" (northwest), "least" (cheapest cell), "vogel".
 * → { cells: [{ i, j, q }], notes: [the penalties, for vogel] }
 */
export function start({ cost, supply, demand }, method = "corner") {
  const s = [...supply], d = [...demand], R = new Set(s.keys()), C = new Set(d.keys()), cells = [], notes = [];
  while (R.size && C.size) {
    let i, j;
    if (method === "corner") { [i] = R; [j] = C; }
    else if (method === "least" || R.size === 1 || C.size === 1) { let best = Infinity; for (const a of R) for (const b of C) if (num(cost[a][b]) < best) { best = num(cost[a][b]); i = a; j = b; } notes.push(null); }
    else {
      const pen = (l) => { const [a, b] = l.toSorted((x, y) => x - y); return b - a; }, rows = new Map([...R].map((a) => [a, pen([...C].map((b) => num(cost[a][b])))])), cols = new Map([...C].map((b) => [b, pen([...R].map((a) => num(cost[a][b])))]));
      const top = Math.max(...rows.values(), ...cols.values()), row = [...R].find((a) => rows.get(a) === top); let best = Infinity;
      if (row !== undefined) { i = row; for (const b of C) if (num(cost[i][b]) < best) { best = num(cost[i][b]); j = b; } } else { j = [...C].find((b) => cols.get(b) === top); for (const a of R) if (num(cost[a][j]) < best) { best = num(cost[a][j]); i = a; } }
      notes.push({ rows, cols, top, at: row !== undefined ? ["row", i] : ["col", j] });
    }
    const q = Math.min(s[i], d[j]); cells.push({ i, j, q }); s[i] -= q; d[j] -= q;
    // strike one line only when both run out: the other stays with 0 and gives the basic cell that would be missing
    if (s[i] === 0 && (d[j] > 0 || R.size > 1)) R.delete(i); else C.delete(j);
  }
  return { cells, notes };
}
export const costOf = (cost, cells) => total(cells.map(({ i, j, q }) => q * num(cost[i][j])));
/** u and v from u_i + v_j = c_ij on the basic cells, with u_0 = 0 */
export function potentials(cost, cells) {
  const u = Array(cost.length).fill(null), v = Array(cost[0].length).fill(null); u[0] = 0;
  for (let k = 0; k <= cells.length; k++) for (const { i, j } of cells) if (u[i] !== null && v[j] === null) v[j] = num(cost[i][j]) - u[i]; else if (v[j] !== null && u[i] === null) u[i] = num(cost[i][j]) - v[j];
  return { u, v };
}
/** The closed loop that cell (i, j) makes with the basic cells: corners in order, signs + − + − … */
export function loop(cells, i, j) {
  const go = (path, row) => {
    const at = path.at(-1);
    for (const c of cells) {
      if (path.includes(c) || (row ? c.i !== at.i : c.j !== at.j)) continue;
      if (path.length >= 3 && row && c.j === j) return [...path, c];
      const r = go([...path, c], !row); if (r) return r;
    }
    return null;
  };
  return go([{ i, j }], true);
}
/** The transportation simplex. → { steps: [{ cells, u, v, reduced, enter, loop, theta, out, cost }], cells, cost, many } */
export function improve(p, cells, { max = false, limit = 60 } = {}) {
  const steps = [];
  for (let k = 0; k < limit; k++) {
    const { u, v } = potentials(p.cost, cells), basic = new Set(cells.map((c) => `${c.i},${c.j}`)), reduced = p.cost.map((r, i) => r.map((c, j) => (basic.has(`${i},${j}`) ? null : u[i] + v[j] - num(c))));
    let enter = null, best = 0; reduced.forEach((r, i) => r.forEach((x, j) => { if (x !== null && (max ? -x : x) > best + 1e-9) { best = max ? -x : x; enter = [i, j]; } }));
    const step = { cells, u, v, reduced, enter, cost: costOf(p.cost, cells) }; steps.push(step);
    if (!enter) return { steps, cells, cost: step.cost, u, v, many: reduced.some((r) => r.some((x) => x === 0)), blocked: cells.some((c) => c.q > 0 && p.cost[c.i][c.j] === null) };
    const ring = loop(cells, ...enter), less = ring.filter((_, q) => q % 2), theta = Math.min(...less.map((c) => c.q)), out = less.find((c) => c.q === theta);
    Object.assign(step, { loop: ring, theta, out });
    cells = [...cells.filter((c) => c !== out).map((c) => { const q = ring.indexOf(c); return q < 0 ? c : { ...c, q: c.q + (q % 2 ? -theta : theta) }; }), { i: enter[0], j: enter[1], q: theta }];
  }
  throw new Error("transport: no end");
}
export const transport = (data, method = "vogel") => { const p = balance(data), s = start(p, method); return { ...improve(p, s.cells), p, first: s }; };

/** Fewest lines through all zeros, from a largest set of independent zeros (König). → { rows, cols, match: [column of row i] } */
export function cover(A) {
  const n = A.length, m = A[0].length, row = Array(n).fill(-1), col = Array(m).fill(-1);
  const tryRow = (i, seen) => { for (let j = 0; j < m; j++) if (A[i][j] === 0 && !seen.has(j)) { seen.add(j); if (col[j] < 0 || tryRow(col[j], seen)) { col[j] = i; row[i] = j; return true; } } return false; };
  for (let i = 0; i < n; i++) tryRow(i, new Set());
  const R = new Set(row.map((_, i) => i).filter((i) => row[i] < 0)), C = new Set(), queue = [...R];
  while (queue.length) { const i = queue.pop(); for (let j = 0; j < m; j++) if (A[i][j] === 0 && !C.has(j)) { C.add(j); if (col[j] >= 0 && !R.has(col[j])) { R.add(col[j]); queue.push(col[j]); } } }
  return { rows: A.map((_, i) => i).filter((i) => !R.has(i)), cols: [...C].sort((a, b) => a - b), match: row };
}
/**
 * The Hungarian method on any table (made square with zeros). max: first subtract every entry from the largest one.
 * → { steps: [{ kind: "square"|"flip"|"rows"|"cols"|"lines"|"shift", A, … }], match, value }
 */
export function hungarian(table, { max = false } = {}) {
  const n = Math.max(table.length, table[0].length), steps = []; let A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (table[i]?.[j] === undefined ? 0 : table[i][j])));
  if (table.length !== table[0].length) steps.push({ kind: "square", A });
  if (max) { const top = Math.max(...A.flat().filter((x) => x !== null)); A = A.map((r) => r.map((x) => (x === null ? null : top - x))); steps.push({ kind: "flip", A, top }); }
  A = A.map((r) => r.map(num)); const show = (B) => B.map((r) => r.map((x) => (x > BIG / 2 ? null : x)));
  const lows = A.map((r) => Math.min(...r)); A = A.map((r, i) => r.map((x) => x - lows[i])); steps.push({ kind: "rows", A: show(A), by: lows });
  const c = A[0].map((_, j) => Math.min(...A.map((r) => r[j]))); A = A.map((r) => r.map((x, j) => x - c[j])); steps.push({ kind: "cols", A: show(A), by: c });
  for (let k = 0; k < 200; k++) {
    const { rows, cols, match } = cover(A); steps.push({ kind: "lines", A: show(A), rows, cols, match, done: rows.length + cols.length === n });
    if (rows.length + cols.length === n) { const pairs = match.map((j, i) => [i, j]).filter(([i, j]) => table[i]?.[j] !== undefined); return { steps, match, pairs, value: total(pairs.map(([i, j]) => num(table[i][j]))), possible: pairs.every(([i, j]) => table[i][j] !== null) }; }
    const free = A.flatMap((r, i) => (rows.includes(i) ? [] : r.filter((_, j) => !cols.includes(j)))), d = Math.min(...free);
    A = A.map((r, i) => r.map((x, j) => x + (rows.includes(i) ? 0 : -d) + (cols.includes(j) ? d : 0))); steps.push({ kind: "shift", A: show(A), by: d, rows, cols });
  }
  throw new Error("hungarian: no end");
}
