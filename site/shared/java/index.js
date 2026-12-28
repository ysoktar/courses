// Compile and run Java in the page: compile(source) → { errors } or { program }, run(program, options) → a finished machine.
import { Checker } from "./check.js";
import { NATIVE } from "./native.js";
import { PRELUDE } from "./prelude.js";
import { SWING } from "./swing.js";
import { Machine } from "./run.js";

const libs = {}, extras = [{ id: "gui", when: /(?:^|;)[ \t]*import\s+(java\.awt|javax\.swing)\b/m, source: () => SWING }];
/** More library classes, added to a program that imports them: { id, when, source: (ids) => text, natives }. */
export function addLibrary(extra) { if (extras.some((x) => x.id === extra.id)) return; extras.push(extra); Object.assign(NATIVE, extra.natives); }
/** The library a program needs. */
export function library(src = "") {
  const ids = extras.filter((x) => x.when.test(src)).map((x) => x.id), key = ids.join();
  if (!libs[key]) { const l = new Checker().load(PRELUDE + extras.filter((x) => ids.includes(x.id)).map((x) => x.source(ids)).join("")); if (l.errors.length) throw l.errors[0]; libs[key] = l; }
  return libs[key];
}
/** @returns {{ errors: { line: number, message: string, key: string }[], program?: object }} */
export function compile(src) {
  const lib = library(src), user = new Checker(lib).load(src);
  // like javac: errors about types first; the flow of the program is only looked at when there are none
  const errors = (user.errors.length ? user.errors : user.flow).slice().sort((a, b) => a.line - b.line);
  if (errors.length) return { errors: errors.map(({ line, message, key }) => ({ line, message, key })) };
  const main = [...user.tops.values()].flatMap((d) => d.methods).find((m) => m.name === "main" && m.mods.has("static") && m.mods.has("public"));
  return { errors: [], program: { user, lib, main: main ?? null } };
}
export function run(program, opts) { const m = new Machine(program, opts); m.run(); return m; }
