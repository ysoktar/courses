// Intervals as they are written: (−∞, 2) ∪ [3, 5]; a Turkish page puts a semicolon between numbers with a decimal comma
import { EN } from "../../../shared/js/ui.js";
import { exactly } from "../../../shared/js/calc/study.js";

/** One interval as TeX; ends: "()" "[)" … */
export const interval = (a, b, ends = "()") => `${a === -Infinity ? "(" : ends[0]}${exactly(a)}${EN ? ", " : ";\\, "}${exactly(b)}${b === Infinity ? ")" : ends[1]}`;
/** pieces: [[a, b, left closed?, right closed?], …]; a single point is written {a} */
export const union = (pieces) => (pieces.length ? pieces.map(([a, b, l, r]) => (a === b ? `\\{${exactly(a)}\\}` : interval(a, b, `${l ? "[" : "("}${r ? "]" : ")"}`))).join(" \\cup ") : "\\varnothing");
