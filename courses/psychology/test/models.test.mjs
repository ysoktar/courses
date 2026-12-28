// The models behind the tools: studies, a neuron, conditioning, memory, a small network, and the matching sets.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as method from "../../../site/psychology/js/lib/method.js";
import * as neuron from "../../../site/psychology/js/lib/neuron.js";
import * as learning from "../../../site/psychology/js/lib/learning.js";
import * as memory from "../../../site/psychology/js/lib/memory.js";
import { Srn, train, WORDS } from "../../../site/psychology/js/lib/network.js";
import { source } from "../../../site/shared/js/stats/dist.js";
import { BUCKETS, MATCHES } from "../../../site/psychology/js/sets.js";

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test("research: exact correlations, Falconer's shares, detection and kappa", () => {
  for (const r of [-0.8, 0, 0.55]) near(method.pearson(method.cloud(60, r, 4)), r);
  const s = method.falconer(0.8, 0.5); near(s.h, 0.6); near(s.c, 0.2); near(s.e, 0.2); near(s.h + s.c + s.e, 1);
  for (const [d, c] of [[0, 0], [1.5, 0.4], [2.5, 1.9]]) { const o = method.outcomes(d, c); near(o.hit + o.miss, 1); near(o.alarm + o.reject, 1); near(method.sensitivity(o.hit, o.alarm).d, d, 1e-3); }
  const half = [true, true, false, false]; assert.equal(method.consistency(half, half).kappa, 1); assert.equal(method.consistency(half, [true, false, true, false]).kappa, 0);
});
test("research: random assignment evens out motivation, choosing for oneself does not", () => {
  const gaps = (random) => method.mean(Array.from({ length: 200 }, (_, i) => method.study({ effect: 0, random, seed: i + 1 }).driveGap));
  assert.ok(Math.abs(gaps(true)) < 0.1); assert.ok(gaps(false) > 1);
});
test("neuron: silent below threshold; a stronger input fires more often, never higher", () => {
  assert.equal(neuron.run({ excite: 3, inhibit: 0 }).spikes.length, 0);
  const weak = neuron.run({ excite: 6, inhibit: 0 }), strong = neuron.run({ excite: 10, inhibit: 0 }), top = (q) => Math.max(...q.points.map((p) => p[1]));
  assert.ok(weak.spikes.length > 0 && strong.spikes.length > weak.spikes.length); near(top(weak), top(strong), 1e-6); assert.equal(neuron.run({ excite: 6, inhibit: 6 }).spikes.length, 0);
});
test("conditioning: blocking, contingency, and extinction that comes back", () => {
  const A = Array.from({ length: 20 }, () => ({ cues: "A", us: 1 })), AB = Array.from({ length: 20 }, () => ({ cues: "AB", us: 1 }));
  assert.ok(learning.rescorla([...A, ...AB]).at(-1).B < 0.02); assert.ok(learning.rescorla(AB).at(-1).B > 0.4);
  const cr = (p) => learning.pavlov({}).filter((x) => x.phase === p).map((x) => x.cr); assert.ok(cr(0).at(-1) > 0.9 && cr(1).at(-1) < 0.1 && cr(2)[0] > cr(1).at(-1) + 0.2);
});
test("schedules pay by the rule", () => {
  const fr = learning.schedule("FR", 5); assert.deepEqual(Array.from({ length: 10 }, (_, i) => fr.press(i)), [false, false, false, false, true, false, false, false, false, true]);
  const fi = learning.schedule("FI", 10); assert.deepEqual([3, 9, 11, 12, 22].map((s) => fi.press(s)), [false, false, true, false, true]);
  const next = source(5), vr = learning.schedule("VR", 6, next); let paid = 0; for (let i = 0; i < 6000; i++) paid += vr.press(i) ? 1 : 0; near(6000 / paid, 6, 0.4);
});
test("memory: savings fall, spacing beats cramming, spelling is forgiven", () => {
  for (let i = 1; i < memory.SAVINGS.length; i++) assert.ok(memory.SAVINGS[i][1] < memory.SAVINGS[i - 1][1]);
  const end = (r, o) => memory.plan(r, o).at(-1)[1]; assert.ok(end([1, 5, 15]) > end([0.25, 0.5, 0.75], { gain: 1.25 })); assert.ok(end([0.25, 0.5, 0.75], { gain: 1.25 }) > end([]));
  assert.deepEqual(memory.mark(["çekiç", "yıldız", "kum"], "cekic YILDIZ masa"), { got: [true, true, false], extra: 1 });
});
test("the small network learns agreement across a clause", () => {
  const net = new Srn(source(7)), next = source(77); for (let k = 0; k < 24; k++) train(net, 700, next, k * 700, 24 * 700);
  const sum = (words, l) => { const y = net.read(words); return l.reduce((a, w) => a + y[WORDS.indexOf(w)], 0); }, one = ["chases", "sees", "walks"], many = ["chase", "see", "walk"];
  assert.ok(sum(["boys", "who", "dog", "chases"], many) > 0.8); assert.ok(sum(["boy", "who", "dogs", "chase"], one) > 0.8); assert.ok(sum(["boy"], many) < 0.1);
});
test("matching and sorting sets are complete and unambiguous", () => {
  const both = (x) => typeof x === "string" ? x : Array.isArray(x) && x.length === 2 && x.every(Boolean);
  for (const [k, m] of Object.entries(MATCHES)) { assert.ok(both(m.title) && m.pairs.length >= 3, k); for (const side of [0, 1]) assert.equal(new Set(m.pairs.map((p) => JSON.stringify(p[side]))).size, m.pairs.length, k); for (const p of m.pairs) assert.ok(both(p[0]) && both(p[1]), `${k}: ${p}`); }
  for (const [k, b] of Object.entries(BUCKETS)) { assert.ok(both(b.title) && both(b.ask) && b.groups.every(both), k); for (const [text, g, why] of b.items) assert.ok(both(text) && b.groups[g] && both(why), `${k}: ${text}`); assert.equal(new Set(b.items.map((i) => i[1])).size, b.groups.length, `${k}: a group without a card`); }
});
