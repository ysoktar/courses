// A small relational database that speaks the part of SQLite a course needs, and java.sql on top of it.
// Values: null, bigint (INTEGER), number (REAL), string (TEXT).
import { addLibrary } from "./index.js";
import { Arr, Str } from "./run.js";

export class SqlError extends Error { constructor(message, code = "SQLITE_ERROR") { super(message); this.code = code; } }
const fail = (m, c) => { throw new SqlError(m, c); };
const KEY = new Set("select from where group by having order limit offset as and or not in like between is null insert into values on conflict do update set nothing delete create table if exists drop primary key unique default join inner left outer distinct asc desc case when then else end references check index replace ignore begin commit rollback transaction autoincrement".split(" "));
function lex(src) {
  const out = [], re = /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|('(?:[^']|'')*')|("(?:[^"]|"")*"|`[^`]*`)|(\d+\.\d*(?:[eE][+-]?\d+)?|\.\d+|\d+[eE][+-]?\d+)|(\d+)|([\p{L}_][\p{L}\p{N}_]*)|(\|\||<=|>=|<>|!=|==|[-+*/%<>=(),.;?])/uy;
  let at = 0;
  while (at < src.length) {
    re.lastIndex = at;
    const m = re.exec(src);
    if (!m) fail(src[at] === "'" ? `unrecognized token: "${src.slice(at)}"` : `unrecognized token: "${src[at]}"`);
    at = re.lastIndex;
    const [t, s, q, r, i, w, o] = m;
    if (s) out.push({ k: "val", v: s.slice(1, -1).replace(/''/g, "'"), t }); else if (q) out.push({ k: "id", v: q.slice(1, -1), t, quoted: true }); else if (r) out.push({ k: "val", v: Number(r), t }); else if (i) out.push({ k: "val", v: BigInt(i), t }); else if (w) out.push({ k: KEY.has(w.toLowerCase()) ? "key" : "id", v: KEY.has(w.toLowerCase()) ? w.toLowerCase() : w, t }); else if (o) out.push({ k: "op", v: o === "==" ? "=" : o === "<>" ? "!=" : o, t });
  }
  return out;
}
const AGG = new Set(["count", "sum", "avg", "min", "max", "total", "group_concat"]);
/** SQL text → a list of statements. */
export function parseSql(src) {
  const l = lex(src);
  let i = 0, marks = 0;
  const near = () => fail(i >= l.length ? "incomplete input" : `near "${l[i].t}": syntax error`), is = (v) => l[i] && l[i].k !== "val" && !l[i].quoted && l[i].v === v, eat = (...v) => { const at = i; for (const x of v) { if (!is(x)) { i = at; return false; } i++; } return true; }, need = (...v) => { for (const x of v) if (!eat(x)) near(); };
  const name = () => { if (l[i]?.k === "id" || (l[i]?.k === "key" && ["key", "index", "replace", "end"].includes(l[i].v))) return l[i++].v; return near(); };
  const names = () => { need("("); const r = [name()]; while (eat(",")) r.push(name()); need(")"); return r; };
  const list = (f) => { const r = [f()]; while (eat(",")) r.push(f()); return r; };
  const level = (ops, next) => () => { let a = next(); while (l[i]?.k === "op" && ops.includes(l[i].v)) a = { k: "bin", op: l[i++].v, a, b: next() }; return a; };
  function prim() {
    const x = l[i];
    if (!x) near();
    if (x.k === "val") { i++; return { k: "val", v: x.v }; }
    if (eat("?")) return { k: "arg", n: marks++ };
    if (eat("null")) return { k: "val", v: null };
    if (eat("-")) { const e = prim(); return e.k === "val" && e.v !== null && typeof e.v !== "string" ? { k: "val", v: -e.v } : { k: "bin", op: "-", a: { k: "val", v: 0n }, b: e }; }
    if (eat("+")) return prim();
    if (eat("(")) { if (is("select")) { const q = select(); need(")"); return { k: "sub", q }; } const e = expr(); need(")"); return e; }
    if (eat("case")) { const base = is("when") ? null : expr(), arms = []; while (eat("when")) { const c = expr(); need("then"); arms.push([c, expr()]); } const other = eat("else") ? expr() : { k: "val", v: null }; need("end"); return { k: "case", base, arms, other }; }
    if (x.k === "id" || (x.k === "key" && x.v === "replace")) {
      const n = name();
      if (n.toLowerCase() === "cast" && eat("(")) { const e = expr(); need("as"); const type = name().toUpperCase(); need(")"); return { k: "cast", e, type }; }
      if (eat("(")) { const f = n.toLowerCase(); let args = [], star = false, distinct = false; if (eat("*")) star = true; else if (!is(")")) { distinct = eat("distinct"); args = list(expr); } need(")"); return { k: "fn", f, args, star, distinct, agg: AGG.has(f) && (args.length < 2 || f === "group_concat") }; }
      if (eat(".")) return eat("*") ? { k: "star", t: n } : { k: "col", t: n, n: name() };
      return { k: "col", n };
    }
    return near();
  }
  const cat = level(["||"], prim), mul = level(["*", "/", "%"], cat), add = level(["+", "-"], mul), cmp = level(["<", "<=", ">", ">="], add);
  function eq() {
    let a = cmp();
    for (;;) {
      if (is("=") || is("!=")) { const op = l[i++].v; a = { k: "bin", op, a, b: cmp() }; continue; }
      if (eat("is")) { const no = eat("not"); a = { k: "is", a, b: cmp(), no }; continue; }
      const no = is("not") && ["in", "like", "between"].includes(l[i + 1]?.v) && ++i > 0;
      if (eat("in")) { need("("); if (is("select")) { a = { k: "in", a, q: select(), no }; } else a = { k: "in", a, l: is(")") ? [] : list(expr), no }; need(")"); continue; }
      if (eat("like")) { a = { k: "like", a, b: cmp(), no }; continue; }
      if (eat("between")) { const lo = cmp(); need("and"); a = { k: "between", a, lo, hi: cmp(), no }; continue; }
      return a;
    }
  }
  const not = () => (eat("not") ? { k: "not", a: not() } : eq()), and = () => { let a = not(); while (eat("and")) a = { k: "and", a, b: not() }; return a; };
  function expr() { let a = and(); while (eat("or")) a = { k: "or", a, b: and() }; return a; }
  function table() { const t = name(), as = eat("as") || l[i]?.k === "id" ? name() : t; return { t, as }; }
  function select() {
    need("select");
    const q = { k: "select", distinct: eat("distinct"), from: [], joins: [] };
    q.cols = list(() => { if (eat("*")) return { e: { k: "star" } }; const at = i, e = expr(), text = l.slice(at, i).reduce((s, x, j) => s + x.t + (l[at + j + 1] && j < i - at - 1 && !/^[(.,)]$/.test(l[at + j + 1].t) && !/^[(.]$/.test(x.t) ? " " : ""), ""); const as = eat("as") || l[i]?.k === "id" ? name() : null; return { e, name: as ?? (e.k === "col" ? e.n : text) }; });
    if (eat("from")) { q.from.push({ ...table(), on: null }); for (;;) { if (eat(",")) { q.from.push({ ...table(), on: null }); continue; } const left = eat("left") ? (eat("outer"), true) : (eat("inner"), false); if (!eat("join")) { if (left) near(); break; } const t = table(); q.from.push({ ...t, left, on: eat("on") ? expr() : null }); } }
    if (eat("where")) q.where = expr();
    if (eat("group", "by")) { q.group = list(expr); if (eat("having")) q.having = expr(); }
    if (eat("order", "by")) q.order = list(() => { const e = expr(); return { e, desc: eat("desc") || (eat("asc"), false) }; });
    if (eat("limit")) { q.limit = expr(); if (eat("offset")) q.offset = expr(); }
    return q;
  }
  const sets = () => list(() => { const c = name(); need("="); return [c, expr()]; });
  function statement() {
    marks = 0;
    if (is("select")) return select();
    if (eat("insert") || is("replace")) {
      let or = null;
      if (eat("replace")) or = "replace"; else if (eat("or")) or = eat("replace") ? "replace" : (need("ignore"), "ignore");
      need("into");
      const s = { k: "insert", t: name(), or, cols: null, up: null };
      if (is("(")) s.cols = names();
      if (eat("values")) s.rows = list(() => { need("("); const r = list(expr); need(")"); return r; }); else if (is("select")) s.q = select(); else near();
      if (eat("on")) { need("conflict"); const on = is("(") ? names() : null; need("do"); if (eat("nothing")) s.up = { on, sets: null }; else { need("update", "set"); s.up = { on, sets: sets(), where: eat("where") ? expr() : null }; } }
      return s;
    }
    if (eat("update")) { const t = name(); need("set"); return { k: "update", t, sets: sets(), where: eat("where") ? expr() : null }; }
    if (eat("delete")) { need("from"); return { k: "delete", t: name(), where: eat("where") ? expr() : null }; }
    if (eat("create")) {
      const u = eat("unique");
      if (eat("index")) { const soft = eat("if", "not", "exists"), n = name(); need("on"); return { k: "index", n, t: name(), cols: names(), u, soft }; }
      need("table");
      const s = { k: "create", soft: eat("if", "not", "exists"), t: name(), cols: [], keys: [] };
      need("(");
      do {
        if (eat("primary", "key")) { s.keys.push({ cols: names(), pk: true }); continue; }
        if (eat("unique")) { s.keys.push({ cols: names() }); continue; }
        const c = { n: name(), type: "", def: null, nn: false };
        while (l[i]?.k === "id") c.type += `${c.type && " "}${l[i++].v.toUpperCase()}`;
        if (c.type && eat("(")) { while (!eat(")")) i++; }
        for (;;) {
          if (eat("primary", "key")) { eat("asc"); c.auto = eat("autoincrement"); s.keys.push({ cols: [c.n], pk: true }); if (c.type === "INTEGER") c.row = true; } else if (eat("unique")) s.keys.push({ cols: [c.n] }); else if (eat("not", "null")) c.nn = true; else if (eat("default")) c.def = prim(); else if (eat("references")) { name(); if (is("(")) names(); } else if (eat("check")) { need("("); c.check = expr(); need(")"); } else break;
        }
        s.cols.push(c);
      } while (eat(","));
      need(")");
      return s;
    }
    if (eat("drop", "table")) { const soft = eat("if", "exists"); return { k: "drop", soft, t: name() }; }
    if (eat("begin")) { eat("transaction"); return { k: "begin" }; }
    if (eat("commit")) return { k: "commit" };
    if (eat("rollback")) return { k: "rollback" };
    return near();
  }
  const out = [];
  while (i < l.length) { if (eat(";")) continue; const s = statement(); s.marks = marks; out.push(s); if (i < l.length && !is(";")) near(); }
  return out;
}

// ---- values
const isNum = (v) => typeof v === "bigint" || typeof v === "number", rank = (v) => (v === null ? 0 : isNum(v) ? 1 : 2);
const order = (a, b) => { const x = rank(a) - rank(b); return x || (a === null ? 0 : a < b ? -1 : a > b ? 1 : 0); };
const bool = (v) => (v === null ? null : typeof v === "string" ? num(v) != 0 : v != 0); // eslint-disable-line eqeqeq
const num = (v) => { if (isNum(v)) return v; const m = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(v); return !m ? 0n : /[.e]/i.test(m[0]) ? Number(m[0]) : BigInt(m[0]); };
export const showValue = (v) => (v === null ? null : typeof v === "number" ? (Number.isInteger(v) && Math.abs(v) < 1e15 ? v.toFixed(1) : String(Number(v.toPrecision(15)))) : String(v));
const kind = (type) => (/INT/.test(type) ? "int" : /CHAR|CLOB|TEXT/.test(type) ? "text" : /REAL|FLOA|DOUB/.test(type) ? "real" : type === "" || /BLOB/.test(type) ? "any" : "num");
/** What a column of a type stores for a value. */
function store(v, type) {
  const k = kind(type);
  if (v === null || k === "any") return v;
  if (k === "text") return typeof v === "string" ? v : showValue(v);
  if (typeof v === "string") { if (!/^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i.test(v)) return v; v = /^\s*[-+]?\d+\s*$/.test(v) ? BigInt(v.trim().replace(/^\+/, "")) : Number(v); }
  if (k === "real") return Number(v);
  return typeof v === "number" && Number.isSafeInteger(v) ? BigInt(v) : v;
}
const like = (a, b) => new RegExp(`^${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, "[\\s\\S]*").replace(/_/g, "[\\s\\S]")}$`, "iu").test(a);

export class Database {
  constructor() { this.tables = new Map(); this.changes = 0; this.last = 0n; this.saved = null; }
  table(n) { return this.tables.get(n.toLowerCase()) ?? fail(`no such table: ${n}`); }
  copy() { return new Map([...this.tables].map(([k, t]) => [k, { ...t, keys: [...t.keys], rows: t.rows.map((r) => ({ id: r.id, v: r.v.slice() })) }])); }
  /** Runs the statements of a text → the result of the last one: { cols, rows } or { changes }. */
  run(src, args = []) { let r = { changes: 0 }; const l = parseSql(src); if (!l.length) fail("not an error", "SQLITE_MISUSE"); for (const s of l) r = this.exec(s, args); return r; }
  exec(s, args = []) {
    const none = { row: () => null };
    if (s.k === "select") return this.select(s, args, null);
    if (s.k === "begin") { if (this.saved) fail("cannot start a transaction within a transaction"); this.saved = this.copy(); return { changes: 0 }; }
    if (s.k === "commit") { if (!this.saved) fail("cannot commit - no transaction is active"); this.saved = null; return { changes: 0 }; }
    if (s.k === "rollback") { if (!this.saved) fail("cannot rollback - no transaction is active"); this.tables = this.saved; this.saved = null; return { changes: 0 }; }
    if (s.k === "create") {
      if (this.tables.has(s.t.toLowerCase())) { if (s.soft) return { changes: 0 }; fail(`table ${s.t} already exists`); }
      const seen = new Set(); for (const c of s.cols) { if (seen.has(c.n.toLowerCase())) fail(`duplicate column name: ${c.n}`); seen.add(c.n.toLowerCase()); }
      this.tables.set(s.t.toLowerCase(), { name: s.t, cols: s.cols, keys: s.keys.map((k) => ({ ...k, at: k.cols.map((n) => this.index(s, n)) })), rows: [], next: 1n });
      return { changes: 0 };
    }
    if (s.k === "index") { const t = this.table(s.t); if (s.u) t.keys.push({ cols: s.cols, at: s.cols.map((n) => this.index(t, n)) }); return { changes: 0 }; }
    if (s.k === "drop") { if (!this.tables.delete(s.t.toLowerCase()) && !s.soft) fail(`no such table: ${s.t}`); return { changes: 0 }; }
    const t = this.table(s.t), scope = (r, extra = []) => ({ list: [{ as: s.t, t, r }, ...extra] });
    if (s.k === "delete" || s.k === "update") {
      const hit = t.rows.filter((r) => !s.where || bool(this.eval(s.where, scope(r), args)));
      if (s.k === "delete") { const gone = new Set(hit); t.rows = t.rows.filter((r) => !gone.has(r)); } else { const before = t.rows.map((r) => r.v); try { for (const r of hit) this.change(t, r, s.sets, scope(r), args); } catch (x) { t.rows.forEach((r, i) => { r.v = before[i]; }); throw x; } }
      this.changes = hit.length;
      return { changes: hit.length };
    }
    // insert
    const cols = (s.cols ?? t.cols.map((c) => c.n)).map((n) => { const i = t.cols.findIndex((c) => c.n.toLowerCase() === n.toLowerCase()); return i < 0 ? fail(`table ${t.name} has no column named ${n}`) : i; });
    const rows = s.q ? this.select(s.q, args, null).rows : s.rows.map((r) => r.map((e) => this.eval(e, { list: [] }, args)));
    const backup = t.rows.map((r) => ({ id: r.id, v: r.v })), next = t.next;
    let n = 0;
    try {
      for (const given of rows) {
        if (given.length !== cols.length) fail(s.cols ? `${given.length} values for ${cols.length} columns` : `table ${t.name} has ${cols.length} columns but ${given.length} values were supplied`);
        const v = t.cols.map((c, i) => { const j = cols.indexOf(i); return store(j >= 0 ? given[j] : c.def ? this.eval(c.def, none, args) : null, c.type); });
        const auto = t.cols.findIndex((c) => c.row); if (auto >= 0 && v[auto] === null) v[auto] = t.next;
        const nn = t.cols.findIndex((c, i) => c.nn && v[i] === null); if (nn >= 0) { if (s.or === "ignore") continue; fail(`NOT NULL constraint failed: ${t.name}.${t.cols[nn].n}`, "SQLITE_CONSTRAINT_NOTNULL"); }
        this.checks(t, v, args);
        let skip = false;
        for (const k of t.keys) {
          const other = this.clash(t, k, v, null); if (!other) continue;
          const same = !s.up?.on || (s.up.on.length === k.cols.length && s.up.on.every((c) => k.cols.some((x) => x.toLowerCase() === c.toLowerCase())));
          if (s.or === "ignore" || (s.up && same && !s.up.sets)) { skip = true; break; }
          if (s.or === "replace") { t.rows = t.rows.filter((r) => r !== other); continue; }
          if (s.up && same) { const sc = scope(other, [{ as: "excluded", t, r: { v } }]); if (!s.up.where || bool(this.eval(s.up.where, sc, args))) { this.change(t, other, s.up.sets, sc, args); n++; } skip = true; break; }
          this.unique(t, k);
        }
        if (s.up?.on && !t.keys.some((k) => s.up.on.length === k.cols.length && s.up.on.every((c) => k.cols.some((x) => x.toLowerCase() === c.toLowerCase())))) fail("ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint");
        if (skip) continue;
        const id = auto >= 0 ? v[auto] : t.next;
        t.rows.push({ id, v }); if (id >= t.next) t.next = id + 1n; this.last = id; n++;
      }
    } catch (x) { t.rows = backup; t.next = next; throw x; }
    this.changes = n;
    return { changes: n };
  }
  index(t, n) { const i = t.cols.findIndex((c) => c.n.toLowerCase() === n.toLowerCase()); return i < 0 ? fail(`no such column: ${n}`) : i; }
  unique(t, k) { return fail(`UNIQUE constraint failed: ${k.cols.map((c) => `${t.name}.${c}`).join(", ")}`, k.pk ? "SQLITE_CONSTRAINT_PRIMARYKEY" : "SQLITE_CONSTRAINT_UNIQUE"); }
  clash(t, k, v, self) { if (k.at.some((i) => v[i] === null)) return null; return t.rows.find((r) => r !== self && k.at.every((i) => order(r.v[i], v[i]) === 0)) ?? null; }
  checks(t, v, args) { for (const c of t.cols) if (c.check && bool(this.eval(c.check, { list: [{ as: t.name, t, r: { v } }] }, args)) === false) fail(`CHECK constraint failed: ${c.n}`, "SQLITE_CONSTRAINT_CHECK"); }
  change(t, r, sets, sc, args) {
    const vals = sets.map(([c, e]) => [this.index(t, c), this.eval(e, sc, args)]), v = r.v.slice();
    for (const [i, x] of vals) { v[i] = store(x, t.cols[i].type); if (v[i] === null && t.cols[i].nn) fail(`NOT NULL constraint failed: ${t.name}.${t.cols[i].n}`, "SQLITE_CONSTRAINT_NOTNULL"); }
    this.checks(t, v, args);
    for (const k of t.keys) if (this.clash(t, k, v, r)) this.unique(t, k);
    r.v = v;
  }
  select(q, args, outerScope) {
    let rows = [[]];
    for (const f of q.from) {
      const t = this.table(f.t), out = [];
      for (const l of rows) { let hit = false; for (const r of t.rows) { const x = [...l, { as: f.as, t, r }]; if (!f.on || bool(this.eval(f.on, { list: x, up: outerScope }, args))) { out.push(x); hit = true; } } if (f.left && !hit) out.push([...l, { as: f.as, t, r: { v: t.cols.map(() => null) } }]); }
      rows = out;
    }
    let scopes = rows.map((list) => ({ list, up: outerScope }));
    const empty = { list: q.from.map((f) => ({ as: f.as, t: this.table(f.t), r: { v: this.table(f.t).cols.map(() => null) } })), up: outerScope };
    const cols = q.cols.flatMap((c) => (c.e.k !== "star" ? [c] : (q.from.length ? q.from : fail("no tables specified")).filter((f) => !c.e.t || f.as === c.e.t).flatMap((f) => this.table(f.t).cols.map((x) => ({ e: { k: "col", t: f.as, n: x.n }, name: x.n })))));
    for (const c of cols) this.names(c.e, empty);
    const known = (e) => { if (!e || typeof e !== "object") return e; if (Array.isArray(e)) return e.map(known); if (e.k === "select" || e.k === "val") return e; if (e.k === "col") return this.find(e, empty) ? e : named(e); return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === "object" ? known(v) : v])); };
    const named = (e) => { const c = e.k === "col" && !e.t && cols.find((x) => x.name.toLowerCase() === e.n.toLowerCase()); return c ? c.e : e; };
    if (q.where) q = { ...q, where: known(q.where) };
    if (q.having) q = { ...q, having: known(q.having) };
    if (q.where) { this.names(q.where, empty); scopes = scopes.filter((s) => bool(this.eval(q.where, s, args))); }
    const has = (e) => e && typeof e === "object" && (Array.isArray(e) ? e.some(has) : e.k === "select" ? false : e.agg || Object.values(e).some(has));
    if (q.group || has(cols.map((c) => c.e))) {
      const by = (q.group ?? []).map((e) => (e.k === "val" && typeof e.v === "bigint" ? cols[Number(e.v) - 1].e : e.k === "col" && this.find(e, empty) ? e : named(e))), groups = new Map();
      for (const s of scopes) { const key = JSON.stringify(by.map((e) => { const v = this.eval(e, s, args); return [rank(v), String(v)]; })); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); }
      if (!q.group && !groups.size) groups.set("", []);
      scopes = [...groups.values()].map((l) => ({ ...(l[0] ?? empty), group: l, key: by.map((e) => this.eval(e, l[0] ?? empty, args)) }));
      if (q.group) scopes.sort((a, b) => { for (let j = 0; j < a.key.length; j++) { const x = order(a.key[j], b.key[j]); if (x) return x; } return 0; });
      if (q.having) scopes = scopes.filter((s) => bool(this.eval(q.having, s, args)));
    }
    let out = scopes.map((s) => ({ s, v: cols.map((c) => this.eval(c.e, s, args)) }));
    if (q.distinct) { const seen = new Set(); out = out.filter((r) => { const k = JSON.stringify(r.v.map((v) => [rank(v), String(v)])); return !seen.has(k) && seen.add(k); }); }
    if (q.order) {
      const by = q.order.map((o) => { const j = o.e.k === "val" && typeof o.e.v === "bigint" ? Number(o.e.v) - 1 : o.e.k === "col" && !o.e.t ? cols.findIndex((c) => c.name.toLowerCase() === o.e.n.toLowerCase()) : -1; if (j < 0) this.names(o.e, empty); return { j, e: o.e, d: o.desc ? -1 : 1 }; });
      const keyed = out.map((r) => ({ r, k: by.map((b) => (b.j >= 0 ? r.v[b.j] : this.eval(b.e, r.s, args))) }));
      keyed.sort((a, b) => { for (let j = 0; j < by.length; j++) { const x = order(a.k[j], b.k[j]); if (x) return x * by[j].d; } return 0; });
      out = keyed.map((x) => x.r);
    }
    const n0 = { list: [] }, off = q.offset ? Number(this.eval(q.offset, n0, args)) : 0, lim = q.limit ? Number(this.eval(q.limit, n0, args)) : -1;
    if (q.limit) out = out.slice(off, lim < 0 ? undefined : off + lim);
    return { cols: cols.map((c) => c.name), rows: out.map((r) => r.v), types: cols.map((c) => { const x = c.e.k === "col" && this.find(c.e, empty); return x ? x.t.cols[x.i].type : ""; }) };
  }
  find(e, s) { for (let u = s; u; u = u.up) { const l = (u.list ?? []).flatMap((x) => { if (e.t && x.as.toLowerCase() !== e.t.toLowerCase()) return []; const i = x.t.cols.findIndex((c) => c.n.toLowerCase() === e.n.toLowerCase()); return i < 0 ? [] : [{ ...x, i }]; }); if (l.length > 1 && !e.t && l[0].as !== "excluded" && !l.some((x) => x.as === "excluded")) fail(`ambiguous column name: ${e.n}`); if (l.length) return l[0]; } return null; }
  names(e, s) { if (!e || typeof e !== "object") return; if (Array.isArray(e)) { e.forEach((x) => this.names(x, s)); return; } if (e.k === "select") return; if (e.k === "col" && !this.find(e, s)) fail(`no such column: ${e.t ? `${e.t}.` : ""}${e.n}`); for (const x of Object.values(e)) if (typeof x === "object") this.names(x, s); }
  eval(e, s, args) {
    const go = (x) => this.eval(x, s, args), flag = (b) => (b === null ? null : b ? 1n : 0n);
    switch (e.k) {
      case "val": return e.v;
      case "arg": return args[e.n] ?? null;
      case "col": { const x = this.find(e, s); if (!x) fail(`no such column: ${e.t ? `${e.t}.` : ""}${e.n}`); return x.r.v[x.i]; }
      case "sub": { const r = this.select(e.q, args, s).rows; return r.length ? r[0][0] : null; }
      case "not": { const a = bool(go(e.a)); return a === null ? null : flag(!a); }
      case "and": { const a = bool(go(e.a)), b = bool(go(e.b)); return a === false || b === false ? 0n : a === null || b === null ? null : 1n; }
      case "or": { const a = bool(go(e.a)), b = bool(go(e.b)); return a || b ? 1n : a === null || b === null ? null : 0n; }
      case "is": { const same = order(go(e.a), go(e.b)) === 0; return flag(same !== e.no); }
      case "in": { const a = go(e.a), l = e.q ? this.select(e.q, args, s).rows.map((r) => r[0]) : e.l.map(go); if (a === null) return null; const hit = l.some((x) => x !== null && order(...this.pair(e.a, a, null, x, s)) === 0); return hit ? flag(!e.no) : l.includes(null) ? null : flag(e.no); }
      case "like": { const a = go(e.a), b = go(e.b); return a === null || b === null ? null : flag(like(showValue(a), showValue(b)) !== e.no); }
      case "between": { const a = go(e.a), lo = go(e.lo), hi = go(e.hi); if (a === null || lo === null || hi === null) return null; return flag((order(...this.pair(e.a, a, e.lo, lo, s)) >= 0 && order(...this.pair(e.a, a, e.hi, hi, s)) <= 0) !== e.no); }
      case "case": { for (const [c, v] of e.arms) if (e.base ? order(go(e.base), go(c)) === 0 : bool(go(c))) return go(v); return go(e.other); }
      case "bin": {
        let a = go(e.a), b = go(e.b);
        if (a === null || b === null) return null;
        if (e.op === "||") return showValue(a) + showValue(b);
        if ("= != < <= > >=".split(" ").includes(e.op)) { [a, b] = this.pair(e.a, a, e.b, b, s); const c = order(a, b); return flag({ "=": c === 0, "!=": c !== 0, "<": c < 0, "<=": c <= 0, ">": c > 0, ">=": c >= 0 }[e.op]); }
        a = num(a); b = num(b);
        if (typeof a !== typeof b) { a = Number(a); b = Number(b); }
        if ((e.op === "/" || e.op === "%") && b == 0) return null; // eslint-disable-line eqeqeq
        return e.op === "+" ? a + b : e.op === "-" ? a - b : e.op === "*" ? a * b : e.op === "/" ? a / b : a % b;
      }
      case "cast": { const v = go(e.e); if (v === null) return null; const k = kind(e.type); return k === "text" ? showValue(v) : k === "int" ? BigInt(Math.trunc(Number(num(v)))) : Number(num(v)); }
      case "fn": return e.agg ? this.aggregate(e, s, args) : this.call(e, e.args.map(go));
      default: return fail("syntax error");
    }
  }
  /** Before a comparison text turns into a number when the other side is a numeric column. */
  pair(ea, a, eb, b, s) { const t = (x) => { const c = x?.k === "col" && this.find(x, s); return c ? kind(c.t.cols[c.i].type) : null; }, ka = t(ea), kb = t(eb), n = (k) => ["int", "real", "num"].includes(k); if (n(ka) && typeof b === "string") b = store(b, "NUM"); else if (n(kb) && typeof a === "string") a = store(a, "NUM"); else if (ka === "text" && kb === null && isNum(b)) b = showValue(b); else if (kb === "text" && ka === null && isNum(a)) a = showValue(a); return [a, b]; }
  aggregate(e, s, args) {
    if (!s.group) fail(`misuse of aggregate function ${e.f.toUpperCase()}()`);
    if (e.star) return BigInt(s.group.length);
    let v = s.group.map((x) => this.eval(e.args[0], x, args)).filter((x) => x !== null);
    if (e.distinct) v = v.filter((x, i) => v.findIndex((y) => order(x, y) === 0) === i);
    if (e.f === "count") return BigInt(v.length);
    if (e.f === "group_concat") return v.length ? v.map(showValue).join(e.args[1] ? this.eval(e.args[1], s.group[0], args) : ",") : null;
    if (e.f === "total") return v.reduce((a, b) => a + Number(num(b)), 0);
    if (!v.length) return null;
    if (e.f === "min" || e.f === "max") return v.reduce((a, b) => ((order(b, a) < 0) === (e.f === "min") && order(a, b) !== 0 ? b : a));
    v = v.map((x) => (typeof x === "string" ? Number(num(x)) : x));
    const sum = v.every((x) => typeof x === "bigint") ? v.reduce((a, b) => a + b, 0n) : v.reduce((a, b) => a + Number(b), 0);
    return e.f === "sum" ? sum : Number(sum) / v.length;
  }
  call(e, a) {
    const [x, y] = a, text = (v) => (v === null ? null : showValue(v));
    switch (e.f) {
      case "coalesce": case "ifnull": return a.find((v) => v !== null) ?? null;
      case "round": { if (x === null) return null; const k = 10 ** Number(y ?? 0), v = Number(num(x)); return Math.sign(v) * Math.round(Number((Math.abs(v) * k).toPrecision(15))) / k; }
      case "abs": { if (x === null) return null; const v = num(x); return v < 0 ? -v : v; }
      case "length": return x === null ? null : BigInt([...text(x)].length);
      case "lower": return x === null ? null : text(x).replace(/[A-Z]/g, (c) => c.toLowerCase());
      case "upper": return x === null ? null : text(x).replace(/[a-z]/g, (c) => c.toUpperCase());
      case "trim": return x === null ? null : text(x).replace(/^ +| +$/g, "");
      case "replace": return a.includes(null) ? null : text(x).replaceAll(text(y), text(a[2]));
      case "substr": { if (x === null) return null; const c = [...text(x)], from = Number(y) > 0 ? Number(y) - 1 : Math.max(0, c.length + Number(y)); return c.slice(from, a[2] === undefined ? undefined : from + Number(a[2])).join(""); }
      case "min": case "max": return a.includes(null) ? null : a.reduce((p, q) => ((order(q, p) < 0) === (e.f === "min") ? q : p));
      case "typeof": return x === null ? "null" : typeof x === "bigint" ? "integer" : typeof x === "number" ? "real" : "text";
      case "changes": return BigInt(this.changes);
      case "last_insert_rowid": return this.last;
      default: return fail(`no such function: ${e.f.toUpperCase()}`);
    }
  }
}

// ---------------------------------------------------------------- java.sql
export const SQL_IMPORT = /(?:^|;)[ \t]*import\s+java\.sql\b/m;
export const SQL = String.raw`
package java.sql;
import java.util.*;
public class SQLException extends Exception { public SQLException(String m) { super(m); } }
public final class DriverManager { private DriverManager() {} public static Connection getConnection(String url) throws SQLException { if (!url.startsWith("jdbc:sqlite:")) throw new SQLException("No suitable driver found for " + url); Connection.open(url.substring(12)); return new Connection(url.substring(12)); } }
public class Connection implements AutoCloseable { final String db; private boolean auto = true, closed; Connection(String d) { db = d; } static native void open(String db) throws SQLException; static native Object[] run(String db, String sql, Object[] args, int mode) throws SQLException; void use() throws SQLException { if (closed) throw new SQLException("database connection closed"); if (!auto) run(db, "", null, 2); }
  public Statement createStatement() throws SQLException { use2(); return new Statement(this); } public PreparedStatement prepareStatement(String s) throws SQLException { use2(); return new PreparedStatement(this, s); } private void use2() throws SQLException { if (closed) throw new SQLException("database connection closed"); } public void setAutoCommit(boolean b) throws SQLException { if (b && !auto) run(db, "", null, 3); auto = b; } public boolean getAutoCommit() { return auto; } public void commit() throws SQLException { if (auto) throw new SQLException("database in auto-commit mode"); run(db, "", null, 3); } public void rollback() throws SQLException { if (auto) throw new SQLException("database in auto-commit mode"); run(db, "", null, 4); } public void close() throws SQLException { if (!closed && !auto) run(db, "", null, 4); closed = true; } public boolean isClosed() { return closed; } }
public class Statement implements AutoCloseable { final Connection c; Statement(Connection c) { this.c = c; } int changes(String s, Object[] a) throws SQLException { c.use(); return (Integer) Connection.run(c.db, s, a, 0)[0]; } ResultSet rows(String s, Object[] a) throws SQLException { c.use(); return new ResultSet(Connection.run(c.db, s, a, 1)); } public int executeUpdate(String s) throws SQLException { return changes(s, new Object[0]); } public ResultSet executeQuery(String s) throws SQLException { return rows(s, new Object[0]); } public boolean execute(String s) throws SQLException { changes(s, new Object[0]); return false; } public void close() throws SQLException {} }
public class PreparedStatement extends Statement { private final String s; private final int n; private Object[] a; private final List<Object[]> batch = new ArrayList<>(); PreparedStatement(Connection c, String s) throws SQLException { super(c); this.s = s; n = (Integer) Connection.run(c.db, s, null, 5)[0]; a = new Object[n]; }
  private void set(int i, Object v) throws SQLException { if (i < 1 || i > n) throw new ArrayIndexOutOfBoundsException("Index " + (i - 1) + " out of bounds for length " + n); a[i - 1] = v; } public void setString(int i, String v) throws SQLException { set(i, v); } public void setInt(int i, int v) throws SQLException { set(i, v); } public void setLong(int i, long v) throws SQLException { set(i, v); } public void setDouble(int i, double v) throws SQLException { set(i, v); } public void setBoolean(int i, boolean v) throws SQLException { set(i, v ? 1 : 0); } public void setNull(int i, int t) throws SQLException { set(i, null); } public void setObject(int i, Object v) throws SQLException { set(i, v); } public void clearParameters() { a = new Object[n]; }
  public int executeUpdate() throws SQLException { return changes(s, a); } public boolean execute() throws SQLException { changes(s, a); return false; } public ResultSet executeQuery() throws SQLException { return rows(s, a); } public void addBatch() { batch.add(a.clone()); } public int[] executeBatch() throws SQLException { int[] r = new int[batch.size()]; for (int i = 0; i < r.length; i++) r[i] = changes(s, batch.get(i)); batch.clear(); return r; } }
public class ResultSet implements AutoCloseable { private final Object[] r; private int at = -1; private boolean nil; ResultSet(Object[] r) { this.r = r; } public boolean next() { at++; return at + 1 < r.length; } private Object raw(int i) throws SQLException { if (at < 0 || at + 1 >= r.length) throw new SQLException("ResultSet closed"); Object[] v = (Object[]) r[at + 1]; if (i < 1 || i > v.length) throw new SQLException("column " + i + " out of bounds [1," + v.length + "]"); nil = v[i - 1] == null; return v[i - 1]; }
  public int findColumn(String n) throws SQLException { Object[] h = (Object[]) r[0]; for (int i = 0; i < h.length; i++) if (n.equalsIgnoreCase((String) h[i])) return i + 1; throw new SQLException("no such column: '" + n + "'"); } public boolean wasNull() { return nil; } public Object getObject(int i) throws SQLException { return raw(i); } public Object getObject(String n) throws SQLException { return raw(findColumn(n)); }
  public String getString(int i) throws SQLException { Object v = raw(i); return v == null ? null : v.toString(); } public String getString(String n) throws SQLException { return getString(findColumn(n)); } private double number(int i) throws SQLException { Object v = raw(i); if (v instanceof Number x) return x.doubleValue(); if (v instanceof String s) try { return Double.parseDouble(s); } catch (NumberFormatException e) { } return 0; } public int getInt(int i) throws SQLException { return (int) number(i); } public int getInt(String n) throws SQLException { return getInt(findColumn(n)); } public long getLong(int i) throws SQLException { return (long) number(i); } public long getLong(String n) throws SQLException { return getLong(findColumn(n)); } public double getDouble(int i) throws SQLException { return number(i); } public double getDouble(String n) throws SQLException { return getDouble(findColumn(n)); } public boolean getBoolean(String n) throws SQLException { return getInt(n) != 0; } public boolean getBoolean(int i) throws SQLException { return getInt(i) != 0; } public void close() {} }
public final class Types { private Types() {} public static final int INTEGER = 4, REAL = 7, DOUBLE = 8, VARCHAR = 12, NULL = 0; }
`;
const LONG = { SQLITE_ERROR: "SQL error or missing database", SQLITE_CONSTRAINT_UNIQUE: "A UNIQUE constraint failed", SQLITE_CONSTRAINT_PRIMARYKEY: "A PRIMARY KEY constraint failed", SQLITE_CONSTRAINT_NOTNULL: "A NOT NULL constraint failed", SQLITE_CONSTRAINT_CHECK: "A CHECK constraint failed", SQLITE_MISUSE: "Library used incorrectly" };
export const databases = (m) => (m.databases ??= new Map());
const OBJ = (m) => m.T.object;
export const SQL_NATIVE = {
  "Connection.open": (m, s, [n]) => { if (!databases(m).has(n.s)) databases(m).set(n.s, new Database()); },
  "Connection.run": (m, s, [n, src, args, mode]) => {
    const db = databases(m).get(n.s), int = (x) => m.box(x, "int"), arr = (l) => new Arr(OBJ(m), l), back = (v) => (v === null ? null : typeof v === "string" ? new Str(v) : typeof v === "bigint" ? (v === BigInt.asIntN(32, v) ? int(Number(v)) : m.box(v, "long")) : m.box(v, "double"));
    try {
      if (mode === 2) { if (!db.saved) db.exec({ k: "begin" }); return null; }
      if (mode === 3 || mode === 4) { if (db.saved) db.exec({ k: mode === 3 ? "commit" : "rollback" }); return null; }
      if (mode === 5) { const l = parseSql(src.s), t = l[0]?.t; if (t && l[0].k !== "create" && l[0].k !== "drop") db.table(t); return arr([int(l[0]?.marks ?? 0)]); }
      const r = db.run(src.s, args.a.map((x) => (x === null ? null : x instanceof Str ? x.s : x.type === "boolean" ? BigInt(x.v) : ["double", "float"].includes(x.type) ? x.v : BigInt(x.v))));
      if (mode === 0) return arr([int(r.changes ?? 0)]);
      if (!r.cols) throw new SqlError("query does not return ResultSet", "");
      return arr([arr(r.cols.map((c) => new Str(c))), ...r.rows.map((l) => arr(l.map(back)))]);
    } catch (x) { if (!(x instanceof SqlError)) throw x; return m.throwEx("SQLException", x.code ? `[${x.code}] ${LONG[x.code]} (${x.message})` : x.message); }
  },
};
addLibrary({ id: "sql", when: SQL_IMPORT, source: () => SQL, natives: SQL_NATIVE });
