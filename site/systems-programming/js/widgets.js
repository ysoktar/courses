// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  c: () => import("./tools/c.js"), exercise: () => import("./tools/exercise.js"), shell: () => import("./tools/shell.js"), patterns: () => import("./tools/patterns.js"), data: () => import("./tools/data.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = { c: "c", vary: "c", exercise: "exercise", terminal: "shell", expand: "shell", regex: "patterns", permissions: "patterns", bits: "data", struct: "data", drill: "practice", mock: "practice" };

export const mountAll = toolLoader(TOOLS, FILES);
