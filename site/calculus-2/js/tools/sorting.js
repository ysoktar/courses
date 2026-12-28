// Matching pairs and sorting into groups, with this course's cards; formulas on the cards are typeset.
import { matching, sortingInto } from "../../../shared/js/sorting.js";
import { m } from "../../../shared/js/calc/math.js";
import { BUCKETS, MATCHES } from "../sets.js";

export const match = matching(MATCHES, (s) => m(s));
export const buckets = sortingInto(BUCKETS, (s) => m(s));
