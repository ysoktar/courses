// The practice generator: for every topic cases (four options), statements (true or false) and the key terms of the exam.
import { t } from "../../shared/js/ui.js";
import { G, choose, some } from "../../shared/js/questions.js";
import { claims, facts } from "../../shared/js/lp/questions.js";
import foundations from "./drills/foundations.js";
import machines from "./drills/memory-and-machines.js";
import mind from "./drills/mind.js";
import { TERMS } from "./glossary-data.js";
import { NAV } from "./nav.js";

const ALL = { ...foundations, ...mind, ...machines }, TOPICS = NAV.flatMap((p) => p.items).filter((x) => x.num);
/** The terms wrong options come from: those of the page itself, then of its neighbours. */
const near = (num) => (d) => TERMS.filter((x) => Math.abs((TOPICS.find((p) => p.id === x.page)?.num ?? 99) - num) <= d);
/** Definition → English term, or term → definition. */
const term = (page, num) => {
  const own = TERMS.filter((x) => x.page === page), pool = near(num);
  return (r) => {
    const x = r.pick(own), others = some(r, [...own.length > 4 ? own : pool(2)].filter((y) => y !== x), 3), name = (y) => y.en, says = (y) => t(y.d, y.e), back = r.pick([false, true]);
    const steps = [`${t(`${x.tr} = ${x.en}`, x.en)}: ${says(x)}`];
    return back ? choose(r, t(`“${x.en}” hangisidir?`, `What is “${x.en}”?`), undefined, says(x), others.map(says), steps) : choose(r, t(`Terim hangisi? ${x.d}`, `Which term is it? ${x.e}`), undefined, name(x), others.map(name), steps);
  };
};

export const DRILLS = TOPICS.flatMap(({ id, num }) => [
  G(id, "Vaka ve bilgi", "Cases and facts", facts(ALL[id].F)), G(id, "Doğru mu, yanlış mı?", "True or false?", claims(ALL[id].C)),
  ...(TERMS.filter((x) => x.page === id).length >= 3 ? [G(id, "Terimler (İngilizce)", "Key terms", term(id, num))] : []),
]);
