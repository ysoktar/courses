// The real Java, when the machine has it: the tests compare the compiler and the machine of the site with it.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const env = { ...process.env };
delete env.JAVA_TOOL_OPTIONS; delete env._JAVA_OPTIONS;
const major = (() => { const r = spawnSync("javac", ["-version"], { encoding: "utf8", env }); return Number(/(\d+)/.exec(r.stdout ?? "")?.[1] ?? 0); })();
/** Messages and rules are those of Java 21; other versions word some of them differently. */
export const HAS_JAVA = major === 21;

/** "#### name" sections of a file of programs → [[name, source], …] */
export function programs(url) {
  const parts = readFileSync(url, "utf8").split(/^#### ?(.*)$/m), out = [];
  for (let i = 1; i < parts.length; i += 2) out.push([parts[i].trim(), parts[i + 1].replace(/^\n/, "")]);
  return out;
}
/** Compiles many programs in one process and runs them: Map name → { errors: [[line, message], …], stdout, stderr, status }. */
export function real(list, { run = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "java-")), out = new Map();
  try {
    writeFileSync(join(dir, "Batch.java"), BATCH);
    const files = list.map(([, src], i) => { const f = join(dir, `p${i}.txt`); writeFileSync(f, src); return f; });
    list.forEach(([, , o], i) => { mkdirSync(join(dir, `p${i}.txt.d`)); writeFileSync(join(dir, `p${i}.txt.in`), o?.stdin ?? ""); for (const [n, text] of Object.entries(o?.files ?? {})) { const f = join(dir, `p${i}.txt.d`, n); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); } });
    const r = spawnSync("java", ["-Dstdout.encoding=UTF-8", "-Dfile.encoding=UTF-8", "Batch.java", run ? "run" : "check", ...files], { cwd: dir, encoding: "utf8", env, maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(r.stderr);
    const text = r.stdout.split("\u0011").slice(1);
    list.forEach(([name], i) => { const [errors, status, stdout, stderr] = text[i].split("\u0012"); out.set(name, { errors: errors.split("\u0013").filter(Boolean).map((e) => [Number(e.slice(0, e.indexOf(" "))), e.slice(e.indexOf(" ") + 1)]), status: Number(status), stdout, stderr }); });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return out;
}
// One javac in one process for all programs; each program then runs in a process of its own.
const BATCH = String.raw`
import java.io.*; import java.net.URI; import java.nio.charset.StandardCharsets; import java.nio.file.*; import java.util.*; import java.util.concurrent.TimeUnit; import javax.tools.*;
public class Batch {
  public static void main(String[] a) throws Exception {
    JavaCompiler c = ToolProvider.getSystemJavaCompiler(); PrintStream out = new PrintStream(System.out, false, "UTF-8");
    var pool = java.util.concurrent.Executors.newFixedThreadPool(Runtime.getRuntime().availableProcessors()); var jobs = new ArrayList<java.util.concurrent.Future<String>>();
    for (int n = 1; n < a.length; n++) { final int i = n; jobs.add(pool.submit(() -> {
      String src = Files.readString(Path.of(a[i])); Path dir = Path.of(a[i] + ".d"); Files.createDirectories(dir); DiagnosticCollector<JavaFileObject> d = new DiagnosticCollector<>();
      JavaFileObject f = new SimpleJavaFileObject(URI.create("string:///Main.java"), JavaFileObject.Kind.SOURCE) { public CharSequence getCharContent(boolean b) { return src; } };
      c.getTask(null, null, d, List.of("-g", "-Xlint:none", "-d", dir.toString()), null, List.of(f)).call();
      StringBuilder e = new StringBuilder(); for (Diagnostic<?> x : d.getDiagnostics()) if (x.getKind() == Diagnostic.Kind.ERROR) e.append(x.getLineNumber()).append(' ').append(x.getMessage(Locale.ENGLISH)).append('\u0013');
      String so = "", se = ""; int st = 0;
      if (e.length() == 0 && a[0].equals("run")) {
        File fo = new File(dir + ".out"), fe = new File(dir + ".err");
        ProcessBuilder pb = new ProcessBuilder("java", "-XX:TieredStopAtLevel=1", "-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8", "-cp", ".", "Main").directory(dir.toFile()).redirectOutput(fo).redirectError(fe); pb.redirectInput(ProcessBuilder.Redirect.from(new File(a[i] + ".in")));
        Process p = pb.start(); if (!p.waitFor(20, TimeUnit.SECONDS)) p.destroyForcibly(); st = p.waitFor(); so = Files.readString(fo.toPath()); se = Files.readString(fe.toPath());
      }
      return '\u0011' + e.toString() + '\u0012' + st + '\u0012' + so + '\u0012' + se;
    })); }
    for (var j : jobs) out.print(j.get());
    out.flush(); pool.shutdown();
  }
}`;
/** An error stream without the lines of the stack trace: line numbers inside the library differ. */
export const heads = (s) => s.split("\n").filter((l) => !/^\s*(at |\.\.\. )/.test(l)).join("\n");
