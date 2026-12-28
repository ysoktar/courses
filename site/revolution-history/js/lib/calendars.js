// The three calendars of the late Ottoman years. Days are counted as Julian day numbers (whole numbers).
export const gregorianToDay = (y, m, d) => { const a = Math.floor((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045; };
export const dayToGregorian = (n) => { const a = n + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor((146097 * b) / 4); return tail(c, 100 * b); };
const tail = (c, base) => { const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor((1461 * d) / 4), m = Math.floor((5 * e + 2) / 153); return { y: base + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }; };
const dayToJulian = (n) => tail(n + 32082, 0);
/** From 1 March 1917 the financial (Rumi) calendar had the same days and months as the Gregorian one. */
const SAME = gregorianToDay(1917, 3, 1);
export const dayToRumi = (n) => { const p = n >= SAME ? dayToGregorian(n) : dayToJulian(n); return { ...p, y: p.y - 584 - (n < SAME && p.m < 3 ? 1 : 0) }; };
/** The lunar calendar by the usual 30-year rule; the real one could begin a day earlier or later. */
export const dayToHijri = (n) => { const x = n - 1948440 + 10632, c = Math.floor((x - 1) / 10631), r = x - 10631 * c + 354, j = Math.floor((10985 - r) / 5316) * Math.floor((50 * r) / 17719) + Math.floor(r / 5670) * Math.floor((43 * r) / 15238), q = r - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29, m = Math.floor((24 * q) / 709); return { y: 30 * c + j - 30, m, d: q - Math.floor((709 * m) / 24) }; };
export const isDate = (y, m, d) => { const p = dayToGregorian(gregorianToDay(y, m, d)); return p.y === y && p.m === m && p.d === d; };
/** Alla turca time: the clock is set to 12 at sunset. Minutes after midnight in, minutes on a 12-hour dial out. */
export const allaTurca = (now, sunset) => (((now - sunset) % 720) + 720) % 720;
export const clockText = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
/** Old units in today's: arşın (cloth), okka, İstanbul kile. */
export const UNITS = { arsin: { size: 0.68, unit: "m" }, okka: { size: 1.283, unit: "kg" }, kile: { size: 37, unit: "L" } };
