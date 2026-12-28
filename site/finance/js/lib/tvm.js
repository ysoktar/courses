// Time value of money. Signs and arguments follow the spreadsheet functions of the same names: money paid out is negative.

/** Value of a payment stream's factors at rate r for n periods; due: payments at the start of each period. */
const growth = (r, n) => (1 + r) ** n;
const paid = (r, n, due) => (r === 0 ? n : ((growth(r, n) - 1) / r) * (due ? 1 + r : 1));

export const fv = (r, n, pmt = 0, pv = 0, due = 0) => 0 - (pv * growth(r, n) + pmt * paid(r, n, due));
export const pv = (r, n, pmt = 0, fv = 0, due = 0) => 0 - (fv + pmt * paid(r, n, due)) / growth(r, n);
export const pmt = (r, n, pv, fv = 0, due = 0) => 0 - (pv * growth(r, n) + fv) / paid(r, n, due);
export const nper = (r, pmt, pv, fv = 0, due = 0) => {
  if (r === 0) return -(pv + fv) / pmt;
  const p = (pmt * (due ? 1 + r : 1)) / r, x = (p - fv) / (p + pv);
  return x > 0 ? Math.log(x) / Math.log(1 + r) : NaN;
};
/** The zeros of f between lo and hi, found by looking for changes of sign on a grid and halving. */
export function zeros(f, lo, hi, n = 2000) {
  const out = []; let a = lo, fa = f(a);
  for (let i = 1; i <= n; i++) {
    const b = lo + ((hi - lo) * i) / n, fb = f(b);
    if (fa === 0) out.push(a);
    else if (fa * fb < 0) { let l = a, h = b; for (let k = 0; k < 80; k++) { const m = (l + h) / 2; if (f(l) * f(m) <= 0) h = m; else l = m; } out.push((l + h) / 2); }
    a = b; fa = fb;
  }
  return out;
}
export const rate = (n, pmt, pv, fv = 0, due = 0) => zeros((r) => pv * growth(r, n) + pmt * paid(Math.abs(r) < 1e-12 ? 0 : r, n, due) + fv, -0.9, 5, 5900)[0] ?? NaN;
/** Effective annual rate of a nominal rate compounded m times a year, and back. */
export const effect = (nominal, m) => (1 + nominal / m) ** m - 1;
export const nominal = (effective, m) => ((1 + effective) ** (1 / m) - 1) * m;

/** Present value of flows[0] now, flows[1] in one period, … (the spreadsheet NPV starts at period 1). */
export const npv = (r, flows) => flows.reduce((s, c, t) => s + c / (1 + r) ** t, 0);
/** Every internal rate of return above −90 %. */
export const irrs = (flows) => zeros((r) => npv(r, flows), -0.9, 4, 4900);
/** Periods until the running total reaches zero, a fraction within the last one; Infinity if never. rate: discount the flows first. */
export function payback(flows, rate = 0) {
  let left = flows[0];
  for (let t = 1; t < flows.length; t++) { const c = flows[t] / (1 + rate) ** t; if (left < 0 && left + c >= 0) return t - 1 + -left / c; left += c; }
  return left >= 0 && flows[0] >= 0 ? 0 : Infinity;
}
/** Value today of n payments, the first one after `first` periods (1: ordinary annuity, 0: annuity due). */
export const annuity = (r, n, c, first = 1) => pv(r, n, -c) / growth(r, first - 1);

/**
 * Month by month of a loan: [{ k, start, interest, principal, pay, end }]
 * kind: "level" equal payments, "even" equal principal, "interest" interest only and the whole sum at the end, "discount" one payment at the end
 */
export function schedule(sum, r, n, kind = "level") {
  const level = pmt(r, n, -sum), out = []; let left = sum;
  for (let k = 1; k <= n; k++) {
    const interest = left * r, last = k === n, principal = kind === "level" ? level - interest : kind === "even" ? sum / n : last ? left : 0, pay = kind === "discount" && !last ? 0 : interest + principal, end = left + interest - pay;
    out.push({ k, start: left, interest, principal: pay ? pay - interest : -interest, pay, end: Math.abs(end) < 1e-6 ? 0 : end }); left = end;
  }
  return out;
}

/** Price of a bond that pays coupon·face/m, m times a year, for `years`, at a yearly yield y (m times compounded). */
export const bondPrice = (face, coupon, years, y, m = 2) => pv(y / m, years * m, (-face * coupon) / m, -face);
export const bondYield = (price, face, coupon, years, m = 2) => rate(years * m, (face * coupon) / m, -price, face) * m;
/** Average time of the money, weighted by present value (Macaulay), in years. */
export function duration(face, coupon, years, y, m = 2) { let s = 0; const n = years * m; for (let k = 1; k <= n; k++) s += (k / m) * (((face * coupon) / m + (k === n ? face : 0)) / (1 + y / m) ** k); return s / bondPrice(face, coupon, years, y, m); }
/** Two yearly rates of a treasury bill: on the face value with 360 days, on the price with 365. */
export const billDiscount = (price, face, days) => ((face - price) / face) * (360 / days);
export const billYield = (price, face, days) => ((face - price) / price) * (365 / days);

/** Share prices: next year's dividend growing at g for ever. */
export const gordon = (d1, k, g) => (k > g ? d1 / (k - g) : Infinity);
