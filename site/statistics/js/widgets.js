// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  data: () => import("./tools/data.js"), python: () => import("./tools/python.js"), estimate: () => import("./tools/estimate.js"),
  infer: () => import("./tools/infer.js"), regression: () => import("./tools/regression.js"), practice: () => import("./tools/practice.js"), stats: () => import("../../shared/js/stats/tables.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  frequency: "data", unequal: "data", balance: "data", grouped: "data", boxes: "data", choosing: "data",
  pandas: "python", quartiles: "python",
  likelihood: "estimate", rivals: "estimate", sampling: "estimate", extremes: "estimate",
  procedure: "infer", coverage: "infer", errors: "infer", chooser: "infer",
  handfit: "regression", regress: "regression", curves: "regression", cloud: "regression", quartet: "regression",
  tables: "stats", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
