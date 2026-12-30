// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "java", nav: NAV, marks: "java-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 211 için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları burada yok: anlatımlar, çizimler ve programlar yeniden yazıldı. Programlar tarayıcınızda bu siteye özgü bir Java yorumlayıcısıyla çalışır; testler sonuçlarını gerçek Java 21 ile karşılaştırır. “Gerçek Java” dediğinizde program Compiler Explorer'a (godbolt.org) gönderilir.",
    "An unofficial study site for BİL 211. The lecture slides are not here: the explanations, drawings and programs were written anew. Programs run in your browser on a Java interpreter made for this site; tests compare their results with the real Java 21. When you press “Real Java”, the program is sent to Compiler Explorer (godbolt.org)."),
});
