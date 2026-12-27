// Every structure the reader can operate, by name.
import * as linear from "./linear.js";
import * as trees from "./trees.js";
import * as maps from "./maps.js";
import { method } from "./record.js";

const { heap, bst, avl, redblack } = trees;
export const STRUCTURES = { ...linear, heap, ...maps, bst, avl, redblack };
/** The code shown for an operation: { text, lines } of one or more methods. */
export function codeOf(def, op) {
  const lines = new Map(), parts = [];
  let at = 0;
  for (const name of [def.show?.[op] ?? op].flat()) { const m = method(def.java, name); for (const [k, l] of m.lines) if (!lines.has(k)) lines.set(k, l + at); parts.push(m.text); at += m.text.split("\n").length + 1; }
  return { text: parts.join("\n\n"), lines };
}
