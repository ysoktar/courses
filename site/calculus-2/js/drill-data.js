// The kinds of question of the drill, topic by topic
import { CURVES } from "./drills/curves.js";
import { MULTIPLE } from "./drills/multiple.js";
import { PARTIAL } from "./drills/partial.js";
import { POWER } from "./drills/power.js";
import { SERIES } from "./drills/series.js";
import { VOLUMES } from "./drills/volumes.js";

export const DRILLS = [...VOLUMES, ...SERIES, ...POWER, ...CURVES, ...PARTIAL, ...MULTIPLE];
