// The invented network of a course as a real HTTP proxy on this machine, so that programs of the pages can run on the real Java:
// node network.mjs <world module> <file written when ready> <first port> tr|en … – one port, and one fresh network, for each program.
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";

const [, , file, ready, first, ...langs] = process.argv, { createWorld } = await import(file);
let open = 0;
langs.forEach((lang, i) => {
  const world = createWorld(lang === "en"), start = Date.now();
  createServer((q, a) => {
    let body = "";
    q.on("data", (x) => { body += x; });
    q.on("end", () => {
      const headers = new Map(Object.entries(q.headers)), r = world.handle({ method: q.method, url: new URL(q.url.replace(/^http:/, "https:")), headers, body: body || null, at: Date.now() - start });
      if (!r) { q.socket.destroy(); return; }
      if (r.fail) return;
      // the changed text is kept as long as before: some programs print its length
      setTimeout(() => { const plain = (r.body ?? "").replaceAll("https://", "http://"), text = Buffer.from(plain + " ".repeat((r.body ?? "").length - plain.length)); a.writeHead(r.status, r.headers.filter(([k]) => k !== "Content-Length").map(([k, v]) => [k, v.replace("https://", "http://")]).flat()); a.end(q.method === "HEAD" ? "" : text); }, r.ms);
    });
  }).listen(Number(first) + i, "127.0.0.1", () => { if (++open === langs.length) writeFileSync(ready, ""); });
});
