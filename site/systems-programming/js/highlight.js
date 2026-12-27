// Source text → coloured pieces: [[class, text], …] per line, for C, for the shell and for what a terminal shows.
// Classes: k keyword, t type, s text, n number, c comment, a preprocessor or variable, m function or command.
const split = (pieces) => { const lines = [[]]; for (const [c, s] of pieces) s.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push([c, part]); }); return lines; };

const KEY = new Set("break case continue default do else for goto if return sizeof switch while static extern register auto const volatile typedef struct union enum inline restrict".split(" "));
const TYPE = new Set("void char short int long float double signed unsigned _Bool bool FILE size_t ssize_t pid_t time_t off_t mode_t sigset_t pthread_t pthread_mutex_t pthread_cond_t pthread_attr_t sem_t va_list int8_t uint8_t int16_t uint16_t int32_t uint32_t int64_t uint64_t".split(" "));
const C = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(^[ \t]*#[ \t]*\w+(?:[ \t]*(?:<[^>\n]*>|"[^"\n]*"))?)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b(?:\d|\.\d)[\w.]*)|([\p{L}_][\p{L}\p{N}_]*)|([^\p{L}\d"'/_#]+|.)/gmu;
export function c(src) {
  return split([...src.matchAll(C)].map((m) => { const [all, com, pre, str, num, id] = m; return [com ? "c" : pre ? "a" : str ? "s" : num ? "n" : id ? (KEY.has(id) ? "k" : TYPE.has(id) ? "t" : /^\s*\(/.test(src.slice(m.index + all.length, m.index + all.length + 6)) ? "m" : "") : "", all]; }));
}

const WORDS = new Set("if then else elif fi for while until do done case esac in function select time".split(" ")), FIRST = new Set("if then else elif while until do ! { ( && || | ; time".split(" "));
const SH = /(\\[\s\S])|('[^']*'?)|(\$\{[^}]*\}?|\$\(\(|\$[\w@*#?$!-]|\$(?=\())|(")|(#[^\n]*)|(\d*(?:>>|<<<?-?|>&|<&|&>>?|[<>])(?:\d\b)?)|(;;|&&|\|\||[|;&(){}`]|\n)|([^\s"'$\\;&|(){}<>`]+)|([^\S\n]+|.)/g;
export function sh(src) {
  const out = []; let first = true, quoted = false, gap = true, loop = false;
  for (const m of src.matchAll(SH)) {
    const [all, esc, one, param, q, com, redir, op, word] = m;
    if (q) { quoted = !quoted; out.push(["s", all]); first = gap = false; continue; }
    if (quoted) { out.push([param ? "a" : "s", all]); continue; }
    let cls = "";
    if (esc || one) { cls = "s"; first = false; } else if (param) { cls = "a"; first = first && all.startsWith("$(") ; } else if (com && gap) cls = "c"; else if (redir) cls = "n"; else if (op) { cls = /^[;\n{}()`]$/.test(all) ? "" : "k"; first = !/^[)}]$/.test(all); loop = loop && first && all === "\n"; } else if (word ?? com) {
      if (WORDS.has(all) && (first || (all === "in" && loop))) { cls = "k"; first = FIRST.has(all); loop = all === "for" || all === "case" || all === "select"; }
      else if (first && gap) { if (/^\w+(\[[^\]]*\])?\+?=/.test(all)) { const n = all.indexOf("=") + 1; out.push(["a", all.slice(0, n)]); if (n < all.length) out.push(["", all.slice(n)]); gap = false; continue; } cls = all === "!" ? "k" : "m"; first = all === "!"; }
      else { if (/^-/.test(all) && gap) cls = "t"; else if (/^\d+$/.test(all)) cls = "n"; if (gap && loop) { loop = true; } }
    }
    out.push([cls, all]); gap = /[\s;&|()]$/.test(all);
  }
  return split(out);
}
/** A session: lines that begin with “$ ” are what was typed, “> ” goes on with it, the rest is what came out. */
export const session = (src) => src.split("\n").map((l) => (/^[$>] /.test(l) ? [["c", l.slice(0, 2)], ...(sh(l.slice(2))[0] ?? [])] : l ? [["o", l]] : []));
export const LANGS = { c, sh, session, text: (src) => src.split("\n").map((l) => (l ? [["", l]] : [])) };
