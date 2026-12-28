// The invented network of this course, handed to the Java library, and what a run's requests say about its manners.
import { EN } from "../../../shared/js/i18n.js";
import { requests, useWeb } from "../../../shared/java/web.js";
import "../../../shared/java/sql.js";
import { createWorld, hosts, parseRobots, robotsAllow, robotsOf } from "../world.js";

useWeb(() => createWorld(EN));

/** Requests of a machine → { list, total, hosts, rules }: rules = [{ ok, kind, host, … }] for the sites that publish a robots.txt. */
export function report(m, en = EN) {
  const list = requests(m), H = hosts(en), own = [H.shop, ...H.publishers], rules = [], by = new Map();
  for (const r of list) { const u = new URL(r.url); r.host = u.hostname; r.path = u.pathname + u.search; if (!by.has(r.host)) by.set(r.host, []); by.get(r.host).push(r); }
  const total = list.reduce((x, r) => Math.max(x, r.at + r.ms), 0);
  // following a redirect is one visit to the site: it needs no pause
  for (const [host, l] of by) {
    if (!own.includes(host)) continue;
    const robots = parseRobots(robotsOf(host, en)), pages = l.filter((r) => r.path !== "/robots.txt");
    const agents = [...new Set(l.map((r) => r.headers.get("user-agent") ?? ""))], bad = pages.filter((r) => !robotsAllow(robots, agents[0], r.path).allowed), { delay } = robotsAllow(robots, agents[0], "/");
    if (pages.length) rules.push({ kind: "robots", host, ok: !bad.length, n: bad.length, path: bad[0]?.path });
    const hop = (r) => list.some((x) => x.host === host && x.thread === r.thread && x.status >= 300 && x.status < 400 && x.status !== 304 && Math.abs(x.at + x.ms - r.at) < 2), starts = pages.filter((r) => !hop(r)).map((r) => r.at).sort((a, b) => a - b), gap = starts.slice(1).reduce((x, v, i) => Math.min(x, v - starts[i]), Infinity);
    if (delay && starts.length > 1) rules.push({ kind: "gap", host, ok: gap >= delay * 1000 - 1, gap, delay });
  }
  if (list.length) {
    const agent = list[0].headers.get("user-agent") ?? "", kind = /^Java-http-client/.test(agent) ? "none" : /^Mozilla\/5\.0 \((?!compatible)/.test(agent) ? "mask" : /(https?:|@)/.test(agent) ? "full" : "name";
    rules.push({ kind: "agent", ok: kind === "full" || kind === "name", agent, state: kind });
  }
  return { list, total, hosts: [...by.keys()], rules };
}
