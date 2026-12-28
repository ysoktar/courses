// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  java: () => import("./tools/java.js"), site: () => import("./tools/site.js"), page: () => import("./tools/page.js"),
  crawl: () => import("./tools/crawl.js"), sql: () => import("./tools/sql.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  java: "java", vary: "java", exercise: "java", browse: "site", wire: "site", address: "site", robots: "site",
  dom: "page", selector: "page", regex: "page", crawl: "crawl", retry: "crawl", pool: "crawl", sql: "sql", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
