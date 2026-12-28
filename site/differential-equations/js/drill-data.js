// The kinds of question of the drill, topic by topic
import { FIRST } from "./drills/first.js";
import { HIGHER } from "./drills/higher.js";
import { LAPLACE } from "./drills/laplace.js";
import { SERIES } from "./drills/series.js";
import { SYSTEMS } from "./drills/systems.js";

export const DRILLS = [...FIRST, ...HIGHER, ...SYSTEMS, ...LAPLACE, ...SERIES];
