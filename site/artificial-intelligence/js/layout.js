// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "artificial-intelligence", nav: NAV, marks: "ai-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("YAP 441 Yapay Zekâ için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve sınav kâğıtları burada yok: anlatımlar, örnekler ve problemler yeniden yazıldı. Sayfalardaki sonuçları yöntemlerin kendisi hesaplar ve testler denetler.",
    "An unofficial study site for YAP 441 Artificial Intelligence. The lecture slides and exam papers are not here: the explanations, examples and problems were written anew. The results on the pages are computed by the methods themselves and checked by tests."),
});
