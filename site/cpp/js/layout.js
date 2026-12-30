// Every page of this course imports this module: the shared lecture page with this course's site map, glossary and tools.
import { t } from "../../shared/js/i18n.js";
import { lecture } from "../../shared/js/lecture.js";
import { annotateGlossary } from "./lib/glossary.js";
import { NAV } from "./nav.js";

await lecture({
  id: "cpp", nav: NAV, marks: "cpp-studied:", annotate: annotateGlossary, widgets: () => import("./widgets.js"),
  footer: t("Sayfadaki çıktılar ve bellek adımları gerçek g++ ile üretildi. “Çalıştır” dediğinizde programınız derlenmek üzere Compiler Explorer'a (godbolt.org) gönderilir; başka hiçbir şey gönderilmez.",
    "The output and the memory steps on these pages were made with the real g++. When you press “Run”, your program is sent to Compiler Explorer (godbolt.org) to be compiled; nothing else is sent."),
});
