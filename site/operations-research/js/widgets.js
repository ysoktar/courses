// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  plane: () => import("./tools/plane.js"), tableau: () => import("./tools/tableau.js"), model: () => import("./tools/model.js"),
  plans: () => import("./tools/plans.js"), duality: () => import("./tools/duality.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  region: "plane", segment: "plane", shift: "plane",
  simplex: "tableau", pivoting: "tableau", standard: "tableau", bases: "tableau", matrices: "tableau",
  formulate: "model", topyomo: "model",
  plan: "plans", location: "plans",
  dualise: "duality", bounds: "duality", slackness: "duality", report: "duality",
  drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
