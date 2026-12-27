// The published copy: versioned addresses, complete offline lists, downloadable copies.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import vm from "node:vm";
import { ROOT, COURSES } from "../scripts/lib/courses.mjs";
import { OFFLINE } from "../scripts/lib/offline.mjs";

const out = mkdtempSync(join(tmpdir(), "courses-build-"));
after(() => rmSync(out, { recursive: true, force: true }));
execFileSync(process.execPath, [join(ROOT, "scripts/build.mjs"), join(out, "a")], { stdio: "pipe" });
const dist = join(out, "a"), read = (f) => readFileSync(join(dist, f), "utf8");
const files = readdirSync(dist, { recursive: true }).map((f) => f.split(sep).join("/")).filter((f) => statSync(join(dist, f)).isFile());
const sw = read("sw.js"), version = sw.match(/^const VERSION = "([0-9a-f]{10})";$/m)?.[1], lists = JSON.parse(sw.match(/^const FILES = (\{.*\});$/m)[1]);

test("every script and stylesheet address carries the version", () => {
  assert.ok(version);
  const bare = (s) => [...s.matchAll(/(?:\s(?:src|href)=|\bfrom\s*|\bimport\s*\(?\s*)"((?!https?:|data:)[^"?]+\.(?:js|css))"/g)].map((m) => m[1]);
  for (const f of files) if (/\.html$/.test(f) && f !== "404.html" && !f.includes("/i18n/")) assert.deepEqual(bare(read(f)), [], f);
  for (const f of files) if (/\/js\/.*\.js$/.test(f)) assert.deepEqual(bare(read(f).replace(/^\s*(?:\/\/|\*).*$/gm, "")), [], f);
});

test("stylesheets are single files whose addresses exist", () => {
  for (const f of files.filter((x) => x.endsWith(".css") && !x.includes("vendor/"))) {
    assert.doesNotMatch(read(f), /@import/, f);
    for (const [, u] of read(f).matchAll(/url\(["']?((?!data:|#)[^"')]+)["']?\)/g)) assert.ok(existsSync(join(dist, f, "..", u)), `${f}: ${u}`);
  }
});

test("the service worker knows every file, and no file that is missing", () => {
  assert.deepEqual(Object.keys(lists), ["", ...COURSES.map((c) => c.id)]);
  const listed = new Set(Object.values(lists).flat().map((f) => f.replace(/\?.*/, "")));
  for (const f of listed) assert.ok(existsSync(join(dist, f)), `listed but missing: ${f}`);
  const left = files.filter((f) => !listed.has(f) && !/^(?:sw\.js|404\.html)$|\.zip$|LICENSE|\/vendor\/mysql\/|\/og\.png$/.test(f));
  assert.deepEqual(left, [], "published but not saved for offline use");
});

test("the downloadable copies hold classic scripts only", () => {
  for (const [id, { zip, folder, files: extra }] of Object.entries(OFFLINE)) {
    const names = execFileSync("unzip", ["-Z1", join(dist, id, zip)], { encoding: "utf8" }).trim().split("\n");
    for (const f of ["index.html", "course.js", `${id}/index.html`, "shared/js/boot.js", ...Object.keys(extra)]) assert.ok(names.includes(`${folder}/${f}`), `${zip}: ${f}`);
    const show = (f) => execFileSync("unzip", ["-p", join(dist, id, zip), `${folder}/${f}`], { encoding: "utf8", maxBuffer: 1 << 26 });
    assert.doesNotThrow(() => new vm.Script(show("course.js")), zip);
    for (const page of [`${id}/index.html`, names.find((n) => /exam|lab/.test(n) && n.endsWith(".html")).slice(folder.length + 1)]) {
      assert.doesNotMatch(show(page), /<script type="module"|online-only|rel="manifest"/, page);
    }
  }
});

test("two builds of the same source are identical", () => {
  execFileSync(process.execPath, [join(ROOT, "scripts/build.mjs"), join(out, "b")], { stdio: "pipe" });
  for (const f of files.filter((x) => /\.(?:zip|js|html|css)$/.test(x))) assert.ok(readFileSync(join(dist, f)).equals(readFileSync(join(out, "b", f))), f);
});
