// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "probability", nav: NAV, marks: "prob-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 345 Olasılık ve İstatistik için hazırlanmış gayriresmî bir çalışma sitesi. Ders notları ve sınav kâğıtları burada yok: anlatımlar, çizimler ve problemler yeniden yazıldı. Sayfalardaki sayılar aynı hesap çekirdeğinden gelir ve testlerle denetlenir.",
    "An unofficial study site for BİL 345 Probability and Statistics. The lecture notes and exam papers are not here: the explanations, drawings and problems were written anew. The numbers on the pages come from one numerical core and are checked by tests."),
});
