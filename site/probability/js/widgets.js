// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  basics: () => import("./tools/basics.js"), variables: () => import("./tools/variables.js"), continuous: () => import("./tools/continuous.js"),
  limits: () => import("./tools/limits.js"), inference: () => import("./tools/inference.js"), practice: () => import("./tools/practice.js"),
  stats: () => import("../../shared/js/stats/tables.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  events: "basics", counting: "basics", bayes: "basics", doors: "basics", network: "basics", repeat: "basics",
  dist: "variables", pmf: "variables", joint: "variables",
  plane: "continuous", derived: "continuous", convolve: "continuous", cloud: "continuous",
  tails: "limits", averages: "limits", clt: "limits",
  samples: "inference", rivals: "inference", likelihood: "inference", intervals: "inference", meantest: "inference", threshold: "inference", tables: "stats",
  drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
