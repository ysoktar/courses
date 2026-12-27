import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=p=>readFileSync(new URL("../../../"+p,import.meta.url),"utf8");
test("editing an answer hides stale feedback and refreshes the saved score",()=>{
 const code=src("site/parallel-computing/js/mock-exam.js");
 assert.match(code,/const progress=/);
 assert.match(code,/codeLines\(question,entry,\(\)=>renderFeedback\(\)\)/);
 assert.match(code,/entry\.revealed=false/);
});
