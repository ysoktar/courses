// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  java: () => import("../../shared/java/tools/java.js"), exercise: () => import("../../shared/java/tools/exercise.js"),
  search: () => import("./tools/search.js"), local: () => import("./tools/local.js"), csp: () => import("./tools/csp.js"), games: () => import("./tools/games.js"), logic: () => import("./tools/logic.js"),
  chance: () => import("./tools/chance.js"), learn: () => import("./tools/learn.js"), fuzzy: () => import("./tools/fuzzy.js"), agents: () => import("./tools/agents.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  java: "java", exercise: "exercise",
  vacuum: "agents", sorter: "agents", searchtree: "search", maze: "search", puzzle: "search", river: "search", growth: "search",
  landscape: "local", queens: "local", evolution: "local", tours: "local", mapcolour: "csp", arcs: "csp", letters: "csp",
  gametree: "games", tictactoe: "games", truth: "logic", cnf: "logic", resolve: "logic", horn: "logic", wumpus: "logic", world: "logic", clauseform: "logic", unify: "logic", folproof: "logic",
  joint: "chance", bayes: "chance", chain: "chance", hmm: "chance", robot: "chance",
  fit: "learn", entropytree: "learn", counting: "learn", neighbours: "learn", perceptron: "learn", network: "learn", kmeans: "learn", threshold: "learn",
  member: "fuzzy", inference: "fuzzy", certainty: "fuzzy", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
