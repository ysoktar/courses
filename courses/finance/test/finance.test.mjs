// The models behind the tools: time value of money, cells, bonds, risk, contracts, accounts; and the sets of cards.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "../../../site/finance/js/lib/tvm.js";
import { CellError, evaluate, FUNCTIONS, TURKISH } from "../../../site/finance/js/lib/sheet.js";
import { average, calmest, capm, crossings, crowd, moments, pair, rsi } from "../../../site/finance/js/lib/risk.js";
import { breakEven, carry, margin, multiply, profit, total, triangle } from "../../../site/finance/js/lib/markets.js";
import { cashFlow, ocfWays, project } from "../../../site/finance/js/lib/firm.js";
import { BUCKETS, CELLS, MATCHES } from "../../../site/finance/js/sets.js";
import { parseNum } from "../../../site/shared/js/ui.js";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const both = (x) => typeof x === "string" ? x : Array.isArray(x) && x.length === 2 && x.every(Boolean);

test("time value of money: known values, and each function undoes the others", () => {
  near(T.fv(0.1, 2, 0, -100), 121); near(T.pv(0.1, 2, 0, 121), -100); near(T.pmt(0.01, 12, -1000), 88.84879, 1e-5); near(T.pv(0, 10, -5), 50);
  for (const r of [0.004, 0.02, 0.15]) for (const n of [3, 24, 60]) for (const due of [0, 1]) {
    const p = T.pmt(r, n, -5000, 300, due); near(T.pv(r, n, p, 300, due), -5000, 1e-6); near(T.nper(r, p, -5000, 300, due), n, 1e-6); near(T.rate(n, p, -5000, 300, due), r, 1e-7);
  }
  for (const m of [1, 2, 4, 12, 365]) near(T.nominal(T.effect(0.36, m), m), 0.36, 1e-9);
  near(T.annuity(0.1, 3, 100, 4), T.annuity(0.1, 3, 100) / 1.1 ** 3);
});
test("every way to repay a loan ends at zero and pays the principal once", () => {
  for (const kind of ["level", "even", "interest", "discount"]) {
    const rows = T.schedule(10000, 0.03, 12, kind); near(rows.at(-1).end, 0); near(rows.reduce((s, x) => s + x.pay / 1.03 ** x.k, 0), 10000, 1e-6);
    near(rows.reduce((s, x) => s + x.pay - x.interest, 0), 10000, 1e-6);
  }
});
test("bonds: price and yield are inverse; duration lies below maturity", () => {
  near(T.bondPrice(1000, 0.1, 5, 0.1), 1000, 1e-8);
  for (const y of [0.05, 0.12, 0.3]) near(T.bondYield(T.bondPrice(1000, 0.1, 8, y), 1000, 0.1, 8), y, 1e-7);
  assert.ok(T.bondPrice(1000, 0.1, 8, 0.12) < 1000 && T.bondPrice(1000, 0.1, 8, 0.08) > 1000); near(T.gordon(2, 0.12, 0.04), 25);
});
test("projects: net present value, rates of return, payback", () => {
  near(T.npv(0.1, [-100, 110]), 0); assert.deepEqual(T.irrs([-100, 230, -132]).map((x) => Math.round(x * 100)), [10, 20]); assert.deepEqual(T.irrs([100, 50]), []);
  near(T.payback([-100, 40, 40, 40]), 2.5); assert.equal(T.payback([-100, 40]), Infinity); assert.ok(T.payback([-100, 40, 40, 40], 0.05) > 2.5);
});
test("cells: Turkish and English notation, and errors with a reason", () => {
  near(evaluate("=PV(0.01,60,-450)"), T.pv(0.01, 60, -450)); near(evaluate("=BD(0,01;60;-450)", true), T.pv(0.01, 60, -450)); near(evaluate("=PV(1%;60;-450)", true), T.pv(0.01, 60, -450));
  near(evaluate("=2+3*4^2/(1-5)"), -10); near(evaluate("=NPV(0.1,{110,121})-200"), 0); near(evaluate("=PMT(0.02,12,-1000,,1)"), T.pmt(0.02, 12, -1000, 0, 1));
  for (const name of Object.values(TURKISH)) assert.ok(FUNCTIONS[name], name);
  for (const [text, code] of [["", "empty"], ["=FOO(1)", "name"], ["=PV(0.1,2", "bracket"], ["=PV(0.1)", "count"], ["=1/0", "value"], ["=2+", "end"]]) assert.throws(() => evaluate(text), (e) => e instanceof CellError && e.code === code, `${text} ${code}`);
});
test("cells: every story has a formula with a value, in both notations", () => {
  for (const [k, list] of Object.entries(CELLS)) for (const c of list) {
    assert.ok(both(c.q), k); const tr = c.f.replace(/,/g, ";").replace(/\./g, ","); near(evaluate(c.f), evaluate(tr, true), 1e-9);
  }
});
test("risk: mixtures, crowds, the market line, indicators", () => {
  const m = moments([{ p: 0.5, r: 0.3 }, { p: 0.5, r: -0.1 }]); near(m.mean, 0.1); near(m.sd, 0.2);
  const a = { mean: 0.1, sd: 0.2 }, b = { mean: 0.2, sd: 0.3 }; near(pair(0.5, a, b, 1).sd, 0.25); near(pair(calmest(a, b, -1), a, b, -1).sd, 0, 1e-9);
  const w = calmest(a, b, 0.2); assert.ok(pair(w, a, b, 0.2).sd <= Math.min(pair(w + 0.01, a, b, 0.2).sd, pair(w - 0.01, a, b, 0.2).sd));
  near(crowd(1, 0.4, 0.25), 0.4); near(crowd(1e9, 0.4, 0.25), 0.2, 1e-6); near(capm(0.08, 0.06, 1.5), 0.17);
  assert.deepEqual(average([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]); assert.deepEqual(crossings([1, 3, 1], [2, 2, 2]), [{ i: 1, up: true }, { i: 2, up: false }]);
  const up = rsi(Array.from({ length: 30 }, (_, i) => 100 + i)); assert.equal(up[13], null); assert.equal(up[29], 100);
});
test("contracts: options, margin, carry, bank money", () => {
  const call = { kind: "call", n: 1, k: 100, premium: 6 }, put = { kind: "put", n: 1, k: 100, premium: 5 };
  assert.deepEqual([90, 106, 120].map((s) => profit(call, s)), [-6, 0, 14]); assert.deepEqual(breakEven([call], 200).map(Math.round), [106]); assert.deepEqual(breakEven([call, put], 200).map(Math.round), [89, 111]);
  for (const s of [60, 100, 140]) assert.equal(total([call, { ...call, n: -1 }], s), 0); // what the buyer wins the seller loses
  const run = (o) => margin({ deposit: 20, lever: 5, prices: [100, 94, 88, 110], ...o }); assert.deepEqual(run({}).map((x) => x.state), ["ok", "call", "closed", "closed"]);
  assert.equal(run({}).at(-1).equity, run({})[2].equity); assert.ok(run({ topUp: true }).at(-1).state === "ok");
  near(carry(100, 0.05, 0.02, 0.07, 1), 100); near(multiply(100, 0.1, 500).reduce((s, x) => s + x.deposit, 0), 1000, 1e-6); near(triangle(2, 3, 1 / 6), 1);
});
test("accounts: cash from assets equals cash to creditors and owners", () => {
  for (let k = 1; k < 40; k++) {
    const s = { sales: 1000 + 37 * k, costs: 500 + 11 * k, depreciation: 40 + k, interest: 3 * k, tax: 0.25, dividends: 2 * k }, c = cashFlow(s, { ca: 300 + k, fixed: 900, cl: 200, debt: 400 }, { ca: 350, fixed: 950 + 7 * k, cl: 210 - k, debt: 390 + 5 * k });
    near(c.assets, c.creditors + c.owners, 1e-8); near(c.assets, c.ocf - c.spending - c.dNwc, 1e-8);
  }
  const w = Object.values(ocfWays({ sales: 900, costs: 500, dep: 100, tax: 0.25 })); for (const x of w) near(x, 325);
  const p = project({ invest: 500, years: 5, price: 50, units: 20, variable: 30, fixed: 100, tax: 0.25, nwc: 40, salvage: 20 }); near(p.ocf, 250); near(p.flows[0], -540); near(p.flows[5], 250 + 40 + 15); assert.equal(p.flows.length, 6);
});
test("matching and sorting sets are complete and unambiguous", () => {
  for (const [k, m] of Object.entries(MATCHES)) {
    assert.ok(both(m.title) && m.pairs.length >= 3, k);
    for (const side of [0, 1]) assert.equal(new Set(m.pairs.map((p) => JSON.stringify(p[side]))).size, m.pairs.length, k);
    for (const p of m.pairs) assert.ok(both(p[0]) && both(p[1]), `${k}: ${p}`);
  }
  for (const [k, b] of Object.entries(BUCKETS)) {
    assert.ok(both(b.title) && both(b.ask) && b.groups.every(both), k);
    for (const [text, g, why] of b.items) assert.ok(both(text) && b.groups[g] && both(why), `${k}: ${text}`);
    assert.equal(new Set(b.items.map((i) => i[1])).size, b.groups.length, `${k}: a group without a card`);
  }
});
test("amounts typed with a mark for thousands are read", () => {
  for (const [s, x] of [["12.345,67", 12345.67], ["12,345.67", 12345.67], ["−1.234.567,5", -1234567.5], ["0,082", 0.082], ["12.5", 12.5], ["1.250", 1.25], ["7/16", 0.4375], ["1,8e-5", 1.8e-5]]) near(parseNum(s), x, 1e-9);
});
