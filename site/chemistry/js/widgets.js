// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  matter: () => import("./tools/matter.js"), reactions: () => import("./tools/reactions.js"), gas: () => import("./tools/gas.js"), atom: () => import("./tools/atom.js"),
  lewis: () => import("./tools/lewis.js"), energy: () => import("./tools/energy.js"), balance: () => import("./tools/balance.js"), acid: () => import("./tools/acid.js"),
  solid: () => import("./tools/solid.js"), solution: () => import("./tools/solution.js"), cell: () => import("./tools/cell.js"), table: () => import("./tools/table.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  sigfig: "matter", isotope: "matter", molarmass: "matter", empirical: "matter", convert: "matter",
  balancer: "reactions", limiting: "reactions", dilution: "reactions", precipitate: "reactions",
  piston: "gas", speeds: "gas", realgas: "gas",
  spectrum: "atom", photoelectric: "atom", orbitals: "atom", trends: "atom",
  lewis: "lewis", polarity: "lewis",
  mixing: "energy", hess: "energy", gibbs: "energy",
  equilibrium: "balance", ice: "balance", orders: "balance", arrhenius: "balance",
  phsolver: "acid", titration: "acid", ksp: "acid",
  unitcell: "solid",
  phases: "solution", vapor: "solution", colligative: "solution", raoult: "solution",
  galvanic: "cell", electrolysis: "cell", decay: "cell",
  ptable: "table",
  drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
