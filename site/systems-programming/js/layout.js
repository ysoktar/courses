// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "systems-programming", nav: NAV, marks: "sys-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 214 için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları burada yok: anlatımlar, çizimler ve programlar yeniden yazıldı. Sayfadaki kabuk ve C derleyicisi tarayıcınızda çalışır; testler onları gerçek bash ve gcc ile karşılaştırır. “Gerçek gcc” dediğinizde program Compiler Explorer'a (godbolt.org) gönderilir.",
    "An unofficial study site for BİL 214. The lecture slides are not here: the explanations, drawings and programs were written anew. The shell and the C compiler of these pages run in your browser; tests compare them with the real bash and gcc. When you press “Real gcc”, the program is sent to Compiler Explorer (godbolt.org)."),
});
