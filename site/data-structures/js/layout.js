// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "data-structures", nav: NAV, marks: "ds-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 212 için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları burada yok: anlatımlar, çizimler ve programlar yeniden yazıldı. Testler, canlandırmaları yanlarındaki Java kodunun gerçek sonuçlarıyla karşılaştırır.",
    "An unofficial study site for BİL 212. The lecture slides are not here: the explanations, drawings and programs were written anew. Tests compare the animations with the real results of the Java code beside them."),
});
