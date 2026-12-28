// A leaky integrate-and-fire neuron, in millivolts and milliseconds.
export const REST = -70, THRESHOLD = -55, PEAK = 35, REFRACTORY = 6;
/** excite and inhibit are strengths from 0 to 10; the inputs are on from `on` to `off`. */
export function run({ excite, inhibit, time = 120, on = 15, off = 95, dt = 0.1 }) {
  const drive = 3.4 * excite - 3 * inhibit, points = [], spikes = [];
  let v = REST, last = -99, top = REST;
  for (let k = 0; k <= time / dt; k++) {
    const now = k * dt, since = now - last;
    if (since < 1) v = THRESHOLD + (PEAK - THRESHOLD) * (since < 0.5 ? since / 0.5 : 2 - since / 0.5); // up and down, the same every time
    else if (since < REFRACTORY) v = -80 + ((since - 1) / (REFRACTORY - 1)) * 6;
    else { v += ((REST - v + (now >= on && now < off ? drive : 0)) / 9) * dt; if (v >= THRESHOLD) { spikes.push(now); last = now; v = THRESHOLD; } }
    if (last < 0) top = Math.max(top, v);
    if (k % 2 === 0 || since <= 1.05) points.push([now, v]);
  }
  return { points, spikes, top, target: REST + drive };
}
