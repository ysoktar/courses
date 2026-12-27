// Pseudocode → coloured parts, line by line: [[class, text], …] with the classes of the code blocks (j-k keyword, j-m algorithm, …).
const RE = /(\/\/.*$)|("[^"]*")|(\d+(?:\.\d+)?)|([A-Za-z_ıİğĞüÜşŞöÖçÇ\u0370-\u03ff][\wıİğĞüÜşŞöÖçÇ\u0370-\u03ff₀-₉]*'*)|([\s\S])/g;
const KEY = new Set(["for", "to", "downto", "while", "if", "else", "return", "and", "or", "not", "each", "in", "repeat", "until", "mod", "div", "new", "array", "swap", "with", "break", "continue", "do", "then"]);
const CONST = new Set(["NIL", "true", "false"]);
export const highlight = (source) => source.split("\n").map((line) => {
  const out = [], add = (c, s) => { const last = out.at(-1); if (last && last[0] === c) last[1] += s; else out.push([c, s]); };
  for (const m of line.matchAll(RE)) {
    if (m[1]) add("c", m[1]); else if (m[2]) add("s", m[2]); else if (m[3]) add("n", m[3]);
    else if (m[4]) add(KEY.has(m[4]) ? "k" : CONST.has(m[4]) ? "a" : /^\s*\(/.test(line.slice(m.index + m[4].length)) ? "m" : "", m[4]);
    else add("", m[5]);
  }
  return out;
});
