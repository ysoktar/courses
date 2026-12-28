// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "revolution-history", nav: NAV, marks: "rh-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("AİT 202 Atatürk İlkeleri ve İnkılap Tarihi II için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve sınav soruları burada yok; anlatımlar ve sorular yeniden yazıldı. Kaynakların ayrıştığı yerlerde sayfa bunu söyler.",
    "An unofficial study site for AİT 202 Atatürk's Principles and History of the Turkish Revolution II. The lecture slides and exam questions are not here; explanations and questions were written anew. Where sources disagree, the page says so."),
});
