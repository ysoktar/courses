// The real compilers, on the machines of Compiler Explorer (godbolt.org): the program goes there, is compiled and run in a closed
// box, and what it printed comes back. Nothing is sent before the reader presses a button.
import { t } from "../ui.js";

const API = "https://godbolt.org/api/compiler/";
/** What a page may ask for: name shown to the reader, id and language there, the name of the main file. */
export const COMPILERS = {
  cpp: { name: "g++ 16.2", short: "g++", id: "g162", lang: "c++", main: "main.cpp", command: (files, flags) => `g++ ${flags} ${units(files, ".cpp")} && ./a.out` },
  c: { name: "gcc 16.2", short: "gcc", id: "cg162", lang: "c", main: "main.c", command: (files, flags) => `gcc ${flags} ${units(files, ".c")} && ./a.out` },
  cuda: { name: "nvcc 13.5", short: "nvcc", id: "nvcc135u1", lang: "cuda", main: "main.cu", command: (files, flags) => `nvcc ${flags} ${units(files, ".cu")}` },
  java: { name: "JDK 21", short: "Java", id: "java2102", lang: "java", main: "Main.java", command: (files, flags) => `javac ${flags} ${units(files, ".java")} && java ${files[0][0].replace(".java", "")}` },
};
const units = (files, end) => files.map(([n]) => n).filter((n) => n.endsWith(end)).join(" ");
/** The class whose main starts the program: the last one that begins before it. */
export function mainClass(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"/g, (x) => " ".repeat(x.length)), at = code.search(/\bstatic\s+(?:final\s+)?void\s+main\s*\(/), pack = /^\s*package\s+([\w.]+)\s*;/m.exec(code)?.[1];
  let depth = 0, name = null;
  for (const m of code.slice(0, at < 0 ? 0 : at).matchAll(/[{}]|\b(?:class|interface|enum|record)\s+(\w+)/g)) { if (m[0] === "{") depth++; else if (m[0] === "}") depth--; else if (depth === 0) name = m[1]; }
  return { name: name ?? "Main", full: [pack, name ?? "Main"].filter(Boolean).join(".") };
}
/** Compiler Explorer names the main file itself and prints in plain ASCII. A small class goes first: it sets UTF-8 and starts the reader's main, whose file keeps its right name. */
const launcher = (name) => `class Launch__ {
  public static void main(String[] args) throws Throwable {
    var utf8 = java.nio.charset.StandardCharsets.UTF_8;
    System.setOut(new java.io.PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.out), true, utf8));
    System.setErr(new java.io.PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.err), true, utf8));
    Class<?> c = Class.forName("${name}");
    java.lang.reflect.Method m;
    try { m = c.getDeclaredMethod("main", String[].class); } catch (NoSuchMethodException e) { m = c.getDeclaredMethod("main"); }
    m.setAccessible(true);
    Object o = null;
    if (!java.lang.reflect.Modifier.isStatic(m.getModifiers())) { var k = c.getDeclaredConstructor(); k.setAccessible(true); o = k.newInstance(); }
    try { if (m.getParameterCount() == 0) m.invoke(o); else m.invoke(o, (Object) args); } catch (java.lang.reflect.InvocationTargetException e) { throw e.getCause(); }
  }
}
`;
/** A stack trace without the frames of the class above. */
const frames = (s) => s.split("\n").filter((l) => !/^\s+at (?:java\.base\/(?:jdk\.internal|java\.lang)\.reflect\.|Launch__\.)/.test(l)).join("\n");
export class Unreachable extends Error {}
/** Colours and links a terminal would show, and the names of the files there. */
export const clean = (s, main) => s.replace(/\x1b\[[0-9;]*[A-Za-z]|\x1b\]8;;.*?(?:\x07|\x1b\\)/g, "").replace(/<source>/g, main).replace(/\/app\//g, "").replace(/\.\/output\.s\b/g, "./a.out").replace(/\bexample\.(cpp|c)\b/g, main);
/** The report of a sanitizer without what tells a learner nothing: frames before main, directories, bytes and shadow memory. */
export function report(s) {
  if (!/Sanitizer|runtime error/.test(s)) return s;
  const l = s.replace(/0x[0-9a-f]{6,}/g, "0x…").replace(/^==\d+==/gm, "").replace(/ \((?:pid|tid)=\d+(, running|, finished)?\)/g, "").replace(/(?:\/[\w.+-]+)+\/(?=[\w.-]+\.(?:cpp|c|h):\d)/g, "").split("\n"), stop = l.findIndex((x) => /^SUMMARY|^Shadow bytes|^HINT/.test(x));
  return (stop < 0 ? l : l.slice(0, stop)).filter((x) => x.trim() && !/Location is global|created by main thread at:$/.test(x) && !/^=+$|^ +#\d+ .*(?:libc|_start\b|<null>|\(void\*|operator (?:new|delete)|allocat|_Vector_base|_Vector_impl|std::vector<|std::_|sysdeps|BuildId|\/usr\/|sanitizer|ext\/|bits\/)|libc[-_]start|^ +#\d+ [^:]*$/.test(x)).join("\n");
}
const text = (lines, main) => (lines ?? []).map((l) => clean(l.text, main)).join("\n");

/** The messages with a place: "main.cpp:3:5: error: …" → [{ file, line, kind, text }] */
export const places = (s) => [...s.matchAll(/^([\w./-]+):(\d+)(?::(\d+))?: (?:fatal )?(error|warning|note): (.*)$/gm)].map((m) => ({ file: m[1], line: Number(m[2]), kind: m[4], text: m[5] }));

/** One question to the service; every failure becomes a sentence for the page. */
async function post(id, body) {
  try {
    const answer = await fetch(`${API}${id}/compile`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ allowStoreCodeDebug: false, ...body }), signal: AbortSignal.timeout(40000) });
    if (answer.status === 429) throw new Unreachable(t("Derleyici şu an çok istek alıyor. Bir dakika sonra yeniden deneyin.", "The compiler is getting too many requests right now. Try again in a minute."));
    if (!answer.ok) throw new Unreachable(t(`Derleyici yanıt vermedi (${answer.status}).`, `The compiler did not answer (${answer.status}).`));
    return await answer.json();
  } catch (e) {
    if (e instanceof Unreachable) throw e;
    throw new Unreachable(t("Derleyiciye ulaşılamadı. İnternet bağlantınızı denetleyin ya da programı kendi bilgisayarınızda derleyin.", "The compiler could not be reached. Check your connection, or compile the program on your own computer."));
  }
}
/** Only compiles, for programs that cannot run there (a GPU is missing) → { ok, text, devices: { name: code for that device } } */
export async function compileOnly(which, [[main, source]], { flags = "" } = {}) {
  const c = COMPILERS[which], r = await post(c.id, { source, lang: c.lang, options: { userArguments: flags, filters: { directives: true, commentOnly: true, labels: true }, tools: [], libraries: [] } });
  return { ok: r.code === 0, text: [text(r.stdout, main), text(r.stderr, main)].filter(Boolean).join("\n"), devices: Object.fromEntries(Object.entries(r.devices ?? {}).map(([name, d]) => [name, text(d.asm, main)])) };
}

/** files: [[name, text], …], the main file first → { ok, text (compiler), list, out, err, code, timedOut } */
export async function compileAndRun(which, files, { flags = "", stdin = "", args = [] } = {}) {
  const c = COMPILERS[which], java = which === "java", main = files[0][0], source = java ? launcher(mainClass(files[0][1]).full) : files[0][1], rest = java ? files : files.slice(1), more = rest.filter(([n]) => /\.(c|cc|cpp|java)$/.test(n)).map(([n]) => n);
  const r = await post(c.id, { source, lang: c.lang, files: rest.map(([filename, contents]) => ({ filename, contents })),
    options: { userArguments: [flags, ...more].join(" ").trim(), executeParameters: { args, stdin }, compilerOptions: { executorRequest: true }, filters: { execute: true }, tools: [], libraries: [] } });
  const b = r.buildResult ?? {}, said = [text(b.stdout, main), text(b.stderr, main)].filter(Boolean).join("\n"), ok = (b.code ?? 0) === 0 && r.didExecute !== false;
  return { ok, text: said, list: places(said), out: text(r.stdout, main), err: ok ? (java ? frames : report)(text(r.stderr, main)) : "", code: r.code, timedOut: Boolean(r.timedOut), truncated: Boolean(r.truncated) };
}
