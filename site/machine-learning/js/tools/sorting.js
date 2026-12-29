// Matching pairs and sorting into groups, with this course's cards.
import { matching, sortingInto } from "../../../shared/js/sorting.js";
import { BUCKETS, MATCHES } from "../sets.js";

export const match = matching(MATCHES);
export const buckets = sortingInto(BUCKETS);
