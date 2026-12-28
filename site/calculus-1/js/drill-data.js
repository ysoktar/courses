// The kinds of question of the drill, topic by topic
import { DERIVATIVES } from "./drills/derivative.js";
import { INTEGRALS } from "./drills/integral.js";
import { LIMITS } from "./drills/limits.js";

export const DRILLS = [...LIMITS, ...DERIVATIVES, ...INTEGRALS];
