// Compile and run Java in the page: compile(source) → { errors } or { program }, run(program, options) → a finished machine.
import { Checker } from "./check.js";
import { PRELUDE } from "./prelude.js";
import { Machine } from "./run.js";

let lib = null;
export function library() {
  if (!lib) { lib = new Checker().load(PRELUDE); if (lib.errors.length) throw lib.errors[0]; }
  return lib;
}
/** @returns {{ errors: { line: number, message: string, key: string }[], program?: object }} */
export function compile(src) {
  const user = new Checker(library()).load(src);
  // like javac: errors about types first; the flow of the program is only looked at when there are none
  const errors = (user.errors.length ? user.errors : user.flow).slice().sort((a, b) => a.line - b.line);
  if (errors.length) return { errors: errors.map(({ line, message, key }) => ({ line, message, key })) };
  const main = [...user.tops.values()].flatMap((d) => d.methods).find((m) => m.name === "main" && m.mods.has("static") && m.mods.has("public"));
  return { errors: [], program: { user, lib: library(), main: main ?? null } };
}
export function run(program, opts) { const m = new Machine(program, opts); m.run(); return m; }
