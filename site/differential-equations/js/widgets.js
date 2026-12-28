// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { first: () => import("./tools/first.js"), second: () => import("./tools/second.js"), systems: () => import("./tools/systems.js"), transform: () => import("./tools/transform.js"), series: () => import("./tools/series.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  field: "first", checker: "first", tank: "first", phaseline: "first", exactness: "first",
  charRoots: "second", polyRoots: "second", trialForm: "second", wronski: "second", spring: "second",
  phase: "systems", pairs: "systems",
  damp: "transform", switches: "transform", convolve: "transform",
  recur: "series", points: "series", fourier: "series",
  match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
