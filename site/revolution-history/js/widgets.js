// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { events: () => import("./tools/events.js"), sorting: () => import("./tools/sorting.js"), maps: () => import("./tools/maps.js"), daily: () => import("./tools/daily.js"), votes: () => import("./tools/votes.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  timeline: "events", order: "events", cards: "events", match: "sorting", buckets: "sorting", factories: "maps", pacts: "maps",
  calendar: "daily", clock: "daily", units: "daily", prices: "daily", election: "votes", districts: "votes", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
