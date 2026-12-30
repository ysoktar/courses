// Pure models behind the figures of the GPU algorithm pages (pattern-widgets.js): scan, compaction, radix pass,
// sparse formats and the break-even estimate. No DOM.

/** Block scan as the kernel runs it: every step t ≥ d adds the OLD value of element t − d. */
export function scanSteps(values) {
  const steps = [];
  let now = [...values];
  for (let d = 1; d < values.length; d *= 2) {
    const before = now;
    now = before.map((v, t) => (t >= d ? v + before[t - d] : v));
    steps.push({ d, before, after: now });
  }
  return steps;
}

/** Inclusive scan → exclusive scan: shift right by one, 0 first. */
export const exclusive = (inclusive) => [0, ...inclusive.slice(0, -1)];

/** Flag, exclusive scan of the flags, scatter. */
export function compact(values, keep) {
  const flags = values.map((v) => (keep(v) ? 1 : 0));
  let sum = 0;
  const pos = flags.map((f) => (sum += f) - f);
  const out = [];
  values.forEach((v, i) => { if (flags[i]) out[pos[i]] = v; });
  return { flags, pos, out, count: sum };
}

/** One pass of a one-bit LSD radix sort: zeros keep their order in front, ones behind them. */
export function radixPass(keys, bit) {
  const bits = keys.map((k) => (k >> bit) & 1);
  let sum = 0;
  const onesBefore = bits.map((b) => (sum += b) - b);
  const zeros = keys.length - sum;
  const pos = bits.map((b, t) => (b ? zeros + onesBefore[t] : t - onesBefore[t]));
  const out = [];
  keys.forEach((k, t) => { out[pos[t]] = k; });
  return { bits, onesBefore, zeros, pos, out };
}

/** A dense matrix (array of rows) in CSR, ELL (column by column, null = padding) and COO form. */
export function sparseFormats(m) {
  const rowPtr = [0], col = [], val = [], row = [];
  m.forEach((r, i) => {
    r.forEach((v, j) => { if (v !== 0) { row.push(i); col.push(j); val.push(v); } });
    rowPtr.push(val.length);
  });
  const lengths = m.map((_, i) => rowPtr[i + 1] - rowPtr[i]);
  const width = Math.max(0, ...lengths);
  const ellCol = [], ellVal = [];
  for (let k = 0; k < width; k++) m.forEach((_, i) => {
    const inside = k < lengths[i];
    ellCol.push(inside ? col[rowPtr[i] + k] : null);
    ellVal.push(inside ? val[rowPtr[i] + k] : null);
  });
  const slots = width * m.length;
  return { rowPtr, col, val, row, lengths, width, ellCol, ellVal, nnz: val.length, slots, use: slots ? val.length / slots : 1 };
}

/** Times in ms for n floats: copy in + kernel + copy out against the CPU. The kernel is limited by memory or arithmetic. */
export function breakEven({ n, ops, link, memory, gpu, cpu, out = true }) {
  const bytes = 4 * n;
  const copy = (bytes * (out ? 2 : 1)) / (link * 1e6);
  const kernel = Math.max((2 * bytes) / (memory * 1e6), (n * ops) / (gpu * 1e6));
  const host = (n * ops) / (cpu * 1e6);
  return { copy, kernel, total: copy + kernel, host, speedup: host / (copy + kernel) };
}
