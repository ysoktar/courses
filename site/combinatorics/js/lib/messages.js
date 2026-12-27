// What the logic tools say when a formula cannot be read or a line of a proof does not follow.
import { t } from "../../../shared/js/i18n.js";
import { show } from "./logic.js";
import { RULES } from "./proof.js";

const nice = (s) => String(s).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
export function syntaxText({ code, got }) {
  return {
    char: t(`"${got}" bu dilde yok.`, `"${got}" is not a sign of this language.`),
    mixed: t("∧ ile ∨ yan yana: hangisinin önce olduğunu ayraçla gösterin.", "∧ next to ∨: show with brackets which comes first."),
    close: t("Bir ayraç kapanmamış.", "A bracket is not closed."), extra: t("Fazladan bir ) var.", "There is one ) too many."),
    end: t("Formül yarım kaldı.", "The formula stops half way."), rest: t(`"${got}" önünde bir bağlaç eksik.`, `A connective is missing before "${got}".`),
    operand: t(`"${got}" önünde bir formül eksik.`, `A formula is missing before "${got}".`), empty: t("Bir formül yazın.", "Type a formula."),
    variable: t("Niceleyiciden sonra bir değişken gelir: ∀x …", "A quantifier is followed by a variable: ∀x …"), term: t("Burada bir terim bekleniyor: x, a, f(x)", "A term is expected here: x, a, f(x)"),
    turnstile: t("⊢ işaretini bir kez kullanın: p → q, p ⊢ q  (klavyeden |-)", "Use the sign ⊢ once: p → q, p ⊢ q  (type |-)"), quantifier: t("Niceleyicili formüllerin doğruluk tablosu olmaz.", "Formulas with quantifiers have no truth table."),
  }[code] ?? t("Bu formül okunamadı.", "This formula could not be read.");
}
const CITE = { "": ["hiçbir satır", "no line"], l: ["bir satır numarası (3)", "one line number (3)"], ll: ["iki satır numarası (1,2)", "two line numbers (1,2)"], b: ["bir kutu (2-5)", "one box (2-5)"], lbb: ["bir satır ve iki kutu (1,2-3,4-5)", "one line and two boxes (1,2-3,4-5)"], lb: ["bir satır ve bir kutu (1,2-5)", "one line and one box (1,2-5)"] };
/** The remark on a checked line; "" when it holds. */
export function lineText(x) {
  if (x.ok) return "";
  const r = x.rule && nice(x.rule), F = (f) => show(f);
  switch (x.code) {
    case "syntax": return syntaxText(x.why);
    case "blank": return t("Formülü yazın.", "Type the formula.");
    case "no-rule": return t("Hangi kuralla? Örnek: →e 1,2", "By which rule? For example →e 1,2");
    case "rule": return t(`"${x.typed}" diye bir kural yok.`, `There is no rule "${x.typed}".`);
    case "banned": return t(`Bu alıştırmada ${r} kullanılamaz.`, `${r} is not allowed in this exercise.`);
    case "refs": return t(`${r}, ${CITE[RULES[x.rule]][0]} ister.`, `${r} cites ${CITE[RULES[x.rule]][1]}.`);
    case "no-line": return t(`${x.n}. satır yok.`, `There is no line ${x.n}.`);
    case "later": return t(`${x.n}. satır daha yukarıda değil.`, `Line ${x.n} does not come before this one.`);
    case "closed": return t(`${x.n}. satır kapanmış bir kutuda: artık kullanılamaz.`, `Line ${x.n} is inside a closed box: it can no longer be used.`);
    case "broken": return t(`Önce ${x.n}. satırı düzeltin.`, `Fix line ${x.n} first.`);
    case "no-box": return t(`${x.from}–${x.to} kapanmış bir kutu değil.`, `${x.from}–${x.to} is not a closed box.`);
    case "box-end": return t("Kutunun son satırı daha içteki bir kutuda kalmış.", "The last line of the box is still inside an inner box.");
    case "box-start": return t("Bu kural için kutunun ilk satırı bir varsayım olmalı.", "For this rule the box must start with an assumption.");
    case "premise-box": return t("Öncüller kutuların dışında yazılır.", "Premises are written outside the boxes.");
    case "not-premise": return t("Bu formül öncüller arasında yok.", "This formula is not among the premises.");
    case "assumption": return t("Varsayım yalnızca yeni açılan bir kutunun ilk satırıdır.", "An assumption is only the first line of a newly opened box.");
    case "needs": return t(`${x.n}. satırın ana işareti ${x.sign} olmalı.`, `The main sign of line ${x.n} must be ${x.sign}.`);
    case "result": return t(`${r} ile elde edilen formülün ana işareti ${x.sign} olur.`, `${r} gives a formula whose main sign is ${x.sign}.`);
    case "other-side": return t("Öbür yanı: kuralın numarasını değiştirin (1 sol, 2 sağ).", "It is the other side: change the number of the rule (1 left, 2 right).");
    case "cases": return t("İki kutu, ∨'nun iki yanını varsaymalı.", "The two boxes must assume the two sides of the ∨.");
    case "cases-end": return t("İki kutunun da son satırı bu formül olmalı.", "Both boxes must end in this very formula.");
    case "box-gives": return t(`Bu kutudan ${F(x.gives)} çıkar.`, `This box gives ${F(x.gives)}.`);
    case "gives": return t(`Bu satırlardan ${F(x.gives)} çıkar.`, `These lines give ${F(x.gives)}.`);
    case "mp": return t("→e için φ → ψ ve tam olarak φ gerekir.", "→e needs φ → ψ and exactly φ.");
    case "mt": return t("MT için φ → ψ ve ¬ψ gerekir.", "MT needs φ → ψ and ¬ψ.");
    case "needs-bot": return t("Kutu ⊥ ile bitmeli.", "The box must end in ⊥.");
    case "raa-start": return t("RAA kutusu ¬φ varsayımıyla başlar.", "An RAA box starts with an assumption ¬φ.");
    case "not-pair": return t("Bir formül ve tam onun olumsuzu gerekir.", "A formula and exactly its negation are needed.");
    case "swap": return t("Bu satır, eşitliğin solunu sağıyla değiştirince çıkmıyor.", "This does not come from replacing the left of the equation by the right.");
    case "instance": return t(`Bu, ${F(x.pattern)} içinde ${nice(x.v)} yerine tek bir terim konarak elde edilmiyor.`, `This is not ${F(x.pattern)} with one term in place of ${nice(x.v)}.`);
    case "capture": return t(`${show({ op: "atom", ...x.t })} terimi ${nice(x.v)} için serbest değil: içindeki değişken bir niceleyiciye yakalanıyor.`, `The term ${show({ op: "atom", ...x.t })} is not free for ${nice(x.v)}: its variable is caught by a quantifier.`);
    case "no-variable": return t("Bu kural için kutu yeni bir değişkenle açılmalı (x₀ kutusu).", "For this rule the box must open with a fresh variable (an x₀ box).");
    case "not-fresh": return t(`${nice(x.v)} yeni değil: kutudan önce de geçiyor.`, `${nice(x.v)} is not fresh: it occurs before the box.`);
    case "escaped": return t(`${nice(x.v)} kutusunun dışına çıkamaz.`, `${nice(x.v)} may not leave its box.`);
    case "generic": return t(`Kutu ${F(x.want)} ile bitmeli.`, `The box must end in ${F(x.want)}.`);
    case "witness": return t(`Kutu ${F(x.want)} varsayımıyla başlamalı.`, `The box must start with the assumption ${F(x.want)}.`);
    default: return t(`${r} bu satırlardan bu formülü vermez.`, `${r} does not give this formula from these lines.`);
  }
}
