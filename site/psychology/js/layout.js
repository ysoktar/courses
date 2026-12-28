// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "psychology", nav: NAV, marks: "psy-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("PSİ 103 Psikolojiye Giriş için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları, kitap metni ve sınav soruları burada yok; anlatımlar, örnekler ve sorular yeniden yazıldı. Araçlar öğretmek içindir, ruh sağlığı değerlendirmesi değildir.",
    "An unofficial study site for PSİ 103 Introduction to Psychology. The slides, the textbook and the exam questions are not here; explanations, examples and questions were written anew. The tools are for learning, not for assessing mental health."),
});
