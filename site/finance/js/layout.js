// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "finance", nav: NAV, marks: "fin-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("İŞL 161 Finansa Giriş için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları ve sınav soruları burada yok; anlatımlar, örnekler ve sayılar yeniden yazıldı. Şirketler ve fiyatlar uydurmadır; hiçbir sayfa yatırım tavsiyesi değildir.",
    "An unofficial study site for İŞL 161 Introduction to Finance. The lecture slides and exam questions are not here; explanations, examples and numbers were written anew. Companies and prices are invented; no page is investment advice."),
});
