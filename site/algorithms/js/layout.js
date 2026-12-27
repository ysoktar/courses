// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "algorithms", nav: NAV, marks: "al-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 331 için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve problem setleri burada yok: anlatımlar, çizimler ve problemler yeniden yazıldı. Animasyonlar, yanlarındaki sözde kodun gerçekten çalıştırılmasından doğar.",
    "An unofficial study site for BİL 331. The lecture slides and problem sets are not here: the explanations, drawings and problems were written anew. The animations come from really running the pseudocode beside them."),
});
