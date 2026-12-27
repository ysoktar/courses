// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "combinatorics", nav: NAV, marks: "comb-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("BİL 133 Kombinatorik için hazırlanmış gayriresmî bir çalışma sitesi. Ders notları burada yok: anlatımlar, çizimler ve örnekler yeniden yazıldı. Sayfalardaki bütün kanıtları bir kanıt denetleyicisi, bütün kapalı formları testler denetler.",
    "An unofficial study site for BİL 133 Combinatorics. The lecture notes are not here: the explanations, drawings and examples were written anew. Every proof on these pages is checked by a proof checker and every closed form by tests."),
});
