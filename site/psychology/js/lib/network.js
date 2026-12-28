// Elman's simple recurrent network, small enough to train while the page waits: it reads a sentence word by word and guesses the next word.
export const WORDS = ["boy", "boys", "dog", "dogs", "who", "chases", "chase", "sees", "see", "walks", "walk", "."];
const N = { s: ["boy", "dog"], p: ["boys", "dogs"] }, TV = { s: ["chases", "sees"], p: ["chase", "see"] }, IV = { s: "walks", p: "walk" };

/** One sentence of the little language. A noun may carry a clause: "boys who dog chases walk ." */
export function sentence(next) {
  const pick = (l) => l[Math.floor(next() * l.length)], num = () => (next() < 0.5 ? "s" : "p"), a = num(), out = [pick(N[a])];
  if (next() < 0.5) { const b = num(); out.push("who", ...(next() < 0.5 ? [pick(TV[a]), pick(N[b])] : [pick(N[b]), pick(TV[b])])); }
  if (next() < 0.5) out.push(IV[a]); else out.push(pick(TV[a]), pick(N[num()]));
  return [...out, "."];
}
export class Srn {
  constructor(next, hidden = 14) {
    const V = WORDS.length, w = (r, c) => Array.from({ length: r }, () => Float64Array.from({ length: c }, () => (next() - 0.5) * 0.6));
    Object.assign(this, { H: hidden, V, U: w(hidden, V), W: w(hidden, hidden), O: w(V, hidden), b: new Float64Array(hidden), c: new Float64Array(V), state: new Float64Array(hidden) });
  }
  reset() { this.state = new Float64Array(this.H); }
  /** Reads a word; returns the chances of every next word. The old state is the context layer. */
  step(word) {
    const before = this.state, h = new Float64Array(this.H), y = new Float64Array(this.V); let sum = 0;
    for (let i = 0; i < this.H; i++) { let a = this.b[i] + this.U[i][word]; for (let j = 0; j < this.H; j++) a += this.W[i][j] * before[j]; h[i] = Math.tanh(a); }
    for (let k = 0; k < this.V; k++) { let a = this.c[k]; for (let i = 0; i < this.H; i++) a += this.O[k][i] * h[i]; y[k] = Math.exp(a); sum += y[k]; }
    for (let k = 0; k < this.V; k++) y[k] /= sum;
    this.state = h; this.trace = { word, before, h, y };
    return y;
  }
  /** Learns a sentence: errors go back through the copies of the context layer. Returns the mean surprise in bits. */
  learn(sentenceWords, rate) {
    this.reset(); const steps = []; let bits = 0;
    for (let t = 0; t + 1 < sentenceWords.length; t++) { this.step(sentenceWords[t]); steps.push({ ...this.trace, goal: sentenceWords[t + 1] }); bits -= Math.log2(this.trace.y[sentenceWords[t + 1]]); }
    let back = new Float64Array(this.H);
    for (let t = steps.length - 1; t >= 0; t--) {
      const { word, before, h, y, goal } = steps[t], d = new Float64Array(this.H), err = y.map((p, k) => p - (k === goal ? 1 : 0));
      for (let i = 0; i < this.H; i++) { let a = back[i]; for (let k = 0; k < this.V; k++) a += this.O[k][i] * err[k]; d[i] = a * (1 - h[i] * h[i]); }
      back = new Float64Array(this.H);
      for (let j = 0; j < this.H; j++) for (let i = 0; i < this.H; i++) back[j] += this.W[i][j] * d[i];
      for (let k = 0; k < this.V; k++) { this.c[k] -= rate * err[k]; for (let i = 0; i < this.H; i++) this.O[k][i] -= rate * err[k] * h[i]; }
      for (let i = 0; i < this.H; i++) { this.b[i] -= rate * d[i]; this.U[i][word] -= rate * d[i]; for (let j = 0; j < this.H; j++) this.W[i][j] -= rate * d[i] * before[j]; }
    }
    return bits / steps.length;
  }
  read(words) { this.reset(); let y; for (const w of words) y = this.step(WORDS.indexOf(w)); return y; }
}
/** Trains on n sentences, the learning rate falling to a tenth. */
export function train(net, n, next, from = 0, all = n) { let bits = 0; for (let i = 0; i < n; i++) bits += net.learn(sentence(next).map((w) => WORDS.indexOf(w)), 0.08 * (1 - (0.9 * (from + i)) / all)); return bits / n; }
