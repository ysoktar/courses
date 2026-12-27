// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { algo: () => import("./tools/algo.js"), code: () => import("./tools/code.js"), tables: () => import("./tools/tables.js"), growth: () => import("./tools/growth.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  algo: "algo", count: "code", pseudo: "code", calls: "code", lab: "code",
  fill: "tables", proof: "tables", counter: "tables", exchange: "tables",
  recurrence: "growth", limit: "growth", measured: "growth", selecting: "growth", adversary: "growth", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
