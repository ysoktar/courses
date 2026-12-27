import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const file=path=>readFileSync(new URL("../../../"+path,import.meta.url),"utf8");

test("each code-linked exercise explains hover, pin and keyboard use",()=>{
  const js=file("site/parallel-computing/js/learning-widgets.js");
  assert.match(js,/learning-ux-hint/);
  assert.match(js,/aria-live/);
  assert.match(js,/aria-keyshortcuts/);
  assert.match(js,/ArrowRight/);
  assert.match(js,/ArrowLeft/);
  assert.match(js,/ArrowUp/);
  assert.match(js,/ArrowDown/);
  assert.match(js,/learning-scroll-hint/);
});

test("compact controls and grid cells remain usable as touch targets",()=>{
  const css=file("site/parallel-computing/css/style.css");
  const suffix=css.slice(css.indexOf("/* Touch and keyboard usability for teaching widgets */"));
  assert.ok(suffix.length>500);
  assert.match(suffix,/\.learning-cell/);
  assert.match(suffix,/\.learning-axis/);
  assert.match(suffix,/\.learning-code-line/);
  assert.match(suffix,/\.learning-lane/);
  assert.match(suffix,/min-height:\s*36px/);
  assert.match(suffix,/min-height:\s*44px/);
});
