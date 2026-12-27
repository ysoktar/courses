// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "chemistry", nav: NAV, marks: "chem-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("KİM 101 Genel Kimya için hazırlanmış gayriresmî bir çalışma sitesi. Ders slaytları burada yok: anlatımlar, çizimler ve örnekler yeniden yazıldı, sayısal sonuçlar testlerle denetlendi. Slaytlardan ayrılan yerler ayrıca belirtilir.",
    "An unofficial study site for KİM 101 General Chemistry. The course slides are not here: the explanations, drawings and examples were written anew and the numerical results are checked by tests. Where the site departs from the slides it says so."),
});
