// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "web-scraping", nav: NAV, marks: "web-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("Java ile veri kazıma için hazırlanmış gayriresmî bir çalışma sitesi. Sayfalardaki programlar tarayıcınızda derlenir ve yalnızca bu sitenin içindeki uydurma ağa bağlanır; gerçek hiçbir siteye istek gönderilmez. Ağ kullanmayan programlardaki “Gerçek Java” düğmesi kodu Compiler Explorer'a (godbolt.org) yollar. Adı geçen siteler, kitaplar ve kişiler uydurmadır.",
    "An unofficial study site for web scraping in Java. The programs on the pages are compiled in your browser and only talk to an invented network inside this site; no real site ever receives a request. In programs that use no network, the “Real Java” button sends the code to Compiler Explorer (godbolt.org). The sites, books and people named here are made up."),
});
