// Every program on every page, against the invented network: see test/java/pages.mjs. With JAVA_JARS also on the real Java.
import { createWorld } from "../../../site/web-scraping/js/world.js";
import "../../../site/web-scraping/js/lib/network.js";
import { programTests } from "../../../test/java/pages.mjs";

programTests("web-scraping", { world: new URL("../../../site/web-scraping/js/world.js", import.meta.url), webs: (en) => () => createWorld(en) });
