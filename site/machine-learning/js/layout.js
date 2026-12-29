// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

lecture({
  id: "machine-learning", nav: NAV, marks: "ml-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("YAP 470 Yapay Öğrenme için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve sınav kâğıtları burada yok: anlatımlar, örnekler ve sorular yeniden yazıldı. Araçlardaki sonuçları algoritmaların kendisi tarayıcınızda hesaplar.",
    "An unofficial study site for YAP 470 Machine Learning. The lecture slides and exam papers are not here: the explanations, examples and questions were written anew. The results in the tools are computed in your browser by the algorithms themselves."),
});
