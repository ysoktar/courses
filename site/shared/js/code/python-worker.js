// The real Python (CPython compiled to WebAssembly by the Pyodide project) in a thread of its own, so that a long program does not
// freeze the page and can be stopped. Python itself and the packages a program imports come from the jsDelivr CDN, once; the program stays here.
const FROM = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
let python = null;
const say = (kind, text) => postMessage({ kind, text });
const load = async () => {
  const { loadPyodide } = await import(`${FROM}pyodide.mjs`), py = await loadPyodide({ indexURL: FROM });
  const stream = (kind) => { const d = new TextDecoder(); return { write: (b) => { say(kind, d.decode(b, { stream: true })); return b.length; } }; };
  py.setStdout(stream("out")); py.setStderr(stream("err"));
  return py;
};
onmessage = async ({ data: { code } }) => {
  let py;
  try {
    python ??= load(); py = await python;
    say("status", "packages"); await py.loadPackagesFromImports(code, { messageCallback() {}, errorCallback() {} });
  } catch (e) { python = null; say("unreachable", String(e.message ?? e)); return; }
  say("status", "running");
  const scope = py.toPy({ __name__: "__main__" });
  try { await py.runPythonAsync(code, { globals: scope, filename: "main.py" }); py.runPython("import sys; sys.stdout.flush(); sys.stderr.flush()"); say("done", ""); } catch (e) { say("failed", String(e.message)); } finally { scope.destroy(); }
};
