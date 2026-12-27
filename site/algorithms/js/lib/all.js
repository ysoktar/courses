// Every algorithm the reader can run, by name.
import * as arrays from "./arrays.js";
import * as graphs from "./graphs.js";
import * as greedy from "./greedy.js";
import { chain, coins, knapsack, lcs, weighted } from "./dp.js";
import { closest } from "./points.js";

const { insertion, greater, merge, mergeSort, inversions, partition, quicksort, select, counting, radix } = arrays;
const { schedule, rooms, fractional, lateness, huffman } = greedy;
export const ALGORITHMS = { insertion, greater, merge, mergeSort, inversions, closest, partition, quicksort, select, counting, radix, schedule, rooms, fractional, lateness, huffman, coins, lcs, chain, weighted, knapsack, ...graphs };
