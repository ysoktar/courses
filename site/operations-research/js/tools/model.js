// From a story to a model that is checked, and from a model to Pyomo code.
import { h, t, tool, select, button, show, stats } from "../../../shared/js/ui.js";
import { lines, parse } from "../../../shared/js/lp/model.js";
import { solve } from "../../../shared/js/lp/simplex.js";
import { CASES } from "../lib/cases.js";
import { compare } from "../lib/compare.js";
import { highlight } from "../lib/python.js";
import { dec, editor, LEGEND, modelBox, STATUS } from "../../../shared/js/lp/pictures.js";

const planText = (names, x) => names.map((n, j) => `${n} = ${dec(x[j])}`).join(", ");
/** data-case: a case, or several separated by spaces to choose from (none: all) */
export function formulate(host) {
  const ids = host.dataset.case?.split(" ") ?? Object.keys(CASES), out = h("div"), story = h("div", { class: "case" }); let C, want, ed;
  const say = (cls, ...x) => h("p", { class: `say ${cls}` }, ...x);
  const verdict = () => {
    const got = ed.read(); if (!got) return;
    const r = compare(want, got, C.labels.map((l) => t(...l))), names = want.names, L = lines(got, dec).rows;
    if (r.ok) { const s = solve(want); show(out, say("ok", t("✓ Model doğru: amaç aynı ve tam aynı planlara izin veriyor.", "✓ The model is right: the same objective, and it allows exactly the same plans.")), stats([["z*", dec(s.z), planText(names, s.x), true]])); return; }
    const sign = r.sign === undefined ? null : names[r.sign];
    show(out, say("no", {
      names: () => t(`Değişken adları farklı. ${r.missing.length ? `Eksik: ${r.missing.join(", ")}. ` : ""}${r.unknown.length ? `Tanımsız: ${r.unknown.join(", ")}.` : ""}`, `The variable names differ. ${r.missing.length ? `Missing: ${r.missing.join(", ")}. ` : ""}${r.unknown.length ? `Not defined: ${r.unknown.join(", ")}.` : ""}`),
      sense: () => t("Amacın yönü ters: bu öyküde ne en iyi olmalı, en büyük mü en küçük mü?", "The objective points the wrong way: should it be largest or smallest in this story?"),
      goal: () => t(`Amaçta ${r.at.map((j) => names[j]).join(", ")} katsayısı öyküdekine uymuyor.`, `In the objective the coefficient of ${r.at.map((j) => names[j]).join(", ")} does not match the story.`),
      none: () => t("Modelinize uyan hiçbir plan yok: kısıtlarınız birbiriyle çelişiyor. Yönlere bakın.", "No plan satisfies your model: the constraints contradict each other. Look at their directions."),
      loose: () => t(`Modeliniz şu plana izin veriyor: ${planText(names, r.plan)}. Öykü vermiyor: ${sign ? `${sign} negatif olamaz` : `“${r.label}” koşulu bozuluyor`}.`, `Your model allows the plan ${planText(names, r.plan)}. The story does not: ${sign ? `${sign} cannot be negative` : `it breaks the condition “${r.label}”`}.`),
      tight: () => t(`Öykü şu plana izin veriyor: ${planText(names, r.plan)}. Sizin modeliniz yasaklıyor: ${sign ? `${sign} için yazdığınız işaret` : `kısıt ${r.row + 1}, ${L[r.row]}`}.`, `The story allows the plan ${planText(names, r.plan)}. Your model forbids it: ${sign ? `the sign you gave ${sign}` : `constraint ${r.row + 1}, ${L[r.row]}`}.`),
    }[r.kind]()));
  };
  const load = (id) => {
    C = CASES[id]; want = parse(C.lp); show(out);
    ed = editor({ value: `${want.sense === "max" ? "max" : "min"} `, onChange: () => show(out), rows: Math.max(5, want.rows.length + 2), label: t("Modeliniz", "Your model") });
    ed.area.placeholder = t("max …\nher satıra bir kısıt", "max …\none constraint a line");
    show(story, h("p", {}, t(...C.story)), h("ul", { class: "steps-out" }, C.vars.map(([n, w]) => h("li", {}, h("code", {}, n), `: ${t(...w)}`))), h("div", { class: "fig-controls inner" }, ed.el), h("p", {}, button(t("Denetle", "Check"), verdict, "primary"), " ", button(t("Modeli göster", "Show the model"), () => show(out, modelBox(want, { notes: C.labels.map((l) => t(...l)) })))));
  };
  const pick = ids.length > 1 && select({ label: t("Öykü", "Story"), options: ids.map((i) => [i, t(...CASES[i].title)]), value: ids[0], onChange: load });
  tool(host, { title: ids.length > 1 ? t("Modeli siz kurun", "You build the model") : t(`Modeli siz kurun: ${CASES[ids[0]].title[0]}`, `You build the model: ${CASES[ids[0]].title[1]}`), sub: t("Yanlışsa modelinizin yanlış ele aldığı bir plan gösterilir.", "If it is wrong you see a plan that your model treats wrongly."), controls: pick ? [pick.el] : [], body: [story, out], note: LEGEND });
  load(ids[0]);
}

const raw = (f) => (Number.isInteger(f.value) ? String(f.value) : [1, 2, 3, 4].some((k) => (f.n * 10n ** BigInt(k)) % f.d === 0n) ? String(f.value) : `${f.n}/${f.d}`);
const py = (a, names) => { let s = ""; a.forEach((v, j) => { if (v.n === 0n) return; const minus = v.n < 0n, u = raw(v).replace("-", ""); s += `${s ? (minus ? " - " : " + ") : minus ? "-" : ""}${u === "1" ? "" : `${u}*`}m.${names[j]}`; }); return s || "0"; };
const plainName = (n) => n.replace(/[₀-₉]/g, (d) => "₀₁₂₃₄₅₆₇₈₉".indexOf(d));
/** The Pyomo program of a model. */
export function pyomo(m) {
  const names = m.names.map(plainName), dom = { "+": "NonNegativeReals", "-": "NonPositiveReals", u: "Reals" }, op = { "<=": "<=", ">=": ">=", "=": "==" };
  return ["import pyomo.environ as pyo", "", "m = pyo.ConcreteModel()", ...names.map((n, j) => `m.${n} = pyo.Var(domain=pyo.${dom[m.sign[j]]})`), "", `m.obj = pyo.Objective(expr=${py(m.c, names)}, sense=pyo.${m.sense === "max" ? "maximize" : "minimize"})`, ...m.rows.map((r, i) => `m.c${i + 1} = pyo.Constraint(expr=${py(r.a, names)} ${op[r.op]} ${raw(r.b)})`), "", "m.dual = pyo.Suffix(direction=pyo.Suffix.IMPORT)", 'result = pyo.SolverFactory("appsi_highs").solve(m)', "print(result.solver.termination_condition)", `print("z =", pyo.value(m.obj))`, `for v in (${names.map((n) => `m.${n}`).join(", ")}${names.length === 1 ? "," : ""}):`, "    print(v.name, pyo.value(v))"].join("\n");
}
/** A typed model as Pyomo code with what it would print. data-lp */
export function topyomo(host) {
  const out = h("div"), load = (m) => {
    const r = solve(m), src = pyomo(m), n = (x) => String(Number(x.value.toPrecision(12))), f = (x) => { const s = n(x); return /[.e]/.test(s) ? s : `${s}.0`; };
    const text = r.status === "optimal" ? ["optimal", `z = ${f(r.z)}`, ...r.x.map((x, j) => `${plainName(m.names[j])} ${f(x)}`)].join("\n") : r.status;
    show(out, h("pre", { class: "jcode", tabindex: 0 }, h("code", {}, highlight(src).map((l) => h("span", { class: "jl" }, l.length ? l.map(([c, x]) => (c ? h("i", { class: `j-${c}` }, x) : x)) : "\u200b")))), h("p", { class: "small muted" }, t("Beklenen çıktı", "Expected output")), h("pre", { class: "printed", tabindex: 0 }, text), r.status !== "optimal" && h("p", { class: "say" }, t(`Model ${STATUS[r.status]}: çözücü çözüm yükleyemez, gerçek çalıştırmada bir hata iletisi de görürsünüz.`, `The model is ${STATUS[r.status]}: the solver has no solution to load, and a real run shows an error message as well.`)));
  };
  const ed = editor({ value: host.dataset.lp, onChange: load });
  tool(host, { title: t("Modelden koda", "From model to code"), sub: t("Modeli yazın; aynı modelin Pyomo hâli altında çıkar. Kopyalayıp kendi bilgisayarınızda çalıştırın.", "Type the model and get the same model in Pyomo. Copy it and run it on your own computer."), controls: [ed.el], body: [out], note: LEGEND }); load(ed.read());
}
