// What an operation on a structure looks like, step by step. Pure data: the tools draw it, the tests check it.
import { t } from "../../../shared/js/i18n.js";

/**
 * A scene: { nodes: [{ id, x, y, w?, h?, shape, text, sub?, top?, tone? }], edges: [{ a, b, tone?, arrow?, bend?, side?, dx?, label? }] }.
 *   shape  "circle" | "cell" | "node" (with a pointer field) | "text" | "nil"
 *   tone   on (looked at) · hit (found, done) · new · gone · dim · red · black
 * A frame: { scene, note, line, focus, counts }: focus is the id of the node the operation looks at now.
 */
export class Recorder {
  constructor(view) { this.view = view; this.frames = []; this.counts = {}; }
  /** step([tr, en], { on: [ids], hit, fresh, gone, dim, focus }, "label of the line in the code") */
  step(note, marks = {}, line = null) {
    const focus = marks.focus ?? null, on = [...(marks.on ?? []), ...(focus == null ? [] : [focus])];
    this.frames.push({ scene: this.view({ ...marks, on }), note: t(...note), line, focus, counts: { ...this.counts } });
  }
  count(what, n = 1) { this.counts[what] = (this.counts[what] ?? 0) + n; }
}
/** The tone of a node from the marks of a step. */
export function toneOf(id, m = {}) {
  for (const [key, tone] of [["gone", "gone"], ["fresh", "new"], ["hit", "hit"], ["on", "on"], ["dim", "dim"]]) if (m[key]?.includes(id)) return tone;
  return undefined;
}

/** Positions of a binary tree: x from the inorder place, y from the depth. node: { id, l, r }. */
export function placeBinary(root, { dx = 44, dy = 58 } = {}) {
  const at = new Map();
  let i = 0;
  const go = (n, d) => { if (!n) return; go(n.l, d + 1); at.set(n, { x: i++ * dx, y: d * dy }); go(n.r, d + 1); };
  go(root, 0);
  return at;
}
/** Positions of any tree: leaves side by side, a parent in the middle of its children. width(n): the room a node takes. */
export function placeTree(root, kids, { dy = 62, gap = 14, width = () => 34 } = {}) {
  const at = new Map();
  let x = 0;
  const go = (n, d) => {
    const k = kids(n), w = width(n);
    if (!k.length) { at.set(n, { x: x + w / 2, y: d * dy }); x += w + gap; return at.get(n).x; }
    const start = x, xs = k.map((c) => go(c, d + 1)), mid = (xs[0] + xs.at(-1)) / 2;
    if (mid - w / 2 < start) { const push = start + w / 2 - mid; const move = (c) => { at.get(c).x += push; kids(c).forEach(move); }; k.forEach(move); x = Math.max(x + push, start + w + gap); at.set(n, { x: mid + push, y: d * dy }); return mid + push; }
    x = Math.max(x, mid + w / 2 + gap);
    at.set(n, { x: mid, y: d * dy });
    return mid;
  };
  if (root) go(root, 0);
  return at;
}
/** A row of array cells. */
export const row = (values, { y = 0, x = 0, w = 46, id = "c", marks = {}, index = true, empty = "" } = {}) => values.map((v, i) => ({ id: `${id}${i}`, x: x + i * w, y, w, h: 38, shape: "cell", text: v ?? empty, sub: index ? String(i) : null, tone: toneOf(`${id}${i}`, marks) ?? (v == null ? "dim" : undefined) }));

/** The part of a Java class that is one method, without the labels of the steps: { text, lines: Map label → line }. */
export function method(source, name) {
  const all = source.split("\n"), start = all.findIndex((l) => new RegExp(`^  (?! )(?:[\\w<>[\\].,]+ )+${name}\\(`).test(l));
  if (start < 0) throw new Error(`no method ${name}`);
  let end = start;
  if (!/\}\s*(\/\/.*)?$/.test(all[start]) || (all[start].match(/\{/g) ?? []).length > (all[start].match(/\}/g) ?? []).length) while (!/^  \}/.test(all[++end]));
  const lines = new Map(), text = all.slice(start, end + 1).map((l, i) => { for (const m of l.matchAll(/\/\/@([\w,]+)/g)) for (const k of m[1].split(",")) lines.set(k, i + 1); return l.replace(/\s*\/\/@[\w,]+/g, "").replace(/(\S) {2,}\/\//, "$1  //").replace(/^ {2}/, "").replace(/java\.util\./g, ""); }).join("\n");
  return { text, lines };
}
export const plain = (source) => source.replace(/[ \t]*\/\/@[\w,]+/g, "");
