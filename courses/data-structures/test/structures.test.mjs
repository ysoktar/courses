// The pictures follow models written in JavaScript; the code beside them is Java. Here both do the same random work: the results
// must agree, and every step must point to a line that is on the screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, run } from "../../../site/shared/java/index.js";
import { Recorder } from "../../../site/shared/stage/record.js";
import { method, plain } from "../../../site/data-structures/js/lib/method.js";
import { STRUCTURES } from "../../../site/data-structures/js/lib/structures.js";
import { MERGE_JAVA, SCAN_JAVA, SORT_JAVA, TRACE_JAVA, WALK_JAVA, mergeFrames, parseTree, scanFrames, sortFrames, traceFrames, walk } from "../../../site/data-structures/js/lib/algos.js";
import { GRAPHS, GRAPH_JAVA, Graph, searchFrames } from "../../../site/data-structures/js/lib/graphs.js";
import { HUFFMAN_JAVA, buildTrie, followTrie, huffman, trieSize } from "../../../site/data-structures/js/lib/text.js";
import { twin } from "../../../site/data-structures/js/lib/twin.js";
import { disk } from "../../../site/data-structures/js/lib/costs.js";
import { HAS_JAVA, real } from "../../../test/java/javac.mjs";

const lcg = (seed) => (n) => (seed = (seed * 48271) % 2147483647) % n;
const english = (src) => plain(src).replace(/‹([^¦›]*)¦([^›]*)›/g, "$2");
const main = (classes, body) => `${english(classes)}\npublic class Main {\n  public static void main(String[] args) {\n${body.join("\n")}\n  }\n}`;
/** The lines a program prints, here and in the real Java. */
function lines(src) {
  const { errors, program } = compile(src);
  assert.deepEqual(errors, [], src);
  const out = run(program).stdout;
  if (HAS_JAVA) assert.equal(real([["x", src]]).get("x").stdout, out, src);
  return out.trim().split("\n");
}
/** Every labelled step names a line of one of the methods shown. */
const check = (frames, java, shown, where) => { const known = new Set(shown.flatMap((m) => [...method(java, m).lines.keys()])); for (const f of frames) if (f.line) assert.ok(known.has(f.line), `${where}: no line “${f.line}”`); };

const WORDS = ["bear", "bell", "bid", "bull", "buy", "sell", "stock", "stop"];
for (const [name, def] of Object.entries(STRUCTURES)) test(`${name}: the model does what the Java does`, () => {
  const r = lcg(7), cls = /class (\w+)/.exec(def.java)[1];
  for (let round = 0; round < 2; round++) {
    const model = def.make({}), calls = [`    ${cls} x = new ${cls}();`], expected = [];
    const go = (op, args) => {
      const rec = new Recorder(model.view);
      model.run(op, args, rec);
      assert.ok(rec.frames.length, `${op}: no steps`);
      check(rec.frames, def.java, [def.show?.[op] ?? op].flat(), `${name} ${op}`);
      if (model.ok) assert.ok(model.ok(), `${name} after ${op}(${args}): ${model.values()}`);
      for (const f of rec.frames) for (const n of f.scene.nodes) assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), `${name} ${op}: a node without a place`);
      calls.push(`    try { x.${op}(${args.map((v) => (typeof v === "string" ? JSON.stringify(v) : v)).join(", ")}); } catch (RuntimeException e) { }\n    System.out.println(x);`);
      expected.push(`[${model.values().join(", ")}]`);
    };
    for (const [op, ...args] of def.start) go(op, args);
    const ops = Object.keys(def.ops);
    for (let i = 0; i < 50; i++) { const op = ops[r(ops.length)]; go(op, def.ops[op].args.map((a) => (a === "i" ? r(8) : a === "w" ? WORDS[r(8)] : r(30)))); }
    assert.deepEqual(lines(main(def.java, calls)), expected);
  }
});

test("sorting: the steps end in the sorted array, as in Java", () => {
  const r = lcg(3), body = [], expected = [];
  for (const kind of ["selection", "insertion", "heap"]) for (let k = 0; k < 6; k++) {
    const a = Array.from({ length: 2 + r(7) }, () => r(50)), frames = sortFrames(kind, a);
    check(frames, SORT_JAVA, kind === "heap" ? ["heap", "down"] : [kind], kind);
    const y = Math.max(...frames.at(-1).scene.nodes.filter((n) => /^s\d/.test(n.id)).map((n) => n.y));
    expected.push(`[${frames.at(-1).scene.nodes.filter((n) => /^s\d/.test(n.id) && n.y === y).sort((p, q) => p.x - q.x).map((n) => n.text).join(", ")}]`);
    assert.equal(expected.at(-1), `[${[...a].sort((p, q) => p - q).join(", ")}]`);
    body.push(`{ int[] a = {${a}}; Sorts.${kind}(a); System.out.println(java.util.Arrays.toString(a)); }`);
  }
  assert.deepEqual(lines(main(SORT_JAVA, body)), expected);
});
test("scans with a stack, recursion traces, merging and traversals agree with Java", () => {
  const body = [], expected = [], both = (java, js) => { body.push(`System.out.println(${java});`); expected.push(String(js)); };
  for (const s of ["(a[b]{c})", "([)]", "((", ")", "", "{[()]}[]"]) { const x = scanFrames("brackets", s); check(x.frames, SCAN_JAVA, ["brackets"], s); both(`Scans.brackets("${s}")`, x.result); }
  for (const s of ["5 3 2 * + 4 -", "8 2 / 3 *", "7 2 /", "4"]) { const x = scanFrames("postfix", s); check(x.frames, SCAN_JAVA, ["postfix"], s); both(`Scans.postfix("${s}")`, x.result); }
  for (const s of ["3 + 4 * 2", "( 3 + 4 ) * 2", "9 - 4 - 2", "8 / ( 4 - 2 ) + 1"]) { const x = scanFrames("infix", s); check(x.frames, SCAN_JAVA, ["infix"], s); both(`Scans.infix("${s}")`, x.result); }
  const A = "new int[]{4, 3, 6, 2, 8, 5, 1, 7}", call = { factorial: (n) => `factorial(${n})`, linearSum: (n) => `linearSum(${A}, ${n})`, binarySum: (n) => `binarySum(${A}, 0, ${n - 1})`, power: (n) => `power(2, ${n})`, fib: (n) => `fib(${n})` };
  for (const k of Object.keys(call)) for (const n of [1, 4, 6]) { const x = traceFrames(k, n); check(x.frames, TRACE_JAVA, [k], k); both(`Traces.${call[k](n)}`, x.result); }
  const a = [2, 5, 7, 9], b = [1, 5, 9, 12, 14];
  for (const w of [0, 1, 2]) { const x = mergeFrames(a, b, w); check(x.frames, MERGE_JAVA, ["merge"], "merge"); both(`Merges.merge(new int[]{${a}}, new int[]{${b}}, ${w})`, `[${x.result.join(", ")}]`); }
  const root = parseTree("(A (B D (E G _)) (C _ F))"), java = (n) => (n ? `new Walks.Node("${n.key}", ${java(n.l)}, ${java(n.r)})` : "null");
  for (const k of ["preorder", "inorder", "postorder", "level"]) { body.push(`Walks.out = new StringBuilder(); Walks.${k}(${java(root)}); System.out.println(Walks.out.toString().trim());`); expected.push(walk(root, k).map((n) => n.key).join(" ")); }
  assert.deepEqual(lines(main([SCAN_JAVA, TRACE_JAVA, MERGE_JAVA, WALK_JAVA].join("\n"), body)), expected);
});
test("graph searches agree with Java; the order of the edges does not matter", () => {
  const body = [], expected = [];
  for (const start of ["A", "D", "F"]) {
    const g = new Graph(GRAPHS.city), dfs = searchFrames(g, "dfs", start), bfs = searchFrames(g, "bfs", start);
    check(dfs.frames, GRAPH_JAVA, ["dfs"], "dfs"); check(bfs.frames, GRAPH_JAVA, ["bfs"], "bfs");
    body.push(`{ Graph g = new Graph(); ${g.edges.map(([a, b]) => `g.addEdge("${a}", "${b}");`).join(" ")} java.util.Set<String> s = new java.util.LinkedHashSet<>(); g.dfs("${start}", s); System.out.println(s); System.out.println(g.bfs("${start}")); }`);
    expected.push(`[${dfs.order.join(", ")}]`, `{${bfs.order.map((v) => `${v}=${bfs.level.get(v)}`).join(", ")}}`);
  }
  assert.deepEqual(lines(main(GRAPH_JAVA, body)), expected);
  const g = new Graph(GRAPHS.city);
  assert.equal(g.vertices.reduce((s, v) => s + g.degree(v), 0), 2 * g.edges.length);
  assert.deepEqual(g.components(), [["A", "B", "C", "D", "E", "F"], ["G", "H"]]);
});
test("Huffman's code: the bits of Java, and the sum of the inner nodes", () => {
  const words = ["abracadabra", "mississippi", "kelebek"], codes = words.map((w) => { const x = huffman(w); check(x.frames, HUFFMAN_JAVA, ["codes"], w); return `{${[...x.codes].sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, k]) => `${c}=${k}`).join(", ")}}`; });
  assert.deepEqual(lines(main(HUFFMAN_JAVA, words.map((w) => `System.out.println(Huffman.codes("${w}"));`))), codes);
  assert.equal(huffman("abracadabra").bits, 23);
});
test("tries, the twin of a red-black tree, and the order of a B-tree", () => {
  assert.equal(trieSize(buildTrie(["bell", "bid"])) - 1, 6);
  assert.equal(trieSize(buildTrie(["bell", "bid"], true)) - 1, 3);
  const text = "minimize", suffixes = buildTrie([...text].map((_, i) => text.slice(i)), true);
  for (const [p, ok] of [["nim", true], ["mize", true], ["mint", false], ["z", true]]) assert.equal(followTrie(suffixes, p).ok, ok, p);
  const m = STRUCTURES.redblack.make(), rec = new Recorder(m.view), r = lcg(5);
  for (let i = 0; i < 40; i++) {
    m.run("add", [r(99)], rec);
    const depths = new Set(), go = (n, d) => { assert.ok(n.keys.length >= 1 && n.keys.length <= 3 && (!n.kids.length || n.kids.length === n.keys.length + 1)); if (n.kids.length) n.kids.forEach((c) => go(c, d + 1)); else depths.add(d); };
    go(twin(m.root()), 0);
    assert.equal(depths.size, 1);
  }
  assert.deepEqual(disk({ n: 1e9, block: 4096, key: 8, ref: 8 }), { order: 256, worst: 5, best: 4, binary: 30 });
});
