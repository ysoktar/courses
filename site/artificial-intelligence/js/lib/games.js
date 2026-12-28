// Game trees. A tree is typed with brackets: [[3 12 8] [2 4 6]] — the root is MAX's turn (or MIN's) and the turns alternate;
// {1/2: 4, 1/2: [1 2]} is a throw of the dice. A leaf is a number.

/** @returns {{ id, kids: node[], value?: number, chance?: boolean, p?: number }} | { error } */
export function parseTree(text) {
  let i = 0, id = 0; const s = text.replace(/−/g, "-"), fail = (m) => { throw new SyntaxError(m); }, skip = () => { while (/[\s,]/.test(s[i] ?? "")) i++; };
  const node = () => {
    skip(); const c = s[i];
    if (c === "[") { i++; const n = { id: id++, kids: [] }; for (skip(); s[i] !== "]"; skip()) { if (i >= s.length) fail("]"); n.kids.push(node()); } i++; if (!n.kids.length) fail("[]"); return n; }
    if (c === "{") {
      i++; const n = { id: id++, kids: [], chance: true };
      for (skip(); s[i] !== "}"; skip()) { if (i >= s.length) fail("}"); const m = /^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?\s*:/.exec(s.slice(i)); if (!m) fail(s.slice(i, i + 8)); i += m[0].length; const k = node(); k.p = Number(m[1]) / Number(m[2] ?? 1); n.kids.push(k); }
      i++; if (Math.abs(n.kids.reduce((a, k) => a + k.p, 0) - 1) > 1e-6) fail("p"); return n;
    }
    const m = /^-?\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) fail(s.slice(i, i + 8) || "…"); i += m[0].length; return { id: id++, kids: [], value: Number(m[0]) };
  };
  try { const t = node(); skip(); if (i < s.length) fail(s.slice(i, i + 8)); return t; } catch (x) { if (!(x instanceof SyntaxError)) throw x; return { error: x.message }; }
}
export const leaves = (n) => (n.kids.length ? n.kids.flatMap(leaves) : [n]);
/** Values of all nodes by plain (expecti)minimax: Map(id → value). A dice node does not use up a turn. */
export function minimax(tree, max = true) {
  const v = new Map(), go = (n, m) => { const k = n.kids.map((c) => go(c, n.chance ? m : !m)), x = !k.length ? n.value : n.chance ? k.reduce((s, y, i) => s + y * n.kids[i].p, 0) : m ? Math.max(...k) : Math.min(...k); v.set(n.id, x); return x; };
  // whose turn it is below a throw: the throw stands between the two players
  go(tree, max); return v;
}
/** Which player moves at each node: Map(id → "max" | "min" | "chance" | "leaf"). */
export function turns(tree, max = true) { const m = new Map(), go = (n, who) => { m.set(n.id, !n.kids.length ? "leaf" : n.chance ? "chance" : who ? "max" : "min"); n.kids.forEach((c) => go(c, n.chance ? who : !who)); }; go(tree, max); return m; }

/**
 * Alpha–beta with every step: { kind: "enter" | "leaf" | "back" | "cut", node, alpha, beta, value, child? }.
 * pruned: ids of the nodes that are never looked at; a branch is cut as soon as beta <= alpha.
 */
export function alphaBeta(tree, max = true) {
  const steps = [], pruned = new Set(), value = new Map(); let looked = 0;
  const drop = (n) => { pruned.add(n.id); n.kids.forEach(drop); };
  const go = (n, m, alpha, beta) => {
    if (!n.kids.length) { looked++; value.set(n.id, n.value); steps.push({ kind: "leaf", node: n, alpha, beta, value: n.value }); return n.value; }
    steps.push({ kind: "enter", node: n, alpha, beta, value: null }); let best = m ? -Infinity : Infinity;
    for (let i = 0; i < n.kids.length; i++) {
      const x = go(n.kids[i], !m, alpha, beta); best = m ? Math.max(best, x) : Math.min(best, x); if (m) alpha = Math.max(alpha, best); else beta = Math.min(beta, best); value.set(n.id, best);
      const rest = n.kids.slice(i + 1), cut = beta <= alpha && rest.length > 0;
      steps.push({ kind: cut ? "cut" : "back", node: n, child: n.kids[i], alpha, beta, value: best, rest: cut ? rest : [] });
      if (cut) { rest.forEach(drop); break; }
    }
    return best;
  };
  const result = go(tree, max, -Infinity, Infinity);
  return { value: result, steps, pruned, values: value, looked, leaves: leaves(tree).length };
}

// ---------- noughts and crosses ----------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const winner = (b) => { for (const [i, j, k] of LINES) if (b[i] !== "." && b[i] === b[j] && b[i] === b[k]) return b[i]; return b.includes(".") ? null : "="; };
export const winLine = (b) => LINES.find(([i, j, k]) => b[i] !== "." && b[i] === b[j] && b[i] === b[k]) ?? [];
/** Lines still open for X minus lines still open for O: the evaluation used when the search is cut off. */
export const openLines = (b) => LINES.filter((l) => l.every((i) => b[i] !== "O")).length - LINES.filter((l) => l.every((i) => b[i] !== "X")).length;
const ORDER = [4, 0, 2, 6, 8, 1, 3, 5, 7];
/** The value of every move of `who` for X (win 10 − moves, loss moves − 10): { moves: [[cell, value]], nodes }. */
export function judgeMoves(board, who, { prune = true, depth = 9, order = ORDER } = {}) {
  let nodes = 0; const other = (w) => (w === "X" ? "O" : "X"), put = (b, i, w) => b.slice(0, i) + w + b.slice(i + 1);
  const go = (b, w, d, alpha, beta, used) => {
    nodes++; const x = winner(b); if (x) return x === "=" ? 0 : x === "X" ? 10 - used : used - 10; if (d === 0) return openLines(b) / 10;
    let best = w === "X" ? -Infinity : Infinity;
    for (const i of order) { if (b[i] !== ".") continue; const v = go(put(b, i, w), other(w), d - 1, alpha, beta, used + 1); if (w === "X") { best = Math.max(best, v); alpha = Math.max(alpha, best); } else { best = Math.min(best, v); beta = Math.min(beta, best); } if (prune && beta <= alpha) break; }
    return best;
  };
  const moves = order.filter((i) => board[i] === ".").map((i) => [i, go(put(board, i, who), other(who), depth - 1, -Infinity, Infinity, 1)]);
  return { moves, nodes: nodes + 1 };
}
export const bestMove = (board, who, o) => { const { moves, nodes } = judgeMoves(board, who, o), v = moves.map(([, x]) => x), b = who === "X" ? Math.max(...v) : Math.min(...v); return { cell: moves.find(([, x]) => x === b)[0], value: b, nodes }; };

/** The positions that one alpha–beta search from here looks at (the window is shared by the moves). */
export function bestMoveNodes(board, who, order = ORDER) {
  let nodes = 0; const go = (b, w, alpha, beta) => { nodes++; const x = winner(b), used = [...b].filter((c) => c !== ".").length; if (x) return x === "=" ? 0 : x === "X" ? 10 - used : used - 10; let best = w === "X" ? -Infinity : Infinity; for (const i of order) { if (b[i] !== ".") continue; const v = go(b.slice(0, i) + w + b.slice(i + 1), w === "X" ? "O" : "X", alpha, beta); if (w === "X") { best = Math.max(best, v); alpha = Math.max(alpha, best); } else { best = Math.min(best, v); beta = Math.min(beta, best); } if (beta <= alpha) break; } return best; };
  go(board, who, -Infinity, Infinity); return nodes;
}

// ---------- sticks: take 1, 2 or 3, whoever takes the last one wins ----------
export const sticksWin = (n, most = 3) => n % (most + 1) !== 0;
