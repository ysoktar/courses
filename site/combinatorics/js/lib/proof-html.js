// A proof as HTML: numbered lines, boxes for assumptions and fresh variables, the rule on the right. The pages carry the
// result as static markup (written by the same function), the workshop shows solutions with it.
import { parse, parseSequent, show, showSequent, signs } from "./logic.js";
import { readProof, readRule } from "./proof.js";

const NAME = { premise: ["öncül", "premise"], assumption: ["varsayım", "assumption"], copy: ["kopya", "copy"] };
const small = (s) => s.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
export function ruleText(r, en) {
  const { rule, refs } = readRule(r);
  return `${NAME[rule]?.[en ? 1 : 0] ?? small(rule)}${refs.length ? ` ${refs.map((x) => (x.from ? `${x.from}–${x.to}` : x.line)).join(", ")}` : ""}`;
}
export const sequentText = (s) => showSequent(parseSequent(s));

export function proofHtml(text, en, { title = true } = {}) {
  const { sequent, rows } = readProof(text), out = [];
  let path = [];
  const to = (next) => {
    while (path.length && !next.some((b) => b.id === path.at(-1).id)) { out.push("</div>"); path.pop(); }
    for (const b of next.slice(path.length)) { out.push(`<div class="pbox">${b.v ? `<em>${small(b.v)}</em>` : ""}`); path.push(b); }
  };
  rows.forEach((l, i) => { to(l.path); out.push(`<div class="pl"><i>${i + 1}</i><b>${show(parse(l.f))}</b><span>${ruleText(l.r, en)}</span></div>`); });
  to([]);
  return `<div class="proof" role="group" aria-label="${en ? "Proof of" : "Kanıt:"} ${signs(sequentText(sequent))}">${title ? `<p class="seq">${sequentText(sequent)}</p>` : ""}${out.join("")}</div>`;
}
