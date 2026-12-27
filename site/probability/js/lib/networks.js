// Networks of parts: which parts lie on which way from left to right, and where to draw them.
export const NETWORKS = {
  series: { name: ["seri", "series"], w: 380, h: 70, ways: ["abc"], parts: { a: [90, 35], b: [190, 35], c: [290, 35] }, wires: ["M10 35H370"], formula: ["p³: hepsi çalışmalı", "p³: all must work"] },
  parallel: { name: ["paralel", "parallel"], w: 300, h: 170, ways: ["a", "b", "c"], parts: { a: [150, 25], b: [150, 85], c: [150, 145] }, wires: ["M10 85H290", "M60 85V25H240V85", "M60 85V145H240V85"], formula: ["1 − (1 − p)³: hepsi birden bozulmamalı", "1 − (1 − p)³: not all may fail"] },
  mixed: { name: ["karışık", "mixed"], w: 380, h: 130, ways: ["ab", "ac"], parts: { a: [90, 65], b: [240, 28], c: [240, 102] }, wires: ["M10 65H160V28H320V65H370", "M160 65V102H320V65"], formula: ["p · (1 − (1 − p)²)", "p · (1 − (1 − p)²)"] },
  bridge: { name: ["köprü", "bridge"], w: 380, h: 170, ways: ["ab", "cd", "aed", "ceb"], parts: { a: [110, 28], b: [270, 28], c: [110, 142], d: [270, 142], e: [190, 85] }, wires: ["M10 85H50V28H330V85H370", "M50 85V142H330V85", "M190 28V142"], formula: ["e'ye göre koşullayın: p·(2p − p²)² + (1 − p)·(2p² − p⁴)", "condition on e: p·(2p − p²)² + (1 − p)·(2p² − p⁴)"] },
};
export const works = (net, up) => net.ways.some((w) => [...w].every(up));
/** The probability that some way is whole, over all states of the parts. */
export function reliability(net, p) { const names = Object.keys(net.parts); let r = 0; for (let m = 0; m < 1 << names.length; m++) { const on = (e) => (m >> names.indexOf(e)) & 1; if (works(net, on)) r += names.reduce((q, e) => q * (on(e) ? p : 1 - p), 1); } return r; }
