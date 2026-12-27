// Joint densities on a region of the plane. y(x) gives the range of y for each x; f is the density there.
const box = (x, y) => ({ x, y });
export const PLANES = {
  square: { name: ["kare: f = 1", "square: f = 1"], ...box([0, 1], () => [0, 1]), f: () => 1, text: "f(x, y) = 1, 0 ≤ x, y ≤ 1" },
  triangle: { name: ["üçgen: f = 2", "triangle: f = 2"], ...box([0, 1], (x) => [x, 1]), f: () => 2, text: "f(x, y) = 2, 0 ≤ x ≤ y ≤ 1" },
  slope: { name: ["eğik: f = x + y", "sloped: f = x + y"], ...box([0, 1], () => [0, 1]), f: (x, y) => x + y, text: "f(x, y) = x + y, 0 ≤ x, y ≤ 1" },
  wedge: { name: ["üçgende 3x", "3x on a triangle"], ...box([0, 1], (x) => [0, x]), f: (x) => 3 * x, text: "f(x, y) = 3x, 0 ≤ y ≤ x ≤ 1" },
  disk: { name: ["daire", "disk"], ...box([-1, 1], (x) => [-Math.sqrt(Math.max(0, 1 - x * x)), Math.sqrt(Math.max(0, 1 - x * x))]), f: () => 1 / Math.PI, text: "f(x, y) = 1/π, x² + y² ≤ 1" },
  product: { name: ["çarpım: f = 4xy", "product: f = 4xy"], ...box([0, 1], () => [0, 1]), f: (x, y) => 4 * x * y, text: "f(x, y) = 4xy, 0 ≤ x, y ≤ 1" },
};
/** Events as the part of [lo, hi] (a range of y) they keep at x. */
export const CUTS = {
  below: { name: ["Y ≤ c·X", "Y ≤ c·X"], keep: (x, c) => (y0, y1) => [y0, Math.min(y1, c * x)], c: [0, 3, 1] },
  sum: { name: ["X + Y ≤ c", "X + Y ≤ c"], keep: (x, c) => (y0, y1) => [y0, Math.min(y1, c - x)], c: [0, 2, 1] },
  near: { name: ["|X − Y| ≤ c", "|X − Y| ≤ c"], keep: (x, c) => (y0, y1) => [Math.max(y0, x - c), Math.min(y1, x + c)], c: [0, 1, 0.25] },
  left: { name: ["X ≤ c", "X ≤ c"], keep: (x, c) => (y0, y1) => (x <= c ? [y0, y1] : [0, 0]), c: [-1, 1, 0.5] },
};
