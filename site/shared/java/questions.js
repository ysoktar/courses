// What the question types of a course with Java are made of: numbers, options, and programs whose answer is found by running them.
import { t } from "../js/ui.js";
import { compile, run } from "./index.js";

/** A question type of the page `page`: make(r) draws one question. */
export const G = (page, tr, en, make) => ({ page, get name() { return t(tr, en); }, make });
export const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r.num(0, i, 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const some = (r, list, n) => shuffle(r, list).slice(0, n);
export const NO = () => t("Derlenmez", "Does not compile"), YES = () => t("Derlenir", "Compiles"), THROWS = (x) => t(`${x} fırlatır`, `Throws ${x}`);
/** An exact number. */
export const exact = (q, code, answer, steps) => ({ q, code, answer, unit: "", steps, tol: 0 });
/** One right option among three wrong ones, in random order; the solution ends in the right one. */
export const choose = (r, q, code, right, wrong, steps) => { const others = some(r, new Set(wrong.filter((w) => w !== right)), 3), options = shuffle(r, [right, ...others]); return { q, code, options, answer: options.indexOf(right), steps: [...steps, `→ ${right}`] }; };
export const two = (q, code, options, first, steps) => ({ q, code, options, answer: first ? 0 : 1, steps });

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
