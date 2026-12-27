// Java source → coloured pieces: [[class, text], …] per line. Classes: k keyword, t type, s text, n number, c comment, a annotation, m method.
const KEY = new Set("abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long native new null package private protected public record return short static super switch synchronized this throw throws transient try var void volatile while yield true false".split(" "));
const RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(@\w+)|(\b\d[\w.]*)|([\p{L}_$][\p{L}\p{N}_$]*)|([^\p{L}\d"'@/_$]+|.)/gu;
export function highlight(src) {
  const lines = [[]];
  for (const m of src.matchAll(RE)) {
    const [all, com, str, ann, num, id] = m;
    const c = com ? "c" : str ? "s" : ann ? "a" : num ? "n" : id ? (KEY.has(id) ? "k" : /^\p{Lu}/u.test(id) && !/^[\p{Lu}\d_]{2,}$/u.test(id) ? "t" : /^\s*\(/.test(src.slice(m.index + all.length, m.index + all.length + 6)) ? "m" : "") : "";
    all.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push([c, part]); });
  }
  return lines;
}
