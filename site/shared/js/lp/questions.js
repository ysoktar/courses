// What the question types of the two operations research courses share: numbers and models as text, and the usual kinds of question.
import { t } from "../ui.js";
import { choose as oneOf } from "../questions.js";
import { fmt } from "../stats/plot.js";
import { Frac } from "../stats/num.js";
import { lines } from "./model.js";

export const n4 = (x) => fmt(x, 4);
/** A fraction as text; long ones as a decimal too. */
export const say = (x) => (x instanceof Frac ? String(x).replace("-", "−") : n4(x));
export const pt = (list) => `(${list.map(say).join("; ")})`, pm = (k, name) => `${k < 0 ? "−" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}${name}`;
/** 3y₁, but y₁ for one of it */
export const co = (k, name) => `${k === 1 ? "" : k}${name}`;
/** A number; the last step is work = answer. */
export const value = (q, code, x, steps, work, check, unit = "") => { const v = x instanceof Frac ? x.value : x; return { q, code, answer: v, unit, tol: 0, tolAbs: Math.min(0.5, Math.max(0.006, Math.abs(v) * 2e-4)), steps: [...steps, `${work} = ${say(x)}${x instanceof Frac && !Number.isInteger(v) ? ` ≈ ${fmt(v, 6)}` : ""}${unit ? ` ${unit}` : ""}`], check }; };
export const choose = (r, q, code, right, wrong, steps, check) => ({ ...oneOf(r, q, code, right, wrong, steps), check, right });
export const comma = (s) => s.replace(/(?<=\d)\.(?=\d)/g, ",");
/** Facts: [question tr, en, right, wrong options, why tr, why en]; an option is a string or [tr, en]. */
export const facts = (rows, ask = "", askE = "") => (r) => { const [q, e, right, wrong, why, whyE] = r.pick(rows), s = (o) => { const [a, b] = Array.isArray(o) ? o : [o, o]; return t(comma(a), b); }; return choose(r, t(`${comma(q)} ${ask}`, `${e} ${askE}`).trim(), undefined, s(right), wrong.map(s), [t(comma(why), whyE)]); };
export const claims = (rows) => (r) => { const [q, e, yes, why, whyE] = r.pick(rows), o = [t("doğru", "true"), t("yanlış", "false")]; return { q: t(`Doğru mu? ${q}`, `True or false? ${e}`), options: o, answer: yes ? 0 : 1, steps: [t(why, whyE), yes ? o[0] : o[1]] }; };
export const show = (m, z, signs) => { const l = lines(m, say, z); return [l.goal, ...l.rows.map((s) => `   ${s}`), `   ${signs ?? l.signs.join("; ")}`].join("\n"); };
/** A tableau as text in columns */
export const grid = (head, rows) => { const w = head.map((_, k) => Math.max(...[head, ...rows].map((x) => String(x[k]).length))); return [head, ...rows].map((x) => x.map((s, k) => (k ? String(s).padStart(w[k]) : String(s).padEnd(w[k]))).join("  ")).join("\n"); };
export const tab = (T0, std) => grid(["", ...std.cols.map((c) => c.name), t("sağ", "rhs")], [["z", ...T0.z.map(say), say(T0.z0)], ...T0.A.map((a, i) => [std.cols[T0.basis[i]].name, ...a.map(say), say(T0.b[i])])]);
