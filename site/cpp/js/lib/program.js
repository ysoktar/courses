// What the pages, the recorder and the tests agree on: how a program in a page is read and compiled.
/** Always switched on: the warnings every C++ programmer should see. */
export const FLAGS = "-Wall -Wextra";
/** “--- name.h” on a line of its own begins the next file. → [[name, text], …], the main file first */
export function parts(src, first = "main.cpp") {
  const out = []; let name = first;
  for (const [i, p] of src.split(/^--- ?(\S+)\n/m).entries()) if (i % 2) name = p; else if (p.trim() || i) out.push([name, `${p.replace(/\s+$/, "")}\n`]);
  return out.sort((a, b) => (b[0] === first) - (a[0] === first));
}
/** "1 2|3" → what is typed: lines */
export const lines = (s) => (s == null || s === "" ? "" : `${s.split("|").join("\n")}\n`);
export const MARK = "\u0001";
/** The cases of an exercise: “=== name” and the statements of the test → [{ name, body }] */
export const cases = (text) => text.split(/^===/m).slice(1).map((s) => { const i = s.indexOf("\n"); return { name: s.slice(0, i).trim(), body: s.slice(i + 1).trimEnd() }; });
/** What the statements of the tests may use, whether the reader included it or not. */
const NEEDED = ["chrono", "exception", "iostream", "memory", "string", "thread", "type_traits", "vector"].map((x) => `#include <${x}>\n`).join("");
/** The reader's text and a main() that runs every case after a mark. */
export function harness(src, tests) {
  const body = cases(tests).map((c) => `  std::cout << "\\x01" << std::flush;\n  try {\n${c.body}\n  } catch (const std::exception& e) { std::cout << "exception: " << e.what() << "\\n"; }`).join("\n");
  return `${src.trimEnd()}\n${NEEDED}int main() {\n${body}\n}\n`;
}
/** What was printed, case by case. */
export const answers = (out) => out.split(MARK).slice(1);
