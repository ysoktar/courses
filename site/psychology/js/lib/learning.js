// Learning in small models: Rescorla and Wagner's rule, extinction that hides instead of erasing, and schedules of reinforcement.

/** Rescorla–Wagner. trials: [{ cues: "AB", us: 1 | 0 }]; returns the strength of every cue after every trial. */
export function rescorla(trials, { rate = 0.3, cues = "AB" } = {}) {
  const v = Object.fromEntries([...cues].map((c) => [c, 0])), out = [];
  for (const { cues: on, us } of trials) { const error = us - [...on].reduce((s, c) => s + v[c], 0); for (const c of on) v[c] += rate * (c === "X" ? 0.4 : 1) * error; out.push({ ...v }); }
  return out;
}
/** Pavlov's four acts. Extinction builds an inhibition over the learned link, and rest wears the inhibition down, not the link. */
export function pavlov({ learn = 12, extinguish = 12, rate = 0.3 }) {
  let link = 0, brake = 0; const out = [], put = (phase) => out.push({ phase, cr: Math.max(0, link - brake) });
  for (let i = 0; i < learn; i++) { put(0); link += rate * (1 - link); }
  for (let i = 0; i < extinguish; i++) { put(1); brake += rate * (link - brake); }
  brake *= 0.55;
  for (let i = 0; i < 6; i++) { put(2); brake += rate * (link - brake); }
  for (let i = 0; i < 6; i++) { put(3); link += rate * (1 - link); brake *= 0.45; }
  return out;
}
/** How well a tone tells of a shock: shocks with probability p in the tone and q without it. X is the place itself. */
export function tones(p, q, next, n = 240) { const list = []; for (let i = 0; i < n; i++) { const on = i % 2 === 0; list.push({ cues: on ? "AX" : "X", us: +(next() < (on ? p : q)) }); } return list; }

/** When is the next press paid? A schedule is { kind: FR | VR | FI | VI, n }; time is in seconds. */
export function schedule(kind, n, next = Math.random) {
  let count = 0, since = 0, need;
  const draw = () => { need = kind === "FR" || kind === "FI" ? n : kind === "VR" ? 1 + Math.floor(next() * (2 * n - 1)) : n * (0.25 + 1.5 * next()); };
  draw();
  return { /** a press at time `at`: is it paid? */ press(at) { count++; const paid = kind[1] === "R" ? count >= need : at - since >= need; if (paid) { count = 0; since = at; draw(); } return paid; } };
}
/** Presses of an animal long used to a schedule: the known shape of each curve, not a law. Returns [time, presses, paid]. */
export function animal(kind, n, seconds, next) {
  const s = schedule(kind, n, next), out = []; let at = 0, total = 0, last = 0;
  while (at < seconds) {
    const x = Math.min(1, (at - last) / n), gap = kind === "FR" ? 0.28 : kind === "VR" ? 0.24 : kind === "VI" ? 0.75 : 0.3 + 5.5 * (1 - x) ** 2;
    at += gap * (0.7 + 0.6 * next()); total++;
    const paid = s.press(at); out.push([at, total, paid]);
    if (paid) { last = at; if (kind === "FR") at += 0.12 * n; }
  }
  return out;
}
