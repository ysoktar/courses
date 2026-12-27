// The patterns of Unix tools as JavaScript regular expressions: wildcards of the shell, basic (grep, sed) and extended (egrep).
const CLASS = { digit: "0-9", upper: "A-Z", lower: "a-z", alpha: "A-Za-z", alnum: "A-Za-z0-9", punct: "!-\\/:-@\\[-`{-~", space: " \\t\\n\\r\\f\\v", blank: " \\t", cntrl: "\\x00-\\x1f\\x7f", print: " -~", graph: "!-~", xdigit: "0-9A-Fa-f", word: "\\w" };
const lit = (c) => c.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&"), inside = (c) => c.replace(/[\\^[\]-]/g, "\\$&");
/** A [ … ] that starts at i → [its JavaScript form, where it ends], or null when it never closes. */
export function bracket(s, i, not = "^") {
  let j = i + 1, out = "";
  const neg = not.includes(s[j]) && s[j] !== undefined; if (neg) j++;
  for (let first = true; ; first = false) {
    if (j >= s.length) return null;
    if (s[j] === "]" && !first) break;
    const c = /^\[:(\w+):\]/.exec(s.slice(j));
    if (c) { if (!CLASS[c[1]]) return null; out += CLASS[c[1]]; j += c[0].length; continue; }
    let ch = s[j]; if (ch === "\\" && not !== "^") ch = s[++j] ?? "\\";
    if (s[j + 1] === "-" && s[j + 2] !== "]" && j + 2 < s.length) { const a = ch, b = s[j + 2]; if (a > b) return ["(?!)", s.indexOf("]", j + 2) + 1]; out += `${inside(a)}-${inside(b)}`; j += 3; } else { out += inside(ch); j++; }
  }
  return [out ? `[${neg ? "^" : ""}${out}]` : neg ? "[^]" : "(?!)", j + 1];
}
/** Wildcards → source of a regular expression. A backslash takes the meaning of the next sign away. */
export function globSource(p) {
  let out = "";
  for (let i = 0; i < p.length;) {
    const c = p[i];
    if (c === "\\") { out += lit(p[i + 1] ?? "\\"); i += 2; } else if (c === "*") { out += "[^]*"; i++; } else if (c === "?") { out += "[^]"; i++; } else if (c === "[") { const b = bracket(p, i, "!^"); if (b) { out += b[0]; [, i] = b; } else { out += "\\["; i++; } } else { out += lit(c); i++; }
  }
  return out;
}
export const glob = (p) => new RegExp(`^(?:${globSource(p)})$`, "u");
export const magic = (p) => /(^|[^\\])(\\\\)*[*?[]/.test(p);

/** A POSIX regular expression → source. ext: + ? | ( ) { } are special without a backslash. */
export function posix(p, ext = false) {
  let out = "", start = true, group = 0;
  const bad = (m) => { throw new Error(m); };
  for (let i = 0; i < p.length;) {
    let c = p[i], special = true;
    if (c === "\\") {
      const n = p[i + 1]; if (n === undefined) bad("Trailing backslash");
      if (/[1-9wWsSbB<>]/.test(n)) { out += { "<": "\\b(?=\\w)", ">": "\\b(?<=\\w)" }[n] ?? `\\${n}`; i += 2; start = false; continue; }
      if (!ext && "(){}|+?".includes(n)) { c = n; i++; } else { out += lit(n); i += 2; start = false; continue; }
    } else if (!ext && "(){}|+?".includes(c)) special = false;
    if (!special) { out += lit(c); i++; start = false; continue; }
    if (c === "[") { const b = bracket(p, i); if (!b) bad("Unmatched [, [^, [:, [., or [="); out += b[0]; [, i] = b; start = false; continue; }
    if (c === ".") { out += "[^\\n]"; i++; start = false; continue; }
    if (c === "^") { out += ext || start ? "^" : "\\^"; i++; continue; }
    if (c === "$") { const rest = p.slice(i + 1), end = !rest || (ext ? /^[)|]/.test(rest) : /^\\[)|]/.test(rest)); out += ext || end ? "$" : "\\$"; i++; start = false; continue; }
    if (c === "*" || (c === "+") || c === "?") { if (start) { if (c === "*") out += "\\*"; else if (!ext) out += lit(c); i++; start = false; continue; } if (/[*+?]$/.test(out) && !/\\[*+?]$/.test(out)) { out = out.replace(/([^]*)([*+?])$/, "$1*"); i++; continue; } out += c; i++; continue; }
    if (c === "{") { const m = (ext ? /^\{(\d*)(,?)(\d*)\}/ : /^\{(\d*)(,?)(\d*)\\\}/).exec(p.slice(i)); if (m && (m[1] || m[3]) && !start) { if (m[3] && Number(m[3]) < Number(m[1] || 0)) bad("Invalid content of \\{\\}"); out += `{${m[1] || 0}${m[2]}${m[3]}}`; i += m[0].length; continue; } out += "\\{"; i++; start = false; continue; }
    if (c === "}") { out += "\\}"; i++; start = false; continue; }
    if (c === "(") { out += "("; group++; i++; start = true; continue; }
    if (c === ")") { if (!group) { if (ext) { out += "\\)"; i++; continue; } bad("Unmatched ) or \\)"); } group--; out += ")"; i++; start = false; continue; }
    if (c === "|") { out += "|"; i++; start = true; continue; }
    out += lit(c); i++; start = false;
  }
  if (group) bad("Unmatched ( or \\(");
  return out;
}
