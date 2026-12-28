// Votes into seats: the winner takes all in a district (Turkey 1950–1957), or in proportion (D'Hondt).
export const winnerTakesAll = (votes, seats) => { const best = votes.indexOf(Math.max(...votes)); return votes.map((_, i) => (i === best ? seats : 0)); };
export const dHondt = (votes, seats) => { const got = votes.map(() => 0); for (let k = 0; k < seats; k++) { let b = 0; votes.forEach((v, i) => { if (v / (got[i] + 1) > votes[b] / (got[b] + 1)) b = i; }); got[b]++; } return got; };
/** Results as used in this course; books differ by a point or two and by a few seats. p: per cent of the vote, s: seats. */
export const ELECTIONS = {
  1950: { date: "14.05.1950", seats: 487, rows: [["DP", 53, 408], ["CHP", 40, 69], ["MP", 3, 1], ["other", 4, 9]] },
  1954: { date: "02.05.1954", seats: 541, rows: [["DP", 58, 503], ["CHP", 35, 31], ["CMP", 5, 5], ["other", 2, 2]] },
  1957: { date: "27.10.1957", seats: 610, rows: [["DP", 48, 424], ["CHP", 41, 178], ["CMP", 7, 4], ["HP", 4, 4]] },
};
/** An invented country of eight provinces: seats, and how far each leans to party A (points above the national share). */
export const PROVINCES = [[12, 4], [9, -6], [7, 2], [6, 9], [5, -12], [5, 0], [3, 6], [3, -3]];
export const national = (share, rule) => { const total = [0, 0]; const rows = PROVINCES.map(([seats, lean]) => { const a = Math.min(98, Math.max(2, share + lean)), got = rule([a, 100 - a], seats); total[0] += got[0]; total[1] += got[1]; return { seats, a, got }; }); return { rows, total }; };
