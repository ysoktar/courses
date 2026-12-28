// Small models behind the tools: a crawler on a little site, clients that retry, and workers that share pages of several sites.

/** A small site: page → [depth-column, row, links as they are written on the page]. */
export const SITE = {
  "/": [0, 2, ["/a", "/b", "/k?ay=1"]], "/a": [1, 0, ["/", "/1", "/2", "/2#yorum"]], "/b": [1, 2, ["/", "/2?sira=ad", "/3"]], "/1": [2, 0, ["/a", "/y"]], "/2": [2, 1, ["/a", "/b", "/y"]], "/3": [2, 2, ["/b", "/4"]], "/y": [3, 0.5, ["/1", "/2"]], "/4": [3, 2, ["/3"]],
  "/k?ay=1": [1, 4, ["/", "/k?ay=2"]], "/k?ay=2": [2, 4, ["/k?ay=1", "/k?ay=3"]], "/k?ay=3": [3, 4, ["/k?ay=2", "/k?ay=4"]], "/k?ay=4": [4, 4, ["/k?ay=3", "/k?ay=5"]], "/k?ay=5": [5, 4, ["/k?ay=4", "/k?ay=6"]], "/k?ay=6": [6, 4, ["/k?ay=5", "/k?ay=7"]],
};
/** The one address for all the ways to write a page. */
export const normal = (u) => u.replace(/#.*$/, "").replace(/[?&]sira=[^&]*/, "");
/** @returns steps: [{ page, raw, depth, added: [], dropped: [[link, reason]], queue: [], seen: [], visits: Map }], end: "empty" | "limit" */
export function crawlSteps({ order = "queue", seen: useSeen = true, tidy = true, depth: most = 9, trap = false, limit = 12 } = {}) {
  const queue = [["/", 0]], seen = new Set(["/"]), visits = new Map(), steps = [];
  while (queue.length && steps.length < limit) {
    const [raw, d] = order === "queue" ? queue.shift() : queue.pop(), page = normal(raw), links = SITE[page]?.[2] ?? [], added = [], dropped = [];
    visits.set(page, (visits.get(page) ?? 0) + 1);
    for (const l of links) {
      const u = tidy ? normal(l) : l;
      if (!trap && u.startsWith("/k")) dropped.push([l, "robots"]); else if (d + 1 > most) dropped.push([l, "depth"]); else if (useSeen && seen.has(u)) dropped.push([l, "seen"]); else { seen.add(u); queue.push([u, d + 1]); added.push(u); }
    }
    steps.push({ page, raw, depth: d, added, dropped, queue: queue.map((q) => q[0]), seen: seen.size, visits: new Map(visits) });
  }
  return { steps, end: queue.length ? "limit" : "empty" };
}

/** n clients whose first request fails at 0; the server answers again from `down` seconds on, `cap` requests a second. */
export function herd({ plan = "exp", jitter = false, tries = 6, down = 6, n = 40, cap = 10, seconds = 40, seed = 3 } = {}) {
  let x = seed; const rnd = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const load = Array(seconds).fill(0), good = Array(seconds).fill(0), waits = (k) => (plan === "now" ? 0.25 : plan === "fixed" ? 1 : Math.min(16, 2 ** k)), wait = (k) => (jitter ? waits(k) * (0.5 + rnd()) : waits(k));
  let list = Array.from({ length: n }, (_, i) => ({ i, at: 0, k: 0 })), done = 0, gave = 0, last = 0, sent = 0;
  while (list.length) {
    list.sort((a, b) => a.at - b.at || a.i - b.i);
    const c = list.shift(), s = Math.floor(c.at);
    if (s >= seconds) { gave++; continue; }
    sent++; load[s]++;
    if (c.at >= down && good[s] < cap) { good[s]++; done++; last = Math.max(last, c.at); continue; }
    if (++c.k >= tries) { gave++; continue; }
    c.at += wait(c.k - 1); list.push(c);
  }
  return { load, good, done, gave, last, sent };
}

/** Workers fetch the pages of several sites: [{ worker, host, page, from, to }]; polite keeps `delay` ms between two starts on one site. */
export function schedule({ hosts = 4, pages = 4, workers = 4, delay = 1000, ms = [900, 1400, 700, 1000], polite = true } = {}) {
  const jobs = []; for (let p = 0; p < pages; p++) for (let q = 0; q < hosts; q++) jobs.push({ host: q, page: p });
  const free = Array(workers).fill(0), open = Array(hosts).fill(0), starts = Array.from({ length: hosts }, () => []), out = [];
  while (jobs.length) {
    const w = free.indexOf(Math.min(...free)), ready = (j) => Math.max(free[w], polite ? open[j.host] : 0), i = jobs.reduce((b, j, k) => (ready(j) < ready(jobs[b]) ? k : b), 0), [job] = jobs.splice(i, 1), from = ready(job), to = from + ms[job.host % ms.length];
    free[w] = to; open[job.host] = from + delay; starts[job.host].push(from); out.push({ worker: w, ...job, from, to });
  }
  const gap = Math.min(...starts.flatMap((s) => { const a = [...s].sort((x, y) => x - y); return a.slice(1).map((v, i) => v - a[i]); }));
  return { list: out, total: Math.max(...out.map((o) => o.to)), gap };
}
