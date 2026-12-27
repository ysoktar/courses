// Two threads doing count++ in three steps each, in any order the reader likes; and the timeline of a real run.
export const STEPS = ["read", "add", "write"];
export class Race {
  constructor(n = 2) { this.count = 0; this.th = Array.from({ length: n }, () => ({ at: 0, reg: null })); this.log = []; this.lock = null; }
  get done() { return this.th.every((x) => x.at >= 3); }
  /** Thread i takes its next step; false when it cannot (finished, or waiting for the lock). */
  step(i, locked = false) {
    const x = this.th[i];
    if (x.at >= 3 || (locked && this.lock !== null && this.lock !== i)) return false;
    if (locked) this.lock = i;
    const what = STEPS[x.at];
    if (what === "read") x.reg = this.count; else if (what === "add") x.reg++; else this.count = x.reg;
    x.at++;
    if (x.at === 3) this.lock = null;
    this.log.push({ i, what, reg: x.reg, count: this.count });
    return true;
  }
}
/** Every order in which n threads can interleave their steps: result → how many orders give it. */
export function outcomes(n = 2) {
  const out = new Map();
  const go = (order, left) => { if (left.every((x) => !x)) { const r = new Race(n); for (const i of order) r.step(i); out.set(r.count, (out.get(r.count) ?? 0) + 1); return; } left.forEach((x, i) => { if (x) { left[i]--; go([...order, i], left); left[i]++; } }); };
  go([], Array(n).fill(3));
  return out;
}
/** The states of every thread over the run, from the events of a machine: [{ name, spans: [{ from, to, state }], marks }] */
export function lanes(m) {
  const by = new Map();
  let at = 0;
  const lane = (n) => { if (!by.has(n)) by.set(n, { name: n, spans: [], marks: [], state: null, since: 0 }); return by.get(n); };
  const set = (l, state) => { if (l.state === state) return; if (l.state && at > l.since) l.spans.push({ from: l.since, to: at, state: l.state }); l.state = state; l.since = at; };
  set(lane("main"), "run");
  for (const e of m.events) {
    at++;
    const l = lane(e.t);
    if (l.state !== "run" && e.what !== "end") set(l, "run");
    l.marks.push({ at, kind: e.what, on: e.id });
    if (e.what === "block") set(l, "blocked"); else if (e.what === "wait") set(l, "waiting"); else if (e.what === "sleep" || e.what === "join") set(l, e.what === "sleep" ? "sleep" : "waiting"); else if (e.what === "end") set(l, null);
  }
  at++;
  for (const l of by.values()) if (l.state) { l.spans.push({ from: l.since, to: at, state: l.state }); l.state = null; }
  return { lanes: [...by.values()], length: at };
}
