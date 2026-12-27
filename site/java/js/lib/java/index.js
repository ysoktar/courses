// Compile and run Java in the page: compile(source) → { errors } or { program }, run(program, options) → a finished machine.
import { Checker } from "./check.js";
import { PRELUDE } from "./prelude.js";
import { SWING } from "./swing.js";
import { Machine } from "./run.js";

const libs = {};
/** The library, with the window classes when a program needs them. */
export function library(gui = false) {
  if (!libs[gui]) { const l = new Checker().load(gui ? PRELUDE + SWING : PRELUDE); if (l.errors.length) throw l.errors[0]; libs[gui] = l; }
  return libs[gui];
}
/** @returns {{ errors: { line: number, message: string, key: string }[], program?: object }} */
export function compile(src) {
  const lib = library(/^\s*import\s+(java\.awt|javax\.swing)\b/m.test(src)), user = new Checker(lib).load(src);
  // like javac: errors about types first; the flow of the program is only looked at when there are none
  const errors = (user.errors.length ? user.errors : user.flow).slice().sort((a, b) => a.line - b.line);
  if (errors.length) return { errors: errors.map(({ line, message, key }) => ({ line, message, key })) };
  const main = [...user.tops.values()].flatMap((d) => d.methods).find((m) => m.name === "main" && m.mods.has("static") && m.mods.has("public"));
  return { errors: [], program: { user, lib, main: main ?? null } };
}
export function run(program, opts) { const m = new Machine(program, opts); m.run(); return m; }
