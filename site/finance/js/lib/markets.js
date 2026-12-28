// Contracts and institutions: options, margin accounts, exchange rates, commodity curves, bank money.

/** Profit of one position when the asset ends at s. leg: { kind: "call"|"put"|"asset", n (− for sold), k, premium } */
export const profit = (leg, s) => leg.n * (leg.kind === "asset" ? s - leg.k : Math.max(0, leg.kind === "call" ? s - leg.k : leg.k - s) - leg.premium);
export const total = (legs, s) => legs.reduce((a, l) => a + profit(l, s), 0);
/** Asset prices at which the whole position neither wins nor loses. */
export function breakEven(legs, max) { const out = [], ks = [0, ...new Set(legs.map((l) => l.k)), max].sort((a, b) => a - b); for (let i = 1; i < ks.length; i++) { const [a, b] = [ks[i - 1], ks[i]], fa = total(legs, a), fb = total(legs, b); if (fa === 0 && a > 0 && fb !== 0) out.push(a); else if (fa * fb < 0) out.push(a - (fa * (b - a)) / (fb - fa)); } return out; }

/**
 * A leveraged position marked to market every day.
 *   deposit, lever, side (1 long, −1 short), prices, call (share of the first margin at which more money is asked), stop (… at which the position is closed), topUp: does the investor pay in?
 * → [{ price, gain, equity, state: "ok"|"call"|"closed", paid }]
 */
export function margin({ deposit, lever, side = 1, prices, call = 0.75, stop = 0.5, topUp = false }) {
  const size = (deposit * lever) / prices[0], out = [{ price: prices[0], gain: 0, equity: deposit, state: "ok", paid: 0 }]; let equity = deposit, open = true;
  for (let i = 1; i < prices.length; i++) {
    const gain = open ? side * size * (prices[i] - prices[i - 1]) : 0; equity += gain; let state = open ? "ok" : "closed", paid = 0;
    if (open && equity <= stop * deposit) { open = false; state = "closed"; } else if (open && equity < call * deposit) { state = "call"; if (topUp) { paid = deposit - equity; equity = deposit; } }
    out.push({ price: prices[i], gain, equity, state, paid });
  }
  return out;
}
/** Fair futures price: spot, yearly interest and storage cost, benefit of having the good at hand, years. */
export const carry = (spot, r, storage, benefit, years) => spot * Math.exp((r + storage - benefit) * years);
/** A deposit lent on again and again: [{ deposit, reserve, loan }] */
export function multiply(first, reserve, rounds = 60) { const out = []; let d = first; for (let i = 0; i < rounds; i++) { out.push({ deposit: d, reserve: d * reserve, loan: d * (1 - reserve) }); d *= 1 - reserve; } return out; }
/** Around the triangle: start with 1 of A, A→B at ab, B→C at bc, C→A at ca. */
export const triangle = (ab, bc, ca) => ab * bc * ca;
