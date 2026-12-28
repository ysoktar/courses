// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "calculus-2", nav: NAV, marks: "calc2-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("MAT 102 Matematik II için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve sınav soruları burada yok; anlatımlar, örnekler ve sayılar yeniden yazıldı.",
    "An unofficial study site for MAT 102 Calculus II. The lecture slides and exam questions are not here; explanations, examples and numbers were written anew."),
});
