// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  java: () => import("../../shared/java/tools/java.js"), vary: () => import("../../shared/java/tools/vary.js"), exercise: () => import("../../shared/java/tools/exercise.js"),
  structure: () => import("./tools/structure.js"), run: () => import("./tools/run.js"), graph: () => import("./tools/graph.js"), costs: () => import("./tools/costs.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  java: "java", vary: "vary", exercise: "exercise", structure: "structure",
  sort: "run", scan: "run", trace: "run", traverse: "run", merge: "run", tries: "run", huffman: "run", graph: "graph", search: "graph",
  growth: "costs", witness: "costs", amortized: "costs", load: "costs", race: "costs", disk: "costs", twins: "costs", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
