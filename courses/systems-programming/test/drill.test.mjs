// Every question type, many times: see test/drills.mjs. A sample of the programs and scripts is compared with gcc and bash.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFile, spawnSync } from "node:child_process";
import { DRILLS, output } from "../../../site/systems-programming/js/drill-data.js";
import { TOOLS } from "../../../site/systems-programming/js/widgets.js";
import { NAV } from "../../../site/systems-programming/js/nav.js";
import { questionTests } from "../../../test/drills.mjs";

const sample = [], has = (c) => process.platform === "linux" && !spawnSync(c, ["--version"]).error;
questionTests({ course: "systems-programming", DRILLS, TOOLS, NAV, draws: 80, look: (q, name, k) => { if (q.code && !/^\$ /.test(q.code) && k < 14) sample.push([name, q]); } });

test("programs and scripts of the questions behave as with gcc and bash", { skip: !has("gcc") || !has("bash") }, async () => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "drill-")); let i = 0;
  const go = (cmd, args, cwd) => new Promise((done) => { execFile(cmd, args, { cwd, encoding: "utf8", timeout: 15000, env: { PATH: "/usr/bin:/bin", HOME: cwd, LC_ALL: "C.UTF-8" } }, (e, out, err) => done({ code: e ? e.code ?? 1 : 0, out, err })); });
  const lines = (q, s) => (q.lines ? String(s.trim().split("\n").length) : s);
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => {
    while (i < sample.length) {
      const n = i++, [name, q] = sample[n], dir = path.join(top, String(n)), c = /^#include/.test(q.code); if (!c && !/^[a-z(]/.test(q.code)) continue; if (c && !/int main/.test(q.code) || !c && /\*p|int fd/.test(q.code)) continue;
      fs.mkdirSync(dir); let real;
      if (c) { fs.writeFileSync(path.join(dir, "main.c"), `${q.code}\n`); const made = await go("gcc", ["-w", "main.c", "-lpthread"], dir); assert.equal(made.code, 0, `${name}\n${q.code}\n${made.err}`); real = await go("./a.out", [], dir); }
      else { const script = path.join(top, `${n}.sh`); fs.writeFileSync(script, q.code); real = await go("bash", [script, ...q.env?.args ?? []], dir); }
      assert.equal(lines(q, output(q.code, q.env)), lines(q, real.out), `${name}\n${q.code}`);
    }
  }));
  assert.ok(sample.length > 300, `${sample.length}`);
});
