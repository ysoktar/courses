// Matching and sorting with the sets of this course.
import { matching, sortingInto } from "../../../shared/js/sorting.js";
import { BUCKETS, MATCHES } from "../sets.js";

export const match = matching(MATCHES), buckets = sortingInto(BUCKETS);
