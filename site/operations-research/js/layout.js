// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "operations-research", nav: NAV, marks: "or-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("END 294 Yöneylem Araştırması I için hazırlanmış gayriresmî bir çalışma sitesi. Ders notları ve sınav kâğıtları burada yok: anlatımlar, çizimler ve problemler yeniden yazıldı. Sayfalardaki tablolar kesirli, tam aritmetikle hesaplanır ve testlerle denetlenir.",
    "An unofficial study site for END 294 Operations Research I. The lecture notes and exam papers are not here: the explanations, drawings and problems were written anew. The tableaus on the pages are computed with exact fractions and are checked by tests."),
});
