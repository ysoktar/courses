// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  java: () => import("../../shared/java/tools/java.js"), vary: () => import("../../shared/java/tools/vary.js"), exercise: () => import("../../shared/java/tools/exercise.js"), structures: () => import("./tools/structures.js"),
  threads: () => import("./tools/threads.js"), flow: () => import("./tools/flow.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  java: "java", vary: "vary", exercise: "exercise", hashtable: "structures", tree: "structures", calltree: "structures",
  race: "threads", timeline: "threads", pipeline: "flow", bytes: "flow", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
