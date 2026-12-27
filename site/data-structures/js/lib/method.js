/** The part of a Java class that is one method, without the labels of the steps: { text, lines: Map label → line }. */
export function method(source, name) {
  const all = source.split("\n"), start = all.findIndex((l) => new RegExp(`^  (?! )(?:[\\w<>[\\].,]+ )+${name}\\(`).test(l));
  if (start < 0) throw new Error(`no method ${name}`);
  let end = start;
  if (!/\}\s*(\/\/.*)?$/.test(all[start]) || (all[start].match(/\{/g) ?? []).length > (all[start].match(/\}/g) ?? []).length) while (!/^  \}/.test(all[++end]));
  const lines = new Map(), text = all.slice(start, end + 1).map((l, i) => { for (const m of l.matchAll(/\/\/@([\w,]+)/g)) for (const k of m[1].split(",")) lines.set(k, i + 1); return l.replace(/\s*\/\/@[\w,]+/g, "").replace(/(\S) {2,}\/\//, "$1  //").replace(/^ {2}/, "").replace(/java\.util\./g, ""); }).join("\n");
  return { text, lines };
}
export const plain = (source) => source.replace(/[ \t]*\/\/@[\w,]+/g, "");
