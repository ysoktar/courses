// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { solids: () => import("./tools/solids.js"), series: () => import("./tools/series.js"), curves: () => import("./tools/curves.js"), surface: () => import("./tools/surface.js"), multiple: () => import("./tools/multiple.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  slab: "solids", revolve: "solids", arclen: "solids",
  sequence: "series", cobweb: "series", partials: "series", rects: "series", rearrange: "series", interval: "series", taylorTool: "series", enough: "series",
  trail: "curves", address: "curves", polar: "curves", sectors: "curves",
  surface: "surface", slices: "surface", paths: "surface", gradient: "surface", tangentPlane: "surface", critic: "surface", lagrange: "surface", tree: "surface",
  bricks: "multiple", region: "multiple", polarCells: "multiple", coords: "multiple", columns: "multiple", calculator: "multiple",
  match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
