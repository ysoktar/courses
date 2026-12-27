// The player of this course: Java code beside the picture, and the names of what the steps count.
import { t } from "../../../shared/js/ui.js";
import { codePanel, player as play } from "../../../shared/stage/player.js";
import { codeLines } from "../../../shared/java/tools/java.js";

const COUNTS = { compares: ["karşılaştırma", "comparisons"], moves: ["kaydırma / adım", "moves"], links: ["değişen bağ", "links changed"], copies: ["kopyalama", "copies"], writes: ["yazma", "writes"], swaps: ["yer değiştirme", "swaps"], rotations: ["dönüş", "rotations"], recolorings: ["boyama", "recolourings"], checks: ["denge denetimi", "balance checks"], probes: ["yoklama", "probes"], nodes: ["düğüm", "nodes"], splits: ["bölünme", "splits"], fusions: ["birleşme", "fusions"], transfers: ["aktarma", "transfers"], letters: ["harf", "letters"], calls: ["çağrı", "calls"], depth: ["en çok çerçeve", "most frames"], edges: ["bakılan kenar", "edges looked at"] };
export const player = (label, options = {}) => play(label, { code: codePanel(codeLines, t("Java kodu", "Java code")), counts: COUNTS, ...options });
