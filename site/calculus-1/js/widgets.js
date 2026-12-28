// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { graph: () => import("./tools/graph.js"), limits: () => import("./tools/limits.js"), derive: () => import("./tools/derive.js"), shape: () => import("./tools/shape.js"), integral: () => import("./tools/integral.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  plot: "graph", signs: "graph", transform: "graph", circle: "graph", inverse: "graph", limit: "limits", epsdelta: "limits", bisect: "limits",
  secant: "derive", slopes: "derive", derive: "derive", implicit: "derive", whichis: "derive", tangent: "shape", rates: "shape", closed: "shape", mvt: "shape", study: "shape", optimize: "shape", newton: "shape",
  riemann: "integral", accumulate: "integral", between: "integral", improper: "integral", family: "integral", checker: "integral", parts: "integral", split: "integral", triangle: "integral", match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
