import { test } from "node:test";
import assert from "node:assert/strict";
import { questionTests } from "../../../test/drills.mjs";
import { DRILLS } from "../../../site/finance/js/drill-data.js";
import { TOOLS } from "../../../site/finance/js/widgets.js";
import { NAV } from "../../../site/finance/js/nav.js";
import { evaluate } from "../../../site/finance/js/lib/sheet.js";

let worked = 0, cells = 0;
/** The calculation written in the solution, worked out by itself */
const work = (line) => {
  const s = line.replace(/(?<=\d)\.(?=\d{3}(?!\d))/g, "").replace(/²/g, "^2").replace(/−/g, "-").replace(/(-?)%(\d+(?:,\d+)?)/g, "$1$2").replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, ".");
  assert.match(s, /^(?:[\d.+\-*/^() ]|ln|√)+$/, line);
  return Function(`"use strict"; return ${s.replace(/√(\([^()]*(?:\([^()]*\)[^()]*)*\)|[\d.]+)/g, "Math.sqrt($1)").replace(/ln/g, "Math.log").replace(/\^\(-/g, "**(-").replace(/\^/g, "**")}`)();
};
const look = (q, name) => {
  if (q.options) return;
  const last = q.steps.at(-1).split(" = ")[0];
  if (last !== "toplam") {
    const x = work(last), y = [x, 100 * x].find((v) => Math.abs(v - q.answer) <= Math.max(0.02 * Math.abs(q.answer), 0.06));
    assert.ok(y !== undefined, `${name}: ${last} is ${x}, not ${q.answer}`); worked++;
  }
  for (const s of q.steps.filter((x) => x.startsWith("="))) {
    const m = /^(=.*\)) − (\d+)$/.exec(s), x = evaluate(m ? m[1] : s, true) - Number(m?.[2] ?? 0);
    assert.ok([x, 100 * x].some((v) => Math.abs(v - q.answer) <= Math.max(0.01 * Math.abs(q.answer), 0.05)), `${name}: ${s} is ${x}, not ${q.answer}`); cells++;
  }
};
questionTests({ course: "finance", DRILLS, TOOLS, NAV, look });
test("the calculations and the formulas in the solutions give the answers", () => assert.ok(worked > 3000 && cells > 800, `${worked} ${cells}`));
