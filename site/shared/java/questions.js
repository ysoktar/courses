// What the question types of a course with Java are made of: numbers, options, and programs whose answer is found by running them.
import { t } from "../js/ui.js";
import { compile, run } from "./index.js";
import { choose, exact, two } from "../js/questions.js";

export { G, choose, exact, shuffle, some, two } from "../js/questions.js";

export const NO = () => t("Derlenmez", "Does not compile"), YES = () => t("Derlenir", "Compiles"), THROWS = (x) => t(`${x} fırlatır`, `Throws ${x}`);

export const pad = (s, n) => s.split("\n").map((l) => (l ? " ".repeat(n) + l : l)).join("\n");
/** A whole program: statements of main, classes before it, members of Main beside it. */
export const program = (body, { classes = "", members = "", imports = "", throws = "" } = {}) => `${imports && `${imports}\n\n`}${classes && `${classes}\n\n`}public class Main {\n${members && `${pad(members, 2)}\n\n`}  public static void main(String[] args)${throws && ` throws ${throws}`} {${body ? `\n${pad(body, 4)}\n ` : ""} }\n}`;
export const compiles = (src) => compile(src).errors.length === 0;
/** What a program does, on one line. */
export function outcome(src) {
  const { errors, program: p } = compile(src);
  if (errors.length) return NO();
  const m = run(p), out = m.stdout.trim().replace(/\s*\n\s*/g, " / "), thrown = /Exception in thread "main" (?:[\w.]*\.)?([\w$]+)/.exec(m.stderr)?.[1];
  return thrown ? (out ? `${out}, ${t("sonra", "then")} ${thrown}` : THROWS(thrown)) : out;
}
export const PRINTS = () => t("Program ne yazdırır?", "What does the program print?"), OK = () => t("Bu program derlenir mi?", "Does this program compile?");
export const prints = (r, code, wrong, steps, q = PRINTS()) => choose(r, q, code, outcome(code), wrong, steps);
export const number = (code, steps, q = PRINTS()) => { const a = outcome(code); return exact(q, code, Number(a), [...steps, `→ ${a}`]); };
export const does = (code, steps) => two(OK(), code, [YES(), NO()], compiles(code), [...steps, `→ ${compiles(code) ? YES() : NO()}`]);
