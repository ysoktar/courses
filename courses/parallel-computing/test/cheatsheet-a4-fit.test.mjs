import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../../../"+p,import.meta.url),"utf8");

test("the front of the cheat sheet has its own, denser rules (its size is measured by journeys.mjs)",()=>{
 const css=read("site/parallel-computing/css/style.css");
 assert.match(css,/\.copy-sheet-page\[data-sheet="front"\] \.copy-sheet-code/);
 assert.match(css,/\.copy-sheet-page\[data-sheet="front"\] \.copy-sheet-card/);
});
