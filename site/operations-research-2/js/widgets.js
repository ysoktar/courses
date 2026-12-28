// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { integer: () => import("./tools/integer.js"), heuristics: () => import("./tools/heuristics.js"), networks: () => import("./tools/networks.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  integers: "integer", tree: "integer", cuts: "integer", enumeration: "integer", logic: "integer", strength: "integer",
  knapsack: "heuristics", cover: "heuristics", jobs: "heuristics", construct: "heuristics", search: "heuristics", acceptance: "heuristics", evolution: "heuristics", crossover: "heuristics",
  transport: "networks", assign: "networks", dijkstra: "networks", flow: "networks", netsimplex: "networks", subtours: "networks",
  drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
