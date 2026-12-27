// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  prooflab: () => import("./tools/prooflab.js"), logic: () => import("./tools/logic.js"), sorting: () => import("./tools/sorting.js"), growth: () => import("./tools/growth.js"),
  recurrent: () => import("./tools/recurrent.js"), sums: () => import("./tools/sums.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  prooflab: "prooflab",
  truthtable: "logic", parsetree: "logic", substitution: "logic", world: "logic", pattern: "logic",
  insertion: "sorting", mergetool: "sorting", bsearch: "sorting", heap: "sorting",
  growth: "growth", bigo: "growth", rectree: "growth", mastertool: "growth",
  hanoi: "recurrent", lines: "recurrent", josephus: "recurrent", repertoire: "recurrent",
  sumcheck: "sums", order: "sums",
  drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
