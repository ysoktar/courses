// The data and the models behind the tools: events, calendars, old units, votes into seats, matching and sorting sets.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENTS, CATS, inOrder, inWords, sorted } from "../../../site/revolution-history/js/lib/events.js";
import { allaTurca, clockText, dayToGregorian, dayToHijri, dayToRumi, gregorianToDay, isDate } from "../../../site/revolution-history/js/lib/calendars.js";
import { dHondt, ELECTIONS, national, PROVINCES, winnerTakesAll } from "../../../site/revolution-history/js/lib/seats.js";
import { BUCKETS, MATCHES } from "../../../site/revolution-history/js/sets.js";
import { NAV } from "../../../site/revolution-history/js/nav.js";

const pages = new Set(NAV.flatMap((p) => p.items.map((it) => it.id))), both = (x) => typeof x === "string" ? x : Array.isArray(x) && x.length === 2 && x.every(Boolean);

test("events: unique, in order of time, with real dates, both languages and a topic", () => {
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
  assert.deepEqual(sorted(EVENTS).map((e) => e.date), EVENTS.map((e) => e.date));
  for (const e of EVENTS) {
    assert.ok(CATS[e.cat] && pages.has(e.page) && e.tr && e.en && e.more && e.more_en, e.id);
    const [y, m, d] = e.date.split("-").map(Number); assert.ok(y >= 1920 && y <= 1961 && (!m || (m >= 1 && m <= 12)) && (!d || isDate(y, m, d)), e.date);
  }
  assert.equal(inWords("1922-11-01"), "1 Kasım 1922"); assert.equal(inWords("1942-01", true), "January 1942");
  assert.deepEqual(inOrder(["saltanat", "nato", "mayis"]), [true, true]); assert.deepEqual(inOrder(["nato", "saltanat"]), [false]);
});
test("calendars: known days", () => {
  const day = gregorianToDay(1909, 4, 13), r = dayToRumi(day); assert.deepEqual([r.d, r.m, r.y], [31, 3, 1325]);
  const rep = gregorianToDay(1923, 10, 29), r2 = dayToRumi(rep), h = dayToHijri(rep);
  assert.deepEqual([r2.d, r2.m, r2.y], [29, 10, 1339]); assert.deepEqual([h.d, h.m, h.y], [18, 3, 1342]);
  assert.equal(isDate(1923, 2, 29), false); assert.equal(isDate(1924, 2, 29), true);
});
test("calendars: every day of 1890–1935 agrees with the calendars of the browser", () => {
  const f = new Intl.DateTimeFormat("en-u-ca-islamic-civil", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
  for (let n = gregorianToDay(1890, 1, 1), end = gregorianToDay(1935, 12, 31); n <= end; n++) {
    const g = dayToGregorian(n), date = new Date(Date.UTC(g.y, g.m - 1, g.d)); assert.equal(gregorianToDay(g.y, g.m, g.d), n);
    assert.deepEqual([date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()], [g.y, g.m, g.d]);
    const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, parseInt(x.value)])), h = dayToHijri(n);
    assert.deepEqual([h.y, h.m, h.d], [p.year, p.month, p.day], `${g.y}-${g.m}-${g.d}`);
  }
});
test("alla turca time is counted from sunset", () => {
  assert.equal(clockText(allaTurca(20 * 60, 18 * 60 + 30)), "1:30");
  assert.equal(allaTurca(18 * 60 + 30, 18 * 60 + 30), 0); assert.equal(allaTurca(6 * 60 + 30, 18 * 60 + 30), 0);
});
test("elections: the seats add up, and the rules give every seat once", () => {
  for (const [y, e] of Object.entries(ELECTIONS)) { assert.equal(e.rows.reduce((s, r) => s + r[2], 0), e.seats, y); assert.equal(e.rows.reduce((s, r) => s + r[1], 0), 100, y); }
  assert.deepEqual(winnerTakesAll([51, 49], 10), [10, 0]); assert.deepEqual(dHondt([53, 40, 7], 10), [6, 4, 0]);
  const all = PROVINCES.reduce((s, [n]) => s + n, 0);
  for (let p = 5; p <= 95; p += 5) for (const rule of [winnerTakesAll, dHondt]) assert.equal(national(p, rule).total.reduce((a, b) => a + b), all);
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
