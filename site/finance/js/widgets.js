// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { growth: () => import("./tools/growth.js"), loans: () => import("./tools/loans.js"), bonds: () => import("./tools/bonds.js"), bank: () => import("./tools/bank.js"), risk: () => import("./tools/risk.js"), market: () => import("./tools/market.js"), derive: () => import("./tools/derive.js"), firm: () => import("./tools/firm.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  grow: "growth", flows: "growth", stream: "growth", rates: "growth", drivers: "growth", loan: "loans", sheet: "loans", cells: "loans", bill: "bonds", bond: "bonds", share: "bonds", exchange: "bonds",
  omo: "bank", multiplier: "bank", trinity: "bank", states: "risk", mix: "risk", crowdRisk: "risk", sml: "risk", weights: "risk", signals: "market", bets: "market", prospect: "market",
  account: "derive", payoff: "derive", exporter: "derive", futurescurve: "derive", cashfrom: "firm", ratiosTool: "firm", npvprofile: "firm", sensitivity: "firm", match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
