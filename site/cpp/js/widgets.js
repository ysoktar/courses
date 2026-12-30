// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { program: () => import("./tools/program.js"), exercise: () => import("./tools/exercise.js"), practice: () => import("./tools/practice.js"), bits: () => import("./tools/bits.js") };
/** Tool name → the file it is in. */
export const TOOLS = { cpp: "program", vary: "program", exercise: "exercise", drill: "practice", mock: "practice", number: "bits", floating: "bits" };

export const mountAll = toolLoader(TOOLS, FILES);
